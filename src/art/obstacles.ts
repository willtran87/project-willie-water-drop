import { circle, clamp, ellipse, intersect, length, line, polygon, polyline, rect, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rounded, vertical, type Painter, type Raster } from './raster'
import { createRandom } from './noise'
import { INK, inked } from './toon'

export const METER_FRAMES = 12
export const ROOT_FRAMES = 8

const RED = ramp('#8a1f27', '#c93833', '#e2604f')
const RED_SHADE = ramp('#7f2026')
const STEEL = ramp('#7f8b95', '#c4ccd1', '#f2f4f4')
const WHITE = ramp('#ffffff')

// Whatever Willie has to dodge is inked like he is: heavily all the way round, and lightly where its parts meet
const AROUND = 1.5
const BETWEEN = 1

/** Draws one hydrant in 50x96 units, standing on the bottom edge. `scale` is its size, so that every line is as heavy as the next. */
function hydrant(p: Painter, scale: number) {
  const cx = 25
  const iron = (r: number) => cylinder(cx, r)
  const [around, between] = [AROUND / scale, BETWEEN / scale]
  const span = (side: number, from: number, to: number, top: number, bottom: number, r: number) =>
    rect(Math.min(cx + side * from, cx + side * to), top, Math.max(cx + side * from, cx + side * to), bottom, r)
  const outlets = [-1, 1].map(side => ({ pipe: span(side, 9, 19, 36, 47, 1), cap: span(side, 17, 21.4, 34, 49, 1.6) }))
  const foot = rect(6, 87, 44, 95, 1.6)
  const base = rect(10, 81, 40, 88, 1.4)
  const barrel = rect(13, 22, 37, 82)
  const collar = rect(10, 22, 40, 28, 1.6)
  const nut = rect(21.5, 3, 28.5, 10, 1.4)
  const bonnet = intersect(ellipse(cx, 22, 13.4, 15), rect(0, 0, 50, 22))
  for (const part of [...outlets.flatMap(({ pipe, cap }) => [pipe, cap]), foot, base, barrel, collar, nut, bonnet]) inked(p, part, RED, flat(0), around)

  // Side outlets sit behind the barrel
  for (const { pipe, cap } of outlets) {
    p.paint(pipe, RED, vertical(34, 49, 0.75, 0.1))
    inked(p, cap, RED, vertical(33, 50, 1, 0.2), between)
  }
  inked(p, barrel, RED, iron(14), between)
  inked(p, base, RED, iron(20), between)
  inked(p, foot, RED, iron(24), between)
  p.paint(rect(13, 28, 37, 32), RED_SHADE, flat(0), { alpha: 0.4 })
  // Operating nut, bonnet and collar
  p.paint(nut, RED, iron(5))
  inked(p, bonnet, RED, ball(cx, 24, 15, 18), between)
  inked(p, collar, RED, iron(17), between)
  // Front outlet
  inked(p, circle(cx, 42, 8), STEEL, vertical(33, 51, 0.9, 0.35), between)
  p.paint(circle(cx, 42, 5), STEEL, vertical(36, 48, 0.35, 0.8))
  p.paint(circle(cx, 42, 1.9), STEEL, flat(0))
  // One long highlight down the barrel
  p.paint(rect(16.4, 53, 18.2, 76, 0.9), WHITE, flat(0), { alpha: 0.35 })
}

