import type { State } from '../types'
import { circle, clamp, ellipse, polygon, rect, union, type Point, type Shape } from './shapes'
import { flat, paintSprite, ramp, type Painter, type Raster } from './raster'
import { glove, hose, INK, inked, place, stroke, turned } from './toon'
import {
  arm, body, bodyOf, CX, eyes, foot, GROUND, hand, headband, headbandTails, leg, mouth, STANDING, stars,
  WILLIE_HEADROOM, WILLIE_HEIGHT, WILLIE_MARGIN, WILLIE_WIDTH, type Body, type Drawing,
} from './willie'

// Water comes in three states, and so does Willie. He fits the same frame in all of them.

/** On the move, in the air from take-off to landing, and after a bump. */
export type StatePose = 'go' | 'jump' | 'hurt'

export const STATE_FRAMES: Record<StatePose, number> = { go: 12, jump: 7, hurt: 12 }

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const ICE = ramp('#7fb9e6', '#c3e4f8', '#f4fcff')
const STEAM = ramp('#a9c3de', '#dfebf7', '#ffffff')

// The block of ice, and how much smaller he is inside it
const BLOCK = { half: 32, middle: GROUND - 32 }
const INSIDE = 0.74

function drawIce(sheet: Painter, pose: StatePose, phase: number) {
  // Drawn around the middle of the block, so it can turn
  const p = sheet.at(-CX, -BLOCK.middle)
  const isHurt = pose === 'hurt'
  const shiver = Math.sin(phase * 4)
  const frozen: Drawing = {
    ...STANDING,
    x: CX + 0.7 * shiver, y: 44, lean: 1, near: foot(-9), far: foot(8),
    // Hugging himself to keep warm
    nearHand: hand(-4, 14.5, 0.1, 'fist', -15, 5), farHand: hand(15, 16, 2.9, 'fist', 12, 4),
    mouth: isHurt ? 'wobbly' : 'gritted', open: isHurt ? phase : 3.2 + 0.5 * shiver, eyes: isHurt ? 'crossed' : 'pie',
    lookX: 1.6, lookY: 0.2, pop: 1.08, blown: 2,
  }
  const inner = p.at(CX - CX * INSIDE, GROUND - 3 - GROUND * INSIDE, INSIDE)
  const whole = bodyOf(frozen)
  const { at, r } = whole
  arm(inner, frozen.farHand, at(r * 0.72, 5), whole, true)
  leg(inner, frozen.far, at(6.5, r - 2), true)
  leg(inner, frozen.near, at(-6, r - 2), false)
  body(inner, whole)
  headband(inner, whole)
  eyes(inner, whole, frozen)
  mouth(inner, whole, frozen)
  arm(inner, frozen.nearHand, at(-r * 0.66, 6.5), whole, false)

  const { half, middle } = BLOCK
  const block = rect(CX - half, middle - half, CX + half, middle + half, 7)
  // Clear in the middle, like a window with frost around it
  const toEdge = (x: number, y: number) => Math.max(Math.abs(x - CX), Math.abs(y - middle)) / half
  p.paint(block, ICE, (x, y) => 0.5 - (x - CX + y - middle) / (3 * half), { alpha: (x, y) => 0.16 + 0.66 * clamp(toEdge(x, y)) ** 7, outline: { color: INK[0], weight: 1.6 } })
  const streak = (x: number, wide: number): Shape => polygon([[x, middle - half + 5], [x + wide, middle - half + 5], [x + wide - 15, middle - half + 27], [x - 15, middle - half + 27]], 1)
  p.paint(union(streak(CX - 11, 6), streak(CX - 1, 2.4)), WHITE, flat(0), { alpha: 0.72 })
  p.paint(polygon([[CX + 26, middle + 8], [CX + 26, middle + 19], [CX + 17, middle + 27], [CX + 12, middle + 27]], 1), WHITE, flat(0), { alpha: 0.6 })
  if (isHurt) {
    const crack: Point[] = [[CX + half, middle - 17], [CX + 22, middle - 12], [CX + 25, middle - 4], [CX + 12, middle + 3], [CX + 17, middle + 13], [CX + 6, middle + 19]]
    stroke(p, shape => shape, crack, 0.8)
    stroke(p, shape => shape, [crack[2], [CX + 30, middle + 3]], 0.7)
    stroke(p, shape => shape, [crack[3], [CX + 2, middle - 3]], 0.7)
    stars(p, whole, phase, false)
    stars(p, whole, phase, true)
    return
  }
  // It sparkles, a corner at a time
  const [sx, sy] = [[-27, -25], [25, -20], [27, 24]][Math.floor((phase / TAU) * 3) % 3]
  const twinkle = 5.5 * Math.sin((phase * 3) % TAU / 2)
  if (twinkle > 1.1) p.paint(union(ellipse(CX + sx, middle + sy, twinkle, 1.1), ellipse(CX + sx, middle + sy, 1.1, twinkle)), WHITE)
}

