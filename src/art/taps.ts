import { circle, ellipse, rect, type Point } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, vertical, type Painter, type Raster } from './raster'
import { hose, inked, openMouth, pieEye, stroke, type Pin } from './toon'
import { WATER } from './willie'

const BRASS = ramp('#8a5a22', '#d39a3c', '#f6d98a')
const RUST = ramp('#7c3a22', '#b9603a', '#dd8d5c')
const STEEL = ramp('#5d6b78', '#9aa8b2', '#dbe3e6')
const WHITE = ramp('#ffffff')
const BLUSH = ramp('#e2705c')
const asIs: Pin = shape => shape

/** Everything about a tap that the game has to know: its size, how high its handle is, and where the drips come out. */
export const TAP_SIZE = { width: 66, height: 86, middle: 38, handle: 76, mouth: { x: 12, above: 33 } }

const FLOOR = TAP_SIZE.height - 1.8

interface Look {
  /** How far the top has been pushed down, how wide the handle looks as it turns, and how far it leans. */
  sink: number
  turn: number
  tilt: number
  /** The size of the drop that is about to fall, up to 1. */
  drop: number
  isShut: boolean
}

/** A tap on a pipe beside the path. */
function tap(p: Painter, { sink, turn, tilt, drop, isShut }: Look) {
  const { middle: cx, mouth } = TAP_SIZE
  const [mx, my] = [mouth.x, FLOOR - mouth.above + 2 + sink * 0.6]
  const y = 41 + sink
  // What has come out so far
  p.paint(ellipse(mx + 2, FLOOR - 0.4, isShut ? 9 : 12, 2.4), WATER, flat(0.7), { alpha: 0.85 })

  inked(p, rect(cx - 5.5, 50, cx + 5.5, FLOOR - 3), STEEL, cylinder(cx, 6.4), 1.3)
  inked(p, rect(cx - 11, FLOOR - 5, cx + 11, FLOOR, 1.6), STEEL, vertical(FLOOR - 5, FLOOR, 1, 0.2), 1.3)
  inked(p, rect(cx - 8, 54 + sink * 0.5, cx + 8, 59 + sink * 0.5, 1.4), BRASS, cylinder(cx, 9), 1.2)

  // The spout, and the drop hanging from it
  if (drop > 0) inked(p, ellipse(mx, my + 1.6 + 3 * drop, 1 + 2.4 * drop, 1 + 3.6 * drop), WATER, flat(0.7), 1)
  inked(p, hose([cx - 8, y + 2], [mx - 1, y - 5], [mx, my - 3], 6, 5), BRASS, vertical(y - 6, my, 0.95, 0.15), 1.35)
  inked(p, rect(mx - 6.6, my - 4.4, mx + 6.6, my, 1.5), BRASS, cylinder(mx, 7.6), 1.25)

  // The handle, on its stem
  const top = FLOOR - TAP_SIZE.handle + 3.6 + sink
  inked(p, rect(cx - 3.2, top, cx + 3.2, y - 10, 1), BRASS, cylinder(cx, 4), 1.2)
  const reach = 17 * turn
  const ends = [-1, 1].map((side): Point => [cx + side * reach, top + 1 + side * tilt])
  inked(p, hose(ends[0], [cx, top - 1.6], ends[1], 3), BRASS, vertical(top - 3, top + 4, 1, 0.1), 1.3)
  for (const [x, at] of ends) inked(p, circle(x, at, 4.3), RUST, ball(x, at, 5, 5), 1.25)
  inked(p, circle(cx, top, 3.4), BRASS, ball(cx, top, 4, 4), 1.1)

  inked(p, ellipse(cx, y, 15.4 + sink * 0.4, 14 - sink * 0.3), BRASS, ball(cx, y, 18, 17), 1.5)
  p.paint(hose([cx - 11, y - 4], [cx - 9, y - 10], [cx - 3, y - 11.4], 1.2, 0.5), WHITE, flat(0), { alpha: 0.7 })
  if (isShut) {
    // What a relief
    for (const side of [-1, 1]) {
      stroke(p, asIs, [[cx + side * 5.6 - 3.6, y - 0.8], [cx + side * 5.6 - 1.8, y - 3.6], [cx + side * 5.6 + 1.8, y - 3.6], [cx + side * 5.6 + 3.6, y - 0.8]], 1.05)
      p.paint(ellipse(cx + side * 10, y + 2.6, 2.6, 1.6), BLUSH, flat(0), { alpha: 0.7 })
    }
    openMouth(p, asIs, cx, y + 3.4, 5.6, 5, 1.2)
    return
  }
  // It really is trying to hold it in
  for (const side of [-1, 1]) {
    pieEye(p, asIs, cx + side * 5.3, y - 2, { rx: 4.4, ry: 5.7, pupil: 0.72, lookX: -1.5, lookY: 0.4 + 1.8 * drop, lid: 0.22 * drop, lidColors: BRASS })
    stroke(p, asIs, [[cx + side * 2, y - 10.2], [cx + side * 9.6, y - 7.4]], 1.05)
  }
  const wobble = 0.9 * drop
  stroke(p, asIs, [[cx - 5.4, y + 7.8 + wobble], [cx - 2.7, y + 6.6 - wobble], [cx, y + 7.8 + wobble], [cx + 2.7, y + 6.6 - wobble], [cx + 5.4, y + 7.8 + wobble]], 1)
}

export const LEAK_FRAMES = 6

/** A drop swells while the tap tries to hold on to it. The game shows these in time with the music, and lets the drop fall. */
export const renderLeakyTap = (frame: number): Raster => {
  const drop = frame / (LEAK_FRAMES - 1)
  return paintSprite(TAP_SIZE.width, TAP_SIZE.height, p => tap(p, { sink: 0.8 * drop, turn: 1, tilt: frame % 2 ? 0.8 * drop : -0.8 * drop, drop, isShut: false }))
}

// Pushed down by a pair of boots, once round and a bit, and back up
const TURNS = [{ sink: 6, turn: 0.75 }, { sink: 5, turn: 0.2 }, { sink: 2, turn: 0.7 }, { sink: -1.6, turn: 0.95 }, { sink: 0.8, turn: 0.45 }, { sink: 0, turn: 0.86 }]
export const SHUT_FRAMES = TURNS.length

/** Willie has landed on its handle, which is what it needed. */
export const renderShutTap = (frame: number): Raster =>
  paintSprite(TAP_SIZE.width, TAP_SIZE.height, p => tap(p, { ...TURNS[frame], tilt: 0, drop: 0, isShut: true }))
