import { circle, clamp, custom, ellipse, intersect, length, line, polygon, polyline, rect, union, type Shape } from './shapes'
import { flat, mix, paintSprite, rgb, vertical, type Painter, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'
import { DAY_INKS } from './palette'
import { PLACES } from './places'
import { RAIN_SLANT } from './weather'

// Tiling layers use power-of-two sizes so WebGL repeats them without resampling.
const LAYER_WIDTH = 1024
const GROUND_WIDTH = 2048

/** Works out a terrain outline once per column instead of once per pixel. */
function profile(width: number, heightAt: (x: number) => number): (x: number) => number {
  const heights = Float32Array.from({ length: width * 2 + 1 }, (_, i) => heightAt(i / 2))
  return x => {
    const at = clamp(x, 0, width) * 2
    const i = Math.min(Math.floor(at), width * 2 - 1)
    return heights[i] + (heights[i + 1] - heights[i]) * (at - i)
  }
}

const below = (width: number, height: number, edge: (x: number) => number): Shape =>
  custom([-2, 0, width + 2, height + 2], (x, y) => edge(x) - y)

/** Rounded treetops along a line, as the distance they reach above it. */
function treetops(width: number, seed: number, small: number, large: number): (x: number) => number {
  const random = createRandom(seed)
  const crowns: { x: number; r: number }[] = []
  for (let x = 0; x < width - small; x += random.between(small, large) * 1.15) crowns.push({ x, r: random.between(small, large) })
  return profile(width, x => {
    let top = 0
    for (const crown of crowns) {
      // Wrap around, so the layer repeats without a seam
      const away = Math.min(Math.abs(x - crown.x), width - Math.abs(x - crown.x)) / crown.r
      if (away < 1) top = Math.max(top, Math.sqrt(1 - away * away) * crown.r)
    }
    return top
  })
}

export function renderSky(day: number): Raster {
  const { sky, sun, stars } = DAY_INKS[day]
  const height = 480
  // Days 1 to 4 show the lower part of the picture
  const top = day === 5 ? 0 : 80
  return paintSprite(1200, height, p => {
    p.paint(rect(-2, -2, 1202, height + 2), sky, vertical(top, height - 130, 0, 1))
    if (!stars) return
    const random = createRandom(11)
    for (let i = 0; i < 60; i++) {
      const y = random.between(0, 230)
      p.paint(circle(random.between(0, 1200), y, random.between(0.5, 1)), [sun.color], flat(0), { alpha: random.between(0.3, 0.9) * (1 - y / 280) })
    }
  })
}

/** The sun or moon, in the middle of its own glow. */
export function renderSun(day: number): Raster {
  const { r, color } = DAY_INKS[day].sun
  const reach = r * 6
  return paintSprite(reach * 2, reach * 2, p => {
    p.paint(circle(reach, reach, reach), [color], flat(0), {
      alpha: (x, y) => 0.42 * clamp(1 - length(x - reach, y - reach) / reach) ** 2,
    })
    p.paint(circle(reach, reach, r), [color])
  })
}

/** River bluffs, with mist gathering at the foot of each range. */
export function renderHills(day: number): Raster {
  const { sky, far, hills } = DAY_INKS[day]
  const { relief } = PLACES[day]
  const haze = sky[2]
  const swell = (x: number, seed: number) => noise(x / 256, 0, seed + day, 4) * 0.7 + noise(x / 128, 0, seed + day + 40, 8) * 0.3
  return paintSprite(LAYER_WIDTH, 128, p => {
    const farRidge = profile(LAYER_WIDTH, x => 84 - (0.35 + swell(x, 21) * 0.9) * 78 * relief)
    p.paint(below(LAYER_WIDTH, 128, farRidge), [far, mix(far, haze, 0.55)], (x, y) => (y - farRidge(x)) / 70)
    const woods = treetops(LAYER_WIDTH, 5 + day, 3, 7)
    const nearRidge = profile(LAYER_WIDTH, x => 108 - swell(x, 33) * 56 * relief - woods(x) * 0.6)
    p.paint(below(LAYER_WIDTH, 128, nearRidge), [hills, mix(hills, haze, 0.4)], (x, y) => (y - nearRidge(x)) / 60)
  })
}

type Random = ReturnType<typeof createRandom>

/** Draws one building standing on y = 66 and returns its width. */
const BUILDINGS: Record<'houses' | 'barns' | 'flats', (p: Painter, x: number, random: Random, inks: { roof: RGB; wall: RGB; windows: RGB }) => number> = {
  houses(p, x, random, { roof, wall, windows }) {
    const [w, h] = [random.between(30, 46), random.between(15, 20)]
    const [top, peak] = [56 - h, random.between(9, 12)]
    p.paint(rect(x, top, x + w, 66), [wall])
    p.paint(rect(x + w * 0.72, top - peak, x + w * 0.72 + 4, top), [roof])
    p.paint(polygon([[x - 2.5, top + 0.5], [x + w * 0.5, top - peak], [x + w + 2.5, top + 0.5]], 0.6), [roof])
    for (const at of [0.24, 0.64]) p.paint(rect(x + w * at - 2, top + 4.5, x + w * at + 2, top + 9.5, 0.4), [windows])
    return w
  },
  /** Tall gambrel roofs, some with a silo alongside. */
  barns(p, x, random, { roof, wall, windows }) {
    const w = random.between(32, 42)
    const top = random.between(35, 39)
    if (random.next() < 0.5) {
      p.paint(rect(x + w + 3, top - 14, x + w + 13, 66), [wall, roof], flat(0.35))
      p.paint(intersect(circle(x + w + 8, top - 14, 5), rect(x + w, top - 24, x + w + 16, top - 13.5)), [roof])
    }
    p.paint(polygon([[x, 66], [x, top], [x + w * 0.2, top - 11], [x + w * 0.5, top - 17], [x + w * 0.8, top - 11], [x + w, top], [x + w, 66]]), [wall])
    p.paint(polyline([[x - 2, top + 1.5], [x + w * 0.19, top - 11.5], [x + w * 0.5, top - 18], [x + w * 0.81, top - 11.5], [x + w + 2, top + 1.5]], 1.5), [roof])
    p.paint(rect(x + w * 0.5 - 2.4, top - 9, x + w * 0.5 + 2.4, top - 4, 0.4), [windows])
    return w + 14
  },
  flats(p, x, random, { roof, wall, windows }) {
    const w = random.between(36, 62)
    const top = 52 - 9 * Math.ceil(random.between(1, 3.4))
    p.paint(rect(x, top, x + w, 66), [wall])
    p.paint(rect(x - 1.5, top - 2, x + w + 1.5, top + 0.6), [roof])
    p.paint(rect(x + w * 0.62, top - 6, x + w * 0.62 + 8, top - 1.5), [roof])
    for (let y = top + 3.5; y < 50; y += 9) {
      for (let at = x + 5; at < x + w - 6; at += 8) p.paint(rect(at, y, at + 4, y + 4, 0.3), [windows], flat(0), { alpha: random.between(0.5, 1) })
    }
    return w
  },
}

/** The edge of town: rooftops among the trees. */
export function renderTown(day: number, seed: number): Raster {
  const { town, hills, houses: [roof, wall], windows } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 64, p => {
    const random = createRandom(seed)
    const back = treetops(LAYER_WIDTH, seed + 1, 12, 24)
    p.paint(below(LAYER_WIDTH, 64, x => 40 - back(x)), [mix(town, hills, 0.45)])
    const build = BUILDINGS[PLACES[day].buildings]
    for (let x = 40; x < LAYER_WIDTH - 90;) x += build(p, x, random, { roof, wall, windows }) + random.between(64, 164)
    const front = treetops(LAYER_WIDTH, seed + 2, 7, 15)
    p.paint(below(LAYER_WIDTH, 64, x => 61 - front(x)), [town])
  })
}

