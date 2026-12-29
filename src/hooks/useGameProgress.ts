import { useCallback, useSyncExternalStore } from 'react'
import type { GameState, LevelProgress, Tally } from '../types'
import { CAST, metSoFar, newFaces } from '../data/cast'
import { getLevelById, isUnlocked, levels } from '../data/levels'
import { NO_BUMPS, RIVALS } from '../data/hydrants'
import { getQuestions, isQuestion } from '../data/trivia'
import { load, save } from '../storage'

const STORAGE_KEY = 'willie-water-drop'
const HAS_DUCK = new Set(levels.filter(level => !level.isBonus).map(({ id }) => id))
/** How many runaway rubber ducks there are. */
export const DUCK_COUNT = HAS_DUCK.size
const EMPTY_STATE: GameState = { progress: {}, totalJumps: 0, totalDeaths: 0, facts: [], ducks: [], met: [], bumps: {}, taps: 0 }

function normalizeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** What two kinds of hydrant were met as, before each had a place in the cast under its own name. */
const OLD_HYDRANTS = ['little-hydrant', 'tall-hydrant']
const isRival = (value: unknown) => typeof value === 'string' && value in RIVALS

function normalizeState(value: unknown): GameState {
  if (!value || typeof value !== 'object') return EMPTY_STATE

  const raw = value as Partial<GameState>
  const progress: GameState['progress'] = {}
  const rawProgress = raw.progress

  if (rawProgress && typeof rawProgress === 'object') {
    Object.entries(rawProgress).forEach(([levelId, levelProgress]) => {
      const numericId = Number(levelId)
      if (!Number.isInteger(numericId) || !levelProgress || typeof levelProgress !== 'object') return
      const entry = levelProgress as Partial<LevelProgress>
      progress[numericId] = {
        completed: entry.completed === true,
        bestScore: normalizeNumber(entry.bestScore),
        triviaCorrect: entry.triviaCorrect === true,
        attempts: normalizeNumber(entry.attempts),
        ...isRival(entry.rival) && { rival: entry.rival },
      }
    })
  }

  const saved = Array.isArray(raw.facts) ? raw.facts.filter(isQuestion) : []
  // There used to be one question for each level, so whoever cleared a level back then has answered it
  const cleared = Object.keys(progress).filter(id => progress[Number(id)].triviaCorrect && !saved.some(fact => fact.startsWith(`${id}-`)))
    .flatMap(id => getQuestions(Number(id))[0]?.id ?? [])
  const ducks = Array.isArray(raw.ducks) ? raw.ducks.filter(id => HAS_DUCK.has(id)) : []
  const met = Array.isArray(raw.met) ? raw.met.filter(id => CAST.some(member => member.id === id)) : []
  const hasCounted = Array.isArray(raw.met) && !raw.met.some(id => OLD_HYDRANTS.includes(id))
  const bumps: GameState['bumps'] = Object.fromEntries(Object.entries(raw.bumps ?? {}).filter(([kind]) => isRival(kind))
    .map(([kind, tally]) => [kind, { theirs: normalizeNumber(tally?.theirs), willies: normalizeNumber(tally?.willies) }]))
  const taps = normalizeNumber(raw.taps)

  return {
    progress,
    totalJumps: normalizeNumber(raw.totalJumps),
    totalDeaths: normalizeNumber(raw.totalDeaths),
    // The latest one goes last
    facts: [...new Set([...saved, ...cleared])],
    ducks: [...new Set(ducks)],
    met: [...new Set([...met, ...metSoFar({ progress, ducks, bumps, taps }, hasCounted)])],
    bumps,
    taps,
  }
}

function parseState(saved: string | null): GameState {
  try {
    return saved ? normalizeState(JSON.parse(saved)) : EMPTY_STATE
  } catch {
    return EMPTY_STATE
  }
}

// Every screen, and every tab, goes by what is saved. It is only read again once that has changed.
let latest: { saved: string | null; state: GameState } = { saved: null, state: EMPTY_STATE }

function currentState(): GameState {
  const saved = load(STORAGE_KEY)
  if (saved !== latest.saved) latest = { saved, state: parseState(saved) }
  return latest.state
}

const listeners = new Set<() => void>()