function drawSteam(p: Painter, pose: StatePose, phase: number, t: number) {
  const isHurt = pose === 'hurt'
  // Tall on the way up, and spread out like a parachute on the way down
  const tall = pose === 'jump' ? 1.14 - 0.3 * t : 1 + 0.03 * Math.sin(phase * 2)
  const [x, y] = [CX + (isHurt ? 2.5 * Math.cos(phase) : 0), 44 + (pose === 'go' ? 2 * Math.sin(phase * 2) : 0)]
  const tilt = isHurt ? 0.12 * Math.cos(phase) : pose === 'jump' ? 0.16 - 0.2 * t : 0.1
  const [wide, high] = [1 / tall ** 0.8, tall]
  const spread = isHurt ? 1.14 + 0.06 * Math.sin(phase) : 1
  const lumps: [x: number, y: number, r: number][] = [[-15, -8, 10], [-2, -15, 11], [12, -9, 11], [18, 4, 9.5], [10, 14, 10], [-6, 15, 10.5], [-18, 6, 10]]
  const puffs = lumps.map(([dx, dy, r], i) => {
    const [px, py] = turned([dx * wide * spread, dy * high * spread], x, y, tilt)
    return circle(px, py, r + 1.1 * Math.sin(phase + i * 1.9))
  })
  const shape = union(ellipse(x, y, 19 * wide, 18 * high), ...puffs)
  const whole: Body = {
    x, y, r: 25 * wide, shape, water: flat(0.5),
    pin: part => place(part, x, y, tilt),
    at: (px, py) => turned([px, py], x, y, tilt),
  }
  const shade = (px: number, py: number) => 0.92 - 0.5 * clamp((py - y) / (24 * high)) - 0.18 * clamp((x - px) / 30)

  // Where his legs were, he trails off
  const sway = 4 * Math.sin(phase + 0.6)
  const long = pose === 'jump' ? 1.15 - 0.5 * t : 1
  const wisp = (from: number, dx: number, dy: number, r: number) => hose([x + from, y + 14 * high], [x + from - 2 + sway, y + 14 + 18 * long], [x + dx - sway, Math.min(y + dy * long, GROUND - 3)], r, r * 0.35)
  inked(p, wisp(-7, -26, 37, 5.5), STEAM, flat(0.2), 1.4)
  inked(p, wisp(5, -6, 42, 6.5), STEAM, flat(0.45), 1.4)
  // His tip has turned into a curl of steam
  inked(p, hose([x + 1, y - 20 * high], [x + 9 + sway * 0.6, y - 32 * high], [x - 5 + sway, Math.max(y - 40 * high, -9)], 5, 1.7), STEAM, flat(0.8), 1.4)

  const face: Drawing = {
    ...STANDING, blown: pose === 'jump' ? 9 - 22 * t : 0, lookX: 1.6, lookY: pose === 'jump' ? -2 + 4.5 * t : 0.2,
    eyes: isHurt ? 'crossed' : 'pie', mouth: isHurt ? 'wobbly' : 'grin', open: isHurt ? phase : 5 + Math.sin(phase * 2),
  }
  const lift = pose === 'jump' ? -4 + 24 * t : 3 * Math.sin(phase * 2 + 1)
  const farGlove = whole.at(31 * wide, 9 - lift)
  glove(p, farGlove[0], farGlove[1], isHurt ? 1.1 : 0.2 - lift / 30, 'open', true)
  headbandTails(p, whole, phase, face.blown)
  if (isHurt) stars(p, whole, phase, false)
  inked(p, shape, STEAM, shade, 1.6)
  // Curls inside the cloud
  for (const [cx, cy, r] of [[-15, 8, 5.5], [-3, 19, 4.5]]) {
    const curl = Array.from({ length: 6 }, (_, i): Point => whole.at(cx + r * Math.cos(1 + i * 0.55), cy + r * Math.sin(1 + i * 0.55)))
    stroke(p, part => part, curl, 0.6)
  }
  headband(p, whole)
  eyes(p, whole, face)
  mouth(p, whole, face)
  if (isHurt) stars(p, whole, phase, true)
  const nearGlove = whole.at(-27 * wide, 13 - lift)
  glove(p, nearGlove[0], nearGlove[1], isHurt ? 2.05 : 2.9 + lift / 30, 'open')
}

/** One drawing of Willie frozen or boiled. In the air, the drawings go by his speed. */
export function renderState(state: State, pose: StatePose, frame: number): Raster {
  const frames = STATE_FRAMES[pose]
  const phase = (frame / frames) * TAU
  const t = pose === 'jump' ? frame / (frames - 1) : 0
  if (state === 'steam') return paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, p => drawSteam(p, pose, phase, t), { x: WILLIE_MARGIN, y: WILLIE_HEADROOM })
  // Turned corners need room underneath
  const [rotate, up] = pose === 'jump' ? [-0.2 + 0.36 * t, 7] : pose === 'hurt' ? [-0.12, 4] : [0.012 * Math.sin(phase), 0]
  return paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, p => drawIce(p, pose, phase), { x: WILLIE_MARGIN + CX, y: WILLIE_HEADROOM + BLOCK.middle - up, rotate })
}
