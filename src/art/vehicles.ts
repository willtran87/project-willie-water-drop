import { circle, custom, drop, grow, intersect, line, polygon, rect, union, type Shape } from './shapes'
import { currentDensity, flat, paintSprite, ramp, rgb, vertical, type Painter, type Raster } from './raster'
import { inked } from './toon'
import { drawWillie, WATER, type Pose } from './willie'

export const DRIVE_FRAMES = 6

const bodies = new Map<string, Raster>()

/** Bodywork looks the same in every frame, so it is painted once and reused. */
function reuse(key: string, render: () => Raster): Raster {
  const sized = `${key}@${currentDensity()}`
  const body = bodies.get(sized) ?? render()
  bodies.set(sized, body)
  return body
}

/** The engine's shudder, in whole pixels because reused pictures can only move by those. */
const shudder = (frame: number) => frame % 3 === 1 ? Math.round(currentDensity()) : 0

const PAINT = ramp('#cbd6db', '#eef2f3', '#ffffff')
const TRIM = ramp('#9fb0b9', '#c3cfd5')
const DARK = ramp('#2c3947', '#465462')
const RIM = ramp('#aebbc3', '#dfe6e9')
const BLUE = ramp('#2f6cc4', '#4b86e1')
const PALE_BLUE = ramp('#a9cbf0')
const GLASS = ramp('#7fa9b8', '#b9d6dc', '#dcebed')
const LAMP = ramp('#fff3cf')
const RED = ramp('#cf4640')
const AMBER = ramp('#eda63c')
const WHITE = ramp('#ffffff')

/** Paints whatever has an edge of its own. Willie's truck is inked like he is, and the rest of the traffic is painted like the town. */
type PaintPart = typeof inked
const plain: PaintPart = (p, shape, colors, shade) => { p.paint(shape, colors, shade) }
const painted = (scale = 1) => ({ wash: 0.5, contour: { color: rgb('#33303f'), weight: 0.9 / scale } })
// Heavily all the way round, and lightly where its parts meet
const AROUND = 2.2
const BETWEEN = 1.4

/** Wheels turn by one spoke spacing over a full loop, so the animation repeats cleanly. */
function wheel(p: Painter, cx: number, cy: number, r: number, frame: number, part = plain) {
  const turn = ((frame / DRIVE_FRAMES) * Math.PI * 2) / 5
  part(p, circle(cx, cy, r), DARK, flat(0), AROUND)
  p.paint(circle(cx, cy, r * 0.62), RIM, vertical(cy - r * 0.5, cy + r * 0.5, 1, 0))
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2
    p.paint(circle(cx + Math.cos(a) * r * 0.33, cy + Math.sin(a) * r * 0.33, r * 0.09), DARK, flat(1), { outline: false })
  }
}

/** The livery: one blue swell along the bottom of the bodywork, with a paler one behind it. */
function livery(p: Painter, panel: Shape, y: number, size: number, length: number) {
  const [left, , right, bottom] = panel.box
  const swell = (rise: number, phase: number) => intersect(panel, custom(
    [left, y - size * 3, right, bottom],
    (x, py) => y - rise + Math.sin((x - left) / length + phase) * size - py,
  ))
  p.paint(swell(size * 1.3, 0.9), PALE_BLUE, flat(0), { outline: false })
  p.paint(swell(0, 0), BLUE, vertical(y - size, bottom, 1, 0), { outline: false })
}

function emblem(p: Painter, x: number, y: number, r: number) {
  p.paint(drop(x, y, r, y - r * 1.95, 0, 0.45), WATER, (px, py) => 0.62 - ((px - x) / r) * 0.24 - ((py - y) / r) * 0.2)
}

function glass(p: Painter, pane: Shape, part = plain) {
  const [left, top, right, bottom] = pane.box
  part(p, pane, GLASS, (x, y) => 0.75 - ((y - top) / (bottom - top)) * 0.45 + ((x - left) / (right - left)) * 0.15, BETWEEN)
}

function reflection(p: Painter, pane: Shape) {
  const [left, top, right, bottom] = pane.box
  const x = left + (right - left) * 0.36
  const lean = (bottom - top) * 0.3
  p.paint(line(x + lean, top, x - lean, bottom, (right - left) * 0.08), WHITE, flat(0), { alpha: 0.22, clip: pane })
}

interface Truck {
  /** Everything that moves with the suspension, painted once per size. */
  body(p: Painter, part: PaintPart): void
  /** The shapes that make up its outline, for a truck that has one. */
  silhouette?: readonly Shape[]
  pane: Shape
  left: number
  right: number
  wheels: readonly [rear: number, front: number]
}

