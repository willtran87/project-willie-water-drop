import { circle, clamp, ellipse, intersect, length, line, polygon, polyline, rect, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rounded, vertical, type Painter, type Ramp, type Raster } from './raster'
import { FURNITURE } from './scenery'
import { createRandom } from './noise'
import { gritted, INK, inked, openMouth, pieEye, stroke, type Pin } from './toon'
import { WATER } from './willie'

export const HYDRANT_FRAMES = 6
export const METER_FRAMES = 12
export const ROOT_FRAMES = 8

const RED = ramp('#8a1f27', '#c93833', '#e2604f')
const RED_SHADE = ramp('#7f2026')
const STEEL = ramp('#7f8b95', '#c4ccd1', '#f2f4f4')
const WHITE = ramp('#ffffff')
const MOUTH = ramp('#5c1226')

// Whatever Willie has to dodge is inked like he is: heavily all the way round, and lightly where its parts meet
const AROUND = 1.5
const BETWEEN = 1

const asIs: Pin = shape => shape

/** Eyes that look at Willie, who is always to the left, under a pair of cross brows. */
function glare(p: Painter, x: number, y: number, size: number, lids: Ramp) {
  for (const side of [-1, 1]) {
    pieEye(p, asIs, x + side * 5.3 * size, y, { rx: 4.5 * size, ry: 5.9 * size, pupil: 0.78 * size, lookX: -1.5 * size, lookY: 0.6 * size, lid: 0.26, lidColors: lids })
    stroke(p, asIs, [[x + side * 1.5 * size, y - 3.4 * size], [x + side * 10.4 * size, y - 7.4 * size]], 1.15 * size)
  }
}

/** Eyes screwed up with laughter, under the same cross brows, and a mouth to go with them. */
function laugh(p: Painter, x: number, y: number, size: number, mouthY: number) {
  for (const side of [-1, 1]) {
    const cx = x + side * 5.6 * size
    stroke(p, asIs, [[cx - 4 * size, y + 2.6 * size], [cx - 2 * size, y - 1.2 * size], [cx, y - 2.4 * size], [cx + 2 * size, y - 1.2 * size], [cx + 4 * size, y + 2.6 * size]], 1.1 * size)
    stroke(p, asIs, [[x + side * 1.6 * size, y - 5 * size], [x + side * 10 * size, y - 8.6 * size]], 1.15 * size)
  }
  openMouth(p, asIs, x, mouthY, 8.6 * size, 9.4 * size, 1.2 * size)
}

/** Eyes half shut, one brow up, and a smile that only bothers with the side Willie is on. */
function smirk(p: Painter, x: number, y: number, size: number, mouthY: number, lids: Ramp) {
  for (const side of [-1, 1]) {
    pieEye(p, asIs, x + side * 5.3 * size, y, { rx: 4.5 * size, ry: 5.9 * size, pupil: 0.78 * size, lookX: -1.7 * size, lookY: 1.8 * size, lid: 0.5, lidColors: lids })
  }
  stroke(p, asIs, [[x - 10.4 * size, y - 7.6 * size], [x - 6.8 * size, y - 10.6 * size], [x - 2.4 * size, y - 9 * size]], 1.15 * size)
  stroke(p, asIs, [[x + 1.6 * size, y - 5.6 * size], [x + 10.2 * size, y - 6.4 * size]], 1.15 * size)
  stroke(p, asIs, [[x - 9 * size, mouthY - 3.4 * size], [x - 6.6 * size, mouthY + 0.4 * size], [x - 2 * size, mouthY + 2.2 * size], [x + 2.6 * size, mouthY + 1.8 * size], [x + 6 * size, mouthY + 0.2 * size]], 1.2 * size)
  stroke(p, asIs, [[x - 11 * size, mouthY - 2.6 * size], [x - 7.4 * size, mouthY - 4.6 * size]], 1 * size)
}

