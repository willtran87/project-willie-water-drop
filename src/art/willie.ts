import { circle, clamp, custom, drop, ellipse, grow, intersect, length, polygon, polyline, rect, subtract, type Point, type Shape } from './shapes'
import { flat, paintSprite, ramp, rounded, type Painter, type Raster, type Shade } from './raster'
import { BOOT_HEIGHT, BOOT_SHAFT, glove, gritted, hose, INK, inked, limb, openMouth, pieEye, place, star, stroke, turned, wellie, type Grip, type Pin } from './toon'

// Where the path is in his own coordinates
export const GROUND = 91

export type Pose = 'idle' | 'run' | 'jump' | 'fall' | 'land' | 'spin' | 'hit' | 'hurt' | 'cool' | 'professor' | 'sobbing' | 'afraid' | 'resolved' | 'drive'

/** Room around Willie for his arms, his tip and whatever flies off him. */
export const WILLIE_MARGIN = 16
export const WILLIE_HEADROOM = 14
// Every pose shares one frame size so Willie never shifts when his pose changes.
export const WILLIE_WIDTH = 88 + 2 * WILLIE_MARGIN
export const WILLIE_HEIGHT = 94 + WILLIE_HEADROOM

/** Where his body is in the frame, whatever his arms are doing. */
export const WILLIE_BODY = { left: WILLIE_MARGIN + 25, right: WILLIE_MARGIN + 72, below: 94 - GROUND }

/** How many drawings each pose has. The jump and the fall go by his speed, and the rest by the clock. */
export const WILLIE_FRAMES: Record<Exclude<Pose, 'drive'>, number> = {
  idle: 16, run: 12, jump: 5, fall: 5, land: 4, spin: 8, hit: 4, hurt: 12, cool: 16, professor: 12, sobbing: 8, afraid: 6, resolved: 8,
}

// Built around #4b86e1, Willie's original blue.
export const WATER = ramp('#2a5fbd', '#4b86e1', '#7db0f2')
const LIMB = ramp('#4b86e1')
const LIMB_FAR = ramp('#2f64bd')
const BAND = ramp('#b02f33', '#d94a45', '#ea6a5c')
const WHITE = ramp('#ffffff')
const TEAR = ramp('#8fcdf2', '#d8f0fc')
const STAR = ramp('#f0a92f', '#ffd95e')

const TAU = Math.PI * 2
export const CX = 48
const R = 21.5
/** From his middle to his tip. */
const TIP = 41
// Limbs keep their length, so they bend when their ends come together
const LEG = 26

/** Where a boot is: its distance from his middle, its height above the path, and how far its toe points down. */
interface Foot { x: number; h: number; turn: number }
/** Where a glove is, from the middle of his body, which way it points, and which way the elbow is pulled. */
interface Hand { x: number; y: number; turn: number; elbowX: number; elbowY: number; grip: Grip }

type Eyes = 'pie' | 'crossed' | 'shades' | 'glasses' | 'shut' | 'squeezed'
type Mouth = 'grin' | 'oh' | 'gritted' | 'wobbly' | 'wail'

/** One drawing of Willie. Everything that is a number can be tweened. */
export interface Drawing {
  x: number
  y: number
  /** Taller and thinner above 1, shorter and fatter below it, with the same amount of water in him. */
  stretch: number
  /** How far his tip is bent sideways. */
  lean: number
  tilt: number
  near: Foot
  far: Foot
  nearHand: Hand
  farHand: Hand
  eyes: Eyes
  lookX: number
  lookY: number
  lid: number
  /** The size of his eyes, which pop when he is surprised. */
  pop: number
  /** How far his brows are knitted, up to 1. */
  frown: number
  mouth: Mouth
  /** How far the mouth is open, in units. */
  open: number
  /** How far the tails of his headband are blown up or down. */
  blown: number
  hasBand: boolean
}

export const foot = (x: number, h = 0, turn = 0): Foot => ({ x, h, turn })
export const hand = (x: number, y: number, turn: number, grip: Grip, elbowX: number, elbowY: number): Hand => ({ x, y, turn, grip, elbowX, elbowY })

