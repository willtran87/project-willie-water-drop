import { describe, expect, it } from 'vitest'
import {
  BLOOM_FRAMES, BLOOMS, GOOSE_FRAMES, PERISCOPE_FRAMES, renderBloom, renderGoose, renderPeriscope, renderRubberDuck, renderRunawayDuck, RUNAWAY_FRAMES,
} from '../../src/art/critters'
import type { Raster } from '../../src/art/raster'
import { DRIVE_FRAMES, renderSnowplow } from '../../src/art/vehicles'

/** Whether anything solid touches the top or the sides, where it may have been cut off. */
function isCutOff({ data, width, height }: Raster): boolean {
  const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 200
  return Array.from({ length: width }, (_, x) => solid(x, 0)).some(Boolean)
    || Array.from({ length: height }, (_, y) => solid(0, y) || solid(width - 1, y)).some(Boolean)
}

describe('rare visitors', () => {
  it.each([
    ['goose', GOOSE_FRAMES, renderGoose], ['periscope', PERISCOPE_FRAMES, renderPeriscope], ['snowplow', DRIVE_FRAMES, renderSnowplow],
    ['runaway duck', RUNAWAY_FRAMES, renderRunawayDuck], ['rubber duck', 1, renderRubberDuck],
    ...Array.from({ length: BLOOMS }, (_, kind) => [`flower ${kind}`, BLOOM_FRAMES, (frame: number) => renderBloom(kind, frame)] as const),
  ] as const)('shows all of the %s', (_, count, render) => {
    const cut = Array.from({ length: count }, (_, frame) => frame).filter(frame => isCutOff(render(frame)))
    expect(cut).toEqual([])
  })
})
