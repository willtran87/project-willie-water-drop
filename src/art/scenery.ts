import { circle, clamp, custom, drop, ellipse, intersect, length, line, polygon, polyline, rect, subtract, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, mix, paintSprite, ramp, rgb, vertical, type Painter, type Ramp, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'
import { DAY_INKS } from './palette'
import type { TreeKind } from './places'
import { place } from './toon'
import { WATER } from './willie'

const WHITE = ramp('#ffffff')

/** The same shape moved over, for cutting crisp areas of light and shade. */
const shifted = (shape: Shape, dx: number, dy: number): Shape => ({
  d: (x, y) => shape.d(x - dx, y - dy),
  box: [shape.box[0] + dx, shape.box[1] + dy, shape.box[2] + dx, shape.box[3] + dy],
})

/** A short curled stroke, for hinting at leaves and tufts. */
export const curl = (x: number, y: number, r: number, weight = r * 0.16): Shape =>
  custom([x - r - weight, y - r - weight, x + r + weight, y + r * 0.3], (px, py) => {
    const [dx, dy] = [px - x, py - y]
    // Thinner towards its right-hand end
    return Math.max(Math.abs(length(dx, dy) - r) - weight * (1 - 0.35 * (dx / r + 1)), dy - r * 0.3)
  })

/** The colour of the lines in a background, which are softer than the ink on the characters. */
const pencil = (color: RGB): RGB => mix(color, [28, 22, 34], 0.5)

/** A mass of leaves, washed in three tones and scribbled over with a brush. Slender trees need a shorter `reach`. */
function leaves(p: Painter, mass: Shape, [shade, body, light]: Ramp, seed: number, reach = 1) {
  p.paint(mass, [shade], flat(0), { outline: { color: pencil(shade), weight: 0.9 } })
  p.paint(intersect(mass, shifted(mass, -8 * reach, -9 * reach)), [body])
  p.paint(intersect(mass, shifted(mass, -25 * reach, -27 * reach)), [light], flat(0), { alpha: 0.85 })
  const random = createRandom(seed + 500)
  const [left, top, right, bottom] = mass.box
  const inside = shifted(mass, 0, 0)
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [random.between(left, right), random.between(top, bottom), random.between(3.4, 6.5)]
    if (inside.d(x, y) > -r) continue
    // The strokes are dark where the light falls, and light where it doesn't
    const isLit = shifted(mass, -8 * reach, -9 * reach).d(x, y) < 0
    p.paint(curl(x, y, r), [isLit ? shade : body], flat(0), { alpha: isLit ? 0.6 : 0.75 })
  }
}

type Cluster = readonly [x: number, y: number, r: number]

const CROWNS: Record<'oak' | 'maple' | 'birch', { clusters: readonly Cluster[]; reach?: number }> = {
  oak: { clusters: [[75, 62, 34], [44, 80, 25], [106, 78, 26], [60, 98, 23], [92, 99, 22], [30, 97, 15], [121, 97, 14]] },
  maple: { clusters: [[75, 48, 24], [58, 66, 24], [92, 68, 25], [75, 86, 31], [52, 98, 20], [98, 100, 20], [75, 112, 22]] },
  birch: { clusters: [[76, 30, 14], [66, 48, 17], [86, 50, 17], [60, 70, 16], [76, 70, 20], [93, 74, 16], [62, 92, 15], [80, 96, 19], [94, 96, 12], [74, 112, 13]], reach: 0.66 },
}

function pine(p: Painter, [shade, body, light]: Ramp, trunk: RGB) {
  p.paint(rect(71.6, 170, 78.4, 204), [trunk], flat(0), { outline: { color: pencil(trunk), weight: 0.8 } })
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
    p.paint(tier, [shade], flat(0), { outline: { color: pencil(shade), weight: 0.8 } })
    p.paint(intersect(tier, shifted(tier, -7, -5)), [body])
    const [left, top, right, bottom] = tier.box
    // Needles hang from the edge of every tier
    for (let x = left + 9; x < right - 6; x += 7.5) p.paint(line(x, bottom - 9, x + (x - 75) * 0.09, bottom - 4 - ((right - left) / 80), 0.8, 0.3), [x < 75 ? shade : body], flat(0), { alpha: 0.65, clip: tier })
    p.paint(line(75 - 3, top + 14, 75 - (right - left) * 0.2, bottom - 14, 1.3, 0.4), [light], flat(0), { alpha: 0.75, clip: tier })
  }
}