export const STANDING: Drawing = {
  x: CX, y: 43, stretch: 1, lean: 1.5, tilt: 0,
  near: foot(-11), far: foot(9),
  nearHand: hand(-25, 13, 2.7, 'open', -5, 3), farHand: hand(25, 12, 0.35, 'open', 5, 4),
  eyes: 'pie', lookX: 1.4, lookY: 0.4, lid: 0, pop: 1, frown: 0, mouth: 'grin', open: 4.5, blown: 0, hasBand: true,
}

/** The drawing between two others. Whatever can't be blended changes over halfway. */
function tween<T>(from: T, to: T, t: number): T {
  if (typeof from === 'number') return (from + (Number(to) - from) * t) as T
  if (typeof from !== 'object' || from === null) return t < 0.5 ? from : to
  return Object.fromEntries(Object.entries(from).map(([key, value]) => [key, tween(value, to[key as keyof T], t)])) as T
}

const slowOut = (t: number) => 1 - (1 - t) ** 2
const slowIn = (t: number) => t * t

/** Two strides, with a bounce on each. `phase` runs from 0 to 2π, like it does for every pose that repeats. */
function running(phase: number): Drawing {
  const swing = Math.cos(phase)
  // 1 as his weight comes down on a foot, and -1 as he springs off it
  const weight = Math.cos(2 * (phase - 0.65))
  const stride = (angle: number): Foot => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const lift = Math.max(0, -sin)
    return foot(
      17 * cos - 1 - 6 * lift * (0.5 - cos / 2),
      8 * lift + Math.max(0, -weight) * 2,
      0.5 * Math.max(0, -cos) ** 3 + 0.95 * lift * (0.5 - cos / 2) - 0.45 * Math.max(0, cos) ** 3,
    )
  }
  const pump = (t: number) => 10 * (2 * t - 1) ** 2
  // The near fist stays low in front, where it would hide his smile
  const low = (t: number) => t > 0.5 ? 0.25 * pump(t) : pump(t)
  const [back, front] = [(1 - swing) / 2, (1 + swing) / 2]
  return {
    ...STANDING,
    x: CX + 1, y: 42.5 + 2.8 * weight, stretch: 1 - 0.075 * weight, tilt: 0.14, lean: -7 + 3.5 * Math.sin(2 * phase - 1.4),
    near: stride(phase), far: stride(phase + Math.PI),
    nearHand: hand(-27 + 38 * back, 18.5 - low(back), 2.5 - 2.7 * back, 'fist', -6, 7),
    farHand: hand(6 + 24 * front, 14 - pump(front), 1.4 - 2 * front, 'fist', 2, 8),
    lookX: 1.9, lookY: 0.2, open: 5 + weight,
  }
}

