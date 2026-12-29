import { circle, clamp, ellipse, intersect, line, meld, oval, polygon, rect, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, vertical, type Painter, type Raster } from './raster'
import { paintFace, phaseOf, twinkle, type Mood } from './boss'
import { INK, inked, pieEye, place, stroke } from './toon'

// Big Greasy: grease from the kitchen and wipes from the bathroom, stuck together in the sewer.

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const GREASE = ramp('#a8813c', '#e6c979', '#fff2bf')
const DRIPPING = ramp('#c79a4a')
const WIPE = ramp('#a9b6cf', '#e8eef7', '#ffffff')
const STEEL = ramp('#5b6780', '#a3b0c2', '#eef3f6')
const LABEL = ramp('#8a1f27', '#d23a35', '#f0705c')
const WATER = ramp('#3f8fe0', '#8accf7', '#eaf8ff')

export const GREASY = { width: 300, height: 246, middle: 150 }

function lump(phase: number): Shape {
  const [slop, swell] = [4 * Math.sin(phase), 3 * Math.cos(phase)]
  return meld(26,
    ellipse(148 + slop, 92 - swell, 74 + swell, 66 + swell),
    ellipse(150, 176, 118 + swell, 66 - swell),
    circle(58 - swell, 168, 34), circle(240 + swell, 160, 36),
    circle(206 + slop, 96, 30), circle(92 + slop, 106, 28),
  )
}

/** The lid of a jam jar, at an angle. He is a boss, after all. */
function hat(p: Painter, x: number, y: number, angle: number) {
  inked(p, place(rect(-34, -24, 34, 2, 5), x, y, angle), LABEL, cylinder(x, 38), 2.4)
  for (let i = -3; i <= 3; i++) p.paint(place(line(i * 9, -19, i * 9, -4, 0.9), x, y, angle), INK, flat(0), { alpha: 0.5 })
  inked(p, place(rect(-46, -2, 46, 8, 4.5), x, y, angle), LABEL, cylinder(x, 50), 2.4)
}

function paintGreasy(p: Painter, mood: Mood, frame: number) {
  const phase = phaseOf(frame)
  const body = intersect(lump(phase), rect(0, 0, 300, 238))
  inked(p, body, GREASE, ball(136, 128, 150, 140), 2.8)
  // He is melting at the edges
  for (const [i, [x, y, long]] of ([[70, 176, 26], [112, 200, 20], [190, 196, 26], [232, 176, 30]] as const).entries()) {
    p.paint(line(x, y, x, y + long + 4 * Math.sin(phase + i * 1.8), 5, 7), DRIPPING, flat(0), { alpha: 0.55, clip: body })
  }
  for (const [x, y, r] of [[60, 158, 7], [218, 122, 6], [196, 214, 8], [98, 222, 5]]) {
    inked(p, circle(x, y + 1.5 * Math.sin(phase + x), r), GREASE, flat(1), 1.2)
    p.paint(circle(x - r * 0.3, y - r * 0.3, r * 0.28), WHITE)
  }
  p.paint(line(94, 66, 108, 48, 5, 3), WHITE, flat(0), { alpha: 0.85, clip: body })
  p.paint(circle(88, 80, 3.6), WHITE, flat(0), { alpha: 0.85, clip: body })
  paintFace(p, mood, phase, { eyes: [138, 104], mouth: [138, 158], size: 1.22, cheeks: 40, lids: GREASE })
  hat(p, 160 + 4 * Math.sin(phase), 40 - 3 * Math.cos(phase) - (mood === 'squeezed' ? 8 : 0), 0.16)
}