const row = (width: number, height: number, ...hydrants: readonly (readonly [x: number, scale: number])[]) => (): Raster =>
  paintSprite(width, height, p => {
    // The line under the foot is what touches the path
    for (const [x, scale] of hydrants) hydrant(p.at(x - 25 * scale, height - 95 * scale - AROUND - 0.3, scale), scale)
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

/** The number wheels of a meter, reading 0457, as strokes on a grid two wide and four high. */
const METER_DIGITS: readonly Point[][] = [
  [[0, 0], [2, 0], [2, 4], [0, 4], [0, 0]],
  [[2, 4], [2, 0], [0, 2.6], [2.4, 2.6]],
  [[2, 0], [0, 0], [0, 1.8], [2, 1.8], [2, 4], [0, 4]],
  [[0, 0], [2, 0], [0.8, 4]],
]

/** A tumbling water meter: a length of pipe with a cast body, bolted down, and a row of number wheels on top. */
export function renderWaterMeter(frame: number): Raster {
  const bronze = ramp('#7d4a22', '#b9783a', '#e2ae6c')
  const steel = ramp('#5d6b78', '#9aa8b2', '#dbe3e6')
  const face = ramp('#dfe6e8', '#fbfaf5')
  const hand = ramp('#cf4039')
  return paintSprite(90, 90, p => {
    const span = (side: number, from: number, to: number, half: number, r: number) =>
      rect(Math.min(side * from, side * to), -half, Math.max(side * from, side * to), half, r)
    const ends = [-1, 1].map(side => ({ side, pipe: span(side, 30, 41, 9.5, 1), nut: span(side, 25, 35, 14, 1.6) }))
    const body = rect(-27, -21, 27, 21, 9)
    for (const part of [...ends.flatMap(({ pipe, nut }) => [pipe, nut]), body]) inked(p, part, bronze, flat(0), AROUND)
    for (const { side, pipe, nut } of ends) {
      // Pipe, then the six-sided nut that joins it to the meter
      p.paint(pipe, steel, vertical(-10, 10, 1, 0.05))
      inked(p, nut, bronze, vertical(-14, 14, 0.95, 0.1), BETWEEN)
      p.paint(span(side, 25.6, 34.4, 5.2, 0.4), bronze, flat(0.72))
      for (const y of [-5.2, 5.2]) p.paint(line(side * 25.6, y, side * 34.4, y, 0.5), bronze, flat(0))
    }
    // The body, with a bolt at each corner
    inked(p, body, bronze, rounded(9), BETWEEN)
    for (const [x, y] of [[-21, -15], [21, -15], [-21, 15], [21, 15]]) {
      inked(p, circle(x, y, 2.2), steel, ball(x, y, 2.6, 2.6), 0.8)
    }
    inked(p, rect(-17, -16, 17, 16, 7), face, vertical(-16, 16, 0.4, 1), BETWEEN)
    // Number wheels
    p.paint(rect(-14.4, -10.4, 14.4, 2, 1.4), INK)
    METER_DIGITS.forEach((strokes, i) => {
      const left = -13.2 + i * 6.8
      p.paint(rect(left, -9.2, left + 6, 0.8, 0.5), WHITE)
      p.paint(polyline(strokes.map(([x, y]): Point => [left + 1.9 + x * 1.1, -7.2 + y * 1.5]), 0.62), INK)
    })
    // A small red hand that turns with every drop
    p.paint(circle(0, 8.8, 4.6), steel, flat(0.85))
    p.paint(line(0, 8.8, 2.7, 5.9, 0.9, 0.4), hand)
    p.paint(circle(0, 8.8, 1.1), INK)
  }, { x: 45, y: 45, rotate: (frame / METER_FRAMES) * Math.PI * 2 })
}

/** Tree roots dug out of a pipe, rolling along: a tangle wound round a clod of earth, with loose ends sticking out. */
export function renderRootBall(frame: number): Raster {
  const root = ramp('#6b4a30', '#a37a4f', '#d3ab79')
  const soil = ramp('#3d2c22', '#5c4433')
  return paintSprite(84, 84, p => {
    const random = createRandom(5)
    /** A root that wanders on from a point, getting thinner. */
    const grow = (x: number, y: number, angle: number, steps: number, bend: number): Point[] => {
      const points: Point[] = [[x, y]]
      for (let i = 0; i < steps; i++) {
        angle += bend + random.between(-0.22, 0.22)
        x += Math.cos(angle) * 4
        y += Math.sin(angle) * 4
        points.push([x, y])
      }
      return points
    }
    const loose: Shape[] = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + random.between(-0.25, 0.25)
      const end = grow(Math.cos(a) * 22, Math.sin(a) * 22, a + 0.5, 4, 0.12)
      const [x, y] = end[2]
      loose.push(polyline(end, 2.6, 1.2), polyline(grow(x, y, a - 0.5, 2, 0), 1.7, 1))
    }
    for (const end of loose) inked(p, end, root, flat(0), AROUND)
    for (const end of loose) p.paint(end, root, rounded(3))
    inked(p, circle(0, 0, 27), soil, ball(0, 0, 30, 30), AROUND)
    // The tangle, clipped to the ball it is wound round
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4
      const start = 27 - (i % 3) * 7
      // Every third one goes across the middle instead of round the edge
      const strand = i % 3 === 0 ? grow(Math.cos(a) * 27, Math.sin(a) * 27, a + 2.75, 13, 0.05) : grow(Math.cos(a) * start, Math.sin(a) * start, a + 1.9, 11, 0.13)
      p.paint(polyline(strand, 2.6 + BETWEEN, 1.5 + BETWEEN), INK, flat(0), { clip: circle(0, 0, 27) })
      p.paint(polyline(strand, 2.6, 1.5), root, rounded(3), { clip: circle(0, 0, 27) })
    }
  }, { x: 42, y: 42, rotate: -(frame / ROOT_FRAMES) * Math.PI * 2 })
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
