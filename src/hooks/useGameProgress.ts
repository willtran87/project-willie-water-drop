import { useState, useCallback } from 'react'
import type { GameState, LevelProgress } from '../types'
import { levels } from '../data/levels'
import { getQuestions } from '../data/trivia'

const STORAGE_KEY = 'willie-water-drop'
const EMPTY_STATE: GameState = { progress: {}, totalJumps: 0, totalDeaths: 0, facts: [] }

function normalizeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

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
      }
    })
  }

  // There used to be one question for each level, so whoever has cleared a level has answered it
  const cleared = Object.keys(progress).filter(id => progress[Number(id)].triviaCorrect).flatMap(id => getQuestions(Number(id))[0]?.id ?? [])
  const saved = Array.isArray(raw.facts) ? raw.facts.filter(id => typeof id === 'string') : []

  return {
    progress,
    totalJumps: normalizeNumber(raw.totalJumps),
    totalDeaths: normalizeNumber(raw.totalDeaths),
    facts: [...new Set([...cleared, ...saved])],
  }
}

function loadState(): GameState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return normalizeState(JSON.parse(stored))
    }
  } catch {
    return EMPTY_STATE
  }
  return EMPTY_STATE
}

function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage access or quota errors (e.g. private browsing or sandboxed iframes)
  }
}

function withLevelAttempt(state: GameState, levelId: number, score: number, jumps = 0): GameState {
  const existing = state.progress[levelId]
  const newProgress: LevelProgress = {
    completed: existing?.completed === true,
    bestScore: Math.max(score, existing?.bestScore ?? 0),
    triviaCorrect: existing?.triviaCorrect === true,
    attempts: (existing?.attempts ?? 0) + 1,
  }

  return {
    ...state,
    totalJumps: state.totalJumps + jumps,
    progress: { ...state.progress, [levelId]: newProgress },
  }
}

export function saveLevelAttemptSnapshot(levelId: number, score: number, jumps = 0): void {
  const state = loadState()
  const newState = withLevelAttempt(state, levelId, score, jumps)
  saveState(newState)
}

export function useGameProgress() {
  const [state, setState] = useState<GameState>(loadState)

  const isLevelUnlocked = useCallback((levelId: number): boolean => {
    const level = levels.find(l => l.id === levelId)
    if (!level) return false
    if (level.levelInDay === 1) return true
    if (level.isBonus) return true
    const prevLevel = levels.find(
      l => l.day === level.day && l.levelInDay === level.levelInDay - 1
    )
    if (!prevLevel) return false
    const prevProgress = state.progress[prevLevel.id]
    return prevProgress?.completed === true && prevProgress?.triviaCorrect === true
  }, [state])

  const recordLevelAttempt = useCallback((levelId: number, score: number, jumps = 0) => {
    setState(prev => {
      const newState = withLevelAttempt(prev, levelId, score, jumps)
      saveState(newState)
      return newState
    })
  }, [])

  const completeLevel = useCallback((levelId: number, score: number, triviaCorrect: boolean, jumps = 0, questionId?: string) => {
    setState(prev => {
      const existing = prev.progress[levelId]
      const newProgress: LevelProgress = {
        completed: triviaCorrect || existing?.completed === true,
        bestScore: Math.max(score, existing?.bestScore ?? 0),
        triviaCorrect: triviaCorrect || existing?.triviaCorrect === true,
        attempts: (existing?.attempts ?? 0) + 1,
      }
      const newState: GameState = {
        ...prev,
        totalJumps: prev.totalJumps + jumps,
        progress: { ...prev.progress, [levelId]: newProgress },
        facts: triviaCorrect && questionId && !prev.facts.includes(questionId) ? [...prev.facts, questionId] : prev.facts,
      }
      saveState(newState)
      return newState
    })
  }, [])

  const getProgress = useCallback((levelId: number): LevelProgress | undefined => {
    return state.progress[levelId]
  }, [state])

  const addJumps = useCallback((count: number) => {
    setState(prev => {
      const newState = { ...prev, totalJumps: prev.totalJumps + count }
      saveState(newState)
      return newState
    })
  }, [])

  const addDeath = useCallback(() => {
    setState(prev => {
      const newState = { ...prev, totalDeaths: prev.totalDeaths + 1 }
      saveState(newState)
      return newState
    })
  }, [])

  const eraseProgress = useCallback(() => {
    saveState(EMPTY_STATE)
    setState(EMPTY_STATE)
  }, [])

  return { isLevelUnlocked, eraseProgress, recordLevelAttempt, completeLevel, getProgress, addJumps, addDeath, state }
}
