import { describe, expect, it } from 'vitest'
import { atDensity, type Raster } from '../../src/art/raster'
import { DRIVE_FRAMES, renderJetWillie } from '../../src/art/vehicles'

/** The columns between which a picture has anything drawn. */
function extent({ data, width, height }: Raster): [number, number] {
  let [left, right] = [width, 0]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
  }
  return [left, right]
}

describe('vehicles', () => {
  // The menus also draw at one and a half pixels per unit, where a shudder of one unit is not a whole number of pixels
  it.each([1, 1.5, 2])('keeps the truck in one piece as it shudders, at %s pixels per unit', density => {
    const frames = Array.from({ length: DRIVE_FRAMES }, (_, frame) => atDensity(density, () => renderJetWillie('run', frame)))
    for (const frame of frames) expect(extent(frame)).toEqual(extent(frames[0]))
  })
})
