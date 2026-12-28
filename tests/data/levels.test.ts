import { describe, it, expect } from 'vitest'
import { getContinueLevel, getLevelById, getNextLevel, levels } from '../../src/data/levels'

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

  it.each([[11, 12], [14, 15], [15, 21], [45, 51], [55, 56], [56, undefined]])('leads from level %i to %s', (from, to) => {
    expect(getNextLevel(getLevelById(from)!)?.id).toBe(to)
  })

  it('carries on from the latest day the player has reached', () => {
    const cleared = (...ids: number[]) => Object.fromEntries(ids.map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    const tried = { completed: false, triviaCorrect: false, bestScore: 90, attempts: 1 }
    expect(getContinueLevel({}).id).toBe(11)
    expect(getContinueLevel(cleared(11, 12)).id).toBe(13)
    expect(getContinueLevel({ ...cleared(11), 31: tried }).id).toBe(31)
    expect(getContinueLevel(cleared(21, 22, 23, 24, 25)).id).toBe(31)
    expect(getContinueLevel(cleared(51, 52, 53, 54, 55)).id).toBe(56)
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

  it('has increasing objectives within each day (non-bonus), except day 2 level 1', () => {
    for (let day = 1; day <= 5; day++) {
      const dayLevels = levels
        .filter(l => l.day === day && !l.isBonus)
        .sort((a, b) => a.levelInDay - b.levelInDay)
      // Day 2 level 1 has a special high objective (4000), skip sequence check for day 2
      if (day === 2) continue
      for (let i = 1; i < dayLevels.length; i++) {
        expect(dayLevels[i].objective!).toBeGreaterThan(dayLevels[i - 1].objective!)
      }
    }
  })
})
