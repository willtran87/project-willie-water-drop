/** Seeded random numbers, so a given seed always draws the same thing. */
export function createRandom(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    between: (lo: number, hi: number) => lo + next() * (hi - lo),
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  }
}

function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const fade = (t: number) => t * t * (3 - 2 * t)
const wrap = (v: number, period: number) => ((v % period) + period) % period

/** Smooth noise from 0 to 1. With `periodX` it repeats, so it can tile. */
export function noise(x: number, y: number, seed = 0, periodX = 0): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const u = fade(x - x0)
  const v = fade(y - y0)
  const left = periodX ? wrap(x0, periodX) : x0
  const right = periodX ? wrap(x0 + 1, periodX) : x0 + 1
  const top = hash(left, y0, seed) * (1 - u) + hash(right, y0, seed) * u
  const bottom = hash(left, y0 + 1, seed) * (1 - u) + hash(right, y0 + 1, seed) * u
  return top * (1 - v) + bottom * v
}
