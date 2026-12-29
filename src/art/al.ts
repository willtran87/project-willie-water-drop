import { circle, ellipse, intersect, line, oval, polygon, rect, union, type Point, type Shape } from './shapes'
import { ball, flat, paintSprite, ramp, rounded, vertical, type Painter, type Ramp, type Raster } from './raster'
import { asIs, paintFace, phaseOf, twinkle, type Mood } from './boss'
import { createRandom } from './noise'
import { gritted, hose, INK, inked, pieEye, place, stroke, turned } from './toon'

// Al G. Bloom: far more algae than is good for a pond.

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const GREEN = ramp('#2e6a35', '#66a83a', '#c2e268')
const DARK_GREEN = ramp('#24552c', '#3f8238')
const PINK = ramp('#c9487a', '#f08db2', '#ffd5e4')
const YELLOW = ramp('#e59a1d', '#ffd23f')
const POND_WATER = ramp('#2c7f86', '#4fb0a6', '#a9e2c8')
const STONE = ramp('#7d7f8c', '#b9bac0', '#e4e2dc')
const SACK = ramp('#a77b45', '#dcb679', '#f6dfae')
const LEAF_COLORS: readonly Ramp[] = [ramp('#b5451f', '#e8762c', '#ffb25e'), ramp('#b9801a', '#f0b429', '#ffe08a'), ramp('#8f2323', '#d1423a', '#f2857a')]

/** `mouth` is how far down his mouth is. */
export const AL = { width: 260, height: 250, middle: 130, mouth: 156 }

function paintAl(p: Painter, mood: Mood, frame: number) {
  const phase = phaseOf(frame)
  const [cx, cy] = [130, 134]
  // Whatever hangs off him trails behind
  for (const [side, y, long] of [[-1, 150, 1], [1, 142, 1], [-1, 196, 0.7], [1, 190, 0.7]] as const) {
    const wave = 10 * Math.sin(phase + y)
    const from: Point = [cx + side * 76, y]
    const up = mood === 'giggling' ? -44 : mood === 'tired' ? 40 : -8
    const arm = hose(from, [cx + side * 112, y + 22 * long + wave], [cx + side * 118, y + up * long + wave], 11, 6)
    inked(p, arm, GREEN, rounded(10), 2.2)
  }
  const puffs = Array.from({ length: 13 }, (_, i) => {
    const angle = (i / 13) * TAU - Math.PI / 2
    const r = 29 + 4 * Math.sin(phase + i * 2.3) + (i % 3) * 2.5
    return circle(cx + Math.cos(angle) * 66, cy + Math.sin(angle) * 72, r)
  })
  const body = union(ellipse(cx, cy, 80, 84), rect(50, 172, 210, 262, 26), ...puffs)
  inked(p, body, GREEN, ball(cx - 8, cy, 116, 126), 2.8)
  // Curls of him, darker towards the edge
  const random = createRandom(41)
  for (let i = 0; i < 24; i++) {
    const [angle, far] = [random.between(0, TAU), random.between(52, 88)]
    const [x, y] = [cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 1.04]
    p.paint(hose([x - 9, y + 3], [x, y - 9], [x + 9, y + 3], 1.6), DARK_GREEN, flat(i % 2), { alpha: 0.75, clip: body })
  }
  for (const [x, y, r] of [[70, 92, 6], [186, 76, 5], [194, 164, 6.5], [66, 178, 4.5]]) {
    const bob = 2.5 * Math.sin(phase + x)
    inked(p, circle(x, y + bob, r), ramp('#dff5b0'), flat(0), 1.2)
    p.paint(circle(x - r * 0.3, y + bob - r * 0.3, r * 0.3), WHITE)
  }
  paintFace(p, mood, phase, { eyes: [122, 104], mouth: [122, AL.mouth], size: 1.2, cheeks: 38, lids: GREEN })
  // He thinks it suits him
  flower(p, 178, 50, 17, 0.3 + 0.05 * Math.sin(phase))
}

function flower(p: Painter, x: number, y: number, size: number, turn: number) {
  for (let i = 0; i < 6; i++) {
    const angle = turn + (i / 6) * TAU
    inked(p, place(ellipse(size * 0.68, 0, size * 0.6, size * 0.36), x, y, angle), PINK, flat(0.6 + 0.4 * Math.cos(angle)), 1.4)
  }
  inked(p, circle(x, y, size * 0.36), YELLOW, flat(1), 1.3)
}

/** As much algae as a pond can do with, on a lily pad. */
function paintLittleAl(p: Painter, frame: number) {
  const phase = phaseOf(frame)
  const cx = 130
  const pad = polygon([...Array.from({ length: 25 }, (_, i): Point => {
    const angle = 0.5 + (i / 24) * (TAU - 0.55)
    return [cx + Math.cos(angle) * 84, 108 + Math.sin(angle) * 14]
  }), [cx + 20, 106]], 1)
  inked(p, pad, GREEN, vertical(94, 122, 0.75, 0.25), 2.4)
  for (const x of [-60, -30, 4, 34]) p.paint(line(cx + 14, 107, cx + x * 1.2, 107 + (x % 4 ? 8 : -8), 0.9), DARK_GREEN, flat(0), { alpha: 0.6, clip: pad })
  const puffs = Array.from({ length: 9 }, (_, i) => circle(cx + Math.cos((i / 9) * TAU) * 29, 66 + Math.sin((i / 9) * TAU) * 27, 14 + 1.5 * Math.sin(phase + i * 2)))
  const body = union(circle(cx, 66, 34), ...puffs)
  inked(p, body, GREEN, ball(cx - 4, 64, 50, 50), 2.6)
  paintFace(p, 'fixed', phase, { eyes: [cx, 60], mouth: [cx, 78], size: 0.72, cheeks: 34, lids: GREEN })
  flower(p, cx + 24, 28, 13, 0.3 + 0.08 * Math.sin(phase))
  twinkle(p, phase, [[62, 44, 11], [204, 60, 12], [186, 24, 8]])
}

