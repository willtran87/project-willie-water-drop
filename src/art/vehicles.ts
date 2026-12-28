import { circle, custom, drop, ellipse, grow, intersect, line, polygon, rect, rotate, union, type Point, type Shape } from './shapes'
import { flat, Painter, paintSprite, ramp, rounded, vertical, type Raster } from './raster'
import { drawWillie, WILLIE_HEIGHT, WILLIE_WIDTH, type Pose } from './willie'

export const DRIVE_FRAMES = 4

const PAINT = ramp('#7f8b9b', '#a7b3c1', '#c9d3dd', '#e4eaf0', '#f5f8fb', '#ffffff')
const METAL = ramp('#3c4452', '#5c6675', '#818c9b', '#a9b3bf', '#d2d9e0')
const DARK = ramp('#14171f', '#232833', '#363d4b', '#4f5868')
const TYRE = ramp('#0f1117', '#1d2028', '#2f343f', '#474e5b')
const LIVERY = ramp('#12407f', '#1c5fae', '#2f86d6', '#5fb2ee')
const AQUA = ramp('#4aa9dd', '#7ccdf0', '#b5e8fb')
const GLASS = ramp('#255a72', '#3d8ba3', '#6fbfcd', '#a9e2e6', '#e2fafa')
const RED = ramp('#8f1a24', '#c8303a')
const AMBER = ramp('#b45a08', '#f09a1c', '#ffd25e', '#fff3c0')
const SEAM = ramp('#8c98a8')
const WHITE = ramp('#ffffff')
const LAMP = ramp('#c9d8e6', '#fdf6d2', '#ffffff')

/** Wheels turn by one lug spacing over a full loop, so the animation repeats cleanly. */
function wheel(p: Painter, cx: number, cy: number, r: number, frame: number) {
  const turn = ((frame / DRIVE_FRAMES) * Math.PI * 2) / 5
  p.paint(circle(cx, cy, r), TYRE, rounded(r * 0.45))
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * Math.PI * 2
    p.paint(line(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.05), TYRE, flat(0))
  }
  p.paint(circle(cx, cy, r * 0.62), DARK)
  p.paint(circle(cx, cy, r * 0.55), METAL, rounded(r * 0.3))
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2
    p.paint(circle(cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.36, r * 0.1), DARK)
  }
  p.paint(circle(cx, cy, r * 0.17), METAL, flat(1))
}

/** A curling wave band with a lighter crest, clipped to the bodywork. */
function wave(p: Painter, panel: Shape, y: number, size: number, length: number) {
  const [left, , right, bottom] = panel.box
  const band = (offset: number, phase: number) =>
    custom([left, y - size * 2, right, bottom], (x, py) => y + offset + Math.sin(x / length + phase) * size - py)
  p.paint(intersect(panel, band(0, 0)), AQUA, vertical(y - size, bottom, 1, 0))
  p.paint(intersect(panel, band(size * 1.3, 1.1)), LIVERY, vertical(y, bottom, 0.95, 0.1))
}

function emblem(p: Painter, x: number, y: number, r: number) {
  const shape = drop(x, y, r, y - r * 2.1, 0, 0.3)
  p.paint(grow(shape, r * 0.14), LIVERY)
  p.paint(shape, LIVERY, (px, py, d, s) => 0.25 + rounded(r)(px, py, d, s) * 0.8)
  p.paint(rotate(ellipse(x - r * 0.42, y - r * 0.25, r * 0.13, r * 0.36), 0.45, x - r * 0.42, y - r * 0.25), WHITE, flat(0), { alpha: 0.9 })
}

function glass(p: Painter, shape: Shape) {
  p.paint(grow(shape, 2.4), DARK)
  const [left, top, right, bottom] = shape.box
  p.paint(shape, GLASS, (x, y) => 0.72 - ((y - top) / (bottom - top)) * 0.5 + ((x - left) / (right - left)) * 0.18)
}