/** Looking anywhere but at Willie, with a lip that sticks out. */
function sulk(p: Painter, x: number, y: number, size: number, mouthY: number, lids: Ramp) {
  for (const side of [-1, 1]) {
    pieEye(p, asIs, x + side * 5.3 * size, y, { rx: 4.5 * size, ry: 5.9 * size, pupil: 0.78 * size, lookX: 1.7 * size, lookY: 2 * size, lid: 0.4, lidColors: lids })
    stroke(p, asIs, [[x + side * 2 * size, y - 9.6 * size], [x + side * 10 * size, y - 6 * size]], 1.15 * size)
  }
  stroke(p, asIs, [[x - 6.4 * size, mouthY + 2.6 * size], [x - 3.4 * size, mouthY - 0.6 * size], [x, mouthY - 1.6 * size], [x + 3.4 * size, mouthY - 0.6 * size], [x + 6.4 * size, mouthY + 2.6 * size]], 1.2 * size)
  stroke(p, asIs, [[x - 2.6 * size, mouthY + 3.4 * size], [x, mouthY + 2.6 * size], [x + 2.6 * size, mouthY + 3.4 * size]], 0.9 * size)
}

export type HydrantMood = 'cross' | 'merry' | 'laughing' | 'startled' | 'smug' | 'sulking'

/** Eyes on whatever is going over, a gulp for a mouth, and brows as high as they go. */
function gulp(p: Painter, x: number, y: number, mouthY: number, swallow: number) {
  for (const side of [-1, 1]) {
    pieEye(p, asIs, x + side * 5.4, y, { rx: 4.9, ry: 6.6, pupil: 0.62, lookX: -1.4, lookY: -2.8, lidColors: RED })
    stroke(p, asIs, [[x + side * 3, y - 8.9], [x + side * 5.8, y - 9.7], [x + side * 8.6, y - 8.5]], 0.9)
  }
  inked(p, ellipse(x, mouthY, 3.4 + swallow, 4.6 - swallow), MOUTH, flat(0), 0.95)
}

/** The nut and the bonnet on top of a hydrant, which is all that comes off when it pops. */
const lid = (cx: number, sink: number) => ({
  nut: rect(cx - 3.5, 3 + sink, cx + 3.5, 10 + sink, 1.4),
  bonnet: intersect(ellipse(cx, 22 + sink, 13.4, 15), rect(cx - 25, 0, cx + 25, 22 + sink)),
})

function paintLid(p: Painter, cx: number, sink: number, between: number) {
  const { nut, bonnet } = lid(cx, sink)
  p.paint(nut, RED, cylinder(cx, 5))
  inked(p, bonnet, RED, ball(cx, 24 + sink, 15, 18), between)
  p.paint(line(cx - 7.4, 17 + sink, cx - 4.6, 12.4 + sink, 1.1), WHITE, flat(0), { alpha: 0.6 })
}

/**
 * Draws one hydrant in 50x96 units, standing on the bottom edge. `scale` is its size, so that every line is as heavy
 * as the next. `sink` is how far its top half has squashed down, as it bobs to the music. A startled one has lost its lid.
 */
