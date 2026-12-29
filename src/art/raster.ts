import { clamp, grow, length, type Shape } from './shapes'
import { onPaper, watercolour } from './watercolour'

export type RGB = readonly [r: number, g: number, b: number]
/** Colours from darkest to lightest. */
export type Ramp = readonly RGB[]

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

export const ramp = (...hex: string[]): Ramp => hex.map(rgb)

export const mix = (a: RGB, b: RGB, t: number): RGB =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

const STEPS = 255
const blends = new WeakMap<Ramp, Ramp>()

/** Every step from the first colour of a ramp to the last, worked out once per ramp. */
function blended(colors: Ramp): Ramp {
  let steps = blends.get(colors)
  if (!steps) {
    steps = Array.from({ length: STEPS + 1 }, (_, step) => {
      const at = (step / STEPS) * (colors.length - 1)
      const i = Math.min(Math.floor(at), colors.length - 2)
      return i < 0 ? colors[0] : mix(colors[i], colors[i + 1], at - i)
    })
    blends.set(colors, steps)
  }
  return steps
}

// Light comes from the upper left, towards the viewer, for every sprite.
const LIGHT = [-0.5, -0.62, 0.6] as const

interface Surface {
  shape: Shape
  /** Light direction in the shape's own coordinates. */
  light: readonly [number, number, number]
}

/** Returns a level from 0 (first ramp colour) to 1 (last). */
export type Shade = (x: number, y: number, d: number, surface: Surface) => number

export const flat = (value: number): Shade => () => value

const lit = (nx: number, ny: number, nz: number, light: Surface['light']) =>
  0.2 + 0.8 * Math.max(0, nx * light[0] + ny * light[1] + nz * light[2])

/** Shades a shape as if it were inflated, with edges rounded over `radius`. */
export const rounded = (radius: number): Shade => (x, y, d, { shape, light }) => {
  const t = clamp(1 + d / radius)
  if (t === 0) return lit(0, 0, 1, light)
  const gx = shape.d(x + 0.5, y) - shape.d(x - 0.5, y)
  const gy = shape.d(x, y + 0.5) - shape.d(x, y - 0.5)
  const steepness = length(gx, gy) || 1
  return lit((gx / steepness) * t, (gy / steepness) * t, Math.sqrt(1 - t * t), light)
}

/** Shades an upright cylinder. */
export const cylinder = (cx: number, r: number): Shade => (x, _y, _d, { light }) => {
  const n = clamp((x - cx) / r, -1, 1)
  return lit(n, 0, Math.sqrt(1 - n * n), light)
}

/** Shades a ball or egg, regardless of the painted shape's own outline. */
export const ball = (cx: number, cy: number, rx: number, ry: number): Shade => (x, y, _d, { light }) => {
  const nx = (x - cx) / rx
  const ny = (y - cy) / ry
  const lengthSq = Math.min(nx * nx + ny * ny, 1)
  return lit(nx, ny, Math.sqrt(1 - lengthSq), light)
}

export const vertical = (y0: number, y1: number, from: number, to: number): Shade => (_x, y) =>
  from + (to - from) * clamp((y - y0) / (y1 - y0))

export class Raster {
  readonly data: Uint8ClampedArray

  constructor(readonly width: number, readonly height: number) {
    this.data = new Uint8ClampedArray(width * height * 4)
  }

  blend(x: number, y: number, color: RGB, alpha: number) {
    if (alpha <= 0) return
    const { data } = this
    const i = (y * this.width + x) * 4
    const under = alpha >= 1 ? 0 : (data[i + 3] / 255) * (1 - alpha)
    if (under === 0) {
      data[i] = color[0]
      data[i + 1] = color[1]
      data[i + 2] = color[2]
      data[i + 3] = alpha >= 1 ? 255 : alpha * 255
      return
    }
    const total = alpha + under
    data[i] = (color[0] * alpha + data[i] * under) / total
    data[i + 1] = (color[1] * alpha + data[i + 1] * under) / total
    data[i + 2] = (color[2] * alpha + data[i + 2] * under) / total
    data[i + 3] = total * 255
  }

  /** Lays another raster of the same size over this one, moved down by `dy` pixels. */
  overlay({ data }: Raster, dy = 0) {
    const { width, height } = this
    for (let y = Math.max(0, -dy); y < Math.min(height, height - dy); y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        const to = ((y + dy) * width + x) * 4
        if (data[i + 3] === 0) continue
        if (data[i + 3] === 255 || this.data[to + 3] === 0) {
          for (let c = 0; c < 4; c++) this.data[to + c] = data[i + c]
        } else {
          this.blend(x, y + dy, [data[i], data[i + 1], data[i + 2]], data[i + 3] / 255)
        }
      }
    }
  }
}

