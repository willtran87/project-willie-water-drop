import { atDensity } from './raster'
import { getSprite } from './sprites'

/** A sprite's frames side by side, as plain pixels that can be handed from one thread to another. */
export interface Sheet {
  pixels: Uint8ClampedArray
  width: number
  height: number
  /** The part of the first frame that has anything on it. */
  trim: [left: number, top: number, right: number, bottom: number]
}

/** Draws every frame of a sprite, with `density` pixels per unit. */
export function drawSheet(name: string, density: number): Sheet {
  const { frames, render } = getSprite(name)
  const first = atDensity(density, () => render(0))
  const { width: frameWidth, height } = first
  const width = frameWidth * frames
  const pixels = frames === 1 ? first.data : new Uint8ClampedArray(width * height * 4)
  for (let frame = 0; frame < frames && frames > 1; frame++) {
    const { data } = frame === 0 ? first : atDensity(density, () => render(frame))
    for (let y = 0; y < height; y++) {
      pixels.set(data.subarray(y * frameWidth * 4, (y + 1) * frameWidth * 4), (y * width + frame * frameWidth) * 4)
    }
  }

  const trim: Sheet['trim'] = [frameWidth, height, 0, 0]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < frameWidth; x++) {
      if (first.data[(y * frameWidth + x) * 4 + 3] === 0) continue
      if (x < trim[0]) trim[0] = x
      if (y < trim[1]) trim[1] = y
      if (x >= trim[2]) trim[2] = x + 1
      if (y >= trim[3]) trim[3] = y + 1
    }
  }
  return { pixels, width, height, trim }
}
