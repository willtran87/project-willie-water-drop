import { circle, clamp, custom, length, line, polygon, rect, union, type Shape } from './shapes'
import { flat, mix, paintSprite, rgb, vertical, type Raster } from './raster'
import { createRandom, noise } from './noise'
import { DAY_INKS } from './palette'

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
    if (stars) {
      const random = createRandom(11)
      for (let i = 0; i < 60; i++) {
        const y = random.between(0, 230)
        p.paint(circle(random.between(0, 1200), y, random.between(0.5, 1)), [sun.color], flat(0), { alpha: random.between(0.3, 0.9) * (1 - y / 280) })
      }
    }
    const y = sun.y + top
    const reach = sun.r * 6
    p.paint(circle(sun.x, y, reach), [sun.color], flat(0), {
      alpha: (px, py) => 0.42 * clamp(1 - length(px - sun.x, py - y) / reach) ** 2,
    })
    p.paint(circle(sun.x, y, sun.r), [sun.color])
  })
}

/** River bluffs, with mist gathering at the foot of each range. */
export function renderHills(day: number): Raster {
  const { sky, far, hills } = DAY_INKS[day]
  const haze = sky[2]
  const swell = (x: number, seed: number) => noise(x / 256, 0, seed, 4) * 0.7 + noise(x / 128, 0, seed + 1, 8) * 0.3
  return paintSprite(LAYER_WIDTH, 128, p => {
    const farRidge = profile(LAYER_WIDTH, x => 6 + (1 - swell(x, 21)) * 72)
    p.paint(below(LAYER_WIDTH, 128, farRidge), [far, mix(far, haze, 0.55)], (x, y) => (y - farRidge(x)) / 70)
    const woods = treetops(LAYER_WIDTH, 5, 3, 7)
    const nearRidge = profile(LAYER_WIDTH, x => 58 + (1 - swell(x, 33)) * 58 - woods(x) * 0.6)
    p.paint(below(LAYER_WIDTH, 128, nearRidge), [hills, mix(hills, haze, 0.4)], (x, y) => (y - nearRidge(x)) / 60)
  })
}

/** The edge of town: rooftops among the trees. */
export function renderTown(day: number, seed: number): Raster {
  const { town, hills, houses: [roof, wall], windows } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 64, p => {
    const random = createRandom(seed)
    const back = treetops(LAYER_WIDTH, seed + 1, 12, 24)
    p.paint(below(LAYER_WIDTH, 64, x => 40 - back(x)), [mix(town, hills, 0.45)])
    for (let x = 40; x < LAYER_WIDTH - 90; x += random.between(110, 210)) {
      const [w, h] = [random.between(30, 46), random.between(15, 20)]
      const [top, peak] = [56 - h, random.between(9, 12)]
      p.paint(rect(x, top, x + w, 66), [wall])
      p.paint(rect(x + w * 0.72, top - peak, x + w * 0.72 + 4, top), [roof])
      p.paint(polygon([[x - 2.5, top + 0.5], [x + w * 0.5, top - peak], [x + w + 2.5, top + 0.5]], 0.6), [roof])
      for (const at of [0.24, 0.64]) p.paint(rect(x + w * at - 2, top + 4.5, x + w * at + 2, top + 9.5, 0.4), [windows])
    }
    const front = treetops(LAYER_WIDTH, seed + 2, 7, 15)
    p.paint(below(LAYER_WIDTH, 64, x => 61 - front(x)), [town])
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

/** Where Willie's feet land, measured from the top of the ground sprite. */
export const PATH_LINE = 68
export const GROUND_HEIGHT = 128

/** Lawn, then the path Willie runs on, then a dark verge that frames the bottom of the picture. */
export function renderGround(day: number, seed: number): Raster {
  const { lawn, path, verge } = DAY_INKS[day]
  const width = GROUND_WIDTH
  const [lawnTop, pathTop, pathBottom] = [36, 57, 91]
  return paintSprite(width, GROUND_HEIGHT, p => {
    const random = createRandom(seed)
    const tuft = (x: number, y: number, size: number) => union(...[-0.7, -0.25, 0.2, 0.65].map((lean, i) =>
      line(x + lean * size * 0.4, y, x + lean * size, y - size * [0.7, 1, 0.85, 0.6][i], size * 0.09, size * 0.02)))

    const rise = profile(width, x => lawnTop + noise(x / 64, 0, seed, 32) * 2.5)
    p.paint(below(width, pathTop + 1, rise), lawn, (x, y) => 1 - (y - rise(x)) / 20)
    for (let x = 20; x < width - 20; x += random.between(26, 90)) p.paint(tuft(x, rise(x) + 1.5, random.between(5, 9)), [lawn[1]])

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