/** Door line, handle, lamp, bumper and mirror, shared by both big trucks. */
function cabDetails(p: Painter, part: PaintPart, cab: Shape, door: readonly [left: number, right: number, top: number], nose: number, mirror: readonly [x: number, y: number]) {
  const [left, right, top] = door
  p.paint(rect(left, 184, nose + 2, 204), BLUE, vertical(184, 204, 1, 0), { clip: cab })
  for (const x of [left, right]) p.paint(rect(x, top, x + 1.4, 204), TRIM, flat(0), { alpha: 0.8, clip: cab })
  p.paint(rect(left + 8, 170, left + 21, 173, 1.5), DARK, flat(1))
  p.paint(rect(nose - 9, 173, nose + 2, 183, 4), LAMP, flat(0), { clip: cab })
  part(p, rect(nose - 22, 198, nose + 5, 208, 4), TRIM, vertical(198, 208, 1, 0), BETWEEN)
  p.paint(rect(mirror[0], mirror[1], mirror[0] + 7, mirror[1] + 18, 3), DARK, flat(0.4))
}

const JET_CARGO = polygon([[34, 36], [300, 36], [300, 108], [246, 108], [246, 200], [34, 200]], 6)
const JET_ROOF = rect(28, 30, 306, 38, 3)
const JET_CAB = polygon([[250, 122], [299, 122], [337, 164], [376, 170], [381, 178], [381, 204], [250, 204]], 5)
const TAIL_LIGHT = rect(28, 176, 34, 190, 2)

/** The sewer-jetting truck. Drawn facing right in 400x250 units. */
const JET_TRUCK: Truck = {
  silhouette: [JET_CARGO, JET_ROOF, JET_CAB, TAIL_LIGHT, rect(363, 198, 390, 208, 4)],
  pane: polygon([[261, 131], [296, 131], [322, 160], [261, 160]], 3),
  left: 26,
  right: 386,
  wheels: [108, 350],
  body(p, part) {
    p.paint(JET_CARGO, PAINT, vertical(30, 206, 0.95, 0.25))
    p.paint(rect(28, 38, 306, 41), TRIM, flat(0.6), { alpha: 0.7 })
    part(p, JET_ROOF, PAINT, flat(1), BETWEEN)
    for (const x of [104, 180]) p.paint(rect(x, 50, x + 1.4, 158), TRIM, flat(1), { alpha: 0.7 })
    livery(p, intersect(JET_CARGO, rect(28, 120, 252, 206)), 176, 4.5, 24)
    emblem(p, 142, 116, 21)
    part(p, JET_CAB, PAINT, vertical(116, 206, 1, 0.35), BETWEEN)
    cabDetails(p, part, JET_CAB, [254, 330, 122], 385, [320, 143])
    part(p, TAIL_LIGHT, RED, flat(0), BETWEEN)
    glass(p, this.pane, part)
  },
}

/** A step van with a sloping nose. Drawn facing right in 400x250 units. */
const STEP_VAN: Truck = {
  pane: polygon([[230, 116], [246, 116], [273, 148], [230, 148]], 3),
  left: 24,
  right: 376,
  wheels: [108, 326],
  body(p, part) {
    const cargo = polygon([[30, 50], [198, 50], [220, 64], [220, 200], [30, 200]], 6)
    const cab = polygon([[214, 62], [226, 74], [290, 150], [340, 155], [368, 166], [370, 204], [214, 204]], 5)
    p.paint(cab, PAINT, vertical(60, 206, 1, 0.35))
    p.paint(cargo, PAINT, vertical(44, 206, 0.95, 0.25))
    for (const x of [86, 150]) p.paint(rect(x, 62, x + 1.4, 158), TRIM, flat(1), { alpha: 0.7 })
    livery(p, intersect(cargo, rect(24, 120, 226, 206)), 176, 4.5, 24)
    emblem(p, 118, 122, 19)
    cabDetails(p, part, cab, [225, 284, 104], 374, [276, 134])
    p.paint(rect(24, 176, 30, 190, 2), RED)
    glass(p, this.pane)
  },
}

type Placed = { x: number; y: number; scale?: number; flipX?: boolean }

function renderTruck(truck: Truck, frame: number, [width, height]: readonly [number, number], placed: Placed, driver?: Pose): Raster {
  const place = driver ? placed : { ...placed, ...painted(placed.scale) }
  const { pane, left, right, wheels, silhouette = [] } = truck
  const part = driver ? inked : plain
  const key = `${left}-${width}-${place.flipX}-${driver ? 'inked' : 'plain'}`
  const chassis = reuse(`chassis-${key}`, () => paintSprite(width, height, p => part(p, rect(left, 196, right, 212, 3), DARK, flat(0.2), AROUND), place))
  const body = reuse(`body-${key}`, () => paintSprite(width, height, p => {
    if (driver) for (const shape of silhouette) inked(p, shape, PAINT, flat(0), AROUND)
    truck.body(p, part)
  }, place))
  const dy = shudder(frame)
  const bounce = dy / currentDensity() / (place.scale ?? 1)
  return paintSprite(width, height, p => {
    p.overlay(chassis)
    p.overlay(body, dy)
    if (driver) drawWillie(p.at(251, 109 + bounce, 0.8, { ...pane, d: (x, y) => pane.d(x, y - bounce) }), driver, (frame / DRIVE_FRAMES) * Math.PI * 2)
    reflection(p.at(0, bounce), pane)
    part(p, rect(152, 200, 226, 216, 5), DARK, flat(0.8), BETWEEN)
    for (const x of wheels) {
      p.paint(circle(x, 211, 24), DARK, flat(0), { clip: rect(left, 170, right + 4, 212) })
      wheel(p, x, 213, 19, frame, part)
    }
  }, place)
}

