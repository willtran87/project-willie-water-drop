import { beforeAll, describe, expect, it, vi } from 'vitest'
import { TAP_PIPE } from '../../src/art/film'
import { SPRITES } from '../../src/art/sprites'
import { castFor, film, SECOND_HALF, SHADOWS, SHOTS } from '../../src/opening/shots'
import { BEAT, CAPTIONS, captionAt, CUES } from '../../src/opening/script'
import { Stage } from '../../src/opening/stage'
import { strictBrush, wardrobeOf } from '../screening'

const { first, later } = castFor(880)
const CAST = new Map([...first, ...later])

describe('the opening', () => {
  it('lasts about 90 seconds', () => {
    expect(CUES.end).toBeGreaterThan(85)
    expect(CUES.end).toBeLessThan(95)
  })

  it('only cuts on the beat', () => {
    for (const { from } of SHOTS) expect((from / BEAT) % 1).toBe(0)
    expect(SHOTS.map(({ from }) => from)).toEqual([...SHOTS.map(({ from }) => from)].sort((a, b) => a - b))
  })

  it('shows one caption at a time, for long enough to read it', () => {
    CAPTIONS.forEach(({ from, to, text }, i) => {
      expect(to).toBeLessThanOrEqual(CAPTIONS[i + 1]?.from ?? CUES.end)
      expect(to - from).toBeGreaterThan(text.length / 20)
    })
    expect(captionAt(0)).toBeUndefined()
    expect(captionAt(CAPTIONS[0].from)?.text).toBe('Listen.')
  })

  it('has only drawings the game knows in its cast', () => {
    expect([...CAST.keys()].filter(name => !(name in SPRITES))).toEqual([])
  })

  it('starts with only half of its cast', () => {
    const stage = new Stage(strictBrush().brush, wardrobeOf(new Map(first), SHADOWS))
    stage.resize(1600, 900)
    for (let t = 0; t < SECOND_HALF; t += 0.05) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
  })

  describe.each([['a wide screen', 1600, 900, false], ['an upright phone', 390, 844, false], ['less movement', 1600, 900, true]])('on %s', (_screen, width, height, isSteady) => {
    let stage: Stage
    let isTidy: () => boolean
    beforeAll(() => {
      const strict = strictBrush()
      isTidy = strict.isTidy
      stage = new Stage(strict.brush, wardrobeOf(CAST, SHADOWS), isSteady)
      stage.resize(width, height)
    })

    it('has a pipe behind the last tap for as far as the camera sees', () => {
      const put = vi.spyOn(stage, 'put')
      film(stage, 34)
      const [, x, , { scale = 1 } = {}] = put.mock.calls.findLast(([name]) => name.startsWith('tap'))!
      put.mockRestore()
      expect(x - (TAP_PIPE.width / 2) * scale).toBeLessThan(stage.left)
    })

    it('can be shown at any moment', () => {
      for (let t = 0; t < CUES.end + 1; t += 0.0837) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
      expect(isTidy()).toBe(true)
    })
  })
})