function hydrant(p: Painter, scale: number, sink = 0, mood: HydrantMood = 'cross') {
  const cx = 25
  const iron = (r: number) => cylinder(cx, r)
  const [around, between] = [AROUND / scale, BETWEEN / scale]
  const span = (side: number, from: number, to: number, top: number, bottom: number, r: number) =>
    rect(Math.min(cx + side * from, cx + side * to), top + sink, Math.max(cx + side * from, cx + side * to), bottom + sink, r)
  const outlets = [-1, 1].map(side => ({ pipe: span(side, 9, 19, 38, 49, 1), cap: span(side, 17, 21.4, 36, 51, 1.6) }))
  const foot = rect(6, 87, 44, 95, 1.6)
  const base = rect(10, 81, 40, 88, 1.4)
  // It bulges a little as it squashes
  const barrel = rect(12.6 - sink * 0.35, 22 + sink, 37.4 + sink * 0.35, 82, 2)
  const collar = rect(10, 22 + sink, 40, 28 + sink, 1.6)
  const isOpen = mood === 'startled'
  const top = isOpen ? [ellipse(cx, 22 + sink, 12.4, 3.4)] : Object.values(lid(cx, sink))
  for (const part of [...outlets.flatMap(({ pipe, cap }) => [pipe, cap]), foot, base, barrel, collar, ...top]) inked(p, part, RED, flat(0), around)

  // Side outlets sit behind the barrel
  for (const { pipe, cap } of outlets) {
    p.paint(pipe, RED, vertical(36, 51, 0.75, 0.1))
    inked(p, cap, RED, vertical(35, 52, 1, 0.2), between)
  }
  inked(p, barrel, RED, iron(14), between)
  inked(p, base, RED, iron(20), between)
  inked(p, foot, RED, iron(24), between)
  p.paint(rect(13, 28 + sink, 37, 32 + sink), RED_SHADE, flat(0), { alpha: 0.4 })
  // Operating nut, bonnet and collar, or the water inside
  if (isOpen) inked(p, top[0], WATER, vertical(18 + sink, 26 + sink, 0.2, 1), between)
  else paintLid(p, cx, sink, between)
  inked(p, collar, RED, iron(17), between)
  // One long highlight down the barrel
  p.paint(rect(15.6, 58, 17.4, 76, 0.9), WHITE, flat(0), { alpha: 0.4 })
  // The front outlet makes a fine nose
  if (mood === 'cross') {
    glare(p, cx, 38.6 + sink, 1, RED)
    gritted(p, asIs, cx, 61 + sink * 0.7, 7.6, 3.6)
  } else if (mood === 'laughing') {
    laugh(p, cx, 38.6 + sink, 1, 55 + sink * 0.7)
  } else if (mood === 'smug') {
    smirk(p, cx, 38.6 + sink, 1, 60 + sink * 0.7, RED)
  } else if (mood === 'sulking') {
    sulk(p, cx, 38.6 + sink, 1, 60.4 + sink * 0.7, RED)
  } else if (mood === 'startled') {
    gulp(p, cx, 41 + sink, 61 + sink * 0.7, -sink * 0.3)
  } else {
    for (const side of [-1, 1]) pieEye(p, asIs, cx + side * 5.3, 38 + sink, { rx: 4.5, ry: 6.2, pupil: 0.8, lidColors: RED })
    openMouth(p, asIs, cx, 56 + sink * 0.7, 7.6, 7, 1.4)
  }
  inked(p, circle(cx, 49 + sink, 4.6), STEEL, vertical(44, 54, 0.95, 0.35), between)
  p.paint(circle(cx, 49 + sink, 1.6), STEEL, flat(0))
}

/** Down with a bump, and slowly up again. */
const BOB = [0, 1.6, 2.4, 1.8, 1, 0.4]

/** With a start, so it stretches up, and then it trembles. */
const START = [-2.2, -3.4, -2.6, -3.2]
export const STARTLED_FRAMES = START.length

const TALL = 0.98
const SHORT = 0.7

interface Row { size: readonly [width: number, height: number]; hydrants: readonly (readonly [x: number, scale: number])[] }
const ROWS: Record<string, Row> = {
  'obsticle-1': { size: [34, 70], hydrants: [[17, SHORT]] },
  'obsticle-2': { size: [68, 70], hydrants: [[17, SHORT], [51, SHORT]] },
  'obsticle-3': { size: [102, 70], hydrants: [[17, SHORT], [51, 0.6], [85, SHORT]] },
  'obsticle-4': { size: [50, 96], hydrants: [[25, TALL]] },
  'obsticle-5': { size: [100, 96], hydrants: [[25, TALL], [75, TALL]] },
  'obsticle-6': { size: [150, 98], hydrants: [[24, TALL], [60, 0.62], [96, TALL], [132, 0.62]] },
}

// The line under the foot is what touches the path
const topOf = (height: number, scale: number) => height - 95 * scale - AROUND - 0.3

const row = ({ size: [width, height], hydrants }: Row) => (frame = 0, mood?: HydrantMood): Raster =>
  paintSprite(width, height, p => {
    // Neighbours bob in turn
    for (const [i, [x, scale]] of hydrants.entries()) {
      const sink = mood === 'startled' ? START[(frame + i) % STARTLED_FRAMES] : BOB[(frame + i * 3) % HYDRANT_FRAMES]
      hydrant(p.at(x - 25 * scale, topOf(height, scale), scale), scale, sink, mood)
    }
  })

