import { circle, clamp, drop, ellipse, intersect, line, polygon, polyline, rect, subtract, union, type Point, type Shape } from './shapes'
import { cylinder, flat, mix, paintSprite, ramp, vertical, type Painter, type Raster } from './raster'
import { createRandom } from './noise'
import { DAY_INKS, type DayInks } from './palette'
import { FURNITURE } from './scenery'
import { WATER } from './willie'

export const LANDMARK_WIDTH = 380
/** The height of every landmark's sprite, which stands on its bottom edge. */
const BASE = 140

const within = (left: number, top: number, right: number, bottom: number, shape: Shape) => intersect(shape, rect(left, top, right, bottom))

/** Bushes that tie a building into the trees around it. */
function shrubs(p: Painter, { town, hills }: DayInks, clumps: readonly (readonly [x: number, r: number])[]) {
  const mass = union(...clumps.map(([x, r]) => circle(x, BASE - r * 0.35, r)))
  p.paint(within(0, 0, LANDMARK_WIDTH, BASE, mass), [town, mix(town, hills, 0.4)], vertical(BASE - 24, BASE, 1, 0))
}

const emblem = (p: Painter, x: number, y: number, r: number) =>
  p.paint(drop(x, y, r, y - r * 1.95, 0, 0.45), WATER, vertical(y - r * 2, y + r, 0.9, 0.3))

/** Nested arches stepping back to a stage. */
function bandshell(p: Painter, inks: DayInks) {
  const { tower, houses } = inks
  const cx = 190
  const arch = (r: number) => within(0, 0, LANDMARK_WIDTH, BASE - 12, ellipse(cx, BASE - 12, r * 1.18, r))
  for (const side of [-1, 1]) {
    p.paint(rect(cx + side * 118 - 28, BASE - 34, cx + side * 118 + 28, BASE), houses, vertical(BASE - 34, BASE, 0.95, 0.6))
    p.paint(rect(cx + side * 118 - 30, BASE - 37, cx + side * 118 + 30, BASE - 33, 1), houses, flat(0.2))
  }
  for (let i = 0; i < 5; i++) {
    p.paint(arch(98 - i * 13), tower, (x, y) => 1 - i * 0.2 - 0.12 * clamp((x - cx) / 90) - 0.08 * clamp((y - 50) / 90))
    if (i > 0) p.paint(subtract(arch(98 - i * 13), arch(96.4 - i * 13)), [tower[0]], flat(0), { alpha: 0.5 })
  }
  emblem(p, cx, BASE - 40, 9)
  p.paint(rect(cx - 118, BASE - 12, cx + 118, BASE, 1), tower, vertical(BASE - 12, BASE, 0.9, 0.5))
  p.paint(rect(cx - 118, BASE - 12, cx + 118, BASE - 10.4), tower, flat(1))
  for (const step of [0, 1, 2]) p.paint(rect(cx - 22, BASE - 9 + step * 3, cx + 22, BASE - 7.6 + step * 3), [tower[0]], flat(0), { alpha: 0.6 })
  shrubs(p, inks, [[36, 15], [54, 11], [20, 9], [330, 12], [346, 16], [364, 10]])
}

