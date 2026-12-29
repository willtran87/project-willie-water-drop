import { describe, expect, it } from 'vitest'
import { SPRITES } from '../../src/art/sprites'
import { CAST, metSoFar, newFaces, pictureOf, regularsOf } from '../../src/data/cast'
import { RIVALS } from '../../src/data/hydrants'
import { levels } from '../../src/data/levels'
import { trafficSprites } from '../../src/game/textures'

describe('the cast', () => {
  it('has a name, a picture and something short to say about water for everybody', () => {
    for (const key of ['id', 'name', 'fact'] as const) expect(new Set(CAST.map(member => member[key])).size).toBe(CAST.length)
    for (const { fact, picture, helped = picture } of CAST) {
      expect(fact).toMatch(/\.$/)
      expect(fact.length).toBeLessThanOrEqual(130)
      for (const { sprite, face, frame = 0 } of [picture, helped]) {
        expect(SPRITES[sprite].frames).toBeGreaterThan(frame)
        if (face) expect(SPRITES[face]).toBeDefined()
      }
    }
  })

  it('knows everybody who is in the way, on the road, there from the start, or waiting at the end', () => {
    for (const level of levels) {
      for (const name of [...level.obstacleTypes, ...trafficSprites(level), ...regularsOf(level), ...level.boss ? [level.boss] : []]) {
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
    const bosses = levels.flatMap(({ boss }) => boss ?? [])
    const visitors = ['bird', 'goose', 'periscope', 'runaway-duck', 'snowplow', 'leaky-tap']
    expect(newFaces([...regulars, ...bosses, ...visitors], [])).toHaveLength(CAST.length)
  })

  it('has met the boss of every level that has been cleared, and shows how he is now', () => {
    const played = (triviaCorrect: boolean) => ({ completed: true, triviaCorrect, bestScore: 500, attempts: 1 })
    // Reaching the target isn't enough to be sure without the question, though it does take helping him
    const progress = { 15: played(true), 25: played(false) }
    for (const hasCounted of [true, false]) {
      const met = metSoFar({ progress, ducks: [], bumps: {}, taps: 0 }, hasCounted)
      expect(met).toContain('drippy')
      expect(met).not.toContain('murk')
    }
    const spriteOf = (id: string) => pictureOf(CAST.find(member => member.id === id)!, progress).sprite
    expect(spriteOf('drippy')).toBe('portrait-drippy-fixed')
    expect(spriteOf('murk')).toBe('portrait-murk-fixed')
    expect(spriteOf('al')).toBe('portrait-al')
    expect(spriteOf('gus')).toBe('obsticle-4')
    expect(CAST.filter(({ helped }) => helped).map(({ id }) => id)).toEqual(levels.flatMap(({ boss }) => boss ?? []))
  })

  it('has met nobody before the first level', () => {
    const nothing = { progress: {}, ducks: [], bumps: {}, taps: 0 }
    expect(metSoFar(nothing, false)).toEqual([])
    // Levels that no longer exist don't count
    expect(metSoFar({ ...nothing, progress: { 99: { completed: true, triviaCorrect: true, bestScore: 1, attempts: 1 } } }, false)).toEqual([])
  })
})
