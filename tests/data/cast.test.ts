import { describe, expect, it } from 'vitest'
import { SPRITES } from '../../src/art/sprites'
import { CAST, metSoFar, newFaces, regularsOf } from '../../src/data/cast'
import { RIVALS } from '../../src/data/hydrants'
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

  it('calls whatever Willie runs into by the name on the card after a bump', () => {
    for (const [sprite, { name }] of Object.entries(RIVALS)) {
      expect(CAST.filter(({ sprites }) => sprites.includes(sprite)).map(member => member.name)).toEqual([name])
    }
  })

  it('can be met in full', () => {
    const regulars = levels.flatMap(level => [...regularsOf(level), ...level.obstacleTypes, ...trafficSprites(level)])
    const visitors = ['bird', 'goose', 'periscope', 'runaway-duck', 'snowplow', 'leaky-tap']
    expect(newFaces([...regulars, ...visitors], [])).toHaveLength(CAST.length)
  })

  it('has met nobody before the first level', () => {
    const nothing = { progress: {}, ducks: [], bumps: {}, taps: 0 }
    expect(metSoFar(nothing, false)).toEqual([])
    // Levels that no longer exist don't count
    expect(metSoFar({ ...nothing, progress: { 99: { completed: true, triviaCorrect: true, bestScore: 1, attempts: 1 } } }, false)).toEqual([])
  })
})
