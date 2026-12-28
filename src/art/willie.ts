import { circle, clamp, custom, drop, ellipse, grow, intersect, line, polygon, polyline, rect, rotate, subtract, union, type Point, type Shape } from './shapes'
import { flat, paintSprite, ramp, rounded, vertical, type Painter, type Raster, type Shade } from './raster'

export type Pose = 'idle' | 'run' | 'jump' | 'fall' | 'hurt' | 'cool' | 'professor' | 'sobbing'

// Every pose shares one frame size so Willie never shifts when his pose changes.
export const WILLIE_WIDTH = 88
export const WILLIE_HEIGHT = 94
export const RUN_FRAMES = 12
/** How squashed Willie is in each frame after he lands, before he is back in his stride. */
const LANDING = [0.84, 0.89, 0.97, 1.03]
export const LAND_FRAMES = LANDING.length

// Built around #4b86e1, Willie's original blue.
export const WATER = ramp('#2a5fbd', '#4b86e1', '#7db0f2')
const LEGS = ramp('#28559f', '#3a72cb')
const LEGS_FAR = ramp('#22498b', '#2c5cac')
const BAND = ramp('#b02f33', '#d94a45')
const INK = ramp('#16264a')
const WHITE = ramp('#ffffff')
const TEAR = ramp('#a5d8f5', '#d8f0fc')

const CX = 48.5
const CY = 52.5
const R = 23.6
const HIP_Y = 73

function limb(p: Painter, hipX: number, footX: number, footY: number, tilt: number, colors: typeof LEGS) {
  // Bend the knee forwards by however much the leg is shortened
  const bend = Math.sqrt(Math.max(0, 7.6 ** 2 - (Math.hypot(footX - hipX, footY - HIP_Y) / 2) ** 2))
  const knee: Point = [(hipX + footX) / 2 + bend, (HIP_Y + footY) / 2]
  const foot = rotate(rect(footX - 2.4, footY - 1.8, footX + 6.6, footY + 2.6, 2.1), tilt, footX, footY)
  p.paint(union(polyline([[hipX, HIP_Y], knee, [footX, footY]], 2), foot), colors, vertical(HIP_Y, 90, 0, 1))
}

function legs(p: Painter, pose: Pose, phase: number) {
  if (pose === 'run') {
    const step = (hipX: number, angle: number, colors: typeof LEGS) => {
      const lift = Math.max(0, Math.sin(angle))
      limb(p, hipX, hipX + 11 * Math.cos(angle), 88 - 8 * lift, 0.55 * lift - 0.35 * Math.max(0, Math.cos(angle)), colors)
    }
    step(52.5, -phase + Math.PI, LEGS_FAR)
    step(45, -phase, LEGS)
  } else if (pose === 'jump') {
    limb(p, 53, 61, 82, -0.3, LEGS_FAR)
    limb(p, 44, 37, 84, 0.6, LEGS)
  } else if (pose === 'fall') {
    limb(p, 53, 59, 86, -0.25, LEGS_FAR)
    limb(p, 44, 42, 88, 0.15, LEGS)
  } else if (pose === 'hurt') {
    limb(p, 53, 60, 87, -0.35, LEGS_FAR)
    limb(p, 44, 38, 88, 0.1, LEGS)
  } else {
    limb(p, 54.5, 54.5, 88.2, 0, LEGS)
    limb(p, 42, 42, 88.2, 0, LEGS)
  }
}

/** A curved highlight on the upper left of a ball, thinning to a point. */
function glint(cx: number, cy: number, r: number, thickness: number): Shape {
  return polyline(Array.from({ length: 10 }, (_, i): Point => {
    const a = Math.PI * (0.98 + (0.32 * i) / 9)
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  }), thickness, thickness * 0.35)
}

