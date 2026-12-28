import { circle, clamp, custom, drop, ellipse, grow, intersect, line, polygon, polyline, rect, subtract, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, Painter, paintSprite, ramp, rounded, textured, vertical, type Ramp, type Raster } from './raster'
import { createRandom, noise } from './noise'

const BARK = ramp('#3b2415', '#5a3820', '#7c5230', '#a07044', '#c4965f')
const STONE = ramp('#515a68', '#707b8a', '#949eac', '#b9c1cb', '#dde2e8')
const STEEL = ramp('#3f4a5a', '#64707f', '#929dab', '#c1c9d2', '#eef1f4')
const WATER = ramp('#4fb4ea', '#8bd6f8', '#d4f3ff')
const WHITE = ramp('#ffffff')

const FOLIAGE = {
  oak: ramp('#1c4420', '#2a6128', '#3f8431', '#5fa83e', '#8ccb54', '#c3e97f'),
  maple: ramp('#24501c', '#3a7424', '#5a9a30', '#83bd42', '#b0da62', '#dcf29a'),
  pine: ramp('#0f3530', '#174c3f', '#23684e', '#38875d', '#5ba975', '#94cf9b'),
}

const TREE_WIDTH = 150
const TREE_HEIGHT = 200

function leafyTree(p: Painter, colors: Ramp, seed: number) {
  const random = createRandom(seed)
  const cx = 77
  // Trunk and branches reach up into the leaves
  const trunk = union(
    polyline([[cx + 1, 197], [cx - 2, 160], [cx + 1, 120], [cx, 95]], 8, 4),
    polygon([[cx - 14, 198], [cx - 6, 182], [cx + 7, 182], [cx + 15, 198]], 1),
  )
  p.paint(trunk, BARK, textured(cylinder(cx, 11), 0.55, 2.2, 14, seed))
  for (const [x, y] of [[cx - 30, 100], [cx + 30, 96], [cx - 14, 80], [cx + 18, 76]]) {
    p.paint(polyline([[cx, 138], [(cx + x) / 2, (140 + y) / 2], [x, y]], 3.4, 1.4), BARK, rounded(4))
  }

  // Clumps of leaves, painted from the back (bottom) of the crown to the front
  const crown = { x: cx, y: 82, rx: 50, ry: 42 }
  const clumps = Array.from({ length: 30 }, () => {
    const a = random.between(0, Math.PI * 2)
    const reach = Math.sqrt(random.next())
    return {
      x: crown.x + Math.cos(a) * reach * crown.rx * 0.82,
      y: crown.y + Math.sin(a) * reach * crown.ry * 0.82,
      r: random.between(12, 18),
      seed: Math.floor(random.next() * 1000),
    }
  }).sort((a, b) => b.y - a.y)
  const crownLight = ball(crown.x, crown.y, crown.rx + 12, crown.ry + 14)
  clumps.forEach(clump => {
    const round = circle(clump.x, clump.y, clump.r)
    const leafy: Shape = {
      d: (x, y) => round.d(x, y) + (noise(x / 2.6, y / 2.6, clump.seed) - 0.5) * 8,
      box: grow(round, 4).box,
    }
    const clumpLight = rounded(clump.r)
    p.paint(leafy, colors, (x, y, d, s) => {
      const local = clumpLight(x, y, round.d(x, y), { ...s, shape: round })
      return local * 0.62 + crownLight(x, y, d, s) * 0.42 - 0.08 + (noise(x / 1.7, y / 1.7, clump.seed + 1) - 0.5) * 0.4
    }, { dither: 0.7 })
  })
}

