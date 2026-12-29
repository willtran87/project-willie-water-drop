import { circle, clamp, drop, ellipse, intersect, line, polygon, rect, subtract, union, type Shape } from './shapes'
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

/** Low stone arches standing in the creek. */
function stoneBridge(p: Painter, inks: DayInks) {
  const { houses, trunk, tower } = inks
  const stone = [mix(houses[0], trunk, 0.25), houses[0], houses[1]]
  const deck = BASE - 58
  const arches = [62, 146, 234, 318]
  const opening = (grow: number) => union(...arches.map(x =>
    union(within(0, 0, LANDMARK_WIDTH, BASE - 14, ellipse(x, BASE - 14, 33 + grow, 32 + grow)), rect(x - 33 - grow, BASE - 14.5, x + 33 + grow, BASE + 4))))
  const [left, right] = [24, LANDMARK_WIDTH - 24]
  const wall = rect(left, deck, right, BASE)
  p.paint(subtract(wall, opening(0)), stone, (_x, y) => 0.95 - 0.35 * clamp((y - deck) / 58))
  // The ring of cut stones around each arch
  p.paint(subtract(intersect(opening(4.5), wall), opening(0)), stone, flat(0.2), { alpha: 0.55 })
  for (const x of [104, 190, 276]) {
    p.paint(polygon([[x - 7, BASE - 26], [x, BASE - 31], [x + 7, BASE - 26], [x + 8, BASE], [x - 8, BASE]], 0.6), stone, cylinder(x, 11))
  }
  p.paint(rect(left, deck - 2, right, deck + 2.4), stone, flat(0.15))
  p.paint(rect(left, deck - 9, right, deck - 2, 0.6), stone, flat(1))
  for (let x = 36; x < right; x += 22) p.paint(rect(x, deck - 9, x + 1, deck - 2), stone, flat(0.3), { alpha: 0.6 })
  for (const x of [62, 190, 318]) {
    p.paint(rect(x - 0.9, deck - 28, x + 0.9, deck - 8), [trunk])
    p.paint(circle(x, deck - 30, 3.4), tower, flat(1))
  }
  // Tree-covered banks at both ends
  const bank = (x: number, side: number) => union(...[[0, 44, 21], [15, 58, 17], [-3, 18, 20], [24, 30, 17], [22, 10, 13]].map(([dx, up, r]) => circle(x + dx * side, BASE - up, r)))
  p.paint(within(0, 0, LANDMARK_WIDTH, BASE, union(bank(24, 1), bank(LANDMARK_WIDTH - 24, -1))), [inks.town])
}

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
export const renderStreetLamp = (): Raster => paintSprite(260, 200, p => {
  const { trunk, houses, windows } = DAY_INKS[5]
  const [lamp, foot] = [{ x: 130, y: 30 }, 188]
  const cone = polygon([[lamp.x - 7, lamp.y], [lamp.x + 7, lamp.y], [lamp.x + 78, foot], [lamp.x - 78, foot]])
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
  const iron = [trunk, houses[1]]
  p.paint(union(rect(100.6, 26, 103.4, foot, 1), line(102, 27, 118, 20, 1.4), line(118, 20, 130, 22, 1.4)), iron, cylinder(102, 3))
  p.paint(rect(98.6, foot - 16, 105.4, foot, 1), iron, cylinder(102, 4))
  p.paint(polygon([[121, 26], [126, 21], [134, 21], [139, 26]], 1), iron, flat(0.4))
  p.paint(ellipse(lamp.x, 27.5, 7.5, 2.6), ramp('#fff3cf'))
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
