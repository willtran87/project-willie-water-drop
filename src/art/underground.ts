import { circle, custom, ellipse, intersect, line, polyline, rect, type Point } from './shapes'
import { ball, flat, mix, paintSprite, ramp, rgb, vertical, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'
import { profile } from './backdrop'
import { DAY_INKS } from './palette'
import { INK, inked } from './toon'

// What lies under the path: soil, stones and the water main. Upright phones have room to show it.

const IRON = ramp('#232b45', '#47557a', '#8794b4')
// Quieter than Willie, who should stand out
const WATER = ramp('#234a8a', '#3a6cb4', '#5f8fcb')
const WHITE = ramp('#ffffff')

/** How deep it goes. Below that, only the colour of the deepest soil is left. */
export const UNDERGROUND = { width: 1024, height: 240 }
/** The water main. `inner` is half the height of the room inside, and `outer` includes the iron. */
export const PIPE = { middle: 126, inner: 36, outer: 46 }
/** The water in it, up to the crests of its waves. */
export const STREAM = { width: 512, height: 60 }

const soilOf = (day: number, depth: number): RGB => {
  const { houses, trunk } = DAY_INKS[day]
  return mix(mix(houses[0], trunk, 0.6), INK[0], depth)
}
/** The colour that carries on below the drawing. */
export const deepestSoil = (day: number) => soilOf(day, 0.5)

/** The ground cut open below the grass, with the front of the main cut away. It repeats from side to side. */
export function renderUnderground(day: number, seed: number): Raster {
  const { width, height } = UNDERGROUND
  const { middle, inner, outer } = PIPE
  const { verge } = DAY_INKS[day]
  const soil = (depth: number) => soilOf(day, depth)
  return paintSprite(width, height, p => {
    const random = createRandom(seed + 53)
    p.paint(rect(-8, -8, width + 8, 32), [verge[0]], flat(0))
    const layers = [[14, 0.12], [58, 0.24], [150, 0.37], [212, 0.5]] as const
    for (const [i, [top, depth]] of layers.entries()) {
      const edge = profile(width, x => top + 14 * (noise((x / width) * 8, i * 7, i, 8) - 0.5) + 5 * noise((x / width) * 32, i, i + 20, 32))
      // Down to where the next layer is sure to cover it
      const bottom = i < layers.length - 1 ? layers[i + 1][0] + 24 : height + 8
      p.paint(custom([-8, top - 16, width + 8, bottom], (x, y) => edge(x) - y), [soil(depth)], flat(0), { outline: { color: soil(depth + 0.3), weight: 0.7 } })
    }

    // Roots that have come down for a drink
    for (let x = random.between(40, 90); x < width - 40; x += random.between(70, 170)) {
      const points: Point[] = [[x, 12]]
      for (let y = 12, at = x; y < random.between(38, 74); y += 11) points.push([at += random.between(-7, 7), y + 11])
      p.paint(polyline(points, 1.9, 0.5), [soil(0.5)])
      const [bx, by] = points[Math.min(2, points.length - 1)]
      p.paint(line(bx, by, bx + random.between(-13, 13), by + random.between(5, 11), 0.9, 0.4), [soil(0.5)])
    }
    // Stones, larger the further down they are
    for (let i = 0; i < 46; i++) {
      const y = random.between(34, height - 12)
      const [x, r] = [random.between(20, width - 20), random.between(2, 4) + (y / height) * random.between(1, 7)]
      const color = mix(mix(soil(0), rgb('#dcd6e2'), 0.24), INK[0], 0.12 + 0.36 * (y / height))
      p.paint(ellipse(x, y, r * 1.35, r), [mix(color, INK[0], 0.3), color, mix(color, rgb('#d6d0e2'), 0.22)], ball(x, y, r * 1.5, r * 1.1), { outline: { color: mix(color, INK[0], 0.6), weight: 0.6 } })
    }

    // The wall at the back of the main, as far down as the water leaves it bare, with its seams
    const [ceiling, waterline] = [middle - inner - 2, middle + inner - STREAM.height + 12]
    p.paint(rect(-8, ceiling, width + 8, waterline), ramp('#0d1229', '#1a2342'), vertical(ceiling, waterline, 0, 1))
    for (let x = 64; x < width; x += 128) p.paint(rect(x - 0.7, ceiling, x + 0.7, waterline), [rgb('#0a0e20')])
    for (const side of [-1, 1]) {
      const [top, bottom] = side < 0 ? [middle - outer, middle - inner] : [middle + inner, middle + outer]
      inked(p, rect(-20, top, width + 20, bottom), IRON, vertical(top, bottom, 0.95, 0.12), 1.3)
      p.paint(rect(-20, top + 2, width + 20, top + 3.4), WHITE, flat(0), { alpha: 0.2 })
      // Two lengths of pipe meet every so often
      const [low, high] = side < 0 ? [top - 6, bottom + 2] : [top - 2, bottom + 6]
      for (const joint of [170, 682]) {
        for (const x of [joint - 8, joint + 8]) {
          inked(p, rect(x - 7.5, low, x + 7.5, high, 1.5), IRON, vertical(low, high, 1, 0.1), 1.2)
          inked(p, circle(x, (low + high) / 2, 2.4), IRON, ball(x, (low + high) / 2, 3, 3), 0.8)
        }
      }
    }
  }, { wash: 1 })
}

/** The water that runs through the main. It repeats from side to side, and there is nothing above its waves. */
export function renderStream(): Raster {
  const { width, height } = STREAM
  return paintSprite(width, height, p => {
    const random = createRandom(17)
    const turn = (x: number, times: number) => Math.sin((x / width) * Math.PI * 2 * times)
    const surface = (x: number) => 5 + turn(x, 12) * 1.9 + turn(x + 40, 5) * 1.3
    const water = custom([-20, 0, width + 20, height + 20], (x, y) => surface(x) - y)
    inked(p, water, WATER, vertical(4, height, 1, 0), 1.4)
    // Streaks and bubbles show which way it runs
    for (let i = 0; i < 26; i++) {
      const y = random.between(12, height - 6)
      const long = random.between(16, 58)
      const x = random.between(8, width - long - 8)
      p.paint(line(x, y, x + long, y, random.between(0.5, 1), 0.3), [rgb('#e4f1ff')], flat(0), { alpha: random.between(0.16, 0.42) })
    }
    for (let i = 0; i < 12; i++) {
      const [x, y, r] = [random.between(12, width - 12), random.between(16, height - 8), random.between(1.4, 3.2)]
      p.paint(circle(x, y, r), [rgb('#cfe4ff')], flat(0), { alpha: 0.35 })
      p.paint(intersect(circle(x, y, r), circle(x - r * 0.4, y - r * 0.4, r * 0.5)), WHITE, flat(0), { alpha: 0.8 })
    }
  })
}