const LAUNCH: Drawing = {
  ...STANDING, y: 42.5, stretch: 1.18, tilt: 0.14, lean: -5,
  near: foot(-18, 0, 0.95), far: foot(-5, 2, 0.8),
  nearHand: hand(-25, 13, 2.2, 'fist', -6, -2), farHand: hand(22, -24, -1.25, 'fist', 7, 5),
  lookX: 1.5, lookY: -3, open: 6.5, blown: 11,
}
const FLOATING: Drawing = {
  ...STANDING, y: 43, stretch: 0.95, lean: -1,
  near: foot(-20, 3, 0.75), far: foot(18, 7, -0.4),
  nearHand: hand(-27, -7, -2.75, 'open', -3, 7), farHand: hand(28, -9, -0.45, 'open', 3, 7),
  lookX: 1.4, lookY: -0.5, open: 6, blown: 1,
}
const FALLING: Drawing = {
  ...STANDING, y: 41.5, stretch: 1.14, tilt: -0.04, lean: 4,
  near: foot(-12, 0, 0.4), far: foot(10, 3, 0.2),
  nearHand: hand(-23, -21, -2.1, 'open', -7, 5), farHand: hand(25, -23, -1.05, 'open', 7, 5),
  lookX: 1.3, lookY: 3, pop: 1.1, mouth: 'oh', open: 4, blown: -15,
}
const SQUASHED: Drawing = {
  ...STANDING, y: 53, stretch: 0.7, lean: -3,
  near: foot(-20, 0, -0.1), far: foot(17, 0, -0.1),
  nearHand: hand(-31, -6, -2.7, 'open', -2, 8), farHand: hand(33, -8, -0.4, 'open', 2, 8),
  lookX: 1.6, lookY: 0.5, lid: 0.35, mouth: 'gritted', open: 3, blown: -7,
}
/** Flat against whatever he ran into, with his arms and legs still on their way. */
const SPLAT: Drawing = {
  ...STANDING, x: CX + 5, y: 43, stretch: 1.24, tilt: -0.22, lean: 13,
  near: foot(9, 6, -0.7), far: foot(17, 14, -1),
  nearHand: hand(20, 12, 0.2, 'open', 3, 8), farHand: hand(27, -14, -0.7, 'open', 3, 6),
  lookX: 1, lookY: 0, pop: 1.3, mouth: 'gritted', open: 4, blown: 5,
}

function dizzy(phase: number): Drawing {
  const [cos, sin] = [Math.cos(phase), Math.sin(phase)]
  return {
    ...STANDING,
    x: CX - 1 + 3 * cos, y: 44.5 + sin, stretch: 0.95 + 0.03 * sin, tilt: -0.08 + 0.13 * cos, lean: 7 * Math.sin(phase - 0.9),
    near: foot(-12, 0, 0), far: foot(9, Math.max(0, 3 * sin), -0.25 * Math.max(0, sin)),
    nearHand: hand(-24 + 2 * sin, 15, 2.05 + 0.2 * cos, 'open', -5, 0), farHand: hand(24 + 2 * sin, 16, 1.05 + 0.2 * cos, 'open', 5, 0),
    eyes: 'crossed', mouth: 'wobbly', open: phase, blown: 6,
  }
}

