import { circle, clamp, custom, ellipse, polygon, rect, type Point } from './shapes'
import { flat, paintSprite, ramp, rgb, rounded, vertical, type Ramp, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'

// Tiling layers use power-of-two sizes so WebGL repeats them without resampling.
export const LAYER_WIDTH = 1024
export const GROUND_WIDTH = 2048
export const SKY_WIDTH = 1200
export const SKY_HEIGHT = 420

interface DaySky {
  /** Sky colours from the top of the screen down to the horizon. */
  sky: readonly string[]
  sun: { x: number; y: number; r: number; core: string; glow: string }
  stars?: boolean
  /** Tint applied to scenery so it sits in the day's light. */
  ambient: number
}

// The week runs from a clear morning to dusk.
export const DAY_SKIES: Record<number, DaySky> = {
  1: {
    sky: ['#7fbdea', '#a5d3f1', '#c9e6f6', '#eaf6fa'],
    sun: { x: 190, y: 142, r: 24, core: '#fffbe6', glow: '#fff3c4' },
    ambient: 0xffffff,
  },
  2: {
    sky: ['#4a9fe0', '#77bdec', '#a9d9f4', '#d9f1fa'],
    sun: { x: 470, y: 128, r: 26, core: '#ffffff', glow: '#fffbe0' },
    ambient: 0xffffff,
  },
  3: {
    sky: ['#5b9fd6', '#93c1dc', '#d8dcc6', '#fbe6b8'],
    sun: { x: 560, y: 165, r: 28, core: '#fff8d8', glow: '#ffe39a' },
    ambient: 0xfff3dc,
  },
  4: {
    sky: ['#5a5ea6', '#a06fa5', '#ea8f80', '#fcc886'],
    sun: { x: 420, y: 238, r: 36, core: '#fff0bf', glow: '#ffb56b' },
    ambient: 0xffdcc4,
  },
  5: {
    sky: ['#1f2656', '#443f7d', '#81589a', '#e08a92'],
    sun: { x: 250, y: 110, r: 22, core: '#fdf8e4', glow: '#c9b8e8' },
    stars: true,
    ambient: 0xc4bce6,
  },
}

const mix = (a: RGB, b: RGB, t: number): RGB =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

const fadeTo = (colors: Ramp, target: RGB, amount: number): Ramp => colors.map(c => mix(c, target, amount))

function gradient(stops: readonly RGB[], steps: number): Ramp {
  return Array.from({ length: steps }, (_, i) => {
    const at = (i / (steps - 1)) * (stops.length - 1)
    const k = Math.min(Math.floor(at), stops.length - 2)
    return mix(stops[k], stops[k + 1], at - k)
  })
}

export function renderSky(day: number): Raster {
  const { sky, sun, stars } = DAY_SKIES[day]
  return paintSprite(SKY_WIDTH, SKY_HEIGHT, (p, raster) => {
    raster.fillVertical(gradient(sky.map(rgb), 22), SKY_HEIGHT - 60)
    if (stars) {
      const random = createRandom(11)
      for (let i = 0; i < 90; i++) {
        p.paint(circle(random.between(0, SKY_WIDTH), random.between(0, 210), random.between(0.5, 1.1)), [rgb('#ffffff')], flat(0), { alpha: random.between(0.35, 0.95) })
      }
    }
    // The glow is built from many faint rings, brightest at the sun
    for (let ring = 12; ring >= 1; ring--) {
      p.paint(circle(sun.x, sun.y, sun.r + ring * ring * 0.9 + ring * 2), [rgb(sun.glow)], flat(0), { alpha: 0.055 })
    }
    p.paint(circle(sun.x, sun.y, sun.r), [rgb(sun.glow), rgb(sun.core)], rounded(sun.r))
  })
}

/** Works out a terrain outline once per column instead of once per pixel. */
function profile(width: number, heightAt: (x: number) => number): (x: number) => number {
  const heights = Float32Array.from({ length: width }, (_, x) => heightAt(x + 0.5))
  return x => heights[((Math.floor(x) % width) + width) % width]
}

function horizon(day: number): RGB {
  return rgb(DAY_SKIES[day].sky[3])
}

/** Two ranges of distant hills, hazier the further away they are. */
export function renderHills(day: number): Raster {
  const haze = horizon(day)
  const green = ramp('#3f7f6a', '#5a9a78', '#7fb588')
  const height = (x: number, seed: number) =>
    noise(x / 128, 0, seed, 8) * 0.65 + noise(x / 64, 0, seed + 1, 16) * 0.25 + noise(x / 16, 0, seed + 2, 64) * 0.1
  return paintSprite(LAYER_WIDTH, 128, p => {
    for (const [seed, top, size, fade] of [[21, 4, 84, 0.72], [31, 40, 76, 0.5]]) {
      const ridge = profile(LAYER_WIDTH, x => top + (1 - height(x, seed)) * size)
      p.paint(custom([0, 0, LAYER_WIDTH, 128], (x, y) => ridge(x) - y), fadeTo(green, haze, fade), (x, y) => {
        const slope = ridge(x + 22) - ridge(x - 22)
        return 0.55 + slope * 0.012 - (y - ridge(x)) / 190
      })
    }
  })
}

/** A tiling neighbourhood of houses and trees behind the road. */
export function renderTown(day: number, seed: number): Raster {
  const haze = horizon(day)
  const fade = 0.34
  const leaves = fadeTo(ramp('#2c5b3a', '#3f7a45', '#5b9a52', '#82b965'), haze, fade)
  const walls = ['#d9c7a8', '#c98f78', '#b9c4cf', '#e6dcc6', '#a9b8a4'].map(c => fadeTo([mix(rgb(c), rgb('#3c4660'), 0.25), rgb(c)], haze, fade))
  const roofs = ['#6b4a45', '#54606e', '#7d5a3f'].map(c => fadeTo([mix(rgb(c), rgb('#20263a'), 0.3), rgb(c)], haze, fade))
  const windows = fadeTo(day >= 4 ? ramp('#ffd27a') : ramp('#7fa3b8'), haze, day >= 4 ? 0.05 : fade)
  return paintSprite(LAYER_WIDTH, 64, (p, raster) => {
    const random = createRandom(seed)
    const crowns = profile(LAYER_WIDTH, x => 30 + noise(x / 32, 0, seed, 32) * 16 - noise(x / 8, 0, seed + 1, 128) * 12)
    p.paint(custom([0, 0, LAYER_WIDTH, 64], (x, y) => crowns(x) - y), leaves, (x, y) =>
      0.85 - (y - crowns(x)) / 26 + (noise(x / 2, y / 2, seed + 2) - 0.5) * 0.6)
    for (let x = 14; x < LAYER_WIDTH - 60; x += random.between(46, 104)) {
      const w = random.between(26, 44)
      const h = random.between(14, 22)
      const top = 64 - h
      const wall = random.pick(walls)
      const roof = random.pick(roofs)
      const peak = random.between(8, 13)
      p.paint(rect(x, top, x + w, 64), wall, (px) => 1 - (px - x) / w)
      p.paint(rect(x + w * 0.7, top - peak - 3, x + w * 0.7 + 4, top), roof, flat(0))
      p.paint(polygon([[x - 3, top + 1], [x + w / 2, top - peak], [x + w + 3, top + 1]]), roof, (px) => 1.1 - (px - x) / w)
      for (let wx = x + 5; wx < x + w - 6; wx += 9) p.paint(rect(wx, top + 5, wx + 4, top + 10), windows)
      // A garden tree beside each house
      const tree = ellipse(x + w + 7, 54, random.between(6, 10), random.between(8, 13))
      p.paint(tree, leaves, rounded(9))
    }
    raster.outline(0.8)
  })
}

export function renderRoad(): Raster {
  return paintSprite(LAYER_WIDTH, 32, p => {
    p.paint(rect(0, 0, LAYER_WIDTH, 3), ramp('#8d97a3', '#c3cad2'), vertical(0, 3, 1, 0))
    p.paint(rect(0, 3, LAYER_WIDTH, 32), ramp('#3d434e', '#4d545f', '#5f6671'), (x, y) =>
      0.7 - y / 60 + (noise(x / 2, y / 1.5, 4, 512) - 0.5) * 0.7)
    for (let x = 0; x < LAYER_WIDTH; x += 64) p.paint(rect(x, 9, x + 34, 11), ramp('#e9bf4a'))
  })
}

/** Lawn along the back and pavement along the front, where Willie runs. */
export function renderGround(seed: number): Raster {
  const grass = ramp('#2c6a2b', '#3f8a34', '#59a93f', '#7cc653', '#a5df70')
  const paving = ramp('#8f959e', '#a9afb7', '#c0c5cb', '#d4d8dc', '#e8ebed')
  const kerb = 17
  return paintSprite(GROUND_WIDTH, 32, p => {
    const random = createRandom(seed)
    const blades = profile(GROUND_WIDTH, x => 7 - noise(x / 2, 0, seed, 1024) * 5 - noise(x / 32, 0, seed + 1, 64) * 2)
    p.paint(custom([0, 0, GROUND_WIDTH, kerb], (x, y) => blades(x) - y), grass, (x, y) =>
      1.05 - (y - blades(x)) / 15 + (noise(x / 2, y / 3, seed + 2, 1024) - 0.5) * 0.55)
    for (let i = 0; i < 60; i++) {
      const x = random.between(4, GROUND_WIDTH - 4)
      const y = random.between(8, 14)
      const petals = random.pick([ramp('#ffffff'), ramp('#ffd84d'), ramp('#f49ac1'), ramp('#b9a4f2')])
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.paint(rect(x + dx, y + dy, x + dx + 1, y + dy + 1), petals)
      p.paint(rect(x, y, x + 1, y + 1), ramp('#e08a1e'))
    }
    p.paint(rect(0, kerb, GROUND_WIDTH, 32), paving, (x, y) =>
      0.82 - (y - kerb) / 34 + (noise(x / 3, y / 2, seed + 3, Math.floor(GROUND_WIDTH / 3)) - 0.5) * 0.4)
    p.paint(rect(0, kerb, GROUND_WIDTH, kerb + 1.4), paving, flat(1))
    p.paint(rect(0, kerb - 1, GROUND_WIDTH, kerb), ramp('#2a5a2a'))
    // Paving joints lean away, which gives the ground some depth
    for (let x = 16; x < GROUND_WIDTH; x += 64) {
      const joint: Point[] = [[x + 5, kerb + 1], [x + 6.4, kerb + 1], [x - 3.4, 32], [x - 5, 32]]
      p.paint(polygon(joint), ramp('#6f7680'))
    }
    for (let i = 0; i < 26; i++) {
      const x = random.between(4, GROUND_WIDTH - 12)
      const y = random.between(kerb + 4, 30)
      p.paint(ellipse(x, y, random.between(1, 2.4), 0.8), paving, flat(clamp(random.next() * 0.3)))
    }
  })
}
