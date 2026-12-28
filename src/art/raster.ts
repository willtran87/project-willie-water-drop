import { clamp, length, type Shape } from './shapes'
import { noise } from './noise'

export type RGB = readonly [r: number, g: number, b: number]
/** Colours from darkest to lightest. */
export type Ramp = readonly RGB[]

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

export const ramp = (...hex: string[]): Ramp => hex.map(rgb)

// Light comes from the upper left, towards the viewer, for every sprite.
const LIGHT = normalize(-0.5, -0.62, 0.6)

function normalize(x: number, y: number, z: number): [number, number, number] {
  const size = Math.hypot(x, y, z)
  return [x / size, y / size, z / size]
}

// Ordered dithering: blends neighbouring ramp colours in a regular pixel pattern.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5)

interface Surface {
  shape: Shape
  /** Light direction in the shape's own coordinates. */
  light: readonly [number, number, number]
}

/** Returns brightness from 0 (first ramp colour) to 1 (last). */
export type Shade = (x: number, y: number, d: number, surface: Surface) => number

export const flat = (value: number): Shade => () => value

const lit = (nx: number, ny: number, nz: number, light: Surface['light']) =>
  0.22 + 0.78 * Math.max(0, nx * light[0] + ny * light[1] + nz * light[2])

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

export const textured = (shade: Shade, amount: number, scaleX: number, scaleY = scaleX, seed = 0): Shade =>
  (x, y, d, surface) => shade(x, y, d, surface) + (noise(x / scaleX, y / scaleY, seed) - 0.5) * amount

interface PaintOptions {
  dither?: number
  alpha?: number
  /** Only paint where this shape is too. */
  clip?: Shape
}

interface Placement {
  x?: number
  y?: number
  scale?: number
  flipX?: boolean
  rotate?: number
}

export class Raster {
  readonly data: Uint8ClampedArray

  constructor(readonly width: number, readonly height: number) {
    this.data = new Uint8ClampedArray(width * height * 4)
  }

  alphaAt(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0
    return this.data[(y * this.width + x) * 4 + 3]
  }

  blend(x: number, y: number, color: RGB, alpha = 1) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0) return
    const i = (y * this.width + x) * 4
    const under = (this.data[i + 3] / 255) * (1 - alpha)
    const total = alpha + under
    for (let c = 0; c < 3; c++) this.data[i + c] = (color[c] * alpha + this.data[i + c] * under) / total
    this.data[i + 3] = total * 255
  }

  /** Fills the raster with dithered bands of colour from top to bottom. */
  fillVertical(colors: Ramp, bottom: number) {
    const steps = colors.length - 1
    for (let y = 0; y < this.height; y++) {
      const level = clamp(y / bottom) * steps
      for (let x = 0; x < this.width; x++) {
        const color = colors[clamp(Math.round(level + BAYER[(y & 3) * 4 + (x & 3)]), 0, steps)]
        const i = (y * this.width + x) * 4
        this.data[i] = color[0]
        this.data[i + 1] = color[1]
        this.data[i + 2] = color[2]
        this.data[i + 3] = 255
      }
    }
  }

  /** Draws another raster on top, optionally only inside `clip`. */
  draw(source: Raster, dx: number, dy: number, clip?: Shape) {
    for (let y = 0; y < source.height; y++) {
      for (let x = 0; x < source.width; x++) {
        const i = (y * source.width + x) * 4
        const alpha = source.data[i + 3]
        if (!alpha || (clip && clip.d(x + dx + 0.5, y + dy + 0.5) > 0)) continue
        this.blend(x + dx, y + dy, [source.data[i], source.data[i + 1], source.data[i + 2]], alpha / 255)
      }
    }
  }

  /** Surrounds everything drawn so far with a dark edge tinted by the colour beside it. */
  outline(darken = 0.32) {
    this.addEdge(false, i => [
      this.data[i] * darken, this.data[i + 1] * darken, this.data[i + 2] * darken + 8,
    ])
  }

  /** The white rim that marks things the player should watch, as in the original art. */
  halo() {
    const white: RGB = [255, 255, 255]
    this.addEdge(true, () => white)
    this.addEdge(false, () => white)
  }

  private addEdge(diagonals: boolean, colorOf: (neighbour: number) => RGB) {
    const { width, height, data } = this
    const edge = new Map<number, RGB>()
    // Look outwards from solid pixels, since most of a sprite's frame is empty
    const visit = (x: number, y: number, from: number) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return
      const at = y * width + x
      if (data[at * 4 + 3] <= 127 && !edge.has(at)) edge.set(at, colorOf(from))
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        if (data[i + 3] <= 127) continue
        const enclosed = x > 0 && x < width - 1 && y > 0 && y < height - 1
          && data[i - 1] > 127 && data[i + 7] > 127 && data[i - width * 4 + 3] > 127 && data[i + width * 4 + 3] > 127
        if (enclosed && !diagonals) continue
        visit(x, y + 1, i)
        visit(x + 1, y, i)
        visit(x - 1, y, i)
        visit(x, y - 1, i)
        if (!diagonals) continue
        visit(x - 1, y - 1, i)
        visit(x + 1, y - 1, i)
        visit(x - 1, y + 1, i)
        visit(x + 1, y + 1, i)
      }
    }
    edge.forEach((color, at) => this.blend(at % width, Math.floor(at / width), color))
  }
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

  constructor(readonly raster: Raster, { x = 0, y = 0, scale = 1, flipX = false, rotate = 0 }: Placement = {}) {
    this.originX = x
    this.originY = y
    this.scale = scale
    this.flip = flipX ? -1 : 1
    this.cos = Math.cos(rotate)
    this.sin = Math.sin(rotate)
    this.light = [
      (LIGHT[0] * this.cos + LIGHT[1] * this.sin) * this.flip,
      -LIGHT[0] * this.sin + LIGHT[1] * this.cos,
      LIGHT[2],
    ]
  }

  paint(shape: Shape, colors: Ramp, shade: Shade = flat(0), { dither = 0.5, alpha = 1, clip }: PaintOptions = {}): this {
    const [left, top, right, bottom] = this.pixelBounds(shape)
    const surface: Surface = { shape, light: this.light }
    const steps = colors.length - 1
    for (let py = top; py < bottom; py++) {
      for (let px = left; px < right; px++) {
        const wx = (px + 0.5 - this.originX) / this.scale
        const wy = (py + 0.5 - this.originY) / this.scale
        const x = (wx * this.cos + wy * this.sin) * this.flip
        const y = -wx * this.sin + wy * this.cos
        const d = shape.d(x, y)
        if (d > 0 || (clip && clip.d(x, y) > 0)) continue
        const level = clamp(shade(x, y, d, surface)) * steps + BAYER[(py & 3) * 4 + (px & 3)] * dither
        this.raster.blend(px, py, colors[clamp(Math.round(level), 0, steps)], alpha)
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

export function paintSprite(width: number, height: number, draw: (painter: Painter, raster: Raster) => void, placement?: Placement): Raster {
  const raster = new Raster(width, height)
  draw(new Painter(raster, placement), raster)
  return raster
}
