import { describe, expect, it } from 'vitest'
import { SPRITES } from '../../src/art/sprites'
import { CAST, metSoFar, newFaces, regularsOf } from '../../src/data/cast'
import { levels } from '../../src/data/levels'
import { trafficSprites } from '../../src/game/textures'

describe('the cast', () => {
  it('has a name, a picture and something short to say about water for everybody', () => {
    for (const key of ['id', 'name', 'fact'] as const) expect(new Set(CAST.map(member => member[key])).size).toBe(CAST.length)
    for (const { fact, picture: { sprite, face, frame = 0 } } of CAST) {
      expect(fact).toMatch(/\.$/)
      expect(fact.length).toBeLessThanOrEqual(130)
      expect(SPRITES[sprite].frames).toBeGreaterThan(frame)
      if (face) expect(SPRITES[face]).toBeDefined()
    }
  })

  it('knows everybody who is in the way, on the road, or there from the start', () => {
    for (const level of levels) {
      for (const name of [...level.obstacleTypes, ...trafficSprites(level), ...regularsOf(level)]) {
        expect(newFaces([name], []), name).not.toHaveLength(0)
      }
    }
  })

  it('can be met in full', () => {
    const regulars = levels.flatMap(level => [...regularsOf(level), ...level.obstacleTypes, ...trafficSprites(level)])
    const visitors = ['bird', 'goose', 'periscope', 'runaway-duck', 'snowplow']
    expect(newFaces([...regulars, ...visitors], [])).toHaveLength(CAST.length)
  })

  it('has met nobody before the first level', () => {
    expect(metSoFar({}, [])).toEqual([])
    // Levels that no longer exist don't count
    expect(metSoFar({ 99: { completed: true, triviaCorrect: true, bestScore: 1, attempts: 1 } }, [])).toEqual([])
  })
})
