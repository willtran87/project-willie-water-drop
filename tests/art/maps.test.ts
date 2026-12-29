import { describe, expect, it } from 'vitest'
import { MAP_SIZE, MAPS, mapRoute, mapStops, type MapShape } from '../../src/art/maps'

const shapes: MapShape[] = ['wide', 'tall']
const each = [0, 1, 2, 3, 4, 5].flatMap(map => shapes.map(shape => [map, shape] as const))

describe('maps', () => {
  it.each(each)('map %i (%s) has a stop for everything on it, well inside the paper and clear of the others', (map, shape) => {
    const stops = mapStops(map, shape)
    const [width, height] = MAP_SIZE[shape]
    expect(stops).toHaveLength(map === 0 ? 5 : 6)
    for (const [i, [x, y]] of stops.entries()) {
      expect(x).toBeGreaterThanOrEqual(100)
      expect(x).toBeLessThanOrEqual(width - 100)
      expect(y).toBeGreaterThanOrEqual(80)
      expect(y).toBeLessThanOrEqual(height - 95)
      for (const [ox, oy] of stops.slice(i + 1)) expect(Math.abs(ox - x) > 125 || Math.abs(oy - y) > 100).toBe(true)
    }
  })

  it.each(each)('map %i (%s) has one pipe that goes to every stop in turn', (map, shape) => {
    const stops = mapStops(map, shape)
    const route = mapRoute(map, shape)
    expect(route).toHaveLength(stops.length)
    for (const [i, leg] of route.entries()) {
      const [x, y] = leg.at(-1)!
      expect(Math.hypot(x - stops[i][0], y - stops[i][1])).toBeLessThan(0.5)
      if (i > 0) expect(leg[0]).toEqual(route[i - 1].at(-1))
    }
  })

  it.each(each)('map %i (%s) keeps the pipe off the compass', (map, shape) => {
    const [x, y] = MAPS[map][shape].sun
    for (const [px, py] of mapRoute(map, shape).flat()) expect(Math.hypot(px - x, py - y)).toBeGreaterThan(58)
  })

  it.each(each)('map %i (%s) leaves room under the compass for Willie to stand on a stop', (map, shape) => {
    const [x, y] = MAPS[map][shape].sun
    for (const [sx, sy] of mapStops(map, shape)) if (Math.abs(sx - x) < 60) expect(sy - y).toBeGreaterThan(160)
  })
})
