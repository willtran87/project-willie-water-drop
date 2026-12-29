import { drawSheet, type Sheet } from './sheet'

export interface SpriteImage {
  url: string
  /** Size at which to show it, however many pixels it holds. */
  width: number
  height: number
}

// Keeps the pixels in ordinary memory: fetching them back from the graphics card is slow
const IN_MEMORY: CanvasRenderingContext2DSettings = { willReadFrequently: true }

const sheets = new Map<string, { canvas: HTMLCanvasElement; trim: Sheet['trim'] }>()
const images = new Map<string, SpriteImage>()
const encoding = new Map<string, Promise<SpriteImage | undefined>>()

const sheetKey = (name: string, density: number) => `${name}@${density}`
const imageKey = (name: string, density: number, whole: boolean) => `${name}@${density}${whole ? ' whole' : ''}`

export const getSheet = (name: string, density: number) => sheets.get(sheetKey(name, density))?.canvas
export const getSpriteImage = (name: string, density: number, whole = false) => images.get(imageKey(name, density, whole))

/** Puts a drawn sheet on a canvas, to be used by the game and the menus from then on. */
export function keepSheet(name: string, density: number, { pixels, width, height, trim }: Sheet): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d', IN_MEMORY)?.putImageData(new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0)
  sheets.set(sheetKey(name, density), { canvas, trim })
  return canvas
}

/** Forgets a sheet that nobody will ask for again. */
export const dropSheet = (name: string, density: number) => { sheets.delete(sheetKey(name, density)) }

/** A sprite's frames side by side, with `density` pixels per unit. Draws them on the spot if nobody has yet. */
export function spriteSheet(name: string, density = 1): HTMLCanvasElement {
  return getSheet(name, density) ?? keepSheet(name, density, drawSheet(name, density))
}

/**
 * Turns a sheet that has been drawn into a picture for use in HTML:
 * its first frame, trimmed to what is on it, or the `whole` sheet for animating.
 */
export function makeSpriteImage(name: string, density: number, whole: boolean): Promise<SpriteImage | undefined> {
  const key = imageKey(name, density, whole)
  let making = encoding.get(key)
  if (!making) {
    making = encode(name, density, whole).then(image => {
      if (image) images.set(key, image)
      encoding.delete(key)
      return image
    })
    encoding.set(key, making)
  }
  return making
}

async function encode(name: string, density: number, whole: boolean): Promise<SpriteImage | undefined> {
  const sheet = sheets.get(sheetKey(name, density))
  if (!sheet) return undefined
  const [left, top, right, bottom] = whole ? [0, 0, sheet.canvas.width, sheet.canvas.height] : sheet.trim
  const [width, height] = [right - left, bottom - top]
  const trimmed = document.createElement('canvas')
  trimmed.width = width
  trimmed.height = height
  const context = trimmed.getContext('2d', IN_MEMORY)
  if (!context) return undefined
  context.drawImage(sheet.canvas, left, top, width, height, 0, 0, width, height)
  const file = await new Promise<Blob | null>(resolve => trimmed.toBlob(resolve))
  return file ? { url: URL.createObjectURL(file), width: width / density, height: height / density } : undefined
}
