import { atDensity } from './raster'
import { SPRITES } from './sprites'

export interface SpriteImage {
  url: string
  /** Size at which to show it, however many pixels it holds. */
  width: number
  height: number
}

// Keeps the pixels in ordinary memory: fetching them back from the graphics card is slow
const IN_MEMORY: CanvasRenderingContext2DSettings = { willReadFrequently: true }

const sheets = new Map<string, HTMLCanvasElement>()
const images = new Map<string, SpriteImage>()

/**
 * Draws a sprite's frames side by side, with `density` pixels per unit.
 * Drawn once, then reused by the game and the menus.
 */
export function spriteSheet(name: string, density = 1): HTMLCanvasElement {
  const key = `${name}@${density}`
  const cached = sheets.get(key)
  if (cached) return cached

  const { frames, render } = SPRITES[name]
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', IN_MEMORY)
  for (let frame = 0; frame < frames; frame++) {
    const { data, width, height } = atDensity(density, () => render(frame))
    if (frame === 0) {
      canvas.width = width * frames
      canvas.height = height
    }
    const pixels = context?.createImageData(width, height)
    if (!context || !pixels) break
    pixels.data.set(data)
    context.putImageData(pixels, frame * width, 0)
  }
  sheets.set(key, canvas)
  return canvas
}

const imageKey = (name: string, density: number, whole: boolean) => `${name}@${density}${whole ? ' whole' : ''}`

export const getSpriteImage = (name: string, density: number, whole = false) => images.get(imageKey(name, density, whole))

/** A sprite for use in HTML: its first frame, trimmed to what is actually drawn, or the `whole` sheet for animating. */
export function createSpriteImage(name: string, density: number, whole = false): SpriteImage | undefined {
  const sheet = spriteSheet(name, density)
  const source = sheet.getContext('2d', IN_MEMORY)
  const trimmed = document.createElement('canvas')
  const target = trimmed.getContext('2d', IN_MEMORY)
  if (!source || !target) return undefined

  const frameWidth = sheet.width / SPRITES[name].frames
  const { data } = source.getImageData(0, 0, frameWidth, sheet.height)
  let [left, top, right, bottom] = whole ? [0, 0, sheet.width, sheet.height] : [frameWidth, sheet.height, 0, 0]
  for (let y = 0; y < sheet.height && !whole; y++) {
    for (let x = 0; x < frameWidth; x++) {
      if (data[(y * frameWidth + x) * 4 + 3] === 0) continue
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  }
  const [width, height] = [right - left, bottom - top]
  trimmed.width = width
  trimmed.height = height
  target.drawImage(sheet, left, top, width, height, 0, 0, width, height)

  const image = { url: trimmed.toDataURL(), width: width / density, height: height / density }
  images.set(imageKey(name, density, whole), image)
  return image
}