/** A tall flame of leaves. */
function poplar(p: Painter, foliage: Ramp, trunk: RGB, seed: number) {
  p.paint(rect(72, 150, 78, 204), [trunk], flat(0), { outline: { color: pencil(trunk), weight: 0.8 } })
  const [top, bottom] = [8, 172]
  const half = (y: number) => {
    const t = clamp((y - top) / (bottom - top))
    return 24 * Math.sin(Math.PI * t ** 0.8) ** 0.75 + (noise(y / 9, 0, seed) - 0.5) * 3.4
  }
  const outline = custom([46, top - 4, 104, bottom + 2], (x, y) => Math.max(Math.abs(x - 75) - half(y), top - y, y - bottom) * 0.9)
  leaves(p, outline, foliage, seed, 0.62)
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
  p.paint(polyline([[75, 202], [72, 160], [76, 100]], 5.2, 3.4), [trunk], flat(0), { outline: { color: pencil(trunk), weight: 0.8 } })
  const front = curtain(98, 14, 0)
  leaves(p, front, foliage, seed, 0.85)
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
    // Trunks lean and swell like everything else in a cartoon
    const stem = isBirch ? polyline([[75, 202], [73, 150], [76, 108]], 3.2, 2.2) : union(polyline([[75, 202], [71.5, 172], [76, 142], [74, 108]], 5.6, 3), polygon([[66, 201], [71, 184], [80, 184], [85, 201]], 2))
    const branches = isBirch ? [] : [[50, 104], [100, 106]].map(([x, y]) => polyline([[75, 148], [(75 + x) / 2, 130], [x, y]], 2.8, 1.4))
    const stemLine = { color: pencil(bark), weight: 0.8 }
    for (const part of [...branches, stem]) p.paint(part, [bark], flat(0), { outline: stemLine })
    for (const part of [...branches, stem]) p.paint(part, [bark])
    if (!isBirch) p.paint(union(curl(74.5, 171, 3), line(72, 158, 73, 150, 0.6, 0.3)), [pencil(bark)], flat(0), { alpha: 0.7 })
    if (isBirch) for (const [y, side] of [[190, -1], [176, 1], [161, -1], [149, 1], [137, -1]]) p.paint(line(74, y, 74 + side * 2.8, y - 0.4, 1, 0.5), [trunk])
    const loose = reach ?? 1
    leaves(p, union(...clusters.map(([x, y, r]) =>
      circle(x + random.between(-4, 4) * loose, y + random.between(-3, 3) * loose, r * random.between(0.94, 1.06)))), foliage, seed, reach)
  }, { wash: 1 })
}

/** A cloud with its cheeks full of wind, or asleep on its feet. */
function cloudFace(p: Painter, x: number, y: number, color: RGB, isPuffing: boolean) {
  const pen = [color]
  for (const side of [-1, 1]) {
    p.paint(place(curl(0, 0, 3.6, 0.85), x + side * 8, y - 2, Math.PI), pen)
    p.paint(ellipse(x + side * 14, y + 3, 4.2, 2.7), [rgb('#ee7258')], flat(0), { alpha: 0.34 })
  }
  if (isPuffing) {
    p.paint(subtract(ellipse(x, y + 5, 2.6, 2.9), ellipse(x, y + 5, 1.2, 1.5)), pen)
    for (const [dx, dy, long] of [[-9, 6.5, 8], [-7, 9.4, 5]]) p.paint(rect(x + dx - long, y + dy, x + dx, y + dy + 0.9, 0.45), pen, flat(0), { alpha: 0.6 })
  } else p.paint(place(curl(0, 0, 4.4, 0.9), x, y + 2, Math.PI), pen)
}

