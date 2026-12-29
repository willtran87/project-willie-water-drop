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
  /** How far beyond the right edge obstacles start out. */
  spawnRange: [number, number]
  backgroundColor: string
  canDoubleJump: boolean
  jumpVelocity: number
  playerType: 'willie' | 'jet-willie'
  canvasSize: [number, number]
  waterTower: string
  isBonus: boolean
}

export interface TriviaQuestion {
  question: string
  options: string[]
  correctIndex: number
  timeLimit: number
  /** Explains the answer, whichever one was picked. */
  fact: string
}

export interface LevelProgress {
  completed: boolean
  bestScore: number
  triviaCorrect: boolean
  attempts: number
}

export interface GameState {
  progress: Record<number, LevelProgress>
  totalJumps: number
  totalDeaths: number
}
