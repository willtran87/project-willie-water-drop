import { circle, clamp, ellipse, intersect, length, line, polygon, polyline, rect, type Point } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rounded, vertical, type Painter, type Raster } from './raster'
import { createRandom } from './noise'

export const METER_FRAMES = 12
export const ROOT_FRAMES = 4

const RED = ramp('#8a1f27', '#c93833', '#e2604f')
const RED_SHADE = ramp('#7f2026')
const STEEL = ramp('#7f8b95', '#c4ccd1', '#f2f4f4')
const WHITE = ramp('#ffffff')
const INK = ramp('#26323f')

/** Draws one hydrant in 50x96 units, standing on the bottom edge. */
function hydrant(p: Painter) {
  const cx = 25
  const iron = (r: number) => cylinder(cx, r)
  // Side outlets sit behind the barrel
  for (const side of [-1, 1]) {
    const span = (from: number, to: number, top: number, bottom: number, r: number) =>
      rect(Math.min(cx + side * from, cx + side * to), top, Math.max(cx + side * from, cx + side * to), bottom, r)
    p.paint(span(9, 19, 36, 47, 1), RED, vertical(34, 49, 0.75, 0.1))
    p.paint(span(17.5, 22, 34, 49, 1.6), RED, vertical(33, 50, 1, 0.2))
  }
  // Foot, barrel and collars
  p.paint(rect(6, 87, 44, 95, 1.6), RED, iron(24))
  p.paint(rect(10, 81, 40, 88, 1.4), RED, iron(20))
  p.paint(rect(13, 22, 37, 82), RED, iron(14))
  p.paint(rect(13, 28, 37, 31), RED_SHADE, flat(0), { alpha: 0.4 })
  p.paint(rect(10, 22, 40, 28, 1.6), RED, iron(17))
  // Bonnet and operating nut
  p.paint(rect(21.5, 3, 28.5, 10, 1.4), RED, iron(5))
  p.paint(intersect(ellipse(cx, 22, 13.4, 15), rect(0, 0, 50, 22)), RED, ball(cx, 24, 15, 18))
  // Front outlet
  p.paint(circle(cx + 0.8, 43, 8.6), RED_SHADE, flat(0), { alpha: 0.45 })
  p.paint(circle(cx, 42, 8), STEEL, vertical(33, 51, 0.9, 0.35))
  p.paint(circle(cx, 42, 5), STEEL, vertical(36, 48, 0.35, 0.8))
  p.paint(circle(cx, 42, 1.9), STEEL, flat(0))
  // One long highlight down the barrel
  p.paint(rect(16.4, 53, 18.2, 76, 0.9), WHITE, flat(0), { alpha: 0.35 })
}

const row = (width: number, height: number, ...hydrants: readonly (readonly [x: number, scale: number])[]) => (): Raster =>
  paintSprite(width, height, p => {
    for (const [x, scale] of hydrants) hydrant(p.at(x - 25 * scale, height - 95.5 * scale, scale))
  })

const TALL = 0.98
const SHORT = 0.7

export const HYDRANTS: Record<string, () => Raster> = {
  'obsticle-1': row(34, 70, [17, SHORT]),
  'obsticle-2': row(68, 70, [17, SHORT], [51, SHORT]),
  'obsticle-3': row(102, 70, [17, SHORT], [51, 0.6], [85, SHORT]),
  'obsticle-4': row(50, 96, [25, TALL]),
  'obsticle-5': row(100, 96, [25, TALL], [75, TALL]),
  'obsticle-6': row(150, 98, [24, TALL], [60, 0.62], [96, TALL], [132, 0.62]),
}

/** A tumbling water meter: a glass dial in a brass body between two pipe unions. */
export function renderWaterMeter(frame: number): Raster {
  const brass = ramp('#8c5a24', '#c98f3d', '#edc678')
  const dial = ramp('#dfe6e8', '#fbfaf5')
  const needle = ramp('#cf4039')
  return paintSprite(90, 90, p => {
    for (const side of [-1, 1]) {
      const span = (from: number, to: number, half: number, r: number) =>
        rect(Math.min(side * from, side * to), -half, Math.max(side * from, side * to), half, r)
      p.paint(span(16, 40, 6, 1.5), brass, rounded(8))
      p.paint(span(26, 31, 8.6, 1.5), brass, rounded(9))
      p.paint(span(36, 41, 8, 1.5), brass, rounded(9))
    }
    p.paint(circle(0, 0, 21), brass, rounded(12))
    p.paint(circle(0, 0, 16.4), brass, flat(0))
    p.paint(circle(0, 0, 15.2), dial, vertical(-15, 15, 0.4, 1))
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const inner = i % 3 === 0 ? 10.4 : 11.8
      p.paint(line(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * 13, Math.sin(a) * 13, 0.55), INK)
    }
    p.paint(line(-2, 3, 4.6, -8.6, 1, 0.5), needle)
    p.paint(circle(0, 0, 1.9), INK)
  }, { x: 45, y: 45, rotate: (frame / METER_FRAMES) * Math.PI * 2 })
}

/** Tree roots dug out of a pipe: branches that fork at random from an earthy core. */
export function renderRootBall(frame: number): Raster {
  const root = ramp('#5f4430', '#8d6847', '#b9916a')
  const soil = ramp('#49352a', '#6b4f3c')
  return paintSprite(92, 77, p => {
    const random = createRandom(5)
    const branch = (x: number, y: number, angle: number, width: number, depth: number) => {
      const points: Point[] = [[x, y]]
      for (let i = 0; i < 4; i++) {
        angle += random.between(-0.4, 0.4)
        x += Math.cos(angle) * 4
        y += Math.sin(angle) * 3.4
        points.push([x, y])
      }
      p.paint(polyline(points, width, width * 0.65), root, rounded(width * 1.5))
      if (depth === 0) return
      for (const turn of [-0.6, 0.55]) branch(x, y, angle + turn + random.between(-0.2, 0.2), width * 0.65, depth - 1)
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + random.between(-0.2, 0.2)
      branch(Math.cos(a) * 9, Math.sin(a) * 8, a, 2.6, 1)
    }
    p.paint(ellipse(0, 0, 19, 16), soil, ball(0, 0, 21, 18))
  }, { x: 46, y: 38.5, rotate: (frame / ROOT_FRAMES) * Math.PI * 2 * 0.12 })
}

/** A traffic cone; decoration only. */
export function renderTrafficCone(): Raster {
  const orange = ramp('#b9552c', '#e07d47', '#f2a878')
  return paintSprite(32, 44, p => {
    const cone = polygon([[15, 7], [17, 7], [23.5, 38], [8.5, 38]], 1)
    p.paint(rect(4, 38, 28, 42, 1.6), orange, flat(0.25))
    p.paint(cone, orange, cylinder(16, 9))
    p.paint(rect(4, 18, 28, 25), STEEL, cylinder(16, 9), { clip: cone })
  })
}

/** A soft shadow for anything standing on, or passing over, the path. */
export const renderShadow = (): Raster => paintSprite(100, 14, p => {
  p.paint(ellipse(50, 7, 50, 7), ramp('#1f2c44'), flat(0), {
    alpha: (x, y) => 0.42 * clamp(1 - length((x - 50) / 50, (y - 7) / 7)) ** 0.8,
  })
})
