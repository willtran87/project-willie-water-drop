import type { Boss, GameState, LevelConfig, LevelProgress, PairPattern, State, Weather } from '../types'
import { DAY_INFO } from './days'

// Day-specific settings. Each day was tuned so that it can always be cleared with some room for error.
const DAY_DEFAULTS: Record<number, Partial<LevelConfig>> = {
  1: { speedIncrement: 0.01, spawnRateMultiplier: 0.08, backgroundColor: '#7FB8C0', canDoubleJump: false, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-2', obstaclePattern: 'random' },
  2: { speedIncrement: 0.01, spawnRateMultiplier: 0.08, backgroundColor: '#4D9FB8', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-1', obstaclePattern: 'random' },
  // Faster from the start, with obstacles closer together
  3: { startSpeed: 12, speedIncrement: 0.008, spawnRateMultiplier: 0.1, spawnRange: [600, 850], backgroundColor: '#8CB5A8', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-2', obstaclePattern: 'random' },
  // Slower, because every pair takes two moves
  4: { speedIncrement: 0.006, topSpeed: 22, spawnRateMultiplier: 0.045, backgroundColor: '#5C5086', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-1', obstaclePattern: 'grouped' },
  5: { speedIncrement: 0.007, spawnRateMultiplier: 0.08, backgroundColor: '#1B2745', canDoubleJump: false, jumpVelocity: -800, playerType: 'jet-willie', canvasSize: [1200, 420], waterTower: 'water-tower-2', obstaclePattern: 'random' },
}

const SMALL_HYDRANTS = ['obsticle-1', 'obsticle-2', 'obsticle-3']
const TALL_HYDRANTS = ['obsticle-4', 'obsticle-5', 'obsticle-6']
const METER = 'water-meter'
const ROOTS = 'root-ball'

interface Character {
  weather: Weather
  /** How much faster than the day's own pace the level sets off. It is no faster by the time it reaches its target. */
  headStart: number
  /** What gets in the way. Listing something twice makes it come up more often. */
  obstacles: string[]
  /** The same on Day 5, where everything stands in one lane or the other. */
  inLanes: string[]
  /** How the meters pair up on Day 4. */
  pairs: PairPattern[]
}

// The weather builds up through every day until it rains, then clears for the bonus run
const CHARACTERS: Record<number, Character> = {
  1: { weather: 'clear', headStart: 0, obstacles: ['obsticle-1', 'obsticle-2', 'obsticle-4', METER], inLanes: ['obsticle-4'], pairs: ['level'] },
  2: { weather: 'puddles', headStart: 0.25, obstacles: [...SMALL_HYDRANTS, ROOTS], inLanes: ['obsticle-1', 'obsticle-4', ROOTS], pairs: ['level', 'high-first'] },
  3: { weather: 'breezy', headStart: 0.5, obstacles: ['obsticle-2', 'obsticle-4', METER, METER], inLanes: ['obsticle-4', METER], pairs: ['high-first', 'low-first'] },
  4: { weather: 'cloudy', headStart: 1, obstacles: ['obsticle-3', 'obsticle-5', 'obsticle-6', ROOTS], inLanes: ['obsticle-4', 'obsticle-5', ROOTS], pairs: ['low-first', 'level'] },
  5: { weather: 'rain', headStart: 1.5, obstacles: [...SMALL_HYDRANTS, ...TALL_HYDRANTS, METER, ROOTS], inLanes: ['obsticle-1', 'obsticle-4', 'obsticle-5', METER, ROOTS], pairs: ['high-first', 'low-first', 'level'] },
  6: { weather: 'puddles', headStart: 0, obstacles: [...SMALL_HYDRANTS, ...TALL_HYDRANTS, METER, ROOTS], inLanes: ['obsticle-1', 'obsticle-4', 'obsticle-5', METER, ROOTS], pairs: ['high-first', 'low-first', 'level'] },
}

// Bonus runs are only for fun, so on some of them Willie goes through a change. Their stops have questions about it.
const BONUS_STATES: Record<number, State> = { 1: 'ice', 2: 'steam' }

// Whoever has been keeping a stop's valve shut is waiting at the end of its last level
const BOSSES: Record<number, Boss> = { 1: 'drippy', 2: 'murk', 3: 'al', 4: 'flusher', 5: 'greasy' }

const OBJECTIVES = [100, 200, 300, 400, 500]
const CHECKPOINT_EVERY = 100

export const LEVEL_NAMES: Record<number, string> = {
  1: 'Drip Start', 2: 'Puddle Jump', 3: 'Stream Run',
  4: 'Rapids', 5: 'Waterfall', 6: 'Free Flow',
}

function makeLevels(): LevelConfig[] {
  const result: LevelConfig[] = []
  for (let day = 1; day <= 5; day++) {
    for (let lvl = 1; lvl <= 6; lvl++) {
      const isBonus = lvl === 6
      const objective = isBonus ? null : OBJECTIVES[lvl - 1]
      const { weather, headStart, obstacles, inLanes, pairs } = CHARACTERS[lvl]
      const level = {
        id: day * 10 + lvl,
        day,
        levelInDay: lvl,
        objective,
        startSpeed: 10,
        // Any faster and a single jump can no longer clear everything in the way
        topSpeed: 28,
        obstacleTypes: day === 5 ? inLanes : day === 4 ? [METER] : obstacles,
        pairs,
        spawnRange: [600, 900],
        isBonus,
        state: isBonus ? BONUS_STATES[day] : undefined,
        boss: lvl === 5 ? BOSSES[day] : undefined,
        weather,
        ...DAY_DEFAULTS[day],
      } as LevelConfig
      if (objective) {
        const finish = getSpeed(level, objective)
        level.startSpeed += headStart
        level.speedIncrement = (finish - level.startSpeed) / objective
      }
      result.push(level)
    }
  }
  return result
}

export const levels: LevelConfig[] = makeLevels()

export function getLevelById(id: number): LevelConfig | undefined {
  return levels.find(l => l.id === id)
}

/** How fast the level goes by at a score, in units per 60 fps frame. */
export function getSpeed({ startSpeed, speedIncrement, topSpeed }: LevelConfig, score: number): number {
  return Math.min(topSpeed, startSpeed + score * speedIncrement)
}

/** The scores a run can carry on from after a bump. Bonus runs are a single attempt, so they have none. */
export function getCheckpoints({ objective }: LevelConfig): number[] {
  return objective ? OBJECTIVES.filter(score => score < objective) : []
}

/** The last checkpoint passed at a score, or 0. Reaching the target doesn't count as passing one. */
export function getCheckpoint({ objective }: LevelConfig, score: number): number {
  return objective ? Math.floor(Math.min(score, objective - 1) / CHECKPOINT_EVERY) * CHECKPOINT_EVERY : 0
}

/** The score at which the boss turns up, if there is one. The rest of the way to the target is for dealing with him. */
export const getBossScore = ({ boss, objective }: LevelConfig): number =>
  boss && objective ? objective - CHECKPOINT_EVERY : Infinity

export const isCleared = (progress?: LevelProgress) => Boolean(progress?.completed && progress?.triviaCorrect)

/** Whether only the question is left: the target has been reached, but the player went away without answering. */
export const isOnlyQuestionLeft = ({ objective }: LevelConfig, progress?: LevelProgress) =>
  Boolean(objective && progress && progress.bestScore >= objective && !isCleared(progress))

/** Whether the level's boss has been helped. That comes before the question. */
export const isBossHelped = (level: LevelConfig, progress?: LevelProgress) => isCleared(progress) || isOnlyQuestionLeft(level, progress)

type Progress = GameState['progress']

/** What has to be cleared before this level: the one before it, or the last one with a target on the day before. */
const getLevelBefore = ({ id, day, levelInDay }: LevelConfig) => getLevelById(levelInDay > 1 ? id - 1 : (day - 1) * 10 + 5)

/** Whether a level is open. Days used to be open from the start, so whatever was cleared back then stays open. */
export function isUnlocked(level: LevelConfig, progress: Progress): boolean {
  const before = getLevelBefore(level)
  return !before || isCleared(progress[before.id]) || isCleared(progress[level.id])
}

/** What to tell a player who can't open a level yet. */
export const howToUnlock = ({ day, levelInDay }: LevelConfig) =>
  `Clear ${levelInDay > 1 ? `level ${levelInDay - 1}` : DAY_INFO[day - 1]?.title} first`

/** Whether every level with a target has been cleared, on one day or on all of them. */
export function isComplete(progress: Progress, day?: number): boolean {
  return levels.every(level => level.isBonus || (day && level.day !== day) || isCleared(progress[level.id]))
}

/** Where to go after clearing a level: on to the next one, or the next day. If that is done already, whatever is still to clear. */
export function getNextLevel({ id, day, levelInDay }: LevelConfig, progress: Progress = {}): LevelConfig | undefined {
  if (levelInDay !== 5) return getLevelById(id + 1)
  return day < 5 && !isComplete(progress, day + 1) ? getLevelById((day + 1) * 10 + 1) : getContinueLevel(progress)
}

/**
 * Where the player left off: the first open level still to clear on the latest day they have played, then any they
 * skipped back when they could. Once everything is cleared, the bonus run with the lowest best score.
 */
export function getContinueLevel(progress: Progress): LevelConfig {
  const latest = levels.filter(({ id }) => progress[id]).pop() ?? levels[0]
  const waiting = levels.filter(level => !level.isBonus && !isCleared(progress[level.id]) && isUnlocked(level, progress))
  if (waiting.length > 0) return waiting.find(level => level.day >= latest.day) ?? waiting[0]
  const best = ({ id }: LevelConfig) => progress[id]?.bestScore ?? 0
  return levels.filter(level => level.isBonus).reduce((lowest, level) => best(level) < best(lowest) ? level : lowest)
}

export function getLevelsByDay(day: number): LevelConfig[] {
  return levels.filter(l => l.day === day).sort((a, b) => a.levelInDay - b.levelInDay)
}