function pineTree(p: Painter, colors: Ramp, seed: number) {
  const cx = 75
  p.paint(polygon([[cx - 7, 198], [cx - 5, 160], [cx + 5, 160], [cx + 7, 198]], 1), BARK, textured(cylinder(cx, 8), 0.5, 2, 12, seed))
  for (let tier = 0; tier < 6; tier++) {
    const bottom = 176 - tier * 24
    const top = bottom - 46 + tier * 1.5
    const half = 49 - tier * 7.2
    const tip: Point = [cx, top]
    const boughs: Shape = custom([cx - half - 3, top, cx + half + 3, bottom + 8], (x, y) => {
      const t = clamp((y - top) / (bottom - top))
      const sag = Math.abs(x - cx) / half
      const fringe = noise(x / 2.4, tier * 9, seed) * 9
      return Math.max(Math.abs(x - cx) - half * t ** 0.85 - noise(y / 2.5, tier, seed) * 4, y - bottom - sag * 5 + fringe)
    })
    p.paint(boughs, colors, (x, y) => {
      const across = (x - tip[0]) / (half + 4)
      const down = (y - top) / (bottom - top)
      return 0.62 - across * 0.4 - down * 0.28 + (noise(x / 1.6, y / 3.2, seed + tier) - 0.5) * 0.6
    }, { dither: 0.7 })
  }
}

/** Three kinds of tree; `seed` changes how each one grows. */
export function renderTree(kind: keyof typeof FOLIAGE, seed: number): Raster {
  return paintSprite(TREE_WIDTH, TREE_HEIGHT, (p, raster) => {
    if (kind === 'pine') pineTree(p, FOLIAGE.pine, seed)
    else leafyTree(p, FOLIAGE[kind], seed)
    raster.outline(0.45)
  })
}

export function renderCloud(seed: number): Raster {
  const colors = ramp('#a9c4de', '#c6d9eb', '#e0ebf6', '#f3f8fc', '#ffffff')
  return paintSprite(150, 56, p => {
    const random = createRandom(seed)
    const puffs = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8
      const swell = Math.sin(t * Math.PI)
      return circle(20 + t * 110, 42 - swell * random.between(6, 17), 7 + swell * random.between(7, 13))
    })
    const base = rect(12, 38, 138, 50, 6)
    const cloud = intersect(union(base, ...puffs), rect(0, 0, 150, 50))
    puffs.sort((a, b) => a.box[1] - b.box[1])
    p.paint(cloud, colors, vertical(16, 52, 0.95, 0))
    puffs.forEach(puff => p.paint(puff, colors, (x, y, d, s) =>
      rounded(12)(x, y, d, s) * 0.75 + 0.34 - Math.max(0, y - 34) / 24, { clip: cloud }))
  })
}

export function renderBench(): Raster {
  const wood = ramp('#4a2a12', '#6f431e', '#96602e', '#bd8447', '#e0ae6e')
  const iron = ramp('#1d222c', '#343c4a', '#566072', '#8792a4')
  return paintSprite(100, 50, (p, raster) => {
    for (const x of [17, 78]) {
      p.paint(polyline([[x + 2, 46], [x + 2, 28], [x, 5]], 1.8), iron, rounded(2))
      p.paint(polyline([[x + 9, 46], [x + 8, 30]], 1.8), iron, rounded(2))
      p.paint(rect(x - 2, 44.5, x + 13, 47, 1), iron, flat(0.4))
      p.paint(polyline([[x, 20], [x + 9, 19], [x + 10, 30]], 1.4), iron, rounded(2))
    }
    const plank = (left: number, top: number, right: number, bottom: number, seed: number) =>
      p.paint(rect(left, top, right, bottom, 1), wood, textured(vertical(top, bottom, 0.85, 0.3), 0.7, 14, 1.2, seed))
    ;[5, 11, 17].forEach((y, i) => plank(8, y, 92, y + 4.6, i))
    plank(6, 26, 94, 29.4, 5)
    plank(5, 30.4, 95, 34, 6)
    for (const x of [18, 80]) for (const y of [7.2, 13.2, 19.2]) p.paint(circle(x, y, 0.9), iron, flat(1))
    raster.outline(0.45)
  })
}

