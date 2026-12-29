import { describe, expect, it } from 'vitest'
import { HYDRANTS, SMUG, SULKING } from '../../src/art/obstacles'
import { SPRITES } from '../../src/art/sprites'
import { RIVALS, scoreline } from '../../src/data/hydrants'
import { levels } from '../../src/data/levels'

describe('everybody in the way', () => {
  it('has a name of their own, and a face for either side of a grudge', () => {
    const kinds = [...new Set(levels.flatMap(level => level.obstacleTypes))].sort()
    expect(Object.keys(RIVALS).sort()).toEqual(kinds)
    expect(new Set(Object.values(RIVALS).map(({ name }) => name)).size).toBe(kinds.length)
    expect([Object.keys(SMUG).sort(), Object.keys(SULKING).sort()]).toEqual([kinds, kinds])
    expect(kinds.filter(kind => !(`grudge-${kind}` in SPRITES) || !(`sulking-${kind}` in SPRITES))).toEqual([])
    // They are counted from the drawing, so a name for several of them has to be right about it
    for (const kind of Object.keys(HYDRANTS)) expect(Boolean(RIVALS[kind].isSeveral)).toBe(HYDRANTS[kind](0).width > 50)
  })

  it('keeps score', () => {
    expect(scoreline(RIVALS['obsticle-4'], { theirs: 7, willies: 0 })).toBe('Gus 7, Willie 0')
  })
})