/** Billowing clouds with curls in them, sitting on a flat base. */
export function renderCloud(variant: number, day: number): Raster {
  const { cloud, sky } = DAY_INKS[day]
  const puffs = [
    [[24, 38, 12], [46, 29, 16], [74, 22, 19], [101, 28, 17], [126, 36, 12]],
    [[20, 41, 9], [42, 35, 13], [68, 25, 17], [96, 20, 18], [124, 28, 16], [149, 38, 11]],
    [[24, 40, 10], [48, 27, 17], [76, 31, 14], [101, 38, 10]],
  ][variant % 3]
  const [first, last] = [puffs[0], puffs[puffs.length - 1]]
  const shadow = mix(cloud[0], sky[1], 0.35)
  return paintSprite(172, 56, p => {
    const line = { color: mix(shadow, pencil(cloud[0]), 0.45), weight: 0.7 }
    const base = rect(first[0] - first[2], 38, last[0] + last[2], 51, 6.5)
    // Filled in behind the puffs, so that no sky shows between them and the base
    const middle = rect(first[0], 33, last[0], 45, 4)
    const shape = intersect(union(base, middle, ...puffs.map(([x, y, r]) => circle(x, y, r))), rect(0, 0, 172, 51))
    p.paint(shape, [shadow, ...cloud], vertical(12, 50, 1, 0.1), { outline: line })
    p.paint(intersect(shape, shifted(shape, -4, -6)), [cloud[1]], flat(0), { alpha: 0.8 })
    for (const [i, [x, y, r]] of puffs.entries()) {
      if (i === 0 || i === puffs.length - 1) continue
      // Two arcs, one inside the other, make a swirl
      p.paint(union(curl(x, y, r * 0.58, 1), curl(x + r * 0.2, y + r * 0.06, r * 0.3, 0.8)), [line.color], flat(0), { alpha: 0.7, clip: shape })
    }
    // The smallest has no room for a face
    if (variant < 2) cloudFace(p, variant ? 82 : 74, 37, mix(line.color, pencil(cloud[0]), 0.6), variant === 0)
  }, { wash: 0.45 })
}

/** Street furniture is painted like the scenery, but with a firmer line, as it is closer. */
export const FURNITURE = { wash: 0.6, contour: { color: rgb('#33303f'), weight: 0.85 } }

export const renderBench = (): Raster => paintSprite(100, 50, p => {
  const wood = ramp('#8f6a48', '#b98f64')
  const iron = ramp('#4a545d')
  for (const x of [20, 78]) p.paint(union(rect(x, 6, x + 3, 48), rect(x + 8, 28, x + 11, 48), rect(x, 27, x + 11, 30)), iron)
  for (const y of [7, 15]) p.paint(rect(9, y, 91, y + 5.5, 1.2), wood, vertical(y, y + 6, 1, 0.4))
  p.paint(rect(7, 25, 93, 29.5, 1.2), wood, flat(1))
}, FURNITURE)

export const renderSignpost = (): Raster => paintSprite(48, 56, p => {
  p.paint(rect(22.6, 20, 25.4, 56), ramp('#7d8a92'))
  p.paint(rect(6, 8, 42, 26, 3), ramp('#3f78c9'))
  p.paint(drop(14.5, 19.5, 3.1, 12.8, 0, 0.45), WHITE, flat(0), { outline: false })
  for (const [y, right] of [[14, 36], [18.4, 32]]) p.paint(rect(21, y, right, y + 1.8, 0.9), WHITE, flat(0), { alpha: 0.9 })
}, FURNITURE)

export const renderFountain = (): Raster => paintSprite(100, 100, p => {
  const stone = ramp('#8b979d', '#bcc5c8', '#e0e5e5')
  p.paint(rect(39, 94, 61, 100, 1), stone, cylinder(50, 12))
  p.paint(polygon([[44.5, 62], [55.5, 62], [57, 95], [43, 95]], 0.5), stone, cylinder(50, 8))
  p.paint(intersect(ellipse(50, 56, 16, 10), rect(30, 56, 70, 70)), stone, cylinder(50, 17))
  p.paint(rect(33, 54, 67, 57.5, 1.6), stone, flat(1))
  const arc = Array.from({ length: 9 }, (_, i): Point => [43 + i * 1.8, 53 - Math.sin((i / 8) * Math.PI) * 8])
  p.paint(polyline(arc, 1), ramp('#a9d6ee'))
  p.paint(polyline([[41, 55], [41, 52], [43, 51.6]], 1.1), stone, flat(0))
}, FURNITURE)

/** Bloomington's two water towers, in the light of the day. */
export function renderWaterTower(kind: 1 | 2, day: number): Raster {
  const { tower, sky } = DAY_INKS[day]
  const band = (p: Painter, shape: Shape, alpha = 0.5) => p.paint(shape, [tower[0]], flat(0), { alpha })
  const placement = { wash: 0.7, contour: { color: mix(pencil(tower[0]), tower[0], 0.2), weight: 0.9 } }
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
  }, placement)
}