/** Where he belongs: a can, with its own lid for a hat. */
function paintCanned(p: Painter, frame: number) {
  const phase = phaseOf(frame)
  const cx = 150
  const top = meld(14, ellipse(cx, 66 + 1.5 * Math.sin(phase), 50, 40), circle(cx - 36, 82, 18), circle(cx + 36, 82, 18))
  inked(p, top, GREASE, ball(cx - 6, 66, 66, 56), 2.6)
  paintFace(p, 'fixed', phase, { eyes: [cx - 2, 56], mouth: [cx - 2, 74], size: 0.8, cheeks: 34, lids: GREASE })
  inked(p, rect(cx - 62, 92, cx + 62, 164, 7), STEEL, cylinder(cx, 68), 2.8)
  for (const y of [103, 152]) p.paint(line(cx - 60, y, cx + 60, y, 1.2), INK, flat(0), { alpha: 0.4 })
  p.paint(rect(cx - 60, 110, cx + 60, 146), LABEL, cylinder(cx, 66))
  inked(p, rect(cx - 66, 88, cx + 66, 98, 4.5), STEEL, cylinder(cx, 72), 2.4)
  // A frying pan, so that nobody mixes it up with the soup
  inked(p, line(cx + 8, 128, cx + 38, 124, 2.8), INK, flat(0), 0.5)
  inked(p, ellipse(cx - 12, 129, 21, 11), WHITE, flat(0), 1.4)
  p.paint(ellipse(cx - 12, 128, 15, 6.6), GREASE, flat(0.6))
  hat(p, cx + 14, 33, 0.2)
  twinkle(p, phase, [[62, 74, 12], [236, 100, 13], [226, 44, 9]])
}

export const renderGreasy = (mood: Mood, frame: number): Raster => mood === 'fixed'
  ? paintSprite(GREASY.width, 170, p => paintCanned(p, frame), { wash: 0.35 })
  : paintSprite(GREASY.width, GREASY.height, p => paintGreasy(p, mood, frame), { wash: 0.35 })

/** A wet wipe, crumpled around its middle. */
function wipe(p: Painter, x: number, y: number, size: number, angle: number) {
  const cloth = polygon([[-30, -17], [-10, -21], [12, -16], [31, -19], [27, 3], [32, 20], [8, 16], [-12, 21], [-31, 16], [-26, -1]].map(([a, b]): Point => [a * size, b * size]), 2)
  const at = (shape: Shape) => place(shape, x, y, angle)
  inked(p, at(cloth), WIPE, vertical(y - 24 * size, y + 24 * size, 1, 0.35), 1.9)
  for (const [ax, ay, bx, by] of [[-22, -8, 2, 4], [6, -10, 20, 8], [-14, 12, -2, 6]]) p.paint(at(line(ax * size, ay * size, bx * size, by * size, 1.1, 0.5)), INK, flat(0), { alpha: 0.45 })
}

/** What is stuck to him: a lot at first, and not so much once he has lost a layer. */
export const renderWipes = (frame: number): Raster => paintSprite(GREASY.width, GREASY.height, p => {
  const all = [[62, 196, 1, 0.3], [236, 190, 1.05, -0.35], [214, 74, 0.8, 0.7], [148, 214, 0.95, -0.1]] as const
  for (const [x, y, size, angle] of all.slice(0, frame === 0 ? 4 : 2)) wipe(p, x, y, size, angle)
}, { wash: 0.25 })

export const renderWipe = (): Raster => paintSprite(72, 52, p => wipe(p, 36, 26, 1, 0.1), { wash: 0.25 })

export const renderGreasyPortrait = (mood: Mood): Raster => mood === 'fixed' ? renderGreasy(mood, 1) : paintSprite(GREASY.width, 242, p => {
  paintGreasy(p, mood, 1)
  wipe(p, 62, 196, 1, 0.3)
  wipe(p, 236, 190, 1.05, -0.35)
  wipe(p, 148, 214, 0.95, -0.1)
}, { wash: 0.35 })

export const LUMP = { size: 76, frames: 6 }