/** A long filter hall beside two round settling tanks. */
function treatmentPlant(p: Painter, inks: DayInks) {
  const { tower, houses, town } = inks
  const hall = rect(28, BASE - 48, 176, BASE)
  p.paint(hall, houses, vertical(BASE - 48, BASE, 1, 0.75))
  p.paint(rect(24, BASE - 52, 180, BASE - 47, 1), [town])
  for (let x = 38; x < 118; x += 13) p.paint(rect(x, BASE - 38, x + 9, BASE - 20, 0.6), [town], vertical(0, 1, 0, 0), { alpha: 0.75 })
  const block = rect(124, BASE - 84, 172, BASE)
  p.paint(block, tower, (x, y) => 0.98 - 0.2 * clamp((x - 140) / 40) - 0.15 * clamp((y - 70) / 70))
  p.paint(rect(121, BASE - 88, 175, BASE - 83, 1), [tower[0]])
  emblem(p, 148, BASE - 52, 9)
  p.paint(rect(140, BASE - 21, 156, BASE, 0.8), [town], flat(0), { alpha: 0.75 })

  for (const [cx, r, height] of [[326, 40, 30], [238, 50, 36]]) {
    const top = BASE - height
    p.paint(union(rect(cx - r, top, cx + r, BASE), ellipse(cx, top, r, 5)), tower, cylinder(cx, r * 1.15))
    p.paint(ellipse(cx, top, r - 2, 3.6), WATER, flat(0.72))
    for (let x = -r; x <= r + 0.1; x += r / 5) p.paint(rect(cx + x - 0.5, top - 11, cx + x + 0.5, top), [tower[0]])
    p.paint(rect(cx - r, top - 11.6, cx + r, top - 10.4), [tower[0]])
    // The arm that sweeps around the tank, and its motor house
    p.paint(rect(cx - r, top - 5, cx + 4, top - 2.6), [town])
    p.paint(rect(cx - 7, top - 17, cx + 7, top - 3, 1), houses, flat(0.95))
    for (const y of [0.4, 0.72]) p.paint(rect(cx - r, top + height * y, cx + r, top + height * y + 1), [tower[0]], flat(0), { alpha: 0.5 })
  }
  p.paint(union(rect(170, BASE - 15, 200, BASE - 9), rect(276, BASE - 15, 298, BASE - 9)), WATER, vertical(BASE - 15, BASE - 9, 0.8, 0.2))
  shrubs(p, inks, [[12, 10], [26, 13], [186, 9], [283, 9], [366, 12]])
}

