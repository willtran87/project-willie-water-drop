import { createRandom } from '../art/noise'
import { SPRITES } from '../art/sprites'
import { dropSheet } from '../art/canvas'
import { orderSheet, type Order } from '../art/studio'

// Everything the opening is filmed with. It is drawn again from scratch for every frame, and a frame depends on nothing
// but the time, so the film can be stopped, sped up or started anywhere.
//
// Places are in the game's own units. The path is at 0, and up is negative.

const TAU = Math.PI * 2

/** How much a camera sees from top to bottom, before it zooms. */
export const PICTURE_HEIGHT = 400
// As wide as the pictures at a cinema, but never so low that there is nothing to see on an upright phone
const WIDEST = 2.2
const TALLEST = 0.95
// There is always some black above and below
const LEAST_BAR = 0.055

/* ---- Timing ---- */

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v)
export const between = (from: number, to: number, k: number) => from + (to - from) * k

/** How far `t` is from one time to another, from 0 to 1. */
export const during = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
/** The same, but setting off and arriving gently. */
export const ease = (t: number, from: number, to: number) => {
  const k = during(t, from, to)
  return k * k * (3 - 2 * k)
}
/** The same, but arriving gently after a sudden start. */
export const easeOut = (t: number, from: number, to: number) => 1 - (1 - during(t, from, to)) ** 3
/** The same, but faster and faster. */
export const easeIn = (t: number, from: number, to: number) => during(t, from, to) ** 2.4
/** 1 at a moment, dying away over `seconds`. Nothing before it. */
export const after = (t: number, moment: number, seconds: number) => t < moment ? 0 : Math.max(0, 1 - (t - moment) / seconds) ** 2

/** Something random about the i-th of many things, which is the same in every frame. */
const lots = new Map<number, number[]>()
export function chance(i: number, about = 0): number {
  let row = lots.get(about)
  if (!row) {
    const random = createRandom(about * 7919 + 17)
    row = Array.from({ length: 512 }, random.next)
    lots.set(about, row)
  }
  return row[((i % 512) + 512) % 512]
}

/* ---- Pictures ---- */

interface Picture {
  /** Its frames side by side. */
  sheet: HTMLCanvasElement
  /** In units. */
  width: number
  height: number
  density: number
}

/** The pictures a film needs, drawn once and kept where they can be shown quickly. */
export class Wardrobe {
  private readonly pictures = new Map<string, Picture>()
  private readonly shades = new Map<string, HTMLCanvasElement>()
  private readonly orders: Order<HTMLCanvasElement>[] = []
  /** Whatever has never been on screen. */
  readonly unseen: HTMLCanvasElement[] = []
  private isClosed = false

  get(name: string) { return this.pictures.get(name) }

  /** Has everything on a list of names and pixels per unit drawn. Tells how much of it is done along the way. */
  async fill(list: readonly (readonly [name: string, density: number])[], onProgress: (done: number) => void = () => {}) {
    let done = 0
    await Promise.all(list.map(async ([name, density]) => {
      const order = orderSheet(name, density)
      this.orders.push(order)
      const drawn = await order.ready
      if (!drawn || this.isClosed) return
      const sheet = onTheCard(drawn)
      this.unseen.push(sheet)
      // The menus want theirs at another size
      dropSheet(name, density)
      this.pictures.set(name, { sheet, width: sheet.width / SPRITES[name].frames / density, height: sheet.height / density, density })
      onProgress(++done / list.length)
    }))
  }

  /** A picture's sheet as nothing but outlines, filled with one colour. */
  shade(name: string, color: string): HTMLCanvasElement | undefined {
    const key = `${name} ${color}`
    let shade = this.shades.get(key)
    const picture = this.pictures.get(name)
    if (!shade && picture) {
      this.shades.set(key, shade = onTheCard(picture.sheet, color))
      this.unseen.push(shade)
    }
    return shade
  }

  close() {
    this.isClosed = true
    this.unseen.length = 0
    this.orders.forEach(({ cancel }) => cancel())
    // Some browsers hold on to the memory of a canvas for a long time, unless it is empty
    for (const canvas of [...[...this.pictures.values()].map(({ sheet }) => sheet), ...this.shades.values()]) canvas.width = canvas.height = 0
    this.pictures.clear()
    this.shades.clear()
  }
}

