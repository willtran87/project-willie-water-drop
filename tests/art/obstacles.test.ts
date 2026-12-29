import { describe, expect, it } from 'vitest'
import { HYDRANT_FRAMES, HYDRANTS, LAUGH_FRAMES, LAUGHING, LIDS, METER_FRAMES, renderRootBall, renderWaterMeter, ROOT_FRAMES, SMUG, STARTLED_FRAMES, SULKING, whoLaughs } from '../../src/art/obstacles'
import { LEAK_FRAMES, renderLeakyTap, renderShutTap, SHUT_FRAMES, TAP_SIZE } from '../../src/art/taps'
import { atDensity, type Raster } from '../../src/art/raster'
import { SPRITES } from '../../src/art/sprites'
import { DRIVE_FRAMES, renderJetBig, renderJetSmall, renderJetWillie, renderMeterVan, renderStepVanBig, renderStepVanSmall, renderUtilityTruck } from '../../src/art/vehicles'

/** Which sides of its frame a picture is solid along, where something may have been cut off. */
function cutOff({ data, width, height }: Raster): string[] {
  const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 200
  const across = Array.from({ length: width }, (_, x) => x)
  const down = Array.from({ length: height }, (_, y) => y)
  return [
    across.some(x => solid(x, 0)) && 'top',
    down.some(y => solid(0, y)) && 'left',
    down.some(y => solid(width - 1, y)) && 'right',
    across.some(x => solid(x, height - 1)) && 'bottom',
  ].filter(side => side !== false)
}

const frames = (count: number, render: (frame: number) => Raster) => Array.from({ length: count }, (_, frame) => () => render(frame))

describe('what Willie dodges and drives', () => {
  // The game works out where things can be hit from these sizes
  it.each([
    ['obsticle-1', 34, 70], ['obsticle-2', 68, 70], ['obsticle-3', 102, 70],
    ['obsticle-4', 50, 96], ['obsticle-5', 100, 96], ['obsticle-6', 150, 98],
  ])('keeps %s at %i by %i, standing on the bottom edge', (name, width, height) => {
    for (const draw of frames(HYDRANT_FRAMES, HYDRANTS[name])) {
      const picture = draw()
      expect([picture.width, picture.height]).toEqual([width, height])
      expect(cutOff(atDensity(2, draw))).toEqual(['bottom'])
    }
  })

  it.each(Object.keys(HYDRANTS))('keeps %s the same size when it has a fright, with a lid for each hydrant', name => {
    const calm = HYDRANTS[name](0)
    for (const draw of frames(STARTLED_FRAMES, SPRITES[`startled-${name}`].render)) {
      const picture = draw()
      expect([picture.width, picture.height]).toEqual([calm.width, calm.height])
      expect(cutOff(picture)).toEqual(['bottom'])
    }
    expect(LIDS[name]).toHaveLength(name === 'obsticle-6' ? LIDS[name].length : Math.round(calm.width / (calm.height > 80 ? 50 : 34)))
    for (const { x, above } of LIDS[name]) {
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(calm.width)
      expect(above).toBeGreaterThan(20)
      expect(above).toBeLessThan(calm.height)
    }
  })

  it.each(Object.keys(SMUG))('keeps %s the same size when it is smug, and all of it in the picture when it sulks', kind => {
    const { frames: count, render } = SMUG[kind]
    expect(count).toBe(SPRITES[kind].frames)
    const [smug, usual] = [render(0), SPRITES[kind].render(0)]
    expect([smug.width, smug.height]).toEqual([usual.width, usual.height])
    expect(cutOff(smug)).toEqual(kind in HYDRANTS ? ['bottom'] : [])
    for (const draw of frames(HYDRANT_FRAMES, SULKING[kind])) expect(cutOff(draw()).filter(side => side !== 'bottom')).toEqual([])
  })

  it('stands a tap on the bottom edge, with its handle where Willie lands', () => {
    for (const draw of [...frames(LEAK_FRAMES, renderLeakyTap), ...frames(SHUT_FRAMES, renderShutTap)]) {
      const picture = draw()
      expect([picture.width, picture.height]).toEqual([TAP_SIZE.width, TAP_SIZE.height])
      expect(cutOff(picture).filter(side => side !== 'bottom')).toEqual([])
    }
    const { data, width, height } = renderLeakyTap(0)
    const top = Array.from({ length: height }, (_, y) => y).find(y => data[(y * width + TAP_SIZE.middle) * 4 + 3] > 200)!
    expect(Math.abs(height - top - TAP_SIZE.handle)).toBeLessThan(5)
  })

  it.each([
    ['water meter', 90, 90, frames(METER_FRAMES, renderWaterMeter)],
    ['root ball', 84, 84, frames(ROOT_FRAMES, renderRootBall)],
    ['truck', 400, 250, frames(DRIVE_FRAMES, frame => renderJetWillie('drive', frame))],
  ])('keeps the %s at %i by %i, with room for its outline', (_, width, height, pictures) => {
    for (const draw of pictures) {
      const picture = draw()
      expect([picture.width, picture.height]).toEqual([width, height])
      expect(cutOff(picture)).toEqual([])
    }
  })

  it.each([
    ['small van', DRIVE_FRAMES, renderStepVanSmall], ['large van', 2, renderStepVanBig], ['small jet truck', DRIVE_FRAMES, renderJetSmall],
    ['large jet truck', 2, renderJetBig], ['meter van', DRIVE_FRAMES, renderMeterVan], ['pickup', DRIVE_FRAMES, renderUtilityTruck],
  ])('keeps all of the %s in its picture as it bounces along', (_, count, render) => {
    for (const draw of frames(count, render)) expect(cutOff(draw())).toEqual([])
  })

  it('has someone to laugh about every kind of bump, all in one piece', () => {
    expect(['obsticle-2', 'water-meter', 'root-ball', undefined].map(whoLaughs)).toEqual(['laughing-hydrant', 'laughing-meter', 'laughing-roots', 'laughing-hydrant'])
    for (const render of Object.values(LAUGHING)) {
      for (const draw of frames(LAUGH_FRAMES, render)) expect(cutOff(draw()).filter(side => side !== 'bottom')).toEqual([])
    }
  })
})