function reflections(p: Painter, shape: Shape) {
  const [left, top, right, bottom] = shape.box
  const h = bottom - top
  for (const [at, width] of [[0.28, 0.07], [0.42, 0.03]]) {
    const x = left + (right - left) * at
    p.paint(line(x + h * 0.3, top, x - h * 0.3, bottom, (right - left) * width), WHITE, flat(0), { alpha: 0.4, clip: shape })
  }
}

function tape(p: Painter, left: number, right: number, y: number) {
  p.paint(rect(left, y, right, y + 5), WHITE)
  for (let x = left; x < right; x += 20) p.paint(rect(x, y, Math.min(x + 12, right), y + 5), RED, vertical(y, y + 5, 1, 0))
}

function panels(p: Painter, spacing: number, left: number, right: number, top: number, bottom: number) {
  for (let x = left; x < right; x += spacing) {
    p.paint(rect(x, top, x + 1.6, bottom), SEAM, flat(0), { alpha: 0.55 })
    p.paint(rect(x + 1.6, top, x + 3.2, bottom), WHITE, flat(0), { alpha: 0.6 })
    for (let y = top + 6; y < bottom; y += 14) p.paint(circle(x + 6, y, 1.1), SEAM, flat(0), { alpha: 0.7 })
  }
}

/** Shared cab front: bonnet lights, bumper, mirror, door and stripe. */
function cabDetails(p: Painter, cab: Shape, door: readonly [left: number, right: number, top: number], nose: number, mirrorX: number) {
  const [doorLeft, doorRight, doorTop] = door
  p.paint(rect(doorLeft, 176, nose, 183), LIVERY, flat(0.65), { clip: cab })
  p.paint(rect(doorLeft, 186, nose - 30, 189), AQUA, flat(0.4), { clip: cab })
  for (const x of [doorLeft, doorRight]) p.paint(rect(x, doorTop, x + 1.8, 205), SEAM, flat(0), { alpha: 0.9, clip: cab })
  p.paint(rect(doorLeft + 6, 167, doorLeft + 20, 171.5, 2), DARK, vertical(167, 172, 1, 0))
  p.paint(rect(nose - 14, 172, nose - 1, 188, 4), DARK, flat(0.4), { clip: cab })
  p.paint(rect(nose - 11, 174, nose - 1, 185, 3), LAMP, vertical(174, 185, 1, 0.3), { clip: cab })
  p.paint(rect(nose - 11, 189, nose - 2, 194, 1), AMBER, flat(0.4), { clip: cab })
  p.paint(rect(nose - 24, 197, nose + 5, 209, 4), METAL, rounded(5))
  p.paint(rect(mirrorX - 4, 143, mirrorX + 5, 163, 3), DARK, rounded(5))
}

interface Truck {
  /** Everything that bounces on the suspension; the same in every frame. */
  body(p: Painter): void
  /** Drawn over the driver, who sits behind the glass. */
  overGlass(p: Painter): void
  pane: Shape
  left: number
  right: number
  wheels: readonly [rear: number, front: number]
}

