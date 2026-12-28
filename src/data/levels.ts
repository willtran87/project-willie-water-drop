import type { GameState, LevelConfig } from '../types'

// Day-specific defaults
const DAY_DEFAULTS: Record<number, Partial<LevelConfig>> = {
  1: { speedIncrement: 0.01, spawnRateMultiplier: 0.08, backgroundColor: '#8CC1D6', canDoubleJump: false, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-2', obstaclePattern: 'random' },
  2: { speedIncrement: 0.01, spawnRateMultiplier: 0.08, backgroundColor: '#4D9CC8', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-1', obstaclePattern: 'random' },
  3: { speedIncrement: 0.01, spawnRateMultiplier: 0.08, backgroundColor: '#7EAFB5', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-2', obstaclePattern: 'random' },
  4: { speedIncrement: 0.008, spawnRateMultiplier: 0.015, backgroundColor: '#5D5F95', canDoubleJump: true, jumpVelocity: -1600, playerType: 'willie', canvasSize: [1000, 340], waterTower: 'water-tower-1', obstaclePattern: 'grouped' },
  5: { speedIncrement: 0.005, spawnRateMultiplier: 0.02, backgroundColor: '#1E2B4F', canDoubleJump: false, jumpVelocity: -800, playerType: 'jet-willie', canvasSize: [1200, 420], waterTower: 'water-tower-2', obstaclePattern: 'random' },
}

const OBSTACLE_TYPES = ['obsticle-1', 'obsticle-2', 'obsticle-3', 'obsticle-4', 'obsticle-5', 'obsticle-6', 'water-meter']
const DAY5_OBSTACLE_TYPES = ['obsticle-4']

// All days use the same spawn range as the original (Phaser.Math.Between(600, 900))
const SPAWN_RANGES: Record<number, [number, number]> = {
  1: [600, 900], 2: [600, 900], 3: [600, 900], 4: [600, 900], 5: [600, 900],
}

const OBJECTIVES = [400, 800, 1200, 1600, 2000]

export const LEVEL_NAMES: Record<number, string> = {
  1: 'Drip Start', 2: 'Puddle Jump', 3: 'Stream Run',
  4: 'Rapids', 5: 'Waterfall', 6: 'Free Flow',
}

function makeLevels(): LevelConfig[] {
  const result: LevelConfig[] = []
  for (let day = 1; day <= 5; day++) {
    const defaults = DAY_DEFAULTS[day]
    for (let lvl = 1; lvl <= 6; lvl++) {
      const isBonus = lvl === 6
      let objective: number | null = isBonus ? null : OBJECTIVES[lvl - 1]
      if (day === 2 && lvl === 1) objective = 400
      result.push({
        id: day * 10 + lvl,
        day,
        levelInDay: lvl,
        objective,
        startSpeed: 10,
        obstacleTypes: day === 5 ? DAY5_OBSTACLE_TYPES : OBSTACLE_TYPES,
        spawnRange: SPAWN_RANGES[day],
        isBonus,
        ...defaults,
      } as LevelConfig)
    }
  }
  return result
}

export const levels: LevelConfig[] = makeLevels()

export function getLevelById(id: number): LevelConfig | undefined {
  return levels.find(l => l.id === id)
}

/** Where to go after clearing a level: on to the next one, then the next day, and finally the last bonus run. */
export function getNextLevel({ id, day, levelInDay }: LevelConfig): LevelConfig | undefined {
  return getLevelById(levelInDay === 5 && day < 5 ? (day + 1) * 10 + 1 : id + 1)
}

/** Where the player left off: the first level still to clear on the latest day they have played. */
export function getContinueLevel(progress: GameState['progress']): LevelConfig {
  const isCleared = ({ id }: LevelConfig) => Boolean(progress[id]?.completed && progress[id]?.triviaCorrect)
  const latest = levels.filter(({ id }) => progress[id]).pop() ?? levels[0]
  const goals = levels.filter(level => !level.isBonus && level.day >= latest.day)
  return goals.find(level => !isCleared(level)) ?? levels[levels.length - 1]
}

export function getLevelsByDay(day: number): LevelConfig[] {
  return levels.filter(l => l.day === day).sort((a, b) => a.levelInDay - b.levelInDay)
}