interface PaintOptions {
  alpha?: number | Shade
  /** Only paint where this shape is too. */
  clip?: Shape
  /**
   * A line around the shape, a little heavier on the side away from the light. Opaque, and never clipped.
   * It suits shapes that know their distances well, which are quicker to draw this way.
   */
  outline?: Outline | false
  /** Leaves out the marks of watercolour, where a picture has to meet a flat colour. */
  dry?: boolean
}

interface Outline { color: RGB; weight: number }

/** How far an outline leans away from the light, whichever way up the shape is. */
const LEAN = [0.3, 0.45] as const
const LEAN_LENGTH = length(...LEAN)

interface Placement {
  x?: number
  y?: number
  scale?: number
  flipX?: boolean
  rotate?: number
  /** Paints in watercolour, like the backgrounds, instead of the flat colours of a cartoon's characters. From 0 to 1, how much it shows. */
  wash?: number
  /** A line around everything solid that isn't clipped or given an outline of its own. */
  contour?: Outline
}

/** How far in from an edge watercolour dries darker, in units, and by how much. */
const POOL = { reach: 2.6, strength: 0.2 }

/** How many pixels either side of an edge to look closely at. Rough distance functions need more. */
const [ROUGH, NEAT] = [3, 1.2]

/** How much of the pixel at (x, y) a shape covers, which is what makes edges smooth. */
function coverage(shape: Shape, x: number, y: number, d: number, scale: number, margin = ROUGH): number {
  const pixels = d * scale
  if (pixels < -margin) return 1
  if (pixels > margin) return 0
  // Not every distance function is exact near its edge, so measure its slope
  const h = 0.5 / scale
  const slope = length(shape.d(x + h, y) - shape.d(x - h, y), shape.d(x, y + h) - shape.d(x, y - h)) * scale
  return clamp(0.5 - pixels / Math.max(slope, 0.2))
}

/** Paints shapes onto a raster through a placement, keeping the light direction fixed. */
export class Painter {
  private readonly scale: number
  private readonly flip: number
  private readonly cos: number
  private readonly sin: number
  private readonly originX: number
  private readonly originY: number
  private readonly light: readonly [number, number, number]
  private readonly lean: readonly [number, number]
  private readonly wash: number
  private readonly contour?: Outline

  constructor(
    private readonly raster: Raster,
    { x = 0, y = 0, scale = 1, flipX = false, rotate = 0, wash = 0, contour }: Placement = {},
    private readonly within?: Shape,
  ) {
    this.originX = x
    this.originY = y
    this.scale = scale
    this.wash = wash
    this.contour = contour
    this.flip = flipX ? -1 : 1
    this.cos = Math.cos(rotate)
    this.sin = Math.sin(rotate)
    this.light = [
      (LIGHT[0] * this.cos + LIGHT[1] * this.sin) * this.flip,
      -LIGHT[0] * this.sin + LIGHT[1] * this.cos,
      LIGHT[2],
    ]
    this.lean = [(LEAN[0] * this.cos + LEAN[1] * this.sin) * this.flip, -LEAN[0] * this.sin + LEAN[1] * this.cos]
  }

  /** The same painter, with another line around everything solid. */
  outlined(contour: Outline): Painter {
    const { originX: x, originY: y, scale, wash } = this
    return new Painter(this.raster, { x, y, scale, wash, flipX: this.flip < 0, contour }, this.within)
  }

  /** Adds a picture painted earlier at the same size, moved down by a whole number of pixels. */
  overlay(picture: Raster, dy = 0) {
    this.raster.overlay(picture, dy)
  }

  /** A painter whose origin sits at (x, y) here, turned as far as this one, optionally confined to a shape. */
  at(x: number, y: number, scale = 1, within?: Shape): Painter {
    const inner = within && { box: within.box, d: (px: number, py: number) => within.d(px * scale + x, py * scale + y) / scale }
    return new Painter(this.raster, {
      x: this.originX + (x * this.cos - y * this.sin) * this.scale * this.flip,
      y: this.originY + (x * this.sin + y * this.cos) * this.scale,
      scale: this.scale * scale,
      rotate: Math.atan2(this.sin, this.cos),
      flipX: this.flip < 0,
      wash: this.wash,
      contour: this.contour,
    }, inner)
  }

