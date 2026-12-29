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

/** Works something slow and smooth out every `step` units only, and fills in between, which is far quicker over a whole sky. */
export function coarsely(width: number, height: number, step: number, value: (x: number, y: number) => number) {
  const columns = Math.ceil(width / step) + 2
  const rows = Math.ceil(height / step) + 2
  const grid = Float32Array.from({ length: columns * rows }, (_, i) => value((i % columns) * step, Math.floor(i / columns) * step))
  return (x: number, y: number) => {
    const across = Math.min(Math.max(x / step, 0), columns - 1.001)
    const down = Math.min(Math.max(y / step, 0), rows - 1.001)
    const at = (down | 0) * columns + (across | 0)
    const [u, v] = [across % 1, down % 1]
    return (grid[at] * (1 - u) + grid[at + 1] * u) * (1 - v) + (grid[at + columns] * (1 - u) + grid[at + columns + 1] * u) * v
  }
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
