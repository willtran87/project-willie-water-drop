import { describe, it, expect } from 'vitest'
import { hasDarkSky } from '../../src/art/weather'
import { getCheckpoint, getCheckpoints, getContinueLevel, getLevelById, getNextLevel, getSpeed, isComplete, levels } from '../../src/data/levels'

const cleared = (...ids: number[]) => Object.fromEntries(ids.map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
const goals = levels.filter(level => !level.isBonus).map(level => level.id)

describe('levels', () => {
  it('has 30 levels', () => {
    expect(levels).toHaveLength(30)
  })

  it('has 6 levels per day for 5 days', () => {
    for (let day = 1; day <= 5; day++) {
      const dayLevels = levels.filter(l => l.day === day)
      expect(dayLevels).toHaveLength(6)
    }
  })

  it.each([[11, 12], [14, 15], [15, 21], [45, 51], [56, undefined]])('leads from level %i to %s', (from, to) => {
    expect(getNextLevel(getLevelById(from)!)?.id).toBe(to)
  })

  it('carries on from the latest day the player has reached', () => {
    const tried = { completed: false, triviaCorrect: false, bestScore: 90, attempts: 1 }
    expect(getContinueLevel({}).id).toBe(11)
    expect(getContinueLevel(cleared(11, 12)).id).toBe(13)
    expect(getContinueLevel({ ...cleared(11), 31: tried }).id).toBe(31)
    expect(getContinueLevel(cleared(21, 22, 23, 24, 25)).id).toBe(31)
  })

  it('goes back for skipped levels after the last day, then on to the bonus runs', () => {
    const lastDay = cleared(11, 51, 52, 53, 54, 55)
    expect(getContinueLevel(lastDay).id).toBe(12)
    expect(getNextLevel(getLevelById(55)!, lastDay)?.id).toBe(12)

    const everything = cleared(...goals)
    const ran = (bestScore: number) => ({ completed: true, triviaCorrect: true, bestScore, attempts: 1 })
    expect(getContinueLevel(everything).id).toBe(16)
    expect(getContinueLevel({ ...everything, 16: ran(700), 26: ran(650), 36: ran(300), 46: ran(900), 56: ran(500) }).id).toBe(36)
  })

  it('knows when a day and the whole game are complete', () => {
    expect(isComplete(cleared(11, 12, 13, 14), 1)).toBe(false)
    expect(isComplete(cleared(11, 12, 13, 14, 15), 1)).toBe(true)
    expect(isComplete(cleared(11, 12, 13, 14, 15), 2)).toBe(false)
    expect(isComplete(cleared(...goals.slice(1)))).toBe(false)
    expect(isComplete(cleared(...goals))).toBe(true)
  })

  it('has targets of 100 to 500 on every day', () => {
    for (const day of [1, 2, 3, 4, 5]) {
      expect(levels.filter(level => level.day === day).map(level => level.objective)).toEqual([100, 200, 300, 400, 500, null])
    }
  })

  it('has a checkpoint every 100 points before the target', () => {
    const [first, last, bonus] = [11, 15, 16].map(id => getLevelById(id)!)
    expect(getCheckpoints(first)).toEqual([])
    expect(getCheckpoints(last)).toEqual([100, 200, 300, 400])
    expect(getCheckpoints(bonus)).toEqual([])
    expect([0, 99, 100, 250, 499, 500].map(score => getCheckpoint(last, score))).toEqual([0, 0, 100, 200, 400, 400])
    expect(getCheckpoint(first, 100)).toBe(0)
    expect(getCheckpoint(bonus, 1700)).toBe(0)
  })

  it('speeds up as the score rises, but never past what a jump can clear', () => {
    for (const level of levels) {
      expect(getSpeed(level, 0)).toBe(level.startSpeed)
      expect(getSpeed(level, 400)).toBeGreaterThan(level.startSpeed)
      expect(getSpeed(level, 1e6)).toBeLessThanOrEqual(28)
    }
  })

  it('gives each level of a day its own weather, obstacles and pace', () => {
    for (const day of [1, 2, 3, 4, 5]) {
      const runs = levels.filter(level => level.day === day && !level.isBonus)
      expect(runs.map(({ weather }) => weather)).toEqual(['clear', 'puddles', 'breezy', 'cloudy', 'rain'])
      for (let i = 1; i < runs.length; i++) {
        expect(runs[i].startSpeed).toBeGreaterThan(runs[i - 1].startSpeed)
        const mix = ({ obstacleTypes, pairs }: typeof runs[0]) => JSON.stringify(day === 4 ? pairs : obstacleTypes)
        expect(mix(runs[i])).not.toBe(mix(runs[i - 1]))
      }
    }
  })

  it('writes on every sky in whichever colour can be read', () => {
    expect([1, 2, 3, 4, 5].map(day => hasDarkSky(day))).toEqual([false, false, false, true, true])
    expect([1, 2, 3, 4, 5].map(day => hasDarkSky(day, 'cloudy'))).toEqual([false, true, false, true, true])
    expect([1, 2, 3, 4, 5].every(day => hasDarkSky(day, 'rain'))).toBe(true)
  })

  it('has unique IDs', () => {
    const ids = levels.map(l => l.id)
    expect(new Set(ids).size).toBe(30)
  })

  it('marks level 6 of each day as bonus', () => {
    const bonusLevels = levels.filter(l => l.isBonus)
    expect(bonusLevels).toHaveLength(5)
    bonusLevels.forEach(l => {
      expect(l.levelInDay).toBe(6)
      expect(l.objective).toBeNull()
    })
  })

  it('has increasing objectives within each day (non-bonus)', () => {
    for (let day = 1; day <= 5; day++) {
      const dayLevels = levels
        .filter(l => l.day === day && !l.isBonus)
        .sort((a, b) => a.levelInDay - b.levelInDay)
      for (let i = 1; i < dayLevels.length; i++) {
        expect(dayLevels[i].objective!).toBeGreaterThan(dayLevels[i - 1].objective!)
      }
    }
  })
})