/** A piece of him, rolling down the road. */
export const renderLump = (frame: number): Raster => paintSprite(LUMP.size, LUMP.size, p => {
  const turn = -phaseOf(frame, LUMP.frames)
  const c = LUMP.size / 2
  const bumps = Array.from({ length: 7 }, (_, i) => circle(c + Math.cos(turn + (i / 7) * TAU) * 21, c + Math.sin(turn + (i / 7) * TAU) * 21, 12 + (i % 3) * 1.6))
  inked(p, union(circle(c, c, 25), ...bumps), GREASE, ball(c - 3, c - 3, 40, 40), 2.4)
  const [wx, wy] = [c + Math.cos(turn + 2.2) * 17, c + Math.sin(turn + 2.2) * 17]
  wipe(p, wx, wy, 0.5, turn + 0.6)
  const [ex, ey] = [c + Math.cos(turn - 1) * 8, c + Math.sin(turn - 1) * 8]
  for (const side of [-1, 1]) pieEye(p, shape => place(shape, ex, ey, turn), side * 7, 0, { rx: 5.8, ry: 7.6, pupil: 1, lookX: -1, lid: 0.25, lidColors: GREASE })
  stroke(p, shape => place(shape, ex, ey, turn), [[-9, 14], [-3, 11], [3, 14], [9, 11]], 1.5)
}, { wash: 0.3 })

export const JET = { width: 480, height: 72, frames: 4 }

/** What comes out of the front of Willie's truck. It goes on for as long as it has to. */
export const renderJet = (frame: number): Raster => paintSprite(JET.width, JET.height, p => {
  const phase = phaseOf(frame, JET.frames)
  const cy = JET.height / 2
  const stream: Shape = {
    box: [0, 0, JET.width, JET.height],
    d: (x, y) => Math.abs(y - cy) - (10 + 16 * clamp(x / JET.width) + 1.8 * Math.sin(x * 0.06 - phase)),
  }
  inked(p, stream, WATER, (_x, y) => 0.9 - Math.abs(y - cy + 6) / 44, 2.2)
  for (let i = 0; i < 9; i++) {
    const x = ((i * 113 + (frame / JET.frames) * 120) % (JET.width + 60)) - 40
    const y = cy + ((i * 17) % 30) - 15
    p.paint(line(x, cy + (y - cy) * 0.6, x + 62, y, 1.5, 2.2), WHITE, flat(0), { alpha: 0.75, clip: stream })
  }
})

export const SPLAT = { size: 112, frames: 4 }

/** Where the jet ends, which is all over him. */
export const renderSplat = (frame: number): Raster => paintSprite(SPLAT.size, SPLAT.size, p => {
  const c = SPLAT.size / 2
  const burst = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * TAU + frame * 0.21
    const far = 20 + ((i * 5 + frame * 7) % 11)
    return circle(c + Math.cos(angle) * far, c + Math.sin(angle) * far, 10 + ((i + frame) % 3) * 2.4)
  })
  inked(p, union(circle(c, c, 24), ...burst), WATER, ball(c, c, 48, 48), 2.2)
  inked(p, circle(c, c, 15 + 2 * (frame % 2)), WHITE, flat(0), 0.8)
  for (let i = 0; i < 5; i++) {
    const angle = Math.PI * 0.75 + i * 0.52 + frame * 0.1
    const far = 43 + ((i * 3 + frame * 2) % 5)
    inked(p, circle(c + Math.cos(angle) * far, c + Math.sin(angle) * far, 3.6), WATER, flat(0.8), 1.2)
  }
})

export const SLICK = { width: 270, height: 44, line: 22 }

/** He leaves a mark wherever he goes. */
export const renderSlick = (): Raster => paintSprite(SLICK.width, SLICK.height, p => {
  const slick = union(oval(135, 24, 120, 12), oval(80, 29, 50, 10), oval(196, 28, 48, 9))
  inked(p, slick, GREASE, vertical(12, 42, 0.9, 0.2), 2)
  for (const [x, y, wide] of [[74, 26, 18], [150, 32, 24], [208, 25, 14]]) p.paint(ellipse(x, y, wide, 2), WHITE, flat(0), { alpha: 0.7 })
}, { wash: 0.3 })