const drawings: Record<Pose, (phase: number) => Drawing> = {
  run: running,
  idle: phase => {
    const [bounce, sway] = [Math.cos(2 * phase), Math.sin(phase)]
    return {
      ...STANDING,
      x: CX + 1.6 * sway, y: 43 + 2.2 * bounce, stretch: 1 - 0.06 * bounce, tilt: 0.06 * sway, lean: 1 + 4 * Math.sin(phase - 1),
      far: foot(10, 0, -0.42 * Math.max(0, -bounce)),
      nearHand: hand(-25 + sway, 12 - 2.5 * Math.cos(2 * phase - 0.8), 2.75 + 0.2 * bounce, 'open', -6, 3),
      farHand: hand(25 + sway, 11 - 2.5 * Math.cos(2 * phase - 0.8), 0.4 - 0.2 * bounce, 'open', 6, 3),
      lid: phase > 4.6 && phase < 5.4 ? (phase < 5 ? 1 : 0.5) : 0,
    }
  },
  jump: phase => tween(LAUNCH, FLOATING, slowIn(phase / TAU)),
  fall: phase => tween(FLOATING, FALLING, slowOut(phase / TAU)),
  land: phase => {
    // By the end he is a little taller than usual, as he springs back
    const left = [1, 0.62, 0.2, -0.12][Math.round((phase / TAU) * WILLIE_FRAMES.land)]
    return tween(running((phase / TAU) * WILLIE_FRAMES.land * (TAU / WILLIE_FRAMES.run)), SQUASHED, left)
  },
  spin: phase => {
    // Curled up, so everything goes round his middle
    const around = ([x, y]: Point): Point => turned([x, y], 0, 0, phase)
    const tucked = (x: number, y: number): Foot => {
      const [fx, fy] = around([x, y])
      return foot(fx, GROUND - BOOT_HEIGHT - 46 - fy, phase + 0.5)
    }
    const hugging = (x: number, y: number, turn: number): Hand => {
      const [[hx, hy], [ex, ey]] = [around([x, y]), around([4, 7])]
      return hand(hx, hy, turn + phase, 'fist', ex, ey)
    }
    return {
      ...STANDING, y: 46, stretch: 0.84, tilt: phase, lean: -9,
      near: tucked(4, 24), far: tucked(14, 20), nearHand: hugging(7, 17, 0.3), farHand: hugging(24, 10, 0.8),
      eyes: 'squeezed', open: 5.5,
    }
  },
  hit: phase => tween(SPLAT, dizzy(0), [0, 0.12, 0.6, 1.12][Math.round((phase / TAU) * WILLIE_FRAMES.hit)]),
  hurt: dizzy,
  cool: phase => {
    // Throws one arm up and then the other, with a bounce for each
    const [bounce, side] = [Math.cos(2 * phase), clamp(1.7 * Math.sin(phase), -1, 1)]
    const [left, right] = [(1 + side) / 2, (1 - side) / 2]
    return {
      ...STANDING,
      x: CX - 3.5 * side, y: 43.5 + 2.4 * bounce, stretch: 0.99 - 0.07 * bounce, tilt: 0.1 * side, lean: 5 * Math.sin(phase - 2.4),
      near: foot(-10, 4 * right * Math.max(0, -bounce), 0.4 * right * Math.max(0, -bounce)),
      far: foot(10, 4 * left * Math.max(0, -bounce), -0.5 * left * Math.max(0, -bounce)),
      nearHand: tween(hand(-22, 15, 2.6, 'point', -8, 0), hand(-23, -23, -1.95, 'point', -8, 4), left),
      farHand: tween(hand(23, 14, 0.4, 'point', 8, 0), hand(25, -24, -1.15, 'point', 8, 4), right),
      eyes: 'shades', open: 5.5, hasBand: false,
    }
  },
  professor: phase => {
    const [nod, wag] = [Math.cos(phase), Math.sin(2 * phase)]
    return {
      ...STANDING,
      y: 43.3 + 0.9 * nod, stretch: 1 - 0.025 * nod, tilt: 0.05 * Math.sin(phase), lean: 1.5 + 2.5 * Math.sin(phase - 1),
      nearHand: hand(-18, 15, 0.5, 'fist', -13, -3), farHand: hand(26 + 1.2 * wag, -5, -1.4 + 0.26 * wag, 'point', 6, 9),
      eyes: 'glasses', lookX: 1, lookY: 0, lid: phase > 4.5 && phase < 5 ? 1 : 0, open: 3 + 2.4 * Math.abs(Math.sin(1.5 * phase + 0.6)), hasBand: false,
    }
  },
  sobbing: phase => {
    const heave = Math.sin(phase)
    return {
      ...STANDING,
      y: 47 + 0.9 * heave, stretch: 0.88 + 0.03 * heave, tilt: -0.05, lean: -4 + 2 * Math.sin(phase - 1),
      near: foot(-12, 0, -0.15), far: foot(11, 0, -0.15),
      nearHand: hand(-22, 14 + 2.5 * heave, 1.9, 'fist', -5, -1), farHand: hand(23, 14 - 2.5 * heave, 1.2, 'fist', 5, -1),
      eyes: 'shut', mouth: 'wail', open: 8.5 + heave, hasBand: false,
    }
  },
  // Knees knocking, with both hands up to his mouth
  afraid: phase => {
    const [shake, knock] = [Math.sin(2 * phase), Math.sin(phase)]
    return {
      ...STANDING,
      x: CX + 0.7 * shake, y: 46.5 + 0.4 * knock, stretch: 0.9 + 0.015 * shake, tilt: -0.05, lean: -5 + 1.5 * shake,
      near: foot(-7 + knock, 0, 0.12), far: foot(6 - knock, 0, -0.12),
      nearHand: hand(-9 + 0.6 * shake, 19, -0.7, 'fist', -14, 2), farHand: hand(23 - 0.6 * shake, 18, -2.4, 'fist', 9, 2),
      lookX: 0.6, lookY: -1.6, pop: 1.24, mouth: 'wobbly', open: phase, blown: 7,
    }
  },
  // Fists clenched, with the wind in his headband
  resolved: phase => {
    const breath = Math.sin(phase)
    return {
      ...STANDING,
      y: 42.3 - 0.8 * breath, stretch: 1.04 + 0.02 * breath, tilt: 0.03, lean: -9 + 2.5 * Math.sin(phase - 0.8),
      near: foot(-14, 0, 0), far: foot(12, 0, 0),
      nearHand: hand(-27, 14 - breath, 2.1, 'fist', -8, -1), farHand: hand(27, 13 - breath, 0.9, 'fist', 8, -1),
      lookX: 1.9, lookY: 0.4, lid: 0.24, frown: 1, mouth: 'gritted', open: 3, blown: -5 + 2 * Math.sin(2 * phase),
    }
  },
  drive: phase => ({
    ...STANDING,
    y: 46 + 0.4 * Math.sin(phase), lean: -3 + 1.5 * Math.sin(phase),
    nearHand: hand(26, 11, -0.9, 'fist', -2, 8), farHand: hand(33, 5, -0.9, 'fist', 0, 8),
    lookX: 1.9, lookY: 0.2, open: 5,
  }),
}

