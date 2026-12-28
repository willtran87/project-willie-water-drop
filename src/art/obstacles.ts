import { circle, ellipse, grow, intersect, line, polygon, polyline, rect, type Point } from './shapes'
import { ball, cylinder, flat, Painter, paintSprite, ramp, rgb, rounded, textured, type Ramp, type Raster, type Shade } from './raster'
import { createRandom, noise } from './noise'

export const METER_FRAMES = 8
export const ROOT_FRAMES = 4

const IRON = ramp('#5c0a18', '#8c1322', '#b91e2e', '#d93440', '#ef5f5c', '#ff9b8c')
const CHAIN = ramp('#4a5262', '#8d97a6', '#d7dee6')
const RUST = ramp('#7a3a1c')
const WHITE = ramp('#ffffff')
const INK = ramp('#1a1f30')

// Real hydrants use the bonnet colour to show how much water they can deliver.
const BONNETS: readonly Ramp[] = [
  IRON,
  ramp('#74808f', '#9aa6b4', '#c1cbd6', '#e2e8ee', '#ffffff'),
  ramp('#123f7a', '#1c5fae', '#2f86d6', '#63b3ee', '#b5e0fb'),
  ramp('#8a5206', '#c47d0c', '#f0a81f', '#ffcf55', '#ffeeb0'),
]

interface Hydrant {
  x: number
  /** Height as a fraction of the full-size drawing. */
  scale: number
}

/** Draws one hydrant in 50x96 units, standing on the bottom edge. */
function hydrant(p: Painter, seed: number) {
  const random = createRandom(seed)
  const bonnet = random.pick(BONNETS)
  const cx = 25
  const worn = (shade: Shade): Shade => textured(shade, 0.2, 5, 9, seed)

  // Base flange with bolts
  p.paint(rect(5, 86, 45, 93, 1.5), IRON, worn(cylinder(cx, 24)))
  p.paint(rect(9, 80, 41, 87, 1.5), IRON, worn(cylinder(cx, 20)))
  p.paint(rect(9, 86, 41, 87.4), IRON, flat(0))
  for (const x of [11, 20, 30, 39]) p.paint(rect(x - 2, 83.5, x + 2, 86.5, 1), CHAIN, rounded(2))

  // Side outlets sit behind the barrel
  for (const side of [-1, 1]) {
    const at = (d: number) => cx + side * d
    const box = (from: number, to: number, top: number, bottom: number) =>
      rect(Math.min(at(from), at(to)), top, Math.max(at(from), at(to)), bottom, 1.2)
    p.paint(box(10, 18, 33, 47), IRON, (_x, y) => 0.95 - Math.abs(y - 37) / 12)
    p.paint(box(17, 21, 30.5, 49.5), bonnet, (_x, y) => 0.95 - Math.abs(y - 36) / 15)
    p.paint(box(20.5, 22.5, 36.5, 43.5), bonnet, flat(0.35))
  }

  // Barrel, with a collar below the bonnet and another above the base
  p.paint(rect(12, 22, 38, 82), IRON, worn(cylinder(cx, 14)))
  p.paint(rect(10, 71, 40, 75, 1), IRON, cylinder(cx, 16))
  p.paint(rect(12, 75, 38, 76.2), IRON, flat(0))
  p.paint(rect(9, 21, 41, 27, 1.5), IRON, cylinder(cx, 17))
  p.paint(rect(12, 27, 38, 28.4), IRON, flat(0))
  for (const x of [13, 21, 29, 37]) p.paint(circle(x, 24, 1.3), CHAIN, rounded(1.6))

  // Bonnet and operating nut
  p.paint(intersect(ellipse(cx, 21.5, 14, 14), rect(0, 0, 50, 21.5)), bonnet, ball(cx, 21.5, 15, 15))
  for (const x of [17, 25, 33]) p.paint(line(cx + (x - cx) * 0.45, 9.5, x, 20.5, 0.6), bonnet, flat(0.12), { alpha: 0.65 })
  p.paint(rect(21, 4.5, 29, 9.5, 1), bonnet, cylinder(cx, 5))
  p.paint(rect(22.5, 2.5, 27.5, 5.5, 0.8), CHAIN, cylinder(cx, 3))

  // Front outlet, hanging on its safety chain
  p.paint(polyline([[16, 30], [14.5, 36], [16, 42], [19, 45]], 0.8), CHAIN, (_x, y) => (Math.floor(y / 1.6) % 2 ? 0.9 : 0.1))
  p.paint(circle(cx, 41, 9.6), IRON, flat(0))
  p.paint(circle(cx, 41, 8.6), bonnet, rounded(4))
  p.paint(circle(cx, 41, 5.4), bonnet, flat(0.15))
  p.paint(circle(cx, 41, 4.6), bonnet, rounded(3))
  const nut = polygon(Array.from({ length: 5 }, (_, i): Point => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(a) * 2.4, 41 + Math.sin(a) * 2.4]
  }))
  p.paint(nut, CHAIN, rounded(2))

  // Weathering
  for (let i = 0; i < 5; i++) {
    const x = random.between(14, 36)
    const y = random.between(52, 78)
    p.paint(ellipse(x, y, random.between(0.8, 2.2), random.between(0.6, 1.4)), RUST, flat(0), { alpha: 0.55 })
  }
  p.paint(rect(16.5, 30, 18, 70, 0.7), WHITE, flat(0), { alpha: 0.28 })
}