/** The sewer-jetting truck. Drawn facing right in 400x250 units. */
const JET_TRUCK: Truck = {
  pane: polygon([[258, 128], [297, 128], [325, 162], [258, 162]], 1.5),
  left: 34,
  right: 388,
  wheels: [108, 350],
  body(p) {
    const cargo = polygon([[40, 35], [300, 35], [300, 108], [241, 108], [241, 196], [40, 196]], 3)
    const cab = polygon([[246, 121], [300, 121], [338, 163], [378, 170], [383, 178], [383, 203], [246, 203]], 4)
    // Rear lift gate and hose reel
    p.paint(rect(14, 142, 22, 214, 2), METAL, rounded(4))
    p.paint(rect(14, 204, 40, 212, 2), METAL, rounded(4))
    p.paint(circle(31, 178, 13), RED, rounded(4))
    p.paint(circle(31, 178, 7), METAL, rounded(5))

    p.paint(cargo, PAINT, vertical(30, 200, 0.95, 0.5))
    panels(p, 43, 82, 240, 42, 150)
    panels(p, 43, 254, 296, 42, 104)
    wave(p, rect(40, 130, 244, 199), 164, 6, 17)
    emblem(p, 142, 120, 24)
    p.paint(rect(32, 26, 308, 37, 3), METAL, rounded(6))
    p.paint(rect(35, 37, 42, 198, 2), METAL, rounded(4))
    p.paint(rect(296, 37, 304, 110, 2), METAL, rounded(4))
    tape(p, 43, 240, 190)
    for (const x of [52, 168, 290]) p.paint(rect(x, 29, x + 10, 33, 1), AMBER, flat(0.7))

    p.paint(cab, PAINT, (x, y, d, s) => rounded(16)(x, y, d, s) * 1.15)
    cabDetails(p, cab, [252, 330, 122], 384, 322)
    glass(p, this.pane)
  },
  overGlass(p) {
    reflections(p, this.pane)
    p.paint(rect(319, 143, 327, 163, 3), DARK, rounded(5))
  },
}

/** A step van with a sloping nose. Drawn facing right in 400x250 units. */
const STEP_VAN: Truck = {
  pane: polygon([[226, 112], [246, 112], [276, 150], [226, 150]], 2),
  left: 24,
  right: 376,
  wheels: [108, 326],
  body(p) {
    const cargo = polygon([[28, 50], [196, 50], [216, 62], [216, 198], [28, 198]], 4)
    const cab = polygon([[212, 62], [226, 74], [292, 148], [342, 152], [372, 164], [373, 203], [212, 203]], 4)
    p.paint(cargo, PAINT, vertical(44, 204, 0.95, 0.5))
    panels(p, 46, 66, 212, 66, 150)
    wave(p, rect(24, 132, 216, 201), 166, 6, 17)
    emblem(p, 120, 128, 22)
    p.paint(rect(26, 44, 202, 52, 3), METAL, rounded(5))
    tape(p, 30, 212, 192)
    for (const x of [40, 180]) p.paint(rect(x, 46, x + 10, 50, 1), AMBER, flat(0.7))

    p.paint(cab, PAINT, (x, y, d, s) => rounded(18)(x, y, d, s) * 1.15)
    cabDetails(p, cab, [222, 282, 100], 374, 282)
    glass(p, this.pane)
  },
  overGlass(p) {
    reflections(p, this.pane)
    p.paint(rect(277, 136, 285, 156, 3), DARK, rounded(5))
  },
}

interface TruckView {
  truck: Truck
  width: number
  height: number
  place: { x: number; y: number; scale?: number; flipX?: boolean }
}

const VIEWS = {
  jetWillie: { truck: JET_TRUCK, width: 400, height: 250, place: { x: 0, y: 0 } },
  jetBig: { truck: JET_TRUCK, width: 400, height: 250, place: { x: 400, y: 2, flipX: true } },
  jetSmall: { truck: JET_TRUCK, width: 200, height: 100, place: { x: 8, y: -11, scale: 0.465 } },
  vanBig: { truck: STEP_VAN, width: 400, height: 250, place: { x: 400, y: 2, flipX: true } },
  vanSmall: { truck: STEP_VAN, width: 200, height: 100, place: { x: 10, y: -15, scale: 0.475 } },
} satisfies Record<string, TruckView>

const bodies = new Map<TruckView, Raster>()