/** A curved highlight on the upper left of a ball, thinning to a point. */
function glint(cx: number, cy: number, r: number, thickness: number, from = 0.98, sweep = 0.32): Shape {
  return polyline(Array.from({ length: 10 }, (_, i): Point => {
    const a = Math.PI * (from + (sweep * i) / 9)
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  }), thickness, thickness * 0.35)
}

/** Where a sprite's own shapes, drawn around the middle of his body, end up. */
export interface Body { x: number; y: number; r: number; shape: Shape; pin: Pin; at(x: number, y: number): Point; water: Shade }

export function bodyOf({ x, y, stretch, lean, tilt }: Drawing): Body {
  const r = R * stretch ** -0.55
  const pin: Pin = shape => place(shape, x, y, tilt)
  return {
    x, y, r, pin,
    shape: pin(drop(0, 0, r, -TIP * stretch, lean, 0.45)),
    at: (px, py) => turned([px, py], x, y, tilt),
    water: (px, py) => {
      const [dx, dy] = [(px - x) / r, (py - y) / r]
      // The shadow has a hard edge, as if painted on a cel. It curves with him, away from the light.
      const shadow = dy < -0.2 && dx < 0.6 ? 0 : clamp((length(dx + 0.24, dy + 0.3) - 1.04) * r * 2.5)
      return (0.56 - dx * 0.15 - dy * 0.2) * (1 - 0.62 * shadow)
    },
  }
}

export function body(p: Painter, { x, y, r, shape, water }: Body) {
  inked(p, shape, WATER, water, 1.6)
  p.paint(glint(x, y, r * 0.76, 1.9, 1, 0.24), WHITE, flat(0), { alpha: 0.92 })
  p.paint(circle(x - r * 0.72, y + r * 0.2, 1.3), WHITE, flat(0), { alpha: 0.92 })
}

export function leg(p: Painter, { x, h, turn }: Foot, hip: Point, isFar: boolean) {
  // Tilted boots stand on their toe or their heel, so the ankle comes up
  const ankle: Point = [CX + x, GROUND - BOOT_HEIGHT - h - Math.max(0, 9 * Math.sin(turn), -4 * Math.sin(turn))]
  // Whichever way the boot points, the leg comes straight down into the top of it
  const shaft: Point = [BOOT_SHAFT * Math.sin(turn), -BOOT_SHAFT * Math.cos(turn)]
  const [dx, dy] = [ankle[0] + shaft[0] - hip[0], ankle[1] + shaft[1] - hip[1]]
  const reach = Math.hypot(dx, dy) || 1
  const knee = Math.sqrt(Math.max(0, (LEG - BOOT_SHAFT) ** 2 - reach ** 2)) * 0.6
  // However low he crouches, his knees stay above the path
  const pull: Point = [hip[0] + dx * 0.3 + (dy / reach) * knee, Math.min(hip[1] + dy * 0.45 - (dx / reach) * knee, ankle[1] - 3)]
  inked(p, limb(hip, pull, ankle, shaft, 2.3), isFar ? LIMB_FAR : LIMB)
  wellie(p, ankle[0], ankle[1], turn, isFar)
}