export function renderSignpost(): Raster {
  const board = ramp('#0f4f8c', '#1a6fbd', '#2f91de', '#63b8f2')
  return paintSprite(48, 56, (p, raster) => {
    p.paint(rect(21.5, 20, 26.5, 54), BARK, textured(cylinder(24, 3), 0.5, 1.6, 8))
    p.paint(ellipse(24, 53, 8, 2.2), ramp('#3f8431', '#6fae48'), rounded(3))
    p.paint(rect(5, 7, 43, 24, 2.5), WHITE)
    p.paint(rect(6.6, 8.6, 41.4, 22.4, 1.6), board, vertical(8, 23, 0.85, 0.2))
    p.paint(drop(13.5, 17, 3, 10.4), WHITE)
    for (const [y, right] of [[12, 37], [15.4, 34], [18.8, 36]]) p.paint(rect(20, y, right, y + 1.4), WHITE)
    raster.outline(0.45)
  })
}

export function renderFountain(): Raster {
  return paintSprite(100, 100, (p, raster) => {
    // Water arcs out of the spout and back into the bowl
    const arc = Array.from({ length: 9 }, (_, i): Point => {
      const t = i / 8
      return [43 + t * 15, 51 - Math.sin(t * Math.PI) * 11 + t * 3]
    })
    p.paint(rect(36, 92, 64, 98, 1.5), STONE, textured(cylinder(50, 15), 0.3, 3))
    p.paint(rect(40, 88, 60, 93, 1), STONE, cylinder(50, 11))
    p.paint(polygon([[43, 62], [57, 62], [58.5, 89], [41.5, 89]]), STONE, textured(cylinder(50, 9), 0.35, 3, 6))
    p.paint(rect(47.5, 66, 52.5, 84, 2), STONE, flat(0.1), { alpha: 0.5 })
    p.paint(polygon([[33, 55], [67, 55], [59, 64], [41, 64]], 1), STONE, cylinder(50, 18))
    p.paint(ellipse(50, 55, 17.5, 3.4), STEEL, rounded(3))
    p.paint(ellipse(50, 55.2, 14.5, 2.1), WATER, flat(0.2))
    p.paint(polyline(arc, 1.9, 1.5), WATER, rounded(2))
    p.paint(polyline([[41, 55], [41.5, 51], [44, 50.5]], 1.4), STEEL, rounded(2))
    for (const [x, y] of [[59, 51], [62, 49], [56, 47]]) p.paint(circle(x, y, 0.9), WATER, flat(1))
    raster.outline(0.45)
  })
}

const TOWER = ramp('#4d8ea6', '#69aec4', '#8accdc', '#aee4ee', '#d2f5f9', '#f2ffff')

function antenna(p: Painter, x: number, top: number, bottom: number) {
  p.paint(rect(x - 1.2, top, x + 1.2, bottom), STEEL, flat(0.4))
  p.paint(circle(x, top + 1.5, 2), ramp('#d62f3b', '#ff8a80'), rounded(2))
}

function towerEmblem(p: Painter, x: number, y: number, r: number) {
  const shape = drop(x, y, r, y - r * 2.1)
  p.paint(grow(shape, 2.4), WHITE)
  p.paint(shape, ramp('#1c5fae', '#2f86d6', '#5fb2ee', '#a9d8ff'), rounded(r))
}

