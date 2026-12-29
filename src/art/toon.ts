import { circle, ellipse, grow, intersect, length, line, polygon, rect, subtract, union, type Point, type Shape } from './shapes'
import { flat, ramp, vertical, type Painter, type Ramp, type Shade } from './raster'

// Parts for characters drawn like the rubber-hose cartoons of the 1930s:
// heavy ink lines, limbs like garden hoses, white gloves, big boots and pie-cut eyes.

export const INK = ramp('#151a2e')
const WHITE = ramp('#ffffff')
const GLOVE = ramp('#d5dcea', '#ffffff')
const BOOT = ramp('#c9781f', '#f0b13c', '#ffd468')
const MOUTH = ramp('#5c1226')
const TONGUE = ramp('#ee6f63')

/** Moves a shape drawn around the origin to where it belongs. `flip` mirrors it top to bottom first. */
export function place(s: Shape, x: number, y: number, angle = 0, flip = false): Shape {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const side = flip ? -1 : 1
  const corners = [[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => turned([s.box[i], s.box[j] * side], x, y, angle))
  return {
    d: (px, py) => {
      const dx = px - x
      const dy = py - y
      return s.d(dx * cos + dy * sin, (dy * cos - dx * sin) * side)
    },
    box: [
      Math.min(...corners.map(c => c[0])), Math.min(...corners.map(c => c[1])),
      Math.max(...corners.map(c => c[0])), Math.max(...corners.map(c => c[1])),
    ],
  }
}

/** The same move for a single point. */
export const turned = ([px, py]: Point, x: number, y: number, angle: number): Point =>
  [x + px * Math.cos(angle) - py * Math.sin(angle), y + px * Math.sin(angle) + py * Math.cos(angle)]

const HOSE_PARTS = 7

/** A limb without joints, curving from one end to the other. `pull` is the point it is drawn towards. */
export const hose = (from: Point, pull: Point, to: Point, r: number, r2 = r): Shape =>
  tube(Array.from({ length: HOSE_PARTS + 1 }, (_, i): Point => {
    const t = i / HOSE_PARTS
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
    return [a * from[0] + b * pull[0] + c * to[0], a * from[1] + b * pull[1] + c * to[1]]
  }), r, r2)

/** A limb that runs straight into a boot or a glove. `entry` is how far, and which way, it is straight before its end. */
export function limb(from: Point, pull: Point, to: Point, entry: Point, r: number): Shape {
  const [ex, ey] = [to[0] + entry[0], to[1] + entry[1]]
  const [qx, qy] = [ex + entry[0] * 0.9, ey + entry[1] * 0.9]
  const curve = Array.from({ length: HOSE_PARTS + 1 }, (_, i): Point => {
    const t = i / HOSE_PARTS
    const u = 1 - t
    const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
    return [a * from[0] + b * pull[0] + c * qx + d * ex, a * from[1] + b * pull[1] + c * qy + d * ey]
  })
  return tube([...curve, to], r)
}

/** A round tube through a list of points, `r` thick at the start and `r2` at the end. */
function tube(points: readonly Point[], r: number, r2 = r): Shape {
  const parts = points.length - 1
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const most = Math.max(r, r2)
  return {
    d: (x, y) => {
      let best = Infinity
      for (let i = 0; i < parts; i++) {
        const ex = xs[i + 1] - xs[i]
        const ey = ys[i + 1] - ys[i]
        const dx = x - xs[i]
        const dy = y - ys[i]
        const along = (dx * ex + dy * ey) / (ex * ex + ey * ey || 1)
        const t = along < 0 ? 0 : along > 1 ? 1 : along
        const away = length(dx - ex * t, dy - ey * t) - (r + ((r2 - r) * (i + t)) / parts)
        if (away < best) best = away
      }
      return best
    },
    box: [Math.min(...xs) - most, Math.min(...ys) - most, Math.max(...xs) + most, Math.max(...ys) + most],
  }
}

/** Paints a shape with an ink line around it. */
export function inked(p: Painter, shape: Shape, colors: Ramp, shade: Shade = flat(0), weight = 1.25) {
  p.paint(shape, colors, shade, { outline: { color: INK[0], weight } })
}

export type Grip = 'fist' | 'open' | 'point' | 'thumb'

const palm = circle(5.2, 0, 4.7)
const knuckles = [line(7.6, -0.7, 9.6, -0.9, 0.42), line(7.5, 1.7, 9.2, 1.9, 0.42)]
const thumb = line(3.4, -3, 7.2, -4.2, 1.75)
// Drawn pointing right from the wrist, with the thumb on top
const GRIPS: Record<Grip, { hand: Shape; creases: Shape }> = {
  fist: { hand: union(palm, thumb), creases: union(...knuckles) },
  open: {
    hand: union(circle(4.6, 0, 4.1), line(5.5, -1, 12.6, -4, 1.95), line(6, 0.4, 13.6, 0.8, 1.95), line(5.2, 1.6, 11.8, 5.2, 1.95), line(3, -2.4, 4.6, -8, 1.9)),
    creases: union(line(3.4, -0.9, 5.2, -1.2, 0.4), line(3.4, 0.9, 5.2, 1, 0.4)),
  },
  point: { hand: union(palm, line(6, -2.4, 15.4, -2.8, 2), line(3.4, 0.6, 6.4, 1.2, 1.7)), creases: union(knuckles[1], line(7.4, -0.3, 9.8, -0.3, 0.42)) },
  thumb: { hand: union(palm, line(4.4, -3, 4.6, -10.4, 2.1)), creases: union(...knuckles) },
}
const CUFF = rect(-2.4, -3.7, 1.7, 3.7, 1.7)

/** A white glove on the end of an arm. */
export function glove(p: Painter, x: number, y: number, angle: number, grip: Grip, isFar = false) {
  // Whichever way the hand points, its thumb stays on top
  const flip = Math.cos(angle) < 0
  const { hand, creases } = GRIPS[grip]
  const shade = flat(isFar ? 0.35 : 1)
  inked(p, place(hand, x, y, angle, flip), GLOVE, shade, 1.15)
  p.paint(place(creases, x, y, angle, flip), INK)
  inked(p, place(CUFF, x, y, angle), GLOVE, shade, 1.05)
}

const SOLE = 5
const boot = union(
  rect(-3.1, -5, 3.1, 2, 1),
  intersect(union(ellipse(4, 2, 8, 5), rect(-4.2, -1.5, 5, 8, 2.4)), rect(-6, -6, 14, SOLE)),
)
const BOOT_CUFF = rect(-3.8, -6.6, 3.8, -4, 1.3)
const BOOT_SOLE = rect(-6, 3.2, 14, SOLE + 1)
const BOOT_SHINE = line(4.6, -0.6, 7.4, 0.4, 0.75)
/** From the ankle down to the bottom of the sole, ink included. */
export const BOOT_HEIGHT = SOLE + 1.6
/** From the ankle up to just past the cuff, where the leg comes in. */
export const BOOT_SHAFT = 7.4

/** A rubber boot, drawn around its ankle. */
export function wellie(p: Painter, x: number, y: number, angle: number, isFar = false) {
  const shape = place(boot, x, y, angle)
  inked(p, shape, BOOT, isFar ? flat(0.28) : vertical(y - 5, y + 5, 0.78, 0.42), 1.25)
  p.paint(place(BOOT_SOLE, x, y, angle), BOOT, flat(0), { clip: shape })
  inked(p, place(BOOT_CUFF, x, y, angle), BOOT, flat(isFar ? 0.4 : 0.85), 1.05)
  if (!isFar) p.paint(place(BOOT_SHINE, x, y, angle), WHITE, flat(0), { alpha: 0.85 })
}

/** Puts a part of the face where the head is. */
export type Pin = (shape: Shape) => Shape

interface Eye {
  lookX?: number
  lookY?: number
  /** How far the lid is down, up to 1. */
  lid?: number
  rx?: number
  ry?: number
  /** Size of the pupil. */
  pupil?: number
  lidColors: Ramp
}

/** A tall white eye whose pupil has a slice cut out of it, like a pie. */
export function pieEye(p: Painter, pin: Pin, x: number, y: number, { lookX = 0, lookY = 0, lid = 0, rx = 5.1, ry = 8, pupil = 1, lidColors }: Eye) {
  const white = pin(ellipse(x, y, rx, ry))
  inked(p, white, WHITE, flat(0), 1.05)
  const [cx, cy, w, h] = [x + lookX, y + lookY, 2.9 * pupil, 4.9 * pupil]
  const slice = polygon([[cx - 0.2, cy - 0.4], [cx + w * 0.75, cy - h * 1.5], [cx + w * 2, cy - h * 0.5]])
  p.paint(pin(subtract(ellipse(cx, cy, w, h), slice)), INK, flat(0), { clip: white })
  if (lid <= 0) return
  const edge = y - ry + 2 * ry * lid
  p.paint(pin(rect(x - rx - 1, y - ry - 1, x + rx + 1, edge)), lidColors, flat(0.62), { clip: white })
  p.paint(pin(rect(x - rx - 1, edge - 0.6, x + rx + 1, edge + 0.6)), INK, flat(0), { clip: grow(white, 0.5) })
}

const along = Array.from({ length: 11 }, (_, i) => i / 5 - 1)

/** A laughing mouth, `open` units deep in the middle. A negative `sag` turns it upside down. */
export function openMouth(p: Painter, pin: Pin, x: number, y: number, width: number, open: number, sag = 1.6) {
  const top = along.map((u): Point => [x + u * width, y + sag * (1 - u * u)])
  const bottom = along.slice(1, -1).reverse().map((u): Point => [x + u * width, y + sag * (1 - u * u) + open * Math.sqrt(1 - u * u)])
  const mouth = pin(polygon([...top, ...bottom]))
  inked(p, mouth, MOUTH, flat(0), 0.95)
  p.paint(pin(ellipse(x + 0.4, y + sag + open * 1.02, width * 0.62, open * 0.5)), TONGUE, flat(0), { clip: mouth })
  if (sag <= 0) return
  for (const side of [-1, 1]) p.paint(pin(line(x + side * (width + 1.5), y - 0.9, x + side * (width - 0.6), y + 0.6, 0.6)), INK)
}

/** Teeth gritted from ear to ear. */
export function gritted(p: Painter, pin: Pin, x: number, y: number, width: number, height: number) {
  const mouth = pin(rect(x - width, y - height, x + width, y + height, height * 0.7))
  inked(p, mouth, WHITE, flat(0), 0.95)
  const gaps = [-0.5, 0, 0.5].map(u => line(x + u * width, y - height, x + u * width, y + height, 0.35))
  p.paint(pin(union(line(x - width, y, x + width, y, 0.35), ...gaps)), INK, flat(0), { clip: mouth })
}

/** A line drawn with a pen, through a list of points. */
export function stroke(p: Painter, pin: Pin, points: readonly Point[], weight = 0.8) {
  p.paint(pin(union(...points.slice(1).map((to, i) => line(points[i][0], points[i][1], to[0], to[1], weight)))), INK)
}

export function star(x: number, y: number, r: number, points = 5, depth = 0.48, turn = 0): Shape {
  return polygon(Array.from({ length: points * 2 }, (_, i): Point => {
    const angle = turn - Math.PI / 2 + (i * Math.PI) / points
    const reach = i % 2 ? r * depth : r
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
  }), 0.4)
}