function renderHydrants(width: number, height: number, hydrants: readonly Hydrant[], seed: number): Raster {
  return paintSprite(width, height, (_p, raster) => {
    hydrants.forEach(({ x, scale }, i) => {
      hydrant(new Painter(raster, { x: x - 25 * scale, y: height - 2 - 94 * scale, scale }), seed * 7 + i)
    })
    raster.outline()
    raster.halo()
  })
}

const SMALL = 0.66
const BIG = 0.94

export const renderHydrantSprite: Record<string, (seed: number) => Raster> = {
  'obsticle-1': seed => renderHydrants(34, 70, [{ x: 17, scale: SMALL }], seed),
  'obsticle-2': seed => renderHydrants(68, 70, [{ x: 17, scale: SMALL }, { x: 51, scale: SMALL }], seed),
  'obsticle-3': seed => renderHydrants(102, 70, [{ x: 17, scale: SMALL }, { x: 51, scale: 0.58 }, { x: 85, scale: SMALL }], seed),
  'obsticle-4': seed => renderHydrants(50, 96, [{ x: 25, scale: BIG }], seed),
  'obsticle-5': seed => renderHydrants(100, 96, [{ x: 26, scale: BIG }, { x: 74, scale: BIG }], seed),
  'obsticle-6': seed => renderHydrants(150, 98, [{ x: 25, scale: BIG }, { x: 60, scale: 0.62 }, { x: 96, scale: BIG }, { x: 131, scale: 0.62 }], seed),
}