/** The tower with a fluted column under a wide tank. */
function flutedTower(p: Painter) {
  const cx = 200
  const column = rect(150, 150, 251, 400)
  p.paint(column, TOWER, (x, y, d, s) => {
    const flute = Math.sin(((x - cx) / 7.2) * Math.PI) * 0.16
    return cylinder(cx, 56)(x, y, d, s) * 0.95 + flute
  })
  p.paint(rect(150, 150, 251, 174), ramp('#3a7389'), flat(0), { alpha: 0.4 })
  for (let y = 190; y < 400; y += 52) p.paint(rect(150, y, 251, y + 1.4), TOWER, flat(0.05), { alpha: 0.6 })
  antenna(p, 151, 4, 52)
  antenna(p, 226, 1, 52)
  antenna(p, 208, 30, 52)
  antenna(p, 240, 26, 52)
  const tank = polygon([[128, 49], [272, 49], [286, 58], [286, 112], [255, 157], [146, 157], [115, 112], [115, 58]], 2)
  p.paint(tank, TOWER, (x, y, d, s) => cylinder(cx, 96)(x, y, d, s) * 1.02 - Math.max(0, y - 112) / 130)
  for (const y of [74, 113]) p.paint(rect(112, y, 289, y + 1.6), TOWER, flat(0), { alpha: 0.55, clip: tank })
  for (const x of [146, 172, 229, 255]) p.paint(rect(x, 50, x + 1.2, 113), TOWER, flat(0.1), { alpha: 0.35, clip: tank })
  towerEmblem(p, 200, 97, 11)
  // Railing round the roof
  p.paint(rect(128, 38, 272, 39.6), STEEL, flat(0.45))
  for (let x = 130; x < 273; x += 12) p.paint(rect(x, 38, x + 1.4, 49), STEEL, flat(0.45))
  p.paint(rect(195, 372, 214, 400, 2), STEEL, vertical(372, 400, 0.4, 0.1))
}

/** The older tower: a rounded tank on braced legs around a central riser. */
function leggedTower(p: Painter) {
  const cx = 199
  const leg = (x: number, r: number, shade: number) =>
    p.paint(rect(x - r, 100, x + r, 400), TOWER, (px, y, d, s) => cylinder(x, r)(px, y, d, s) * shade)
  const brace = (left: number, right: number, shade: number) => {
    for (let y = 128; y < 400; y += 66) {
      p.paint(line(left, y, right, y + 66, 1.1), TOWER, flat(shade))
      p.paint(line(right, y, left, y + 66, 1.1), TOWER, flat(shade))
      p.paint(rect(left, y + 65, right, y + 67.6), TOWER, flat(shade * 0.8))
    }
  }
  brace(148, 176, 0.22)
  brace(222, 250, 0.22)
  leg(176, 4, 0.55)
  leg(222, 4, 0.55)
  brace(119, 144, 0.45)
  brace(254, 279, 0.45)
  p.paint(rect(184, 120, 214, 400), TOWER, cylinder(cx, 16))
  for (let y = 160; y < 400; y += 48) p.paint(rect(184, y, 214, y + 1.4), TOWER, flat(0), { alpha: 0.5 })
  for (const x of [119, 144, 254, 279]) leg(x, 5, 0.95)
  const tank = ellipse(cx, 72, 101, 48)
  p.paint(ellipse(cx, 112, 34, 16), TOWER, vertical(100, 128, 0.35, 0))
  p.paint(tank, TOWER, (x, y, d, s) => ball(cx, 72, 106, 52)(x, y, d, s) * 1.06)
  for (const k of [-0.62, -0.25, 0.25, 0.62]) {
    const seam = subtract(ellipse(cx, 72, Math.abs(101 * k) + 0.8, 48), ellipse(cx, 72, Math.abs(101 * k) - 0.6, 48))
    p.paint(intersect(seam, k < 0 ? rect(90, 20, cx, 122) : rect(cx, 20, 310, 122)), TOWER, flat(0), { alpha: 0.32 })
  }
  // Catwalk
  p.paint(rect(97, 78, 301, 82, 1), STEEL, vertical(78, 82, 0.8, 0.2))
  p.paint(rect(97, 69, 301, 70.4), STEEL, flat(0.5))
  for (let x = 99; x < 301; x += 11) p.paint(rect(x, 69, x + 1.3, 79), STEEL, flat(0.5))
  towerEmblem(p, cx, 58, 8.5)
  p.paint(rect(cx - 6, 20, cx + 6, 26, 2), STEEL, cylinder(cx, 7))
  antenna(p, cx, 8, 21)
}

export function renderWaterTower(kind: 1 | 2): Raster {
  return paintSprite(400, 400, (p, raster) => {
    if (kind === 1) flutedTower(p)
    else leggedTower(p)
    raster.outline(0.5)
  })
}