/** Slow water between two banks, catching the light of the sky. */
export function renderRiver(day: number): Raster {
  const { sky, town, sun, lawn } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    const random = createRandom(9)
    p.paint(rect(-2, 0, LAYER_WIDTH + 2, 34), [mix(sky[0], town, 0.35), mix(sky[0], sky[1], 0.35)], vertical(0, 28, 0, 1))
    for (let i = 0; i < 90; i++) {
      const y = random.between(5, 27)
      const [x, half] = [random.between(20, LAYER_WIDTH - 20), random.between(3, 7) + y * 0.35]
      p.paint(rect(x - half, y, x + half, y + 1.3, 0.65), [i % 3 ? mix(sky[0], sun.color, 0.6) : town], flat(0), { alpha: 0.55 })
    }
    p.paint(rect(-2, 28, LAYER_WIDTH + 2, 34), [lawn[0]])
  })
}

export function renderRoad(day: number): Raster {
  const { road, path } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    p.paint(rect(-2, 0, LAYER_WIDTH + 2, 34), [mix(road, [40, 50, 70], 0.12), road], vertical(0, 24, 1, 0))
    p.paint(rect(-2, 0, LAYER_WIDTH + 2, 1.6), [mix(road, path[1], 0.6)])
    for (let x = 12; x < LAYER_WIDTH; x += 64) p.paint(rect(x, 8.6, x + 26, 10, 0.7), [path[1]], flat(0), { alpha: 0.5 })
  })
}