/** A humpbacked bridge that takes a lane from the road, over the creek, and up to the village on the hill. */
function stoneBridge(p: Painter, inks: DayInks) {
  const { houses, trunk, tower, path, lawn, hills, town, foliage, windows } = inks
  const stone = [mix(houses[0], trunk, 0.3), houses[0], houses[1]]
  const pen = mix(trunk, [30, 24, 34], 0.3)
  // Where the far bank of the creek is
  const BANK = BASE - 13

  // The hill beyond, with a church, a farm and their trees
  const meadow = [mix(town, lawn[0], 0.35), mix(hills, lawn[1], 0.55)]
  const hill = within(0, 0, LANDMARK_WIDTH, BANK + 3, union(ellipse(296, BANK + 6, 84, 58), ellipse(226, BANK + 4, 60, 24)))
  p.paint(hill, meadow, (x, y) => 0.95 - 0.5 * clamp((x - 250) / 130) - 0.35 * clamp((y - BANK + 50) / 60))
  const tree = (x: number, y: number, r: number) => {
    p.paint(rect(x - 0.8, y - r, x + 0.8, y + 1), [trunk])
    p.paint(union(circle(x, y - r * 1.6, r), circle(x - r * 0.6, y - r * 1.05, r * 0.75), circle(x + r * 0.6, y - r * 1.05, r * 0.75)), [foliage[0], foliage[1]], (px) => clamp(0.8 - (px - x + r) / (2 * r)))
  }
  const house = (x: number, y: number, width: number, height: number) => {
    p.paint(rect(x, y - height, x + width, y), houses.slice(1), flat(1))
    p.paint(polygon([[x - 2, y - height + 0.6], [x + width / 2, y - height - width * 0.42], [x + width + 2, y - height + 0.6]], 0.5), [houses[0]])
    p.paint(rect(x + width / 2 - 1.3, y - 5, x + width / 2 + 1.3, y), [windows])
  }
  for (const [x, y, r] of [[262, 88, 6], [336, 84, 6.5], [350, 92, 7.5], [242, 108, 5]]) tree(x, y, r)
  house(311, 82, 17, 9)
  // The steeple stands above everything else, so it is plain where the lane is going
  p.paint(rect(281, 52, 290, 80), houses.slice(1), flat(1))
  p.paint(polygon([[279, 53], [285.5, 30], [292, 53]], 0.4), [houses[0]])
  p.paint(rect(284.4, 57, 286.6, 62, 1), [windows])
  house(289, 81, 16, 10)

  // The lane, narrower and narrower on its way up
  const bends: Point[] = [[258, BANK + 1], [290, 122], [319, 113], [309, 104], [277, 98], [276, 91], [296, 83]]
  const lane = polyline(smooth(bends), 7.4, 1.5)
  p.paint(lane, path, (x) => 0.9 - 0.2 * clamp((x - 260) / 60), { clip: hill })

  // The bridge itself, further away and narrower towards its right-hand end
  const steps = Array.from({ length: 25 }, (_, i) => i / 24)
  const water = (t: number) => BASE - 1 - 11 * t
  const near = (t: number): Point => [64 + 196 * t, water(t) - 3 - 38 * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** 0.85 + 2 * t]
  const across = (t: number) => 30 - 15 * t
  const beyond = (t: number): Point => [near(t)[0] - 0.42 * across(t), near(t)[1] - 0.42 * across(t)]
  const band = (from: (t: number) => Point, up: (t: number) => number, down = 0) =>
    polygon([...steps.map((t): Point => [from(t)[0], from(t)[1] - up(t)]), ...[...steps].reverse().map((t): Point => [from(t)[0], from(t)[1] + down])], 0.3)

  p.paint(band(beyond, t => 7 - 3 * t), stone, flat(0.5))
  p.paint(polygon([...steps.map(near), ...[...steps].reverse().map(beyond)]), path, (x) => 0.55 + 0.4 * clamp((x - 60) / 110))
  // Where the lane leaves the road
  p.paint(within(0, 0, LANDMARK_WIDTH, BASE, polygon([beyond(0), near(0), [72, BASE + 4], [14, BASE + 4]], 1)), path, flat(0.75))

  const arches = ([[0.3, 27, 25], [0.65, 22, 21], [0.9, 9, 8]] as const).map(([t, half, height]) => {
    const [x, foot] = [near(t)[0], water(t)]
    return (grow: number) => union(within(0, 0, LANDMARK_WIDTH, foot, ellipse(x, foot, half + grow, height + grow)), rect(x - half - grow, foot - 3, x + half + grow, foot + 8))
  })
  const openings = (grow: number) => union(...arches.map(arch => arch(grow)))
  const wall = polygon([...steps.map(near), ...[...steps].reverse().map((t): Point => [near(t)[0], water(t) + 1])], 0.3)
  p.paint(subtract(wall, openings(0)), stone, (x, y) => 0.95 - 0.35 * clamp((y - 92) / 48) - 0.15 * clamp((x - 90) / 160))
  // The ring of cut stones around each arch, and a few in the wall
  p.paint(subtract(intersect(openings(4), wall), openings(0)), stone, flat(0.2), { alpha: 0.6 })
  for (const [x, y] of [[84, 124], [90, 114], [104, 106], [156, 100], [170, 104], [162, 112], [168, 120], [214, 108], [228, 113], [232, 121]]) {
    p.paint(subtract(rect(x, y, x + 7, y + 3.4, 1), openings(4.5)), stone, flat(0.3), { alpha: 0.5, clip: wall })
  }
  p.paint(band(near, t => 9 - 4 * t, 1), stone, flat(1))
  for (const t of steps.slice(1, -1)) p.paint(line(near(t)[0], near(t)[1] - 8 + 4 * t, near(t)[0], near(t)[1], 0.4), [pen], flat(0), { alpha: 0.5 })
  for (const t of [0.02, 0.5, 0.96]) {
    const [x, y] = near(t)
    const size = 1.15 - 0.4 * t
    p.paint(rect(x - 3.4 * size, y - 12 * size, x + 3.4 * size, t < 0.1 || t > 0.9 ? water(t) + 1 : y + 1, 0.8), stone, flat(0.85))
    p.paint(rect(x - 0.9 * size, y - 30 * size, x + 0.9 * size, y - 11 * size), [trunk])
    p.paint(circle(x, y - 32 * size, 3.5 * size), tower, flat(1))
  }
  // Reeds at the water's edge
  for (const [x, h] of [[74, 11], [78, 15], [82, 9], [252, 7], [256, 10], [30, 6], [8, 9], [12, 6]]) {
    p.paint(line(x, BASE + 1 - (x > 200 ? 11 : 0), x + h * 0.18, BASE - h - (x > 200 ? 11 : 0), 1, 0.3), [foliage[0]])
  }
}