/** A copy that the graphics card keeps. Sheets are drawn in ordinary memory, and sending them over for every frame is far too slow. */
function onTheCard(from: HTMLCanvasElement, color?: string) {
  const canvas = document.createElement('canvas')
  canvas.width = from.width
  canvas.height = from.height
  const brush = canvas.getContext('2d')
  if (!brush) return canvas
  brush.drawImage(from, 0, 0)
  if (color) {
    brush.globalCompositeOperation = 'source-in'
    brush.fillStyle = color
    brush.fillRect(0, 0, canvas.width, canvas.height)
  }
  return canvas
}

/* ---- The stage ---- */

export interface Camera {
  /** What it points at. */
  x?: number
  y?: number
  zoom?: number
  turn?: number
  /** How hard it is being shaken, in units. */
  shake?: number
  /** How much has to be in view from side to side. A narrow screen moves the camera back for it. */
  needs?: number
}

interface Placing {
  scale?: number
  /** Squashes or stretches it. */
  scaleX?: number
  scaleY?: number
  frame?: number
  alpha?: number
  /** Turns it around its middle, in radians. */
  turn?: number
  flip?: boolean
  /** Shows only its outline, in this colour. */
  shade?: string
  /** How much of that colour, if some of the picture should show through. */
  shadeAlpha?: number
  /** By its middle instead of its foot. */
  middle?: boolean
}

export class Stage {
  /** How much the camera sees at the moment, in units. */
  left = 0
  right = 0
  top = 0
  bottom = 0
  /** The whole screen, and the part of it with the picture on, in pixels. */
  private screen = { width: 1, height: 1 }
  private picture = { top: 0, height: 1 }
  private readonly patterns = new Map<string, CanvasPattern | null>()

  constructor(readonly brush: CanvasRenderingContext2D, readonly wardrobe: Wardrobe, readonly isSteady = false) {}

  /** How far from the top and bottom the picture is on a screen, as a part of its height. */
  static bars(width: number, height: number) {
    const picture = Math.min(height * (1 - 2 * LEAST_BAR), width / Math.min(WIDEST, Math.max(TALLEST, width / height)))
    return (height - picture) / 2 / height
  }

  resize(width: number, height: number) {
    const bar = Stage.bars(width, height)
    this.screen = { width, height }
    this.picture = { top: Math.round(bar * height), height: Math.round(height * (1 - 2 * bar)) }
  }

  /** Films something, with black above and below it. */
  shoot({ x = 0, y = 0, zoom = 1, turn = 0, shake = 0, needs = 0 }: Camera, t: number, draw: () => void) {
    const { brush, screen: { width }, picture } = this
    const scale = Math.min((picture.height / PICTURE_HEIGHT) * zoom, needs ? width / needs : Infinity)
    if (this.isSteady) shake = turn = 0
    const jolt = (speed: number) => shake * (Math.sin(t * speed) * 0.6 + Math.sin(t * speed * 1.71 + 2) * 0.4)
    brush.save()
    brush.beginPath()
    brush.rect(0, picture.top, width, picture.height)
    brush.clip()
    brush.translate(width / 2, picture.top + picture.height / 2)
    brush.rotate(turn + jolt(47) * 0.0014)
    brush.scale(scale, scale)
    brush.translate(-x + jolt(61), -y + jolt(73))
    // A little more than the camera sees, so that a shake never shows the edge
    const spare = 1.04 + Math.abs(turn) * 1.4
    const [across, down] = [(width / 2 / scale) * spare + shake, (picture.height / 2 / scale) * spare + Math.abs(turn) * (width / 2 / scale) + shake]
    this.left = x - across
    this.right = x + across
    this.top = y - down
    this.bottom = y + down
    draw()
    brush.restore()
  }

  black() {
    const { brush, screen: { width, height } } = this
    brush.fillStyle = '#000'
    brush.fillRect(0, 0, width, height)
  }

  /** Shows the graphics card a picture ahead of its scene, in a pixel that nobody will notice. The first time takes long enough to be seen. */
  rehearse() {
    const { brush } = this
    const sheet = this.wardrobe.unseen.shift()
    if (!sheet) return
    brush.save()
    brush.globalAlpha = 0.01
    brush.drawImage(sheet, 0, 0, 1, 1)
    brush.restore()
  }

