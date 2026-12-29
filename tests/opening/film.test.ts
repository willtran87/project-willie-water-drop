import { beforeAll, describe, expect, it } from 'vitest'
import { SPRITES } from '../../src/art/sprites'
import { castFor, film, SECOND_HALF, SHADOWS, SHOTS } from '../../src/opening/shots'
import { BEAT, CAPTIONS, captionAt, CUES } from '../../src/opening/script'
import { Stage, type Wardrobe } from '../../src/opening/stage'

const { first, later } = castFor(880)
const CAST = new Map([...first, ...later])

/** Draws nothing, but is as strict about its orders as a real canvas. */
function strictBrush() {
  const settings: Record<string, unknown> = { globalAlpha: 1 }
  let saved = 0
  const gradient = { addColorStop: (at: number) => { if (!(at >= 0 && at <= 1)) throw new Error(`a colour at ${at}`) } }
  const orders: Record<string, (...given: unknown[]) => unknown> = {
    save: () => { saved++ },
    restore: () => { if (--saved < 0) throw new Error('restored too often') },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => ({}),
    drawImage: (picture, left) => { if (!picture || (left as number) < 0 || (left as number) >= (picture as { width?: number }).width!) throw new Error('nothing to draw') },
    arc: (_x, _y, r) => { if ((r as number) < 0) throw new Error('a circle smaller than nothing') },
    ellipse: (_x, _y, across, down) => { if ((across as number) < 0 || (down as number) < 0) throw new Error('an ellipse smaller than nothing') },
  }
  const brush = new Proxy(settings, {
    get: (_, name: string) => name in settings ? settings[name] : (...given: unknown[]) => {
      if (given.some(value => typeof value === 'number' && !Number.isFinite(value))) throw new Error(`${name}(${given.join(', ')})`)
      return orders[name]?.(...given)
    },
  })
  return { brush: brush as unknown as CanvasRenderingContext2D, isTidy: () => saved === 0 }
}

/** Has everybody in a cast, and nobody else. */
const wardrobeOf = (cast: Map<string, number>) => ({
  get(name: string) {
    if (!cast.has(name)) throw new Error(`${name} is not in the cast`)
    return { sheet: { width: 100 * SPRITES[name].frames, height: 100 }, width: 100, height: 100, density: 1 }
  },
  shade(name: string, color: string) {
    if (!SHADOWS.some(shadow => shadow[0] === name && shadow[1] === color)) throw new Error(`the shadow of ${name} is not ready`)
    return {}
  },
}) as unknown as Wardrobe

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
    const stage = new Stage(strictBrush().brush, wardrobeOf(new Map(first)))
    stage.resize(1600, 900)
    for (let t = 0; t < SECOND_HALF; t += 0.05) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
  })

  describe.each([['a wide screen', 1600, 900, false], ['an upright phone', 390, 844, false], ['less movement', 1600, 900, true]])('on %s', (_screen, width, height, isSteady) => {
    let stage: Stage
    let isTidy: () => boolean
    beforeAll(() => {
      const strict = strictBrush()
      isTidy = strict.isTidy
      stage = new Stage(strict.brush, wardrobeOf(CAST), isSteady)
      stage.resize(width, height)
    })

    it('can be shown at any moment', () => {
      for (let t = 0; t < CUES.end + 1; t += 0.0837) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
      expect(isTidy()).toBe(true)
    })
  })
})