/** One soft light from the upper left and a little of it carried through to the far edge. */
function body(p: Painter, shape: Shape, tipY: number, lean: number) {
  const water: Shade = (x, y) => {
    const up = clamp((CY - y) / (CY - tipY))
    const across = (x - CX - lean * up * up) / (R * (1 - up * 0.85))
    return 0.6 - across * 0.24 - ((y - CY) / R) * 0.2 - up * 0.12
  }
  p.paint(shape, WATER, water)
  const inner = { ...shape, d: (x: number, y: number) => shape.d(x + 5, y + 5.5) }
  p.paint(subtract(shape, inner), WATER, flat(1), { alpha: (x, y) => 0.5 * clamp((x - CX + y - CY) / 26) })
  // A single highlight that follows the curve of his side
  p.paint(glint(CX, CY, 18.4, 1.5), WHITE, flat(0), { alpha: 0.7 })
}

function eye(p: Painter, x: number, y: number, lookX: number, lookY: number, ry = 5.6) {
  const white = ellipse(x, y, 4.7, ry)
  p.paint(white, WHITE)
  p.paint(ellipse(x + lookX, y + lookY, 2.5, 3), INK, flat(0), { clip: white })
  p.paint(circle(x + lookX + 0.8, y + lookY - 1.2, 0.8), WHITE)
}

function smile(p: Painter, x: number, y: number, r: number, thickness = 0.75) {
  const arc = Array.from({ length: 7 }, (_, i): Point => {
    const a = Math.PI * (0.2 + (0.6 * i) / 6)
    return [x + Math.cos(a) * r, y + Math.sin(a) * r]
  })
  p.paint(polyline(arc, thickness), INK)
}

/** `drift` is how far the tails are blown up or down by a jump. */
function headbandTails(p: Painter, phase: number, drift: number) {
  const tail = (reach: number, rise: number, offset: number) => polyline(Array.from({ length: 8 }, (_, i): Point => {
    const t = i / 7
    return [33 - reach * t, 31.5 + (rise + drift) * t + Math.sin(phase + offset - t * 4) * 3 * t]
  }), 1.9, 1.3)
  p.paint(tail(12, 6, 1.8), BAND, flat(0))
  p.paint(tail(15, -4, 0), BAND, flat(1))
}

function headband(p: Painter, shape: Shape, tilt = 0) {
  // The band curves around the head, so its middle sits lower than its ends
  const center = (x: number) => {
    const u = (x - CX) / 18
    return 31 + 2.6 * (1 - u * u) + tilt * u
  }
  const band = custom([20, 20, 78, 46], (x, y) => Math.abs(y - center(x)) - 2.9)
  p.paint(intersect(grow(shape, 0.8), band), BAND, (x, y) => 0.95 - clamp((x - CX + 8) / 26) * 0.6 - (y > center(x) + 1.4 ? 0.35 : 0))
  p.paint(circle(33.2, 32, 2.6), BAND, flat(0.75))
}