  paint(shape: Shape, colors: Ramp, shade: Shade = flat(0), { alpha = 1, clip, outline = alpha === 1 && !clip && this.contour, dry = false }: PaintOptions = {}): this {
    const { scale, within, raster, cos, sin, flip, originX, originY, lean: [leanX, leanY] } = this
    const rim = outline ? outline.weight + LEAN_LENGTH : 0
    const [left, top, right, bottom] = this.pixelBounds(grow(shape, 1 / scale + rim))
    const surface: Surface = { shape, light: this.light }
    const steps = blended(colors)
    const margin = outline ? NEAT : ROUGH
    const outside = margin / scale + rim
    const { wash } = this
    const paper = wash > 0 && !dry ? watercolour() : undefined
    // Every picture is on a piece of paper of its own, so that marks don't line up from one layer to the next
    const phase = this.raster.height * 37
    const paint: [number, number, number] = [0, 0, 0]
    const line = outline && { box: shape.box, d: (x: number, y: number) => shape.d(x - leanX, y - leanY) - outline.weight }
    for (let py = top; py < bottom; py++) {
      for (let px = left; px < right; px++) {
        const wx = (px + 0.5 - originX) / scale
        const wy = (py + 0.5 - originY) / scale
        let x = (wx * cos + wy * sin) * flip
        let y = -wx * sin + wy * cos
        let tone = 0
        if (paper) {
          const at = onPaper(x + phase, y)
          x += paper.strayX[at]
          y += paper.strayY[at]
          tone = paper.tone[at]
        }
        const d = shape.d(x, y)
        if (d > outside) {
          // Nothing for a while, so jump ahead. Half as far as it says is always safe.
          if (line) px += Math.floor(((d - outside) * scale) / 2)
          continue
        }
        // Further in than this, the shape itself covers the line
        if (outline && line && d * scale > -margin) {
          let cover = coverage(line, x, y, line.d(x, y), scale, margin)
          if (cover > 0 && within) cover *= coverage(within, x, y, within.d(x, y), scale)
          if (cover > 0) raster.blend(px, py, outline.color, cover)
        }
        let cover = coverage(shape, x, y, d, scale, margin)
        if (cover > 0 && clip) cover *= coverage(clip, x, y, clip.d(x, y), scale)
        if (cover > 0 && within) cover *= coverage(within, x, y, within.d(x, y), scale)
        if (cover <= 0) continue
        const strength = typeof alpha === 'number' ? alpha : clamp(alpha(x, y, d, surface))
        const color = steps[Math.round(clamp(shade(x, y, d, surface)) * STEPS)]
        if (!paper) {
          raster.blend(px, py, color, cover * strength)
          continue
        }
        const pool = d > -POOL.reach ? (1 + d / POOL.reach) ** 2 * POOL.strength : 0
        const dried = 1 + (tone - pool) * wash
        for (let c = 0; c < 3; c++) paint[c] = Math.min(255, color[c] * dried)
        raster.blend(px, py, paint, cover * strength)
      }
    }
    return this
  }

  private pixelBounds({ box }: Shape): [number, number, number, number] {
    const xs: number[] = []
    const ys: number[] = []
    for (const bx of [box[0], box[2]]) {
      for (const by of [box[1], box[3]]) {
        const x = bx * this.flip
        xs.push(this.originX + (x * this.cos - by * this.sin) * this.scale)
        ys.push(this.originY + (x * this.sin + by * this.cos) * this.scale)
      }
    }
    return [
      Math.max(0, Math.floor(Math.min(...xs))), Math.max(0, Math.floor(Math.min(...ys))),
      Math.min(this.raster.width, Math.ceil(Math.max(...xs))), Math.min(this.raster.height, Math.ceil(Math.max(...ys))),
    ]
  }
}

let density = 1

/** Pixels drawn per unit at the moment. */
export const currentDensity = () => density

/** Draws sprites with more pixels per unit, for sharp results on high-resolution screens. */
export function atDensity<T>(value: number, draw: () => T): T {
  const previous = density
  density = value
  try {
    return draw()
  } finally {
    density = previous
  }
}

export function paintSprite(width: number, height: number, draw: (painter: Painter) => void, placement: Placement = {}): Raster {
  const { x = 0, y = 0, scale = 1 } = placement
  const raster = new Raster(Math.round(width * density), Math.round(height * density))
  draw(new Painter(raster, { ...placement, x: x * density, y: y * density, scale: scale * density }))
  return raster
}