/** Somewhere for the sky to look at itself. Lies flat on the path, so it is much wider than it is deep. */
export function renderPuddle(day: number): Raster {
  const { sky, path } = DAY_INKS[day]
  return paintSprite(140, 20, p => {
    const pool = union(ellipse(58, 10, 50, 6), ellipse(96, 11.5, 36, 5), ellipse(30, 8.5, 22, 4))
    p.paint(pool, [mix(path[0], sky[0], 0.35)])
    p.paint(intersect(pool, ellipse(66, 12, 64, 7)), [mix(sky[1], sky[0], 0.4), mix(sky[2], sky[1], 0.4)], vertical(4, 17, 0, 1))
    p.paint(ellipse(48, 8.6, 17, 0.9), [rgb('#ffffff')], flat(0), { alpha: 0.6 })
    p.paint(ellipse(92, 12.4, 10, 0.7), [rgb('#ffffff')], flat(0), { alpha: 0.45 })
  })
}

/** Falling rain, slanting because Willie is running into it. Repeats in both directions. */
export function renderRain(): Raster {
  const size = 256
  return paintSprite(size, size, p => {
    const random = createRandom(3)
    for (let i = 0; i < 20; i++) {
      const [x, y, long, alpha] = [random.between(0, size), random.between(0, size), random.between(16, 34), random.between(0.25, 0.6)]
      for (const dx of [0, size]) {
        for (const dy of [0, -size]) p.paint(line(x + dx, y + dy, x + dx - long * RAIN_SLANT, y + dy + long, 0.35, 0.7), [rgb('#e6f1fb')], flat(0), { alpha })
      }
    }
  })
}

const tuft = (x: number, y: number, size: number): Shape => union(...[-0.7, -0.25, 0.2, 0.65].map((lean, i) =>
  line(x + lean * size * 0.4, y, x + lean * size, y - size * [0.7, 1, 0.85, 0.6][i], size * 0.09, size * 0.02)))

/** The strip of grass between the road and the path. */
export function renderLawn(day: number, seed: number): Raster {
  const { lawn } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    const random = createRandom(seed)
    const rise = profile(LAYER_WIDTH, x => 9 + noise(x / 64, 0, seed, 16) * 2.5)
    p.paint(below(LAYER_WIDTH, 34, rise), lawn, (x, y) => 1 - (y - rise(x)) / 20)
    for (let x = 20; x < LAYER_WIDTH - 20; x += random.between(26, 90)) p.paint(tuft(x, rise(x) + 1.5, random.between(5, 9)), [lawn[1]])
  })
}

/** Where Willie's feet land, measured from the top of the ground sprite. */
export const PATH_LINE = 68
export const GROUND_HEIGHT = 128

/** The path Willie runs on, then a dark verge that frames the bottom of the picture. */
export function renderGround(day: number, seed: number): Raster {
  const { path, verge } = DAY_INKS[day]
  const width = GROUND_WIDTH
  const [pathTop, pathBottom] = [57, 91]
  return paintSprite(width, GROUND_HEIGHT, p => {
    const random = createRandom(seed)
    p.paint(rect(-2, pathTop, width + 2, pathBottom + 4), path, vertical(pathTop, pathBottom, 0.75, 1))
    p.paint(rect(-2, pathTop, width + 2, pathTop + 1.4), [path[0]])
    for (let x = 64; x < width; x += 128) p.paint(line(x + 7, pathTop + 1, x - 7, pathBottom, 0.6), [path[0]], flat(0), { alpha: 0.7 })
    p.paint(rect(-2, pathBottom, width + 2, pathBottom + 4), [path[0]])

    p.paint(rect(-2, pathBottom + 3.4, width + 2, GROUND_HEIGHT + 2), verge, vertical(pathBottom, GROUND_HEIGHT, 1, 0))
    for (let x = 24; x < width - 24; x += random.between(18, 110)) {
      const size = random.between(6, 13)
      p.paint(tuft(x, pathBottom + 6, size), [verge[1]])
      if (random.next() < 0.3) {
        const [fx, fy] = [x + random.between(-14, 14), pathBottom + random.between(9, 20)]
        for (let i = 0; i < 3; i++) p.paint(circle(fx + i * 7 - 7, fy + (i % 2) * 4, 1.3), [rgb('#fff6e3')], flat(0), { alpha: day === 5 ? 0.35 : 0.8 })
      }
    }
  })
}