function face(p: Painter, pose: Pose, shape: Shape) {
  const [left, right, y] = [46.5, 60, 43.5]
  switch (pose) {
    case 'run':
      eye(p, left, y, 1.4, 0)
      eye(p, right, y, 1.3, 0)
      smile(p, 54.5, 51.5, 4.4)
      break
    case 'jump':
      eye(p, left, y, 1, -1.6, 6.1)
      eye(p, right, y, 0.9, -1.6, 6.1)
      p.paint(ellipse(54.5, 56, 2.1, 2.6), INK)
      break
    case 'fall':
      // Watching where he is about to land
      eye(p, left, y, 1.3, 1.9, 5.8)
      eye(p, right, y, 1.2, 1.9, 5.8)
      smile(p, 54.8, 51.8, 4.2)
      break
    case 'hurt':
      for (const x of [left, right]) {
        p.paint(union(line(x - 3, y - 3, x + 3, y + 3, 1), line(x + 3, y - 3, x - 3, y + 3, 1)), INK)
      }
      p.paint(line(51, 56.5, 58, 55.5, 0.8), INK)
      break
    case 'cool': {
      const lens = (x: number) => polygon([[x - 5, y - 2.6], [x + 5, y - 2.6], [x + 3.8, y + 2.8], [x - 2.6, y + 3.2]], 1.6)
      p.paint(union(lens(left), lens(right), rect(26, y - 4.2, 66, y - 2.6)), INK, flat(0), { clip: grow(shape, 0.6) })
      for (const x of [left, right]) p.paint(line(x - 2.4, y + 2.2, x + 1.2, y - 1.8, 0.7), WHITE, flat(0), { alpha: 0.35 })
      smile(p, 55, 51.5, 4)
      break
    }
    case 'professor': {
      eye(p, left, y, 0.6, -0.4, 4.6)
      eye(p, right, y, 0.4, -0.4, 4.6)
      for (const x of [left, right]) p.paint(subtract(circle(x, y, 7), circle(x, y, 5.8)), INK)
      p.paint(rect(28, y - 1.6, left - 6, y - 0.4), INK, flat(0), { clip: grow(shape, 0.6) })
      smile(p, 54, 52.5, 3.8)
      break
    }
    case 'sobbing':
      for (const x of [left, right]) {
        p.paint(rect(x - 2, y + 1, x + 2, 89, 1.6), TEAR, vertical(y, 89, 1, 0), { alpha: 0.95 })
        smile(p, x, y - 3.5, 4.2, 0.9)
      }
      p.paint(ellipse(53.2, 58, 2.6, 3), INK)
      break
    default:
      eye(p, left, y, 0.9, 0)
      eye(p, right, y, 0.8, 0)
      smile(p, 54, 51.5, 4.2)
  }
}

/** Draws Willie in frame coordinates. `phase` runs from 0 to 2π over a run cycle. */
export function drawWillie(p: Painter, pose: Pose, phase = 0) {
  const running = pose === 'run'
  const bob = running ? Math.abs(Math.sin(phase)) * 2 : 0
  const lean = running ? -5 + Math.sin(phase * 2) * 1.5 : pose === 'jump' ? -4 : pose === 'fall' ? 4 : pose === 'hurt' ? -8 : 1.5
  const tipY = pose === 'sobbing' ? 13 : 6 - bob
  const shape = drop(CX, CY - bob, R, tipY, lean, 0.45)
  const wearsBand = running || pose === 'jump' || pose === 'fall' || pose === 'hurt'

  if (pose === 'sobbing') p.paint(ellipse(CX, 89.5, 25, 3), TEAR, flat(0.3))
  if (wearsBand) headbandTails(p, phase, pose === 'jump' ? 9 : pose === 'fall' ? -11 : 0)
  legs(p, pose, phase)
  body(p, shape, tipY, lean)
  if (wearsBand) headband(p, shape, pose === 'hurt' ? 3 : 0)
  face(p, pose, shape)
}

/** `stretch` makes him taller or squatter while his feet stay where they are. */
export const renderWillie = (pose: Pose, phase = 0, stretch = 1): Raster =>
  paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, p => drawWillie(p, pose, phase), {
    x: CX * (1 - 1 / stretch), y: 91 * (1 - stretch), stretch,
  })

export const renderLanding = (frame: number): Raster => renderWillie('run', (frame / RUN_FRAMES) * Math.PI * 2, LANDING[frame])

/** A small splash droplet for the jump and running particles. */
export const renderDroplet = (): Raster => paintSprite(12, 14, p => {
  p.paint(drop(6, 8.6, 3.6, 1.5), WATER, rounded(4))
})

/** The drop on its own, used as the game's logo. */
export const renderLogo = (): Raster => paintSprite(40, 48, p => {
  const shape = drop(20, 30, 14.5, 3, 0, 0.45)
  p.paint(shape, WATER, (x, y) => 0.62 - ((x - 20) / 14.5) * 0.24 - ((y - 30) / 14.5) * 0.2)
  p.paint(glint(20, 30, 10.4, 1.3), WHITE, flat(0), { alpha: 0.75 })
})