export function arm(p: Painter, { x, y, turn, elbowX, elbowY, grip }: Hand, shoulder: Point, { x: cx, y: cy }: Body, isFar: boolean) {
  const wrist: Point = [cx + x, cy + y]
  const pull: Point = [(shoulder[0] + wrist[0]) / 2 + elbowX * 1.6, (shoulder[1] + wrist[1]) / 2 + elbowY * 1.6]
  inked(p, limb(shoulder, pull, wrist, [-4 * Math.cos(turn), -4 * Math.sin(turn)], 2), isFar ? LIMB_FAR : LIMB)
  glove(p, wrist[0], wrist[1], turn, grip, isFar)
}

export function headbandTails(p: Painter, { at, r }: Body, phase: number, blown: number) {
  const [x, y] = at(-r * 0.78, -13)
  const tail = (reach: number, rise: number, offset: number) => {
    const wave = Math.sin(phase + offset) * 3.5
    return hose([x, y], [x - reach * 0.5, y + (rise + blown) * 0.2 - wave], [x - reach, y + rise + blown + wave], 1.9, 1.3)
  }
  inked(p, tail(13, 7, 1.8), BAND, flat(0), 1.05)
  inked(p, tail(17, -3, 0), BAND, flat(0.5), 1.05)
}

export function headband(p: Painter, { shape, pin, r, at }: Body) {
  // The band curves around the head, so its middle sits lower than its ends
  const center = (x: number) => -14.6 + 2.8 * (1 - (x / 18) ** 2)
  const below = (x: number, y: number) => y - center(x)
  const band = pin(custom([-r, -18, r, -8], (x, y) => Math.abs(below(x, y)) - 2.9))
  const fold = pin({ box: band.box, d: below })
  inked(p, intersect(grow(shape, 0.9), band), BAND, (x, y) => fold.d(x, y) > 1.2 ? 0 : 0.5, 1.05)
  const [x, y] = at(-r * 0.78, -13.4)
  inked(p, circle(x, y, 2.7), BAND, flat(0.75), 1.05)
}

const [LEFT, RIGHT, EYES] = [-0.5, 11.2, -2.5]

