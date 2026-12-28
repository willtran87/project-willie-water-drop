import { circle, clamp, custom, drop, ellipse, grow, intersect, line, polygon, polyline, rect, rotate, subtract, union, type Point, type Shape } from './shapes'
import { flat, paintSprite, ramp, rgb, rounded, type Painter, type Raster, type Shade } from './raster'

export type Pose = 'idle' | 'run' | 'jump' | 'hurt' | 'cool' | 'professor' | 'sobbing'

// Every pose shares one frame size so Willie never shifts when his pose changes.
export const WILLIE_WIDTH = 88
export const WILLIE_HEIGHT = 94
export const RUN_FRAMES = 8

// The middle blue is Willie's original colour.
const WATER = ramp('#1b3c8c', '#2653b4', '#3569cf', '#4b86e1', '#67a3f0', '#8fc4f9', '#c0e2fe')
const WATER_FAR = ramp('#17337a', '#1f479c', '#2a59b8', '#3569cf')
const GLOW = ramp('#7fbcfa', '#a9d8ff')
const BAND = ramp('#7a1023', '#a91a2c', '#d5303a', '#ee5648', '#ff8d72')
const EYE_WHITE = ramp('#b9c9e6', '#e3ecfa', '#ffffff')
const INK = ramp('#141a3a')
const WHITE = ramp('#ffffff')
const LENS = ramp('#0c0f1d', '#1c2238', '#333c5c', '#5a678f')
const TEAR = ramp('#58c3f2', '#8fdcfb', '#c9f1ff')
const MOUTH = ramp('#3a1030')
const TONGUE = ramp('#e8607a')
const BLUSH = ramp('#f59ac0')

const CX = 48.5
const CY = 52
const R = 23.8
const HIP_Y = 73

function limb(p: Painter, hipX: number, footX: number, footY: number, tilt: number, colors: typeof WATER) {
  // Bend the knee forwards by however much the leg is shortened
  const bend = Math.sqrt(Math.max(0, 7.6 ** 2 - (Math.hypot(footX - hipX, footY - HIP_Y) / 2) ** 2))
  const knee: Point = [(hipX + footX) / 2 + bend, (HIP_Y + footY) / 2]
  p.paint(polyline([[hipX, HIP_Y], knee, [footX, footY]], 2.7, 2.2), colors, rounded(3))
  const foot = rotate(union(ellipse(footX + 2.4, footY + 0.4, 5.4, 2.9), circle(footX - 0.4, footY - 0.4, 2.9)), tilt, footX, footY)
  p.paint(foot, colors, rounded(3.5))
}

function legs(p: Painter, pose: Pose, phase: number) {
  if (pose === 'run') {
    const step = (hipX: number, angle: number, colors: typeof WATER) => {
      const lift = Math.max(0, Math.sin(angle))
      limb(p, hipX, hipX + 11 * Math.cos(angle), 87.5 - 8 * lift, 0.5 * lift - 0.35 * Math.max(0, Math.cos(angle)), colors)
    }
    step(52.5, -phase + Math.PI, WATER_FAR)
    step(45, -phase, WATER)
  } else if (pose === 'jump') {
    limb(p, 53, 61, 82, -0.3, WATER_FAR)
    limb(p, 44, 37, 84, 0.6, WATER)
  } else if (pose === 'hurt') {
    limb(p, 53, 60, 86.5, -0.35, WATER_FAR)
    limb(p, 44, 38, 87.5, 0.1, WATER)
  } else {
    limb(p, 55, 55.5, 87.5, 0, WATER)
    limb(p, 42, 40.5, 87.5, 0, WATER)
  }
}

/** A round drop with the light passing through it: a bright rim opposite the highlight. */
function body(p: Painter, shape: Shape, tipY: number, lean: number) {
  const glassy: Shade = (x, y, d, { light }) => {
    // Ball below the middle, narrowing cone above it
    const up = Math.max(0, CY - y)
    const k = clamp(up / (CY - tipY))
    const nx = clamp((x - CX - lean * k * k) / (R * (1 - k) + 2), -1, 1)
    const ny = clamp(up ? -0.55 * clamp(up / (R * 0.8)) : (y - CY) / R, -1, 1) * Math.sqrt(1 - nx * nx * 0.75)
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
    const direct = Math.max(0, nx * light[0] + ny * light[1] + nz * light[2])
    const through = clamp(((x - CX) * 0.55 + (y - CY) * 0.8) / R)
    const nearEdge = clamp(1 - Math.abs(d + 5) / 5)
    return 0.16 + direct * 0.76 + through * nearEdge * 0.42
  }
  p.paint(shape, WATER, glassy)
  // Highlight and bubbles
  p.paint(rotate(ellipse(36, 41.5, 3, 7.5), 0.5, 36, 41.5), WHITE, flat(0), { alpha: 0.75, clip: shape })
  p.paint(circle(31.8, 52, 1.7), WHITE, flat(0), { alpha: 0.65, clip: shape })
  for (const [x, y, r] of [[38, 65, 2.6], [61, 66.5, 1.8], [44.5, 69.5, 1.5]]) {
    p.paint(subtract(circle(x, y, r), circle(x + 0.5, y + 0.5, r - 0.9)), GLOW, flat(1), { alpha: 0.8, clip: shape })
  }
}