/** A tumbling water meter: a dial between two pipe couplings. */
export function renderWaterMeter(frame: number): Raster {
  const casing = ramp('#0d2f6e', '#1749a0', '#2166cc', '#3f8be6', '#7db8f7', '#c2e0ff')
  const brass = ramp('#6e4310', '#a8701c', '#d9a136', '#f5cd6c', '#fff0b8')
  const dial = ramp('#c3cedb', '#e6edf4', '#ffffff')
  const needle = ramp('#c81e2b')
  return paintSprite(90, 90, (p, raster) => {
    for (const side of [-1, 1]) {
      const span = (from: number, to: number, half: number, r = 1) =>
        rect(Math.min(side * from, side * to), -half, Math.max(side * from, side * to), half, r)
      p.paint(span(18, 34, 6.5), casing, rounded(7))
      p.paint(span(25, 30, 8.5), brass, rounded(4))
      p.paint(span(33, 40, 7.6, 1.5), brass, rounded(5))
      p.paint(span(36.2, 37.2, 7.6), brass, flat(0))
    }
    const body = polygon(Array.from({ length: 8 }, (_, i): Point => {
      const a = ((i + 0.5) / 8) * Math.PI * 2
      return [Math.cos(a) * 22, Math.sin(a) * 20]
    }), 1.5)
    p.paint(body, casing, rounded(9))
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2
      p.paint(circle(Math.cos(a) * 19.4, Math.sin(a) * 17.6, 1.4), brass, rounded(1.6))
    }
    p.paint(circle(0, 0, 16), INK)
    p.paint(circle(0, 0, 15), dial, rounded(4))
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      const inner = i % 5 === 0 ? 10.4 : 12
      p.paint(line(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * 13.4, Math.sin(a) * 13.4, i % 5 === 0 ? 0.7 : 0.45), INK)
    }
    // Number wheels
    p.paint(rect(-8, 3.5, 8, 9, 0.8), INK)
    for (let i = 0; i < 4; i++) {
      p.paint(rect(-7 + i * 3.6, 4.5, -4.2 + i * 3.6, 8), i === 3 ? needle : dial, flat(1))
      p.paint(rect(-6 + i * 3.6, 5.2, -5.2 + i * 3.6, 7.3), i === 3 ? WHITE : INK)
    }
    const sweep = -Math.PI / 2 + 0.6
    p.paint(line(0, -1.5, Math.cos(sweep) * 10.5, -1.5 + Math.sin(sweep) * 10.5, 1, 0.4), needle)
    p.paint(circle(0, -1.5, 1.8), INK)
    raster.outline()
    raster.halo()
  }, { x: 45, y: 45, rotate: (frame / METER_FRAMES) * Math.PI * 2 })
}

/** Tree roots dug out of a pipe: branches that fork at random from a muddy core. */
export function renderRootBall(frame: number): Raster {
  const root = ramp('#3d2413', '#5f3a1e', '#87562f', '#ae7a48', '#d3a470')
  const soil = ramp('#2c1a10', '#46291a', '#5f3b25', '#7a5034')
  return paintSprite(92, 77, (p, raster) => {
    const random = createRandom(5)
    const grow1 = (x: number, y: number, angle: number, width: number, depth: number) => {
      const points: Point[] = [[x, y]]
      for (let i = 0; i < 4; i++) {
        angle += random.between(-0.5, 0.5)
        x += Math.cos(angle) * 4
        y += Math.sin(angle) * 3.4
        points.push([x, y])
      }
      p.paint(polyline(points, width, width * 0.7), root, rounded(width * 1.2))
      if (depth === 0) return
      for (const turn of [-0.6, 0.55]) grow1(x, y, angle + turn + random.between(-0.25, 0.25), width * 0.68, depth - 1)
    }
    const count = 11
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + random.between(-0.2, 0.2)
      grow1(Math.cos(a) * 9, Math.sin(a) * 8, a, 2.7, 1)
    }
    const core = ellipse(0, 0, 18, 15)
    const lumpy = { ...grow(core, 4), d: (x: number, y: number) => core.d(x, y) - noise(x / 4, y / 4, 3) * 5 }
    p.paint(lumpy, soil, textured(rounded(15), 0.5, 2.5))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      grow1(Math.cos(a) * 4, Math.sin(a) * 3, a + 1, 1.9, 0)
    }
    raster.outline()
    raster.halo()
  }, { x: 46, y: 38.5, rotate: (frame / ROOT_FRAMES) * Math.PI * 2 * 0.12 })
}

/** A traffic cone; decoration only. */
export function renderTrafficCone(): Raster {
  const orange = ramp('#a83a08', '#d9560f', '#f77b24', '#ffa457', '#ffd1a0')
  return paintSprite(32, 44, (p, raster) => {
    const cone = polygon([[14.2, 6], [17.8, 6], [25, 37], [7, 37]], 0.8)
    p.paint(rect(3, 36, 29, 41, 1.5), orange, cylinder(16, 16))
    p.paint(cone, orange, cylinder(16, 9))
    for (const y of [15, 25]) {
      p.paint(rect(4, y, 28, y + 5), ramp('#b9c4d2', '#e2e9f0', '#ffffff'), cylinder(16, 8), { clip: cone })
    }
    p.paint(rect(3, 40, 29, 41), [rgb('#5a2408')])
    raster.outline()
  })
}