export const renderAl = (mood: Mood, frame: number): Raster => mood === 'fixed'
  ? paintSprite(AL.width, 132, p => paintLittleAl(p, frame), { wash: 0.4 })
  : paintSprite(AL.width, AL.height, p => paintAl(p, mood, frame), { wash: 0.4 })

export const renderAlPortrait = (mood: Mood): Raster => renderAl(mood, 1)

export const POND = { width: 270, height: 50, line: 22 }

/** What he sits in, with stones around the near side. */
export const renderPond = (): Raster => paintSprite(POND.width, POND.height, p => {
  const water = intersect(oval(135, 24, 122, 17), rect(0, 18, 270, 50))
  inked(p, water, POND_WATER, vertical(18, 42, 0.8, 0.2), 2)
  for (const [x, y, wide] of [[82, 26, 24], [160, 31, 30]]) p.paint(ellipse(x, y, wide, 1.7), WHITE, flat(0), { alpha: 0.55 })
  const random = createRandom(12)
  for (let i = 0; i < 13; i++) {
    const u = i / 6 - 1
    const [x, y] = [135 + u * 124, 23 + 17 * Math.sqrt(Math.max(0, 1 - u * u)) + random.between(-1, 1)]
    inked(p, ellipse(x, y, random.between(9, 13), random.between(6, 8)), STONE, vertical(y - 8, y + 8, 1, 0.15), 1.6)
  }
}, { wash: 0.4 })

/** A leaf, drawn around its middle and pointing right. */
function leaf(p: Painter, x: number, y: number, size: number, angle: number, colors: Ramp) {
  const blade = intersect(circle(0, size * 0.62, size * 1.12), circle(0, -size * 0.62, size * 1.12))
  const at = (point: Point) => turned(point, x, y, angle)
  const stalk = [at([-size * 0.8, 0]), at([-size * 1.4, size * 0.16])]
  p.paint(line(...stalk[0], ...stalk[1], 1.6), INK)
  inked(p, place(blade, x, y, angle), colors, flat(0.62), 1.6)
  stroke(p, asIs, [at([-size * 0.8, 0]), at([size * 0.6, 0])], 0.8)
  for (const u of [-0.3, 0.15]) for (const side of [-1, 1]) stroke(p, asIs, [at([size * u, 0]), at([size * (u + 0.3), side * size * 0.28])], 0.6)
}

export const LEAVES = { width: 104, height: 92, frames: 6 }

/** A heap of leaves going round in the wind. */
export const renderLeaves = (frame: number): Raster => paintSprite(LEAVES.width, LEAVES.height, p => {
  const phase = phaseOf(frame, LEAVES.frames)
  const [cx, cy] = [52, 47]
  for (const [r, from] of [[41, 0.4], [33, 2.8]]) {
    const curve = Array.from({ length: 7 }, (_, i): Point => {
      const angle = from + phase / 3 + i * 0.22
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r * 0.86]
    })
    stroke(p, asIs, curve, 1.3)
  }
  // Only a third of the way round, after which every leaf is where another one was
  for (let i = 0; i < 6; i++) {
    const angle = phase / 3 + (i * TAU) / 6
    const far = i % 2 ? 27 : 17
    leaf(p, cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.9, i % 2 ? 13 : 15, angle * 1 + i * 1.3, LEAF_COLORS[(i >> 1) % 3])
  }
})

export const renderLeaf = (): Raster => paintSprite(44, 30, p => leaf(p, 24, 15, 15, -0.15, LEAF_COLORS[0]))

export const BAG = { width: 72, height: 78, frames: 4 }

/** Fertilizer, on its way to where nobody needs it. */
export const renderBag = (frame: number): Raster => paintSprite(BAG.width, BAG.height, p => {
  const sink = [0, 2.4, 3.6, 1.6][frame]
  const cx = 36
  const top = 18 + sink
  const sack: Shape = union(polygon([[14, top + 4], [58, top + 4], [62, 70], [10, 70]], 5), ellipse(cx, 58, 29, 17))
  inked(p, polygon([[25, top + 4], [19, top - 13], [30, top - 9], [cx, top - 15], [43, top - 9], [53, top - 13], [47, top + 4]], 1.5), SACK, vertical(top - 16, top + 4, 1, 0.3), 2)
  inked(p, intersect(sack, rect(0, 0, 72, 75)), SACK, ball(cx - 4, 46, 40, 42), 2.4)
  inked(p, rect(21, top + 0.5, 51, top + 6, 2.6), ramp('#c2382f'), flat(0), 1.4)
  // What it is for
  inked(p, place(ellipse(5, 0, 6, 3), cx, 66, -0.6), GREEN, flat(0.7), 1)
  inked(p, place(ellipse(-5, 0, 6, 3), cx, 66, 0.6), GREEN, flat(0.7), 1)
  for (const side of [-1, 1]) {
    pieEye(p, asIs, cx + side * 7, 37 + sink, { rx: 5.6, ry: 7.2, pupil: 0.95, lookX: -1.8, lookY: 0.8, lid: 0.26, lidColors: SACK })
    stroke(p, asIs, [[cx + side * 2, 33 + sink], [cx + side * 13.5, 28 + sink]], 1.5)
  }
  gritted(p, asIs, cx, 53 + sink * 0.6, 9.5, 4)
}, { wash: 0.35 })