  /** Which drawing of something that moves by itself to show. */
  frame(name: string, t: number, offset = 0): number {
    const { frames, fps = 1 } = SPRITES[name]
    return (((Math.floor(t * fps) + offset) % frames) + frames) % frames
  }

  /** Puts a picture down with the middle of its foot at a place. */
  put(name: string, x: number, y: number, { scale = 1, scaleX = 1, scaleY = 1, frame = 0, alpha = 1, turn = 0, flip = false, shade, shadeAlpha = 1, middle = false }: Placing = {}) {
    const picture = this.wardrobe.get(name)
    if (!picture || alpha <= 0) return
    const { brush } = this
    const [width, height] = [picture.width * scale * scaleX, picture.height * scale * scaleY]
    const reach = Math.max(width, height)
    if (x + reach < this.left || x - reach > this.right || y + reach < this.top || y - reach > this.bottom) return
    const cy = middle ? y : y - height / 2
    brush.save()
    brush.globalAlpha *= clamp(alpha)
    brush.translate(x, cy)
    if (turn) brush.rotate(turn)
    if (flip) brush.scale(-1, 1)
    const { sheet } = picture
    const across = sheet.width / SPRITES[name].frames
    const draw = (from: HTMLCanvasElement) => brush.drawImage(from, frame * across, 0, across, sheet.height, -width / 2, -height / 2, width, height)
    if (!shade || shadeAlpha < 1) draw(sheet)
    if (shade) {
      const outline = this.wardrobe.shade(name, shade)
      brush.globalAlpha *= clamp(shadeAlpha)
      if (outline) draw(outline)
    }
    brush.restore()
  }

  /** Repeats a picture from one side of the view to the other, with its top at `top`, moved over by `by`. */
  tile(name: string, top: number, by = 0, { scale = 1, alpha = 1, left = this.left, right = this.right }: { scale?: number; alpha?: number; left?: number; right?: number } = {}) {
    const picture = this.wardrobe.get(name)
    const height = (picture?.height ?? 0) * scale
    if (!picture || alpha <= 0 || right <= left || top > this.bottom || top + height < this.top) return
    this.spread(name, by, top, scale, alpha, left, top, right - left, height, 'repeat-x')
  }

  /** Covers everything in view with a picture that repeats both ways. */
  cover(name: string, { x = 0, y = 0, scale = 1, alpha = 1, top = this.top, bottom = this.bottom }: { x?: number; y?: number; scale?: number; alpha?: number; top?: number; bottom?: number } = {}) {
    if (alpha > 0 && bottom > top) this.spread(name, x, y, scale, alpha, this.left, top, this.right - this.left, bottom - top, 'repeat')
  }

  private spread(name: string, x: number, y: number, scale: number, alpha: number, left: number, top: number, width: number, height: number, how: 'repeat' | 'repeat-x') {
    const { brush } = this
    const picture = this.wardrobe.get(name)
    if (!picture) return
    const key = `${name} ${how}`
    let pattern = this.patterns.get(key)
    if (pattern === undefined) {
      pattern = brush.createPattern(picture.sheet, how)
      this.patterns.set(key, pattern)
    }
    if (!pattern) return
    // Keep the numbers small, as large ones lose their decimals
    const span = picture.width * scale
    const from = x - Math.floor((x - left) / span) * span
    const size = scale / picture.density
    brush.save()
    brush.globalAlpha *= clamp(alpha)
    brush.translate(from, y)
    brush.scale(size, size)
    brush.fillStyle = pattern
    brush.fillRect((left - from) / size, (top - y) / size, width / size, height / size)
    brush.restore()
  }

  /** Lays a colour over everything in view. */
  wash(color: string, alpha = 1, how: GlobalCompositeOperation = 'source-over') {
    if (alpha <= 0) return
    const { brush } = this
    brush.save()
    brush.globalAlpha *= clamp(alpha)
    brush.globalCompositeOperation = how
    brush.fillStyle = color
    brush.fillRect(this.left, this.top, this.right - this.left, this.bottom - this.top)
    brush.restore()
  }