/** More points along a path, so that it bends instead of turning corners. */
export const smooth = (points: readonly Point[], steps = 8): Point[] => points.flatMap((from, i) => {
  if (i === points.length - 1) return [from]
  const [before, to, after] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]]
  return Array.from({ length: steps }, (_, step): Point => {
    const t = step / steps
    const at = (k: 0 | 1) => 0.5 * (2 * from[k] + (to[k] - before[k]) * t + (2 * before[k] - 5 * from[k] + 4 * to[k] - after[k]) * t * t + (3 * from[k] - before[k] - 3 * to[k] + after[k]) * t ** 3)
    return [at(0), at(1)]
  })
})

/** Office towers with their first lights on. */
function skyline(p: Painter, { hills, town, far, windows }: DayInks) {
  const random = createRandom(44)
  const tower = (x: number, width: number, height: number, depth: number) => {
    const top = BASE - height
    const face = [mix(hills, town, depth), mix(far, hills, 0.35 + depth * 0.5)]
    p.paint(rect(x, top, x + width, BASE), face, (px, py) => 0.95 - 0.55 * clamp((px - x) / width) - 0.3 * clamp((py - top) / height))
    p.paint(rect(x + width * 0.72, top, x + width, BASE), [mix(hills, town, depth)], flat(0), { alpha: 0.6 })
    for (let wy = top + 7; wy < BASE - 26; wy += 8) {
      for (let wx = x + 4; wx < x + width - 5; wx += 7) {
        if (random.next() < 0.4) p.paint(rect(wx, wy, wx + 3, wy + 3.8, 0.3), [windows], flat(0), { alpha: random.between(0.45, 0.95) })
      }
    }
  }
  for (const [x, width, height] of [[14, 34, 62], [92, 30, 96], [188, 34, 112], [262, 38, 84], [330, 36, 56]]) tower(x, width, height, 0.1)
  p.paint(line(205, 30, 205, 4, 1, 0.5), [mix(hills, far, 0.3)])
  for (const [x, width, height] of [[44, 42, 78], [126, 40, 122], [160, 34, 70], [222, 44, 98], [296, 40, 74]]) tower(x, width, height, 0.55)
}

/** Three lit bays with the shutters up, and the salt dome next door. */
function garage(p: Painter, inks: DayInks) {
  const { houses, windows, town, tower } = inks
  const glow = [mix(windows, houses[0], 0.55), windows]
  p.paint(within(0, 0, LANDMARK_WIDTH, BASE, ellipse(322, BASE, 46, 52)), houses, (x, y) => 0.95 - 0.5 * clamp((x - 290) / 80) - 0.3 * clamp((BASE - y) / 60))
  p.paint(rect(276, BASE - 7, 368, BASE), houses, flat(0.1))
  p.paint(rect(40, BASE - 58, 268, BASE), houses, vertical(BASE - 58, BASE, 0.85, 0.4))
  p.paint(rect(36, BASE - 63, 272, BASE - 57, 1), [town])
  p.paint(rect(132, BASE - 80, 176, BASE - 62, 1), houses, flat(1))
  emblem(p, 154, BASE - 67.5, 5.4)
  for (const [i, x] of [54, 126, 198].entries()) {
    p.paint(rect(x, BASE - 42, x + 56, BASE), glow, vertical(BASE - 42, BASE, 1, 0.45))
    // Shutters rolled up to different heights
    p.paint(rect(x, BASE - 42, x + 56, BASE - 42 + [5, 16, 7][i]), [mix(tower[0], town, 0.35)])
  }
  // A van parked inside, seen against the light
  p.paint(union(rect(64, BASE - 26, 98, BASE - 5, 2), rect(94, BASE - 18, 105, BASE - 5, 2)), [town])
  for (const x of [72, 97]) p.paint(circle(x, BASE - 4.5, 4.2), [town])
  p.paint(rect(206, BASE - 19, 246, BASE - 16), [town])
  for (const [x, h] of [[210, 8], [220, 11], [231, 7], [240, 9]]) p.paint(rect(x, BASE - 19 - h, x + 6, BASE - 19, 0.6), [town])
  shrubs(p, inks, [[14, 12], [28, 14], [374, 11]])
}