export const HYDRANTS: Record<string, (frame?: number, mood?: HydrantMood) => Raster> =
  Object.fromEntries(Object.entries(ROWS).map(([name, hydrants]) => [name, row(hydrants)]))

/** The lid of a tall hydrant, which stands on the bottom edge. */
export const renderLid = (): Raster => paintSprite(32, 23, p => {
  for (const part of Object.values(lid(25, 0))) inked(p, part, RED, flat(0), AROUND / TALL)
  paintLid(p, 25, 0, BETWEEN / TALL)
}, { x: 16 - 25 * TALL, y: 21 - 22 * TALL, scale: TALL })

/** Where the lids in each row of hydrants go: how far along, how far above the path, and their size next to the drawing of one. */
export const LIDS: Record<string, readonly { x: number; above: number; size: number }[]> =
  Object.fromEntries(Object.entries(ROWS).map(([name, { size: [, height], hydrants }]) =>
    [name, hydrants.map(([x, scale]) => ({ x, above: height - topOf(height, scale) - 24 * scale, size: scale / TALL }))]))

/** The number wheels of a meter, reading 0457, as strokes on a grid two wide and four high. */
const METER_DIGITS: readonly Point[][] = [
  [[0, 0], [2, 0], [2, 4], [0, 4], [0, 0]],
  [[2, 4], [2, 0], [0, 2.6], [2.4, 2.6]],
  [[2, 0], [0, 0], [0, 1.8], [2, 1.8], [2, 4], [0, 4]],
  [[0, 0], [2, 0], [0.8, 4]],
]

type Mood = 'cross' | 'laughing' | 'smug' | 'sulking'

/** A tumbling water meter. */
export const renderWaterMeter = (frame: number, mood?: Mood): Raster =>
  paintSprite(90, 90, p => meter(p, mood), { x: 45, y: 45, rotate: (frame / METER_FRAMES) * Math.PI * 2 })

/** A length of pipe with a cast body, bolted down, and a row of number wheels for teeth. */
function meter(p: Painter, mood: Mood = 'cross') {
  const bronze = ramp('#7d4a22', '#b9783a', '#e2ae6c')
  const steel = ramp('#5d6b78', '#9aa8b2', '#dbe3e6')
  const face = ramp('#dfe6e8', '#fbfaf5')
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
  if (mood === 'laughing') return laugh(p, 0, -5.4, 0.95, 1.6)
  if (mood === 'smug') return smirk(p, 0, -4.6, 0.98, 8.4, bronze)
  if (mood === 'sulking') return sulk(p, 0, -4.6, 0.98, 8, bronze)
  glare(p, 0, -6.4, 1.05, bronze)
  // Number wheels
  p.paint(rect(-14.8, 1.8, 14.8, 13.4, 2.6), INK)
  METER_DIGITS.forEach((strokes, i) => {
    const left = -13.2 + i * 6.8
    p.paint(rect(left, 2.9, left + 6, 12.3, 1), WHITE)
    p.paint(polyline(strokes.map(([x, y]): Point => [left + 1.9 + x * 1.1, 4.7 + y * 1.45]), 0.62), INK)
  })
}

/** Tree roots dug out of a pipe, rolling along. */
export const renderRootBall = (frame: number, mood?: Mood): Raster =>
  paintSprite(84, 84, p => roots(p, mood), { x: 42, y: 42, rotate: -(frame / ROOT_FRAMES) * Math.PI * 2 })