  /** A soft round light. */
  glow(x: number, y: number, r: number, color: string, alpha = 1, how: GlobalCompositeOperation = 'screen') {
    if (alpha <= 0 || r <= 0) return
    const { brush } = this
    const light = brush.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(0.35, `${color}88`)
    light.addColorStop(1, `${color}00`)
    brush.save()
    brush.globalAlpha *= clamp(alpha)
    brush.globalCompositeOperation = how
    brush.fillStyle = light
    brush.fillRect(x - r, y - r, r * 2, r * 2)
    brush.restore()
  }

  /** Darkness closing in on a place, leaving a circle of `r` to see by. */
  iris(x: number, y: number, r: number, alpha = 1, color = '#05070f') {
    if (alpha <= 0) return
    const { brush } = this
    const reach = Math.max(r * 2.1, 1)
    const dark = brush.createRadialGradient(x, y, r * 0.45, x, y, reach)
    dark.addColorStop(0, `${color}00`)
    dark.addColorStop(0.45, `${color}99`)
    dark.addColorStop(1, color)
    brush.save()
    brush.globalAlpha *= clamp(alpha)
    brush.fillStyle = dark
    brush.fillRect(this.left, this.top, this.right - this.left, this.bottom - this.top)
    brush.restore()
  }

  /** Dark corners, like an old lens. */
  vignette(strength = 0.55) {
    const [x, y] = [(this.left + this.right) / 2, (this.top + this.bottom) / 2]
    const { brush } = this
    brush.save()
    brush.translate(x, y)
    brush.scale((this.right - this.left) / 2, (this.bottom - this.top) / 2)
    const dark = brush.createRadialGradient(0, 0, 0.45, 0, 0, 1.38)
    dark.addColorStop(0, '#05071200')
    dark.addColorStop(1, '#050712')
    brush.globalAlpha *= strength
    brush.fillStyle = dark
    brush.fillRect(-1, -1, 2, 2)
    brush.restore()
  }

  /** A light that is over in a moment. Those who asked for less movement get a gentler one. */
  flash(strength: number, color = '#ffffff') {
    this.wash(color, strength * (this.isSteady ? 0.2 : 1))
  }

  /** Drops thrown up by something landing in water at a place, `age` seconds ago. */
  splash(x: number, y: number, age: number, { count = 40, reach = 190, height = 330, size = 4.5, seed = 0, colors = ['#ffffff', '#cfe4fb', '#8dbdf6', '#4b86e1'], floor = true }: { count?: number; reach?: number; height?: number; size?: number; seed?: number; colors?: string[]; floor?: boolean } = {}) {
    if (age < 0 || age > 2.4) return
    const { brush } = this
    const GRAVITY = 900
    brush.save()
    brush.lineCap = 'round'
    for (let i = 0; i < count; i++) {
      const [vx, vy] = [(chance(i, seed + 1) - 0.5) * 2 * reach, -(0.35 + 0.65 * chance(i, seed + 2)) * height]
      const [dx, dy] = [vx * age, vy * age + (GRAVITY / 2) * age * age]
      if (floor && dy > 0) continue
      const r = size * (0.3 + 0.7 * chance(i, seed + 3)) * (1 - age / 3)
      const lag = 0.022
      brush.strokeStyle = colors[i % colors.length]
      brush.lineWidth = r * 2
      brush.beginPath()
      brush.moveTo(x + dx, y + dy)
      brush.lineTo(x + dx - vx * lag, y + dy - (vy + GRAVITY * age) * lag)
      brush.stroke()
    }
    brush.restore()
  }

  /** Rings spreading over still water, seen from the side. */
  ripples(x: number, y: number, age: number, { reach = 150, color = '#9cc6f5', count = 4, flat = 0.16 }: { reach?: number; color?: string; count?: number; flat?: number } = {}) {
    if (age < 0) return
    const { brush } = this
    brush.save()
    brush.strokeStyle = color
    for (let i = 0; i < count; i++) {
      const old = age - i * 0.2
      if (old <= 0) continue
      const r = reach * (1 - Math.exp(-old * 1.3))
      brush.globalAlpha = clamp(1 - old / 2.4) * (1 - i / (count + 1))
      brush.lineWidth = 2.6 * clamp(1 - old / 2.6) + 0.4
      brush.beginPath()
      brush.ellipse(x, y, r, r * flat, 0, 0, TAU)
      brush.stroke()
    }
    brush.restore()
  }
}