function renderTruck(view: TruckView, frame: number, driver?: Raster): Raster {
  const { truck, width, height, place } = view
  const { wheels: [rear, front], left, right, pane } = truck
  let body = bodies.get(view)
  if (!body) {
    body = paintSprite(width, height, p => truck.body(p), place)
    bodies.set(view, body)
  }
  const bounce = frame % 2 ? Math.max(1, Math.round(2 * (place.scale ?? 1))) : 0
  return paintSprite(width, height, (p, raster) => {
    p.paint(rect(left, 197, right, 212), DARK, vertical(197, 212, 0.8, 0))
    p.paint(circle(rear, 211, 25), DARK, flat(0.1), { clip: rect(left, 170, right, 212) })
    raster.draw(body, 0, bounce)
    if (driver) raster.draw(driver, 249, 107 + bounce, { ...pane, d: (x, y) => pane.d(x, y - bounce) })
    truck.overGlass(new Painter(raster, { ...place, y: place.y + bounce }))
    p.paint(circle(front, 211, 24), DARK, flat(0.2), { clip: rect(front - 30, 180, right, 212) })
    // Side locker, fuel tank and marker light between the wheels
    p.paint(rect(150, 200, 196, 218, 3), METAL, rounded(5))
    p.paint(rect(200, 200, 238, 217, 8), METAL, rounded(9))
    p.paint(rect(168, 206, 178, 209, 1), DARK)
    p.paint(rect(48, 203, 68, 211, 2), AMBER, flat(0.55))
    wheel(p, rear, 213, 19, frame)
    wheel(p, front, 213, 19, frame)
    raster.outline()
    if (driver) raster.halo()
  }, place)
}

export const renderJetBig = (frame: number) => renderTruck(VIEWS.jetBig, frame)
export const renderJetSmall = (frame: number) => renderTruck(VIEWS.jetSmall, frame)
export const renderStepVanBig = (frame: number) => renderTruck(VIEWS.vanBig, frame)
export const renderStepVanSmall = (frame: number) => renderTruck(VIEWS.vanSmall, frame)

/** Willie at the wheel of the jet truck, with the same expressions as on foot. */
export function renderJetWillie(pose: Pose, frame = 0): Raster {
  const driver = paintSprite(WILLIE_WIDTH, WILLIE_HEIGHT, (p, raster) => {
    drawWillie(p, raster, pose, (frame / DRIVE_FRAMES) * Math.PI * 2)
  }, { scale: 0.82 })
  return renderTruck(VIEWS.jetWillie, frame, driver)
}

/** Meter reader's van with a ladder on the roof. Drawn facing right, 125x80. */
export function renderMeterVan(frame: number): Raster {
  return paintSprite(125, 80, (p, raster) => {
    const b = (y: number) => y + (frame % 2)
    const shell = polygon([[8, b(27)], [82, b(27)], [101, b(46)], [115, b(50)], [118, b(56)], [118, 68], [8, 68]], 2)
    p.paint(rect(6, 62, 119, 71), DARK, vertical(62, 71, 0.7, 0))
    p.paint(shell, PAINT, (x, y, d, s) => rounded(9)(x, y, d, s) * 1.12)
    wave(p, intersect(shell, rect(8, 24, 66, 68)), b(57), 1.8, 6)
    p.paint(rect(66, b(57), 118, b(59.5)), LIVERY, flat(0.65), { clip: shell })
    emblem(p, 31, b(47), 6)
    for (const x of [44, 66, 94]) p.paint(rect(x, b(29), x + 0.9, 67), SEAM, flat(0), { clip: shell })
    p.paint(rect(60, b(49), 64, b(50.5)), DARK)
    p.paint(rect(69, b(49), 73, b(50.5)), DARK)
    const pane = polygon([[70, b(31)], [80, b(31)], [92, b(44)], [70, b(44)]], 0.8)
    glass(p, grow(pane, -0.5))
    reflections(p, pane)
    p.paint(rect(91, b(40), 94, b(47), 1), DARK, rounded(2))
    p.paint(rect(113, b(53), 119, b(58), 1.5), LAMP, flat(0.8))
    p.paint(rect(6, b(45), 9, b(55), 1), RED, flat(1))
    p.paint(rect(108, 65, 121, 70, 2), METAL, rounded(3))
    // Ladder on the roof rack
    for (const x of [18, 48, 78]) p.paint(rect(x, b(20), x + 2, b(27)), METAL, flat(0.3))
    p.paint(union(rect(7, b(16), 98, b(18), 0.8), rect(7, b(21), 98, b(23), 0.8)), AMBER, vertical(b(16), b(23), 0.7, 0.2))
    for (let x = 12; x < 96; x += 8) p.paint(rect(x, b(17), x + 1.5, b(22)), AMBER, flat(0.35))
    for (const x of [29, 99]) {
      p.paint(circle(x, 67, 10.5), DARK, flat(0), { clip: rect(0, 50, 125, 69) })
      wheel(p, x, 67.5, 8.5, frame)
    }
    raster.outline()
  })
}

