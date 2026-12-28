import { circle, clamp, custom, drop, ellipse, intersect, line, meld, polygon, polyline, rect, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, mix, paintSprite, ramp, vertical, type Painter, type Ramp, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'
import { DAY_INKS } from './palette'
import type { TreeKind } from './places'
import { WATER } from './willie'

const WHITE = ramp('#ffffff')

/** The same shape moved over, for cutting crisp areas of light and shade. */
const shifted = (shape: Shape, dx: number, dy: number): Shape => ({
  d: (x, y) => shape.d(x - dx, y - dy),
  box: [shape.box[0] + dx, shape.box[1] + dy, shape.box[2] + dx, shape.box[3] + dy],
})

/** A mass of leaves in three flat tones, lit from the upper left. Slender trees need a shorter `reach`. */
function leaves(p: Painter, mass: Shape, [shade, body, light]: Ramp, reach = 1) {
  p.paint(mass, [shade])
  p.paint(intersect(mass, shifted(mass, -8 * reach, -9 * reach)), [body])
  p.paint(intersect(mass, shifted(mass, -25 * reach, -27 * reach)), [light], flat(0), { alpha: 0.75 })
}

type Cluster = readonly [x: number, y: number, r: number]

const CROWNS: Record<'oak' | 'maple' | 'birch', { clusters: readonly Cluster[]; reach?: number }> = {
  oak: { clusters: [[75, 62, 34], [44, 80, 25], [106, 78, 26], [60, 98, 23], [92, 99, 22], [30, 97, 15], [121, 97, 14]] },
  maple: { clusters: [[75, 48, 24], [58, 66, 24], [92, 68, 25], [75, 86, 31], [52, 98, 20], [98, 100, 20], [75, 112, 22]] },
  birch: { clusters: [[76, 30, 14], [66, 48, 17], [86, 50, 17], [60, 70, 16], [76, 70, 20], [93, 74, 16], [62, 92, 15], [80, 96, 19], [94, 96, 12], [74, 112, 13]], reach: 0.66 },
}

function pine(p: Painter, [shade, body]: Ramp, trunk: RGB) {
  p.paint(rect(72, 170, 78, 200), [trunk])
  const tiers = Array.from({ length: 5 }, (_, i) => {
    const [bottom, half] = [180 - i * 29, 38 - i * 6.2]
    const top = bottom - 52 + i * 2
    return custom([75 - half, top, 75 + half, bottom + 5], (x, y) => {
      const across = Math.abs(x - 75)
      const slope = half * clamp((y - top) / (bottom - top)) ** 1.15
      return Math.max((across - slope) * 0.85, y - bottom - (across / half) ** 2 * 4)
    })
  })
  for (const tier of tiers) {
    p.paint(tier, [shade])
    p.paint(intersect(tier, shifted(tier, -7, -5)), [body])
  }
}

/** A tall flame of leaves. */
function poplar(p: Painter, foliage: Ramp, trunk: RGB, seed: number) {
  p.paint(rect(72.4, 150, 77.6, 200), [trunk])
  const [top, bottom] = [8, 172]
  const half = (y: number) => {
    const t = clamp((y - top) / (bottom - top))
    return 24 * Math.sin(Math.PI * t ** 0.8) ** 0.75 + (noise(y / 9, 0, seed) - 0.5) * 3.4
  }
  const outline = custom([46, top - 4, 104, bottom + 2], (x, y) => Math.max(Math.abs(x - 75) - half(y), top - y, y - bottom) * 0.9)
  leaves(p, outline, foliage, 0.62)
}

/** A broad dome whose branches hang almost to the grass, ending in soft points. */
function willow(p: Painter, foliage: Ramp, trunk: RGB, seed: number) {
  const [cx, spread] = [75, 63]
  const curtain = (length: number, strand: number, offset: number) => custom([cx - spread, 20, cx + spread, 184], (x, y) => {
    const u = clamp(Math.abs(x - cx) / spread)
    const crown = 26 + 58 * (1 - Math.sqrt(1 - u * u)) - (noise(x / 13, 0, offset) - 0.5) * 5
    const at = (x + offset) / strand
    const point = 1 - Math.abs((at - Math.floor(at)) * 2 - 1)
    const hem = length + 32 * u * u - (length - 62) * u ** 9 + point ** 0.7 * (6 + 9 * noise(Math.floor(at), 3, seed)) * (1 - u ** 6)
    return Math.max(crown - y, (y - hem) * 0.45, Math.abs(x - cx) - spread)
  })
  p.paint(curtain(116, 11, 5), [foliage[0]])
  p.paint(polyline([[75, 200], [73, 160], [76, 100]], 4.6, 3.2), [trunk])
  const front = curtain(98, 14, 0)
  leaves(p, front, foliage, 0.85)
  for (let i = 0; i < 9; i++) {
    const x = 23 + i * 13
    const u = Math.abs(x - cx) / spread
    p.paint(line(x, 78 + 26 * u * u, x + (x - cx) * 0.03, 108 + 30 * u * u, 0.8, 0.3), [foliage[1]], flat(0), { alpha: 0.7, clip: front })
  }
}

export function renderTree(kind: TreeKind, day: number, seed: number): Raster {
  const { foliage, trunk, tower } = DAY_INKS[day]
  const random = createRandom(seed)
  return paintSprite(150, 200, p => {
    if (kind === 'pine') return pine(p, foliage, trunk)
    if (kind === 'willow') return willow(p, foliage, trunk, seed)
    if (kind === 'poplar') return poplar(p, foliage, trunk, seed)

    const { clusters, reach } = CROWNS[kind]
    const isBirch = kind === 'birch'
    const bark = isBirch ? mix(tower[2], tower[1], 0.3) : trunk
    p.paint(polyline([[75, 200], [74, 150], [75, 108]], isBirch ? 3 : 4.2, isBirch ? 2 : 2.6), [bark])
    if (isBirch) for (const [y, side] of [[190, -1], [176, 1], [161, -1], [149, 1], [137, -1]]) p.paint(line(74.5, y, 74.5 + side * 2.4, y - 0.4, 0.8, 0.4), [trunk])
    else for (const [x, y] of [[52, 104], [98, 106]]) p.paint(polyline([[74.5, 146], [(74 + x) / 2, 126], [x, y]], 2.2, 1.2), [trunk])
    const loose = reach ?? 1
    leaves(p, union(...clusters.map(([x, y, r]) =>
      circle(x + random.between(-4, 4) * loose, y + random.between(-3, 3) * loose, r * random.between(0.94, 1.06)))), foliage, reach)
  })
}

/** Long, flat-bottomed clouds, cut like paper. */
export function renderCloud(variant: number, day: number): Raster {
  const { cloud } = DAY_INKS[day]
  const bars = [
    [[4, 38, 150, 52], [30, 24, 112, 44], [58, 12, 96, 34]],
    [[22, 38, 168, 50], [62, 26, 140, 46], [2, 44, 60, 52]],
    [[10, 36, 124, 50], [24, 22, 78, 44], [70, 28, 116, 44]],
  ][variant % 3]
  return paintSprite(172, 56, p => {
    const shape = meld(16, ...bars.map(([l, t, r, b]) => rect(l, t, r, b, (b - t) / 2)))
    p.paint(shape, cloud, vertical(24, 52, 1, 0.1), { alpha: 0.92 })
  })
}

export const renderBench = (): Raster => paintSprite(100, 50, p => {
  const wood = ramp('#8f6a48', '#b98f64')
  const iron = ramp('#4a545d')
  for (const x of [20, 78]) p.paint(union(rect(x, 6, x + 3, 48), rect(x + 8, 28, x + 11, 48), rect(x, 27, x + 11, 30)), iron)
  for (const y of [7, 15]) p.paint(rect(9, y, 91, y + 5.5, 1.2), wood, vertical(y, y + 6, 1, 0.4))
  p.paint(rect(7, 25, 93, 29.5, 1.2), wood, flat(1))
})

export const renderSignpost = (): Raster => paintSprite(48, 56, p => {
  p.paint(rect(22.6, 20, 25.4, 56), ramp('#7d8a92'))
  p.paint(rect(6, 8, 42, 26, 3), ramp('#3f78c9'))
  p.paint(drop(14.5, 19.5, 3.1, 12.8, 0, 0.45), WHITE)
  for (const [y, right] of [[14, 36], [18.4, 32]]) p.paint(rect(21, y, right, y + 1.8, 0.9), WHITE, flat(0), { alpha: 0.9 })
})

export const renderFountain = (): Raster => paintSprite(100, 100, p => {
  const stone = ramp('#8b979d', '#bcc5c8', '#e0e5e5')
  p.paint(rect(39, 94, 61, 100, 1), stone, cylinder(50, 12))
  p.paint(polygon([[44.5, 62], [55.5, 62], [57, 95], [43, 95]], 0.5), stone, cylinder(50, 8))
  p.paint(intersect(ellipse(50, 56, 16, 10), rect(30, 56, 70, 70)), stone, cylinder(50, 17))
  p.paint(rect(33, 54, 67, 57.5, 1.6), stone, flat(1))
  const arc = Array.from({ length: 9 }, (_, i): Point => [43 + i * 1.8, 53 - Math.sin((i / 8) * Math.PI) * 8])
  p.paint(polyline(arc, 1), ramp('#a9d6ee'))
  p.paint(polyline([[41, 55], [41, 52], [43, 51.6]], 1.1), stone, flat(0))
})

/** Bloomington's two water towers, in the light of the day. */
export function renderWaterTower(kind: 1 | 2, day: number): Raster {
  const { tower, sky } = DAY_INKS[day]
  const band = (p: Painter, shape: Shape, alpha = 0.5) => p.paint(shape, [tower[0]], flat(0), { alpha })
  return paintSprite(400, 400, p => {
    if (kind === 1) {
      const cx = 200
      const column = rect(152, 140, 248, 400)
      p.paint(column, tower, cylinder(cx, 58))
      for (let x = 164; x < 248; x += 12) band(p, rect(x, 150, x + 1.2, 400), 0.35)
      p.paint(rect(152, 140, 248, 172), [tower[0]], flat(0), { alpha: (_x, y) => 0.55 * clamp(1 - (y - 154) / 18) })
      for (const [x, top] of [[176, 20], [226, 10]]) p.paint(rect(x, top, x + 1.6, 50), [tower[0]])
      const tank = polygon([[132, 52], [268, 52], [284, 64], [284, 110], [252, 154], [148, 154], [116, 110], [116, 64]], 3)
      p.paint(tank, tower, (x, y, d, s) => cylinder(cx, 100)(x, y, d, s) - Math.max(0, y - 110) / 150)
      band(p, intersect(tank, rect(100, 110, 300, 111.4)))
      p.paint(rect(130, 42, 270, 43.4), [tower[0]])
      for (let x = 131; x < 271; x += 17) p.paint(rect(x, 42, x + 1.2, 52), [tower[0]])
      p.paint(drop(200, 90, 10.5, 69, 0, 0.45), WATER, vertical(68, 100, 1, 0.2))
      return
    }
    const cx = 199
    const back = [mix(tower[0], sky[1], 0.25)]
    for (const x of [172, 226]) p.paint(rect(x - 3, 100, x + 3, 400), back)
    for (const [left, right] of [[122, 146], [252, 276]]) {
      for (let y = 140; y < 400; y += 76) {
        p.paint(union(polyline([[left, y], [right, y + 76]], 0.8), polyline([[right, y], [left, y + 76]], 0.8)), [tower[0]], flat(0), { alpha: 0.7 })
        p.paint(rect(left, y + 75, right, y + 77), [tower[0]])
      }
    }
    p.paint(rect(185, 110, 213, 400), tower, cylinder(cx, 16))
    for (const x of [122, 146, 252, 276]) p.paint(rect(x - 3.6, 90, x + 3.6, 400), tower, cylinder(x, 4.4))
    p.paint(ellipse(cx, 108, 34, 17), tower, vertical(100, 128, 0.3, 0))
    p.paint(rect(cx - 5, 18, cx + 5, 28, 2), [tower[0]])
    p.paint(ellipse(cx, 72, 101, 48), tower, ball(cx, 70, 112, 58))
    band(p, intersect(ellipse(cx, 72, 101, 48), rect(90, 79, 310, 80.6)))
    p.paint(drop(cx, 60, 9.4, 41, 0, 0.45), WATER, vertical(40, 70, 1, 0.2))
  })
}