function onChange(listener: () => void) {
  listeners.add(listener)
  // Another tab has saved something
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function update(change: (state: GameState) => GameState) {
  save(STORAGE_KEY, JSON.stringify(change(currentState())))
  listeners.forEach(listener => listener())
}

const NEVER_PLAYED: LevelProgress = { completed: false, bestScore: 0, triviaCorrect: false, attempts: 0 }

const withLevel = (state: GameState, levelId: number, score: number, changes: (before: LevelProgress) => Partial<LevelProgress>): GameState => {
  const before = state.progress[levelId] ?? NEVER_PLAYED
  const after = { ...before, bestScore: Math.max(score, before.bestScore), ...changes(before) }
  return { ...state, progress: { ...state.progress, [levelId]: after } }
}

/** Counts a run that is over, but didn't clear its level. */
export function recordLevelAttempt(levelId: number, score: number, jumps = 0) {
  update(state => ({
    ...withLevel(state, levelId, score, before => ({ attempts: before.attempts + 1 })),
    totalJumps: state.totalJumps + jumps,
  }))
}

/** Keeps the score of a run that is still going, in case the player never comes back to it. */
export function keepScore(levelId: number, score: number) {
  if (score > (currentState().progress[levelId]?.bestScore ?? 0)) update(state => withLevel(state, levelId, score, () => ({})))
}

const withBump = ({ bumps }: GameState, kind: string, side: keyof Tally): GameState['bumps'] => {
  const tally = bumps[kind] ?? NO_BUMPS
  return { ...bumps, [kind]: { ...tally, [side]: tally[side] + 1 } }
}

/** Counts a run that reached its target. Only the right answer clears the level, and gets the better of whoever was in the way. */
export function completeLevel(levelId: number, score: number, triviaCorrect: boolean, jumps = 0, questionId?: string) {
  update(state => {
    const rival = triviaCorrect ? rivalAt(levelId) : undefined
    return {
      ...withLevel(state, levelId, score, before => ({
        completed: triviaCorrect || before.completed,
        triviaCorrect: triviaCorrect || before.triviaCorrect,
        attempts: before.attempts + 1,
        ...rival && { rival: undefined },
      })),
      totalJumps: state.totalJumps + jumps,
      facts: triviaCorrect && questionId && !state.facts.includes(questionId) ? [...state.facts, questionId] : state.facts,
      bumps: rival ? withBump(state, rival, 'willies') : state.bumps,
    }
  })
}

/** Whoever had the last laugh in a level that Willie has still to get the better of. */
export const rivalAt = (levelId: number) => currentState().progress[levelId]?.rival

export const isDuckFound = (levelId: number) => currentState().ducks.includes(levelId)

/** How many rubber ducks are following Willie around. */
export const countDucks = () => currentState().ducks.length

/** Keeps the rubber duck of a level, whatever becomes of the rest of the run. */
export function catchDuck(levelId: number) {
  if (!isDuckFound(levelId)) update(state => ({ ...state, ducks: [...state.ducks, levelId] }))
}

/** Adds whoever these sprites are to the cast, the first time that the player sees them. */
export function meet(sprites: readonly string[]) {
  if (newFaces(sprites, currentState().met).length > 0) update(state => ({ ...state, met: [...state.met, ...newFaces(sprites, state.met)] }))
}

export const countTaps = () => currentState().taps

/** Counts leaky taps that have been shut off. */
export function fixTaps(count: number) {
  update(state => ({ ...state, taps: state.taps + count }))
}

/** Counts a bump, and remembers what Willie ran into. */
export function addDeath(levelId: number, kind?: string) {
  update(state => ({
    ...isRival(kind) ? { ...withLevel(state, levelId, 0, () => ({ rival: kind })), bumps: withBump(state, kind!, 'theirs') } : state,
    totalDeaths: state.totalDeaths + 1,
  }))
}

export function eraseProgress() {
  update(() => EMPTY_STATE)
}

/** What the player has done so far, kept up to date. */
export function useGameProgress() {
  const state = useSyncExternalStore(onChange, currentState)

  const isLevelUnlocked = useCallback((levelId: number): boolean => {
    const level = getLevelById(levelId)
    return level !== undefined && isUnlocked(level, state.progress)
  }, [state])
  const getProgress = useCallback((levelId: number): LevelProgress | undefined => state.progress[levelId], [state])

  return { state, isLevelUnlocked, getProgress, recordLevelAttempt, keepScore, completeLevel, catchDuck, meet, fixTaps, addDeath, eraseProgress }
}