/** A tangle wound round a clod of earth, with loose ends sticking out. */
function roots(p: Painter, mood: Mood = 'cross') {
  const root = ramp('#6b4a30', '#a37a4f', '#d3ab79')
  const soil = ramp('#3d2c22', '#5c4433')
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
  // Something looks out from between them
  inked(p, union(ellipse(0, -5, 14, 9.6), ellipse(0, 9, 11, 6.4)), soil, flat(0.1), BETWEEN)
  if (mood !== 'cross') {
    // Ink alone doesn't show up on earth
    const pale = p.outlined({ color: ramp('#fff6dd')[0], weight: 0 })
    if (mood === 'laughing') laugh(pale, 0, -4, 0.95, 4.6)
    else if (mood === 'smug') smirk(pale, 0, -4, 0.95, 9, root)
    else sulk(pale, 0, -4, 0.95, 9, root)
    return
  }
  glare(p, 0, -4.4, 1.05, root)
  const teeth = Array.from({ length: 9 }, (_, i): Point => [-8 + i * 2, i % 2 ? 11.6 : 7.4])
  inked(p, polygon([...teeth, [8, 12.4], [5, 14], [-5, 14], [-8, 12.4]], 0.3), ramp('#fff6dd'), flat(0), 0.7)
}

export const LAUGH_FRAMES = 6

/** Each of them holding its sides after Willie has run into it. They stand on the bottom edge, rocking as they laugh. */
export const LAUGHING: Record<string, (frame: number) => Raster> = {
  'laughing-hydrant': frame => paintSprite(50, 92, p => hydrant(p.at(0.8, 92 - 95 * 0.93 - AROUND - 0.3, 0.93), 0.93, BOB[frame], 'laughing')),
  'laughing-meter': frame => paintSprite(92, 60, p => meter(p, 'laughing'), rocking(46, 33, frame)),
  'laughing-roots': frame => paintSprite(88, 88, p => roots(p, 'laughing'), rocking(44, 43, frame)),
}

function rocking(x: number, y: number, frame: number) {
  const turn = (frame / LAUGH_FRAMES) * Math.PI * 2
  return { x, y: y - 3 * Math.abs(Math.sin(turn)), rotate: 0.09 * Math.sin(turn) }
}

/** The faces of whoever had the last laugh at Willie, on the way to meet him again. Everything else about them is the same. */
export const SMUG: Record<string, { frames: number; render: (frame: number) => Raster }> = {
  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [name, { frames: HYDRANT_FRAMES, render: (frame: number) => render(frame, 'smug') }])),
  'water-meter': { frames: METER_FRAMES, render: frame => renderWaterMeter(frame, 'smug') },
  'root-ball': { frames: ROOT_FRAMES, render: frame => renderRootBall(frame, 'smug') },
}

/** And after he has got the better of them, heaving a sigh. They stand on the bottom edge. */
export const SULKING: Record<string, (frame: number) => Raster> = {
  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [name, (frame: number) => render(frame, 'sulking')])),
  'water-meter': frame => paintSprite(92, 60, p => meter(p, 'sulking'), { x: 46, y: 34 + BOB[frame] * 0.6, rotate: 0.07 }),
  'root-ball': frame => paintSprite(88, 88, p => roots(p, 'sulking'), { x: 44, y: 44 + BOB[frame] * 0.6, rotate: 0.1 }),
}

/** Who is laughing when Willie has run into something. */
export const whoLaughs = (obstacle?: string) =>
  obstacle === 'water-meter' ? 'laughing-meter' : obstacle === 'root-ball' ? 'laughing-roots' : 'laughing-hydrant'

/** A traffic cone; decoration only. */
export function renderTrafficCone(): Raster {
  const orange = ramp('#b9552c', '#e07d47', '#f2a878')
  return paintSprite(32, 44, p => {
    const cone = polygon([[15, 7], [17, 7], [23.5, 38], [8.5, 38]], 1)
    p.paint(rect(4, 38, 28, 42, 1.6), orange, flat(0.25))
    p.paint(cone, orange, cylinder(16, 9))
    p.paint(rect(4, 18, 28, 25), STEEL, cylinder(16, 9), { clip: cone })
  }, FURNITURE)
}

/** A soft shadow for anything standing on, or passing over, the path. */
export const renderShadow = (): Raster => paintSprite(100, 14, p => {
  p.paint(ellipse(50, 7, 50, 7), ramp('#1f2c44'), flat(0), {
    alpha: (x, y) => 0.42 * clamp(1 - length((x - 50) / 50, (y - 7) / 7)) ** 0.8,
  })
})