/** Utility pickup with a beacon that flashes. Drawn facing right, 150x80. */
export function renderUtilityTruck(frame: number): Raster {
  return paintSprite(150, 80, (p, raster) => {
    const b = (y: number) => y + (frame % 2)
    const outline: Point[] = [[7, b(42)], [70, b(42)], [72, b(28)], [91, b(28)], [105, b(43)], [136, b(46)], [140, b(52)], [140, 67], [7, 67]]
    const shell = polygon(outline, 2)
    p.paint(rect(5, 61, 142, 71), DARK, vertical(61, 71, 0.7, 0))
    p.paint(shell, PAINT, (x, y, d, s) => rounded(8)(x, y, d, s) * 1.12)
    // Tool lockers along the bed, with traffic cones on top
    for (const x of [8, 29, 50]) {
      const locker = rect(x, b(40), x + 19, b(56), 1.5)
      p.paint(locker, METAL, (px, py, d, s) => 0.25 + rounded(5)(px, py, d, s) * 0.8)
      p.paint(rect(x + 7, b(47), x + 12, b(48.5)), DARK)
    }
    for (const x of [18, 27]) {
      p.paint(polygon([[x - 4, b(39)], [x + 4, b(39)], [x + 1, b(28)], [x - 1, b(28)]]), AMBER, flat(0.3))
      p.paint(rect(x - 2.6, b(32), x + 2.6, b(34.5)), WHITE, flat(0), { clip: polygon([[x - 4, b(39)], [x + 4, b(39)], [x + 1, b(28)], [x - 1, b(28)]]) })
    }
    p.paint(rect(5, b(57.5), 140, b(60.5)), LIVERY, flat(0.65), { clip: shell })
    p.paint(rect(5, b(62), 110, b(63.5)), AQUA, flat(0.4), { clip: shell })
    for (const x of [71, 104]) p.paint(rect(x, b(32), x + 0.9, 66), SEAM, flat(0), { clip: shell })
    p.paint(rect(75, b(50), 79, b(51.5)), DARK)
    const pane = polygon([[76, b(32)], [89, b(32)], [100, b(43)], [76, b(43)]], 0.8)
    glass(p, grow(pane, -0.5))
    reflections(p, pane)
    p.paint(rect(100, b(39), 103, b(46), 1), DARK, rounded(2))
    p.paint(rect(134, b(49), 142, b(55), 1.5), LAMP, flat(0.8))
    p.paint(rect(5, b(47), 8, b(55), 1), RED, flat(1))
    p.paint(rect(130, 64, 144, 70, 2), METAL, rounded(3))
    const lampOn = frame < DRIVE_FRAMES / 2
    p.paint(rect(78, b(22), 87, b(27), 2), AMBER, lampOn ? flat(1) : rounded(4))
    p.paint(rect(76, b(26), 89, b(28)), DARK)
    for (const x of [36, 119]) {
      p.paint(circle(x, 67, 10.5), DARK, flat(0), { clip: rect(0, 50, 150, 69) })
      wheel(p, x, 67.5, 8.5, frame)
    }
    raster.outline()
  })
}