const LANDMARKS = [bandshell, treatmentPlant, stoneBridge, skyline, garage]

/** The one building that tells you which day it is. */
export const renderLandmark = (day: number): Raster => paintSprite(LANDMARK_WIDTH, BASE, p => LANDMARKS[day - 1](p, DAY_INKS[day]), {
  wash: 1,
  contour: { color: mix(DAY_INKS[day].town, [30, 24, 34], 0.45), weight: 0.6 },
})

/** A street lamp and the light it throws, standing 12 units above the bottom edge. */
export const renderStreetLamp = (isLit = true): Raster => paintSprite(260, 200, p => {
  const { trunk, houses, windows } = DAY_INKS[5]
  const [lamp, foot] = [{ x: 130, y: 30 }, 188]
  const cone = polygon([[lamp.x - 7, lamp.y], [lamp.x + 7, lamp.y], [lamp.x + 78, foot], [lamp.x - 78, foot]])
  if (isLit) {
    p.paint(cone, [windows], flat(0), {
      alpha: (x, y) => {
        const down = clamp((y - lamp.y) / (foot - lamp.y))
        const edge = clamp(1 - Math.abs(x - lamp.x) / (8 + 70 * down))
        return 0.34 * (1 - down) ** 1.3 * Math.min(1, edge * 2.2)
      },
    })
    p.paint(ellipse(lamp.x, foot, 100, 11), [windows], flat(0), {
      alpha: (x, y) => 0.4 * clamp(1 - Math.hypot((x - lamp.x) / 100, (y - foot) / 11)) ** 1.2,
    })
    p.paint(circle(lamp.x, lamp.y, 26), [windows], flat(0), { alpha: (x, y) => 0.5 * clamp(1 - Math.hypot(x - lamp.x, y - lamp.y) / 26) ** 2 })
  }
  const iron = [trunk, houses[1]]
  p.paint(union(rect(100.6, 26, 103.4, foot, 1), line(102, 27, 118, 20, 1.4), line(118, 20, 130, 22, 1.4)), iron, cylinder(102, 3))
  p.paint(rect(98.6, foot - 16, 105.4, foot, 1), iron, cylinder(102, 4))
  p.paint(polygon([[121, 26], [126, 21], [134, 21], [139, 26]], 1), iron, flat(0.4))
  p.paint(ellipse(lamp.x, 27.5, 7.5, 2.6), isLit ? ramp('#fff3cf') : [houses[0]])
}, FURNITURE)

/** The jet truck's headlights. The lamp is at the middle of the left edge. */
export const HEADLIGHTS = { width: 300, height: 130 }
export const renderHeadlights = (): Raster => paintSprite(HEADLIGHTS.width, HEADLIGHTS.height, p => {
  const { width, height } = HEADLIGHTS
  const half = (x: number) => 5 + 50 * (x / width)
  p.paint(rect(0, 0, width, height), ramp('#ffedbd'), flat(0), {
    alpha: (x, y) => {
      // Dipped a little, so the light lands on the road
      const off = Math.abs(y - height / 2 - x * 0.06) / half(x)
      return 0.55 * clamp(1 - x / width) ** 1.5 * clamp(1 - off) ** 0.7
    },
  })
})