export function eyes(p: Painter, { pin, shape }: Body, { eyes, lookX, lookY, lid, pop, frown }: Drawing) {
  const both = [LEFT, RIGHT]
  switch (eyes) {
    case 'pie':
      for (const x of both) pieEye(p, pin, x, EYES, { lookX, lookY, lid, rx: 5.1 * pop, ry: 8 * pop, pupil: pop > 1.2 ? 0.6 : 1, lidColors: WATER })
      if (frown > 0) {
        const middle = (LEFT + RIGHT) / 2
        for (const side of [-1, 1]) stroke(p, pin, [[middle + side * 1.2, EYES - 6 + 3.4 * frown], [middle + side * 11.6, EYES - 6 - 3.4 * frown]], 1.5)
      }
      break
    case 'crossed':
      for (const x of both) {
        inked(p, pin(ellipse(x, EYES, 5.1, 7.4)), WHITE, flat(0), 1.05)
        stroke(p, pin, [[x - 2.7, EYES - 3.6], [x + 2.7, EYES + 3.6]], 1.05)
        stroke(p, pin, [[x + 2.7, EYES - 3.6], [x - 2.7, EYES + 3.6]], 1.05)
      }
      break
    case 'shades': {
      const lens = (x: number) => polygon([[x - 5, EYES - 3.4], [x + 5, EYES - 3.4], [x + 3.9, EYES + 3.4], [x - 2.9, EYES + 3.8]], 1.7)
      p.paint(pin(rect(-40, EYES - 5.2, 40, EYES - 3)), INK, flat(0), { clip: grow(shape, 1.4) })
      for (const x of both) {
        p.paint(pin(lens(x)), INK)
        stroke(p, pin, [[x + 1.6, EYES - 6.8], [x + 5.6, EYES - 7.6]], 0.9)
        p.paint(pin(polygon([[x - 3.4, EYES + 1.6], [x + 0.4, EYES - 3], [x + 2.4, EYES - 3], [x - 1.8, EYES + 2.2]])), WHITE, flat(0), { alpha: 0.75 })
      }
      break
    }
    case 'glasses':
      for (const x of both) pieEye(p, pin, x, EYES, { lookX, lookY, lid, rx: 4.6, ry: 6.4, pupil: 0.82, lidColors: WATER })
      p.paint(pin(rect(-40, EYES - 1.6, LEFT - 6, EYES - 0.2)), INK, flat(0), { clip: grow(shape, 1) })
      for (const x of both) {
        p.paint(pin(subtract(ellipse(x, EYES, 7.2, 8.4), ellipse(x, EYES, 5.9, 7.1))), INK)
        stroke(p, pin, [[x - 3, EYES - 11.4], [x + 0.5, EYES - 12.6], [x + 3.6, EYES - 11.6]], 0.9)
      }
      break
    case 'shut':
      for (const [x, side] of [[LEFT, -1], [RIGHT, 1]]) {
        stroke(p, pin, [[x - 4.6, EYES + 1.8], [x - 2.4, EYES - 0.6], [x, EYES - 1.2], [x + 2.4, EYES - 0.6], [x + 4.6, EYES + 1.8]], 1.1)
        // Brows raised in the middle
        stroke(p, pin, [[x + side * 4, EYES - 5], [x - side * 0.5, EYES - 6.8], [x - side * 3.2, EYES - 9.4]], 1)
      }
      break
    case 'squeezed':
      stroke(p, pin, [[LEFT - 3.4, EYES - 4], [LEFT + 3, EYES], [LEFT - 3.4, EYES + 4]], 1.1)
      stroke(p, pin, [[RIGHT + 3.4, EYES - 4], [RIGHT - 3, EYES], [RIGHT + 3.4, EYES + 4]], 1.1)
  }
}

export function mouth(p: Painter, { pin }: Body, { mouth, open }: Drawing) {
  const [x, y] = [6, 9]
  switch (mouth) {
    case 'grin': return openMouth(p, pin, x, y - 0.5, 7, open)
    case 'oh': return openMouth(p, pin, x, y, 2.8 + open * 0.3, open * 1.3, 0.01)
    case 'gritted': return gritted(p, pin, x, y + 2, 7, open)
    case 'wail': return openMouth(p, pin, x, y - 2, 7.6, open, -1.4)
    case 'wobbly': return stroke(p, pin, Array.from({ length: 13 }, (_, i): Point => [x - 6.5 + (13 * i) / 12, y + 3 + 1.7 * Math.sin(i * 1.15 + open)]), 0.95)
  }
}

/** Stars going round his head. Half of them are behind it at any time. */
export function stars(p: Painter, { pin }: Body, phase: number, inFront: boolean) {
  for (let i = 0; i < 4; i++) {
    const angle = (phase + i * TAU) / 4
    if (Math.sin(angle) > 0 !== inFront) continue
    const size = 4.6 + 1.2 * Math.sin(angle)
    inked(p, pin(star(Math.cos(angle) * 25, -27 + Math.sin(angle) * 5, size, 5, 0.48, angle)), STAR, flat(inFront ? 1 : 0.4), 1.05)
  }
}

