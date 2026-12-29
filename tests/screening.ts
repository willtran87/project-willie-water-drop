import { SPRITES } from '../src/art/sprites'
import type { Wardrobe } from '../src/opening/stage'

// For showing a film to nobody.

/** Draws nothing, but is as strict about its orders as a real canvas. */
export function strictBrush() {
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
export const wardrobeOf = (cast: Map<string, number>, shadows: readonly (readonly [name: string, color: string])[]) => ({
  get(name: string) {
    if (!cast.has(name)) throw new Error(`${name} is not in the cast`)
    return { sheet: { width: 100 * SPRITES[name].frames, height: 100 }, width: 100, height: 100, density: 1 }
  },
  shade(name: string, color: string) {
    if (!shadows.some(shadow => shadow[0] === name && shadow[1] === color)) throw new Error(`the shadow of ${name} is not ready`)
    return {}
  },
}) as unknown as Wardrobe