function eye(p: Painter, x: number, y: number, lookX: number, lookY: number, ry = 6.6) {
  const white = ellipse(x, y, 5.6, ry)
  p.paint(grow(white, 1.1), INK)
  p.paint(white, EYE_WHITE, rounded(6))
  p.paint(ellipse(x + lookX, y + lookY, 3, 3.6), INK, flat(0), { clip: white })
  p.paint(circle(x + lookX - 1.1, y + lookY - 1.4, 1.2), WHITE, flat(0), { clip: white })
}

function smile(p: Painter, x: number, y: number, r: number, thickness = 0.9) {
  const ring = subtract(circle(x, y, r + thickness), circle(x, y, r - thickness))
  p.paint(intersect(ring, rect(x - r - 2, y + r * 0.25, x + r + 2, y + r + 3)), INK)
}

function grin(p: Painter, x: number, y: number, r: number) {
  const mouth = intersect(circle(x, y, r), rect(x - r, y, x + r, y + r))
  p.paint(grow(mouth, 0.8), INK)
  p.paint(mouth, MOUTH)
  p.paint(ellipse(x + 0.5, y + r, r * 0.65, r * 0.55), TONGUE, flat(0), { clip: mouth })
}

function cheeks(p: Painter) {
  p.paint(ellipse(38, 52.5, 3.2, 1.9), BLUSH, flat(0), { alpha: 0.5 })
  p.paint(ellipse(67.5, 52.5, 2.6, 1.9), BLUSH, flat(0), { alpha: 0.5 })
}

function headbandTails(p: Painter, phase: number) {
  const tail = (length: number, rise: number, offset: number) => {
    const points = Array.from({ length: 7 }, (_, i): Point => {
      const t = i / 6
      return [34 - length * t, 31 + rise * t + Math.sin(phase + offset - t * 4) * 3.2 * t]
    })
    return polyline(points, 2.6, 1.6)
  }
  p.paint(tail(13, 5, 1.8), BAND, flat(0.2))
  p.paint(tail(14, -5, 0), BAND, rounded(3))
}

function headband(p: Painter, shape: Shape, tilt = 0) {
  // The band curves around the head, so its middle sits lower than its ends
  const band = custom([20, 20, 78, 46], (x, y) => {
    const u = (x - CX) / 18
    return Math.abs(y - (31.5 + 2.8 * (1 - u * u) + tilt * u)) - 3.6
  })
  const worn = intersect(grow(shape, 1.3), band)
  p.paint(worn, BAND, (x, y, d, s) => rounded(4)(x, y, d, s) * 0.55 + rounded(22)(x, y, shape.d(x, y), { ...s, shape }) * 0.5)
  p.paint(circle(33.5, 32, 3), BAND, rounded(3))
}