const BIG = [400, 250] as const
const SMALL = [200, 100] as const

export const renderJetBig = (frame: number) => renderTruck(JET_TRUCK, frame, BIG, { x: 400, y: 2, flipX: true })
export const renderJetSmall = (frame: number) => renderTruck(JET_TRUCK, frame, SMALL, { x: 8, y: -11, scale: 0.465 })
export const renderStepVanBig = (frame: number) => renderTruck(STEP_VAN, frame, BIG, { x: 400, y: 2, flipX: true })
export const renderStepVanSmall = (frame: number) => renderTruck(STEP_VAN, frame, SMALL, { x: 10, y: -15, scale: 0.475 })

/** Willie at the wheel of the jet truck, with the same expressions as on foot. */
export const renderJetWillie = (pose: Pose, frame = 0) => renderTruck(JET_TRUCK, frame, BIG, { x: 0, y: 0 }, pose)

function smallVehicle(key: string, [width, height]: readonly [number, number], frame: number, wheels: readonly number[], right: number, body: (p: Painter) => void): Raster {
  const shell = reuse(key, () => paintSprite(width, height, body, painted()))
  return paintSprite(width, height, p => {
    p.paint(rect(5, 62, right, 70, 2), DARK, flat(0.2))
    p.overlay(shell)
    for (const x of wheels) {
      p.paint(circle(x, 67, 10.6), DARK, flat(0), { clip: rect(0, 50, right, 68) })
      wheel(p, x, 67.5, 8.5, frame)
    }
  }, painted())
}

/** Meter reader's van with a ladder on the roof. Drawn facing right, 125x80. */
export const renderMeterVan = (frame: number): Raster => smallVehicle('meter-van', [125, 80], frame, [29, 98], 119, body => {
  const shell = polygon([[9, 28], [80, 28], [99, 47], [113, 51], [116, 57], [116, 66], [9, 66]], 3)
  body.paint(union(rect(12, 20, 84, 21.6), rect(18, 20, 19.6, 27), rect(74, 20, 75.6, 27)), DARK, flat(0.8))
  body.paint(shell, PAINT, vertical(25, 69, 1, 0.3))
  livery(body, intersect(shell, rect(6, 44, 120, 70)), 61, 1.4, 10)
  emblem(body, 33, 48, 5.6)
  body.paint(rect(64, 30, 64.9, 66), TRIM, flat(0), { alpha: 0.8 })
  const pane = polygon([[70, 32], [79, 32], [90, 44], [70, 44]], 1.4)
  glass(body, pane)
  reflection(body, pane)
  body.paint(rect(112, 53, 119, 57.5, 2), LAMP, flat(0), { clip: grow(shell, 0.2) })
})

/** Utility pickup with a beacon that flashes. Drawn facing right, 150x80. */
export const renderUtilityTruck = (frame: number): Raster => smallVehicle(`utility-truck-${frame < DRIVE_FRAMES / 2}`, [150, 80], frame, [36, 119], 142, body => {
  const shell = polygon([[8, 43], [70, 43], [72, 29], [90, 29], [104, 44], [134, 47], [138, 53], [138, 66], [8, 66]], 3)
  body.paint(rect(10, 35, 68, 46, 2), TRIM, vertical(35, 46, 1, 0.3))
  for (const x of [29, 48]) body.paint(rect(x, 36, x + 1, 43), DARK, flat(1), { alpha: 0.5 })
  body.paint(rect(78, 22.5, 86, 28, 2), AMBER, flat(0), { alpha: frame < DRIVE_FRAMES / 2 ? 1 : 0.6 })
  body.paint(shell, PAINT, vertical(26, 69, 1, 0.3))
  livery(body, intersect(shell, rect(5, 50, 142, 70)), 61.5, 1.2, 11)
  body.paint(rect(71.5, 33, 72.4, 66), TRIM, flat(0), { alpha: 0.8 })
  const pane = polygon([[77, 33], [88, 33], [98, 43.5], [77, 43.5]], 1.4)
  glass(body, pane)
  reflection(body, pane)
  body.paint(rect(133, 50, 142, 54.5, 2), LAMP, flat(0), { clip: grow(shell, 0.2) })
})
