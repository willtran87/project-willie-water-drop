/** What the sky is doing during a level. `puddles` is fine weather after a shower. */
export type Weather = 'clear' | 'puddles' | 'breezy' | 'cloudy' | 'rain'

/** What Willie is when he isn't liquid. */
export type State = 'ice' | 'steam'

/** Who is waiting at the end of a stop. */
export type Boss = 'drippy' | 'murk' | 'al' | 'flusher' | 'greasy'

export interface LevelConfig {
  id: number
  day: number
  levelInDay: number
  objective: number | null
  startSpeed: number
  speedIncrement: number
  topSpeed: number
  spawnRateMultiplier: number
  obstacleTypes: string[]
  obstaclePattern: 'random' | 'grouped'
  /** Which arrangements of two meters appear, when they come in pairs. */
  pairs: readonly PairPattern[]
  /** How far beyond the right edge obstacles start out. */
  spawnRange: [number, number]
  backgroundColor: string
  canDoubleJump: boolean
  jumpVelocity: number
  playerType: 'willie' | 'jet-willie'
  canvasSize: [number, number]
  waterTower: string
  isBonus: boolean
  /** Set on the bonus runs that Willie spends frozen or boiled. */
  state?: State
  /** Set on the levels that end with a boss. */
  boss?: Boss
  weather: Weather
}

/** Two water meters: a high one first, a low one first, or both in the middle. */
export type PairPattern = 'high-first' | 'low-first' | 'level'

export interface TriviaQuestion {
  /** Level and place in its list, such as `11-1`. Saved with the player's progress, so it must not change. */
  id: string
  question: string
  options: string[]
  correctIndex: number
  /** Explains the answer, whichever one was picked. */
  fact: string
  /** Asked before the others, while the boss is still in view. */
  isAboutBoss?: true
}

export interface LevelProgress {
  completed: boolean
  bestScore: number
  triviaCorrect: boolean
  attempts: number
  /** The obstacle that Willie ran into there last, until he clears the level. */
  rival?: string
}

/** How often an obstacle has stopped Willie, and how often he has cleared the level where it did. */
export interface Tally {
  theirs: number
  willies: number
}

export interface GameState {
  progress: Record<number, LevelProgress>
  totalJumps: number
  totalDeaths: number
  /** The ids of the questions answered correctly. */
  facts: string[]
  /** The levels whose runaway rubber duck has been caught. */
  ducks: number[]
  /** The characters who have turned up in a level, by their ids in the cast. */
  met: string[]
  /** The score between Willie and each kind of obstacle that he has run into. */
  bumps: Record<string, Tally>
  /** How many leaky taps he has shut off. */
  taps: number
}