function face(p: Painter, pose: Pose, shape: Shape) {
  const [left, right, y] = [45, 60.5, 44]
  switch (pose) {
    case 'run':
      eye(p, left, y, 1.6, 0)
      eye(p, right, y, 1.4, 0)
      cheeks(p)
      grin(p, 54, 54.5, 4.2)
      break
    case 'jump':
      eye(p, left, y, 1.2, -1.8, 7.2)
      eye(p, right, y, 1, -1.8, 7.2)
      cheeks(p)
      p.paint(ellipse(54, 57.5, 3.4, 3.9), INK)
      p.paint(ellipse(54, 57.8, 2.4, 2.9), MOUTH)
      break
    case 'hurt':
      for (const x of [left, right]) {
        p.paint(union(line(x - 4, y - 4, x + 4, y + 4, 1.4), line(x + 4, y - 4, x - 4, y + 4, 1.4)), INK)
      }
      p.paint(polyline([[47, 59], [50, 56.5], [53, 59], [56, 56.5], [59, 59]], 1), INK)
      break
    case 'cool': {
      const lens = (x: number) => polygon([[x - 6.4, y - 3.5], [x + 6.4, y - 3.5], [x + 5, y + 4.5], [x - 3.4, y + 5]], 1)
      p.paint(union(lens(left), lens(right), rect(27, y - 4.8, 70, y - 2.6)), INK, flat(0), { clip: grow(shape, 1.5) })
      for (const x of [left, right]) {
        p.paint(grow(lens(x), -0.9), LENS, (px, py) => 0.75 - (py - y + 4) / 13 + (px - x) / 30)
        p.paint(line(x - 2.6, y + 3, x + 1.4, y - 2.2, 0.9), WHITE, flat(0), { alpha: 0.85 })
      }
      p.paint(polyline([[50, 58], [54, 59.5], [59, 56.5]], 1), INK)
      break
    }
    case 'professor': {
      eye(p, left, y, 0.8, -0.8, 5)
      eye(p, right, y, 0.6, -0.8, 5)
      const frame = (x: number) => rect(x - 7.6, y - 7, x + 7.6, y + 7, 2)
      const rims = subtract(union(frame(left), frame(right)), union(grow(frame(left), -1.9), grow(frame(right), -1.9)))
      p.paint(union(rims, rect(27, y - 3, 38, y - 1)), LENS, flat(0.15), { clip: grow(shape, 1.5) })
      p.paint(union(line(left - 4, y - 2.5, left - 1.5, y - 5, 0.6), line(right - 4, y - 2.5, right - 1.5, y - 5, 0.6)), WHITE, flat(0), { alpha: 0.8 })
      p.paint(line(41, 34.5, 48, 33, 1), INK)
      p.paint(line(58, 32, 64, 34, 1), INK)
      smile(p, 54, 55.5, 4)
      break
    }
    case 'sobbing': {
      for (const x of [left, right]) {
        p.paint(rect(x - 2.6, y, x + 2.6, 90), TEAR, (px, py) => 0.5 + Math.sin(py / 2.4 + px) * 0.5)
        smile(p, x, y - 4, 4.4, 1.1)
      }
      p.paint(ellipse(53, 60, 4, 4.6), INK)
      p.paint(ellipse(53, 60.5, 3, 3.5), MOUTH)
      p.paint(ellipse(53, 63, 2.2, 1.4), TONGUE)
      break
    }
    default:
      eye(p, left, y, 1.2, 0.2)
      eye(p, right, y, 1, 0.2)
      cheeks(p)
      smile(p, 54, 53.5, 4.6)
  }
}

/** Draws Willie in frame coordinates. `phase` runs from 0 to 2π over a run cycle. */
export function drawWillie(p: Painter, raster: Raster, pose: Pose, phase = 0) {
  const running = pose === 'run'
  const bob = running ? Math.abs(Math.sin(phase)) * 2 : 0
  const lean = running ? -5 + Math.sin(phase * 2) * 1.5 : pose === 'jump' ? 3 : pose === 'hurt' ? -8 : 2
  const tipY = pose === 'sobbing' ? 13 : 7 - bob
  const shape = drop(CX, CY - bob, R, tipY, lean)
  const wearsBand = running || pose === 'jump' || pose === 'hurt'

  if (pose === 'sobbing') p.paint(ellipse(CX, 88.5, 27, 3.2), TEAR, rounded(4))
  if (wearsBand) headbandTails(p, phase)
  legs(p, pose, phase)
  raster.outline()
  body(p, shape, tipY, lean)
  if (wearsBand) headband(p, shape, pose === 'hurt' ? 3 : 0)
  face(p, pose, shape)
  if (pose === 'hurt') {
    for (const [x, y, r] of [[20, 24, 2.4], [28, 13, 1.8], [72, 17, 2.4], [79, 29, 1.7]]) {
      p.paint(drop(x, y, r, y - r * 2.4), TEAR, rounded(3))
    }
  }
}

export function renderWillie(pose: Pose, phase = 0): Raster {
  return paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, (p, raster) => {
    drawWillie(p, raster, pose, phase)
    raster.outline()
    raster.halo()
  })
}

/** A small splash droplet for the jump and running particles. */
export function renderDroplet(): Raster {
  return paintSprite(12, 14, (p, raster) => {
    p.paint(drop(6, 8.5, 3.8, 1.5), WATER, rounded(4))
    p.paint(circle(4.8, 7.6, 1), WHITE)
    raster.outline(0.45)
  })
}

/** The gold medal used for the logo and bonus levels. */
export function renderMedallion(): Raster {
  const gold = ramp('#8a5a10', '#c08a1c', '#eebb35', '#ffdf6b', '#fff6c2')
  return paintSprite(44, 44, (p, raster) => {
    const coin = circle(22, 22, 18.5)
    p.paint(coin, gold, rounded(5))
    p.paint(subtract(circle(22, 22, 14.6), circle(22, 22, 13.6)), gold, flat(0.15))
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      p.paint(circle(22 + Math.cos(a) * 16.6, 22 + Math.sin(a) * 16.6, 0.8), gold, flat(1))
    }
    const inner = drop(22, 25, 7.4, 10.5)
    p.paint(grow(inner, 1.1), [rgb('#14306f')])
    p.paint(inner, WATER, rounded(8))
    p.paint(rotate(ellipse(18.8, 23, 1.1, 2.8), 0.5, 18.8, 23), WHITE, flat(0), { alpha: 0.85 })
    raster.outline()
    raster.halo()
  })
}