/** Tears that arc out of his eyes like a fountain, and the puddle they make. */
function tears(p: Painter, { at }: Body, phase: number) {
  for (const [eye, side] of [[LEFT, -1], [RIGHT, 1]]) {
    const from = at(eye + side * 3.6, EYES + 1)
    const to: Point = [CX + 3 + side * 41, GROUND - 2]
    const pull: Point = [from[0] + side * 24, from[1] - 30]
    inked(p, hose(from, pull, to, 1.7, 3), TEAR, flat(0.55), 1.05)
    for (let i = 0; i < 4; i++) {
      const t = (i + phase / TAU) / 4
      const u = 1 - t
      const spot = (k: 0 | 1) => u * u * from[k] + 2 * u * t * pull[k] + t * t * to[k]
      p.paint(circle(spot(0), spot(1), 0.8 + 1.1 * t), WHITE)
    }
  }
}

function puddle(p: Painter, phase: number) {
  const reach = 47 + Math.sin(phase)
  inked(p, rect(CX + 3 - reach, GROUND - 4.5, CX + 3 + reach, GROUND + 1, 2.7), TEAR, flat(0.3), 1.05)
  for (const side of [-1, 1]) {
    for (const [i, spread] of [-5, 0, 5].entries()) {
      const up = Math.abs(Math.sin(phase / 2 + i * 1.1)) * 7
      inked(p, circle(CX + 3 + side * 41 + spread, GROUND - 5 - up, 1.2), TEAR, flat(1), 0.8)
    }
  }
}

/** Draws Willie in his own coordinates, with his boots on the path at 91. `phase` runs from 0 to 2π. */
export function drawWillie(p: Painter, pose: Pose, phase = 0) {
  const drawing = drawings[pose](phase)
  const whole = bodyOf(drawing)
  const { at, r, water } = whole

  if (pose === 'sobbing') puddle(p, phase)
  if (pose === 'hit' && phase < TAU / 2) {
    const size = 20 + phase * 1.6
    inked(p, star(CX + 30, 44, size, 9, 0.6, 0.2), STAR, flat(1), 1.3)
    p.paint(star(CX + 30, 44, size * 0.62, 9, 0.6, 0.2), WHITE)
  }
  if (pose === 'hurt') stars(p, whole, phase, false)

  arm(p, drawing.farHand, at(r * 0.72, 5), whole, true)
  if (drawing.hasBand) headbandTails(p, whole, phase, drawing.blown)
  leg(p, drawing.far, at(6.5, r - 2), true)
  leg(p, drawing.near, at(-6, r - 2), false)
  body(p, whole)
  if (drawing.hasBand) headband(p, whole)
  eyes(p, whole, drawing)
  mouth(p, whole, drawing)
  if (pose === 'sobbing') tears(p, whole, phase)
  if (pose === 'hurt') stars(p, whole, phase, true)
  const shoulder = at(-r * 0.66, 6.5)
  arm(p, drawing.nearHand, shoulder, whole, false)
  // Opens the line where the arm joins his body
  p.paint(circle(shoulder[0], shoulder[1], 2.7), WATER, water)
}

/** One drawing from a pose. */
export const renderWillie = (pose: Exclude<Pose, 'drive'>, frame = 0): Raster =>
  paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, p => drawWillie(p, pose, (frame / WILLIE_FRAMES[pose]) * TAU), { x: WILLIE_MARGIN, y: WILLIE_HEADROOM })

/** A small splash droplet for the jump and running particles. */
export const renderDroplet = (): Raster => paintSprite(12, 14, p => {
  p.paint(drop(6, 8.8, 3.3, 2), WATER, rounded(4), { outline: { color: INK[0], weight: 0.9 } })
})

/** The drop on its own, used as the game's logo. */
export const renderLogo = (): Raster => paintSprite(40, 48, p => {
  const shape = drop(20, 30, 14.5, 3.4, 0, 0.45)
  p.paint(shape, WATER, (x, y) => 0.62 - ((x - 20) / 14.5) * 0.24 - ((y - 30) / 14.5) * 0.2, { outline: { color: INK[0], weight: 2.6 } })
  p.paint(glint(20, 30, 10.4, 1.3), WHITE, flat(0), { alpha: 0.75 })
})
