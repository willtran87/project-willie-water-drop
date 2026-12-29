import { circle, custom, drop, ellipse, intersect, line, meld, polygon, rect, union, type Shape } from './shapes'
import { ball, currentDensity, flat, paintSprite, ramp, rgb, vertical, type Painter, type Ramp, type Raster } from './raster'
import { gritted, inked, openMouth, pieEye, stroke, type Pin } from './toon'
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

// How far the bodywork has sunk on its springs. It bounces along to a tune of its own.
const BOUNCE = [0, 1.4, 3, 3.4, 2.2, 0.6]

/** The same, in whole pixels because reused pictures can only move by those. */
const sunk = (frame: number, size: number) => Math.round(BOUNCE[frame % DRIVE_FRAMES] * size * currentDensity())

const PAINT = ramp('#cbd6db', '#eef2f3', '#ffffff')
const TRIM = ramp('#9fb0b9', '#c3cfd5')
const DARK = ramp('#2c3947', '#465462')
const RIM = ramp('#aebbc3', '#dfe6e9')
const BLUE = ramp('#2f6cc4', '#4b86e1')
const PALE_BLUE = ramp('#a9cbf0')
const GLASS = ramp('#7fa9b8', '#b9d6dc', '#dcebed')
const CHROME = ramp('#8d9aa6', '#d3dce0', '#ffffff')
const WALL = ramp('#d9d0b8', '#fbf6e6')
const RED = ramp('#cf4640')
const AMBER = ramp('#eda63c')
const SMOKE = ramp('#c9c4bd', '#f4efe4')
const WHITE = ramp('#ffffff')

/** Paints whatever has an edge of its own. Willie's truck is inked like he is, and the rest of the traffic is painted like the town. */
type PaintPart = typeof inked
const plain: PaintPart = (p, shape, colors, shade) => { p.paint(shape, colors, shade) }
const painted = (scale = 1) => ({ wash: 0.5, contour: { color: rgb('#33303f'), weight: 0.9 / scale } })
// Heavily all the way round, and lightly where its parts meet
const AROUND = 2.2
const BETWEEN = 1.4

/** Fat tyres with white walls. They turn by one spoke spacing over a full loop, so the animation repeats cleanly. */
function wheel(p: Painter, cx: number, cy: number, r: number, frame: number, part = plain) {
  const turn = ((frame / DRIVE_FRAMES) * Math.PI * 2) / 5
  part(p, circle(cx, cy, r), DARK, flat(0), AROUND)
  p.paint(circle(cx, cy, r * 0.72), WALL, vertical(cy - r * 0.6, cy + r * 0.6, 1, 0), { outline: false })
  p.paint(circle(cx, cy, r * 0.5), RIM, ball(cx, cy, r * 0.6, r * 0.6))
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2
    p.paint(circle(cx + Math.cos(a) * r * 0.31, cy + Math.sin(a) * r * 0.31, r * 0.085), DARK, flat(1), { outline: false })
  }
}

/** A box that bulges, as if it were full to bursting. */
function plump(left: number, top: number, right: number, bottom: number, radius: number, bulge: number): Shape {
  const [cx, cy, w, h] = [(left + right) / 2, (top + bottom) / 2, (right - left) / 2, (bottom - top) / 2]
  const box = rect(left, top, right, bottom, radius)
  const swell = (along: number, half: number, size: number) => 1 + (bulge / size) * Math.max(0, 1 - (along / half) ** 2)
  return custom([left - bulge, top - bulge, right + bulge, bottom + bulge], (x, y) =>
    box.d(cx + (x - cx) / swell(y - cy, h, w), cy + (y - cy) / swell(x - cx, w, h)))
}

/** The curved wing over a wheel. */
const wing = (x: number, y: number, rx: number, ry: number): Shape => intersect(ellipse(x, y, rx, ry), rect(x - rx, y - ry, x + rx, y - 2, 0))

const asIs: Pin = shape => shape

/** Every vehicle has headlamps to see with and a grille to grin with. Drawn facing right around the top of its nose. */
function face(p: Painter, x: number, y: number, size: number, mood: Pose, phase: number) {
  const isHurt = mood === 'hurt' || mood === 'hit' || mood === 'sobbing'
  const look = isHurt ? 0 : 1.7 + 0.5 * Math.sin(phase)
  const q = p.at(x, y, size)
  for (const side of [1, -1]) {
    const cx = side * 9
    inked(q, ellipse(cx, 0, 9, 11.6), CHROME, vertical(-11, 11, 1, 0.1), 1.6)
    pieEye(q, asIs, cx, 0.2, { rx: 6.4, ry: 9, pupil: isHurt ? 0.6 : 1.15, lookX: look, lookY: isHurt ? -1 : 0.6, lid: mood === 'cool' ? 0.46 : 0, lidColors: PAINT })
    const raised = isHurt ? 3.4 * side : mood === 'cool' ? 0 : -2.4 * side
    stroke(q, asIs, [[cx - 6, -14.4 + raised * 0.5], [cx, -16.2], [cx + 6, -14.4 - raised * 0.5]], 1.5)
  }
  if (isHurt) gritted(q, asIs, 2, 23.4, 11, 4)
  else openMouth(q, asIs, 2, 18, 11.5, mood === 'cool' ? 5.4 : 8.4, 2.6)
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
  /** Everything that moves with the suspension apart from its face, painted once per size. */
  body(p: Painter, part: PaintPart): void
  /** The shapes that make up its outline, for a truck that has one. */
  silhouette?: readonly Shape[]
  pane: Shape
  left: number
  right: number
  wheels: readonly [rear: number, front: number]
  face: readonly [x: number, y: number]
}

/** Wings, running board, door and bumper, shared by both big trucks. */
function trimmings(p: Painter, part: PaintPart, { wheels: [rear, front], right }: Truck, cab: Shape, door: readonly [left: number, right: number, top: number]) {
  const [left, edge, top] = door
  p.paint(rect(left, top, left + 1.8, 192), TRIM, flat(0), { alpha: 0.9, clip: cab })
  p.paint(rect(edge, top + 8, edge + 1.8, 192), TRIM, flat(0), { alpha: 0.9, clip: cab })
  part(p, rect(left + 7, 170, left + 21, 175, 2.5), CHROME, vertical(170, 175, 1, 0.2), 0.9)
  part(p, rect(rear + 20, 196, front - 18, 206, 4), DARK, flat(0.9), BETWEEN)
  for (const [x, rx] of [[rear, 38], [front, 33]]) {
    part(p, wing(x, 212, rx, 34), BLUE, vertical(178, 210, 1, 0.1), BETWEEN)
    p.paint(line(x - rx * 0.5, 189, x - rx * 0.05, 183, 1.8, 1.2), WHITE, flat(0), { alpha: 0.55, outline: false })
  }
  part(p, rect(right - 42, 198, right + 4, 209, 5.5), CHROME, vertical(198, 209, 1, 0), BETWEEN)
}

const JET_TANK = intersect(plump(38, 46, 244, 202, 26, 9), rect(20, 30, 260, 204))
const JET_CAB = meld(26, rect(238, 90, 322, 204, 24), rect(296, 146, 380, 204, 24))
const TAIL_LIGHT = rect(24, 172, 36, 188, 4)

/** The sewer-jetting truck, with a tank full of water. Drawn facing right in 400x250 units. */
const JET_TRUCK: Truck = {
  silhouette: [JET_TANK, JET_CAB, TAIL_LIGHT, wing(92, 212, 38, 34), wing(316, 212, 33, 34), rect(344, 198, 390, 209, 5.5)],
  pane: rect(256, 102, 310, 160, 13),
  left: 30,
  right: 386,
  wheels: [92, 316],
  face: [353, 145],
  body(p, part) {
    part(p, TAIL_LIGHT, RED, flat(0), BETWEEN)
    part(p, JET_TANK, PAINT, vertical(36, 206, 1, 0.2), BETWEEN)
    livery(p, JET_TANK, 166, 6, 25)
    // Bands around the tank, and the light along its top
    for (const x of [74, 208]) p.paint(line(x, 44, x, 198, 1.1), TRIM, flat(0.6), { alpha: 0.75, clip: JET_TANK })
    p.paint(line(58, 55, 178, 50, 2.6, 1.6), WHITE, flat(0), { outline: false })
    emblem(p, 141, 122, 25)
    part(p, JET_CAB, PAINT, vertical(92, 206, 1, 0.25), BETWEEN)
    p.paint(rect(238, 178, 384, 206), BLUE, vertical(178, 206, 1, 0.2), { clip: JET_CAB })
    trimmings(p, part, this, JET_CAB, [250, 316, 118])
    glass(p, this.pane, part)
    // A visor, like the peak of a cap
    part(p, line(306, 97, 328, 104, 4, 2.6), BLUE, flat(0.8), BETWEEN)
  },
}

const VAN_BODY = intersect(meld(40, plump(38, 58, 232, 202, 40, 7), rect(200, 138, 368, 204, 28)), rect(20, 30, 380, 204))

/** A round-backed delivery van. Drawn facing right in 400x250 units. */
const STEP_VAN: Truck = {
  pane: rect(196, 88, 240, 134, 13),
  left: 32,
  right: 374,
  wheels: [94, 306],
  face: [341, 137],
  body(p, part) {
    p.paint(rect(26, 172, 38, 188, 4), RED)
    p.paint(VAN_BODY, PAINT, vertical(50, 206, 1, 0.25))
    livery(p, VAN_BODY, 170, 5.5, 25)
    p.paint(line(68, 63, 172, 60, 2.6, 1.6), WHITE, flat(0), { outline: false })
    emblem(p, 112, 122, 22)
    trimmings(p, part, this, VAN_BODY, [186, 252, 100])
    glass(p, this.pane)
  },
}

/** Puffs from the tailpipe, each growing as it is left behind. */
function exhaust(p: Painter, x: number, y: number, frame: number, size = 1) {
  for (let i = 0; i < 2; i++) {
    const t = (frame / DRIVE_FRAMES + i / 2) % 1
    p.paint(circle(x - 24 * t * size, y - 10 * t * size, (3.4 + 5 * t) * size), SMOKE, ball(x - 24 * t * size, y - 12 * t * size, 10 * size, 10 * size), { alpha: 0.95 - 0.8 * t })
  }
}

type Placed = { x: number; y: number; scale?: number; flipX?: boolean }

function renderTruck(truck: Truck, frame: number, [width, height]: readonly [number, number], placed: Placed, driver?: Pose): Raster {
  const place = driver ? placed : { ...placed, ...painted(placed.scale) }
  const { pane, left, right, wheels, face: [faceX, faceY], silhouette = [] } = truck
  const part = driver ? inked : plain
  const key = `${left}-${width}-${place.flipX}-${driver ? 'inked' : 'plain'}`
  const chassis = reuse(`chassis-${key}`, () => paintSprite(width, height, p => part(p, rect(left, 196, right, 212, 3), DARK, flat(0.2), AROUND), place))
  const body = reuse(`body-${key}`, () => paintSprite(width, height, p => {
    if (driver) for (const shape of silhouette) inked(p, shape, PAINT, flat(0), AROUND)
    truck.body(p, part)
  }, place))
  const phase = (frame / DRIVE_FRAMES) * Math.PI * 2
  const dy = sunk(frame, place.scale ?? 1)
  const bounce = dy / currentDensity() / (place.scale ?? 1)
  return paintSprite(width, height, p => {
    // Willie's own truck leaves drops behind instead
    if (!driver) exhaust(p, left - 4, 204, frame)
    p.overlay(chassis)
    for (const x of wheels) p.paint(circle(x, 211, 25), DARK, flat(0), { clip: rect(left, 170, right + 4, 212), outline: false })
    p.overlay(body, dy)
    if (driver) drawWillie(p.at(243, 107 + bounce, 0.8, { ...pane, d: (x, y) => pane.d(x, y - bounce) }), driver, phase)
    reflection(p.at(0, bounce), pane)
    face(p, faceX, faceY + bounce, 1, driver ?? 'drive', phase)
    for (const x of wheels) wheel(p, x, 210.5, 21.5, frame, part)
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

interface SmallVehicle {
  size: readonly [width: number, height: number]
  shell: Shape
  pane: Shape
  wheels: readonly number[]
  right: number
  face: readonly [x: number, y: number]
  /** The colour of its bodywork, if it isn't one of the water department's. */
  coat?: Ramp
  /** What it carries, behind its bodywork, and what it pushes along in front. */
  body(p: Painter, frame: number): void
  front?(p: Painter, frame: number): void
}

function renderSmall(name: string, { size: [width, height], shell, pane, wheels, right, face: [faceX, faceY], coat, body, front }: SmallVehicle, frame: number): Raster {
  const coachwork = reuse(name, () => paintSprite(width, height, p => {
    p.paint(shell, coat ?? PAINT, vertical(18, 69, 1, 0.25))
    if (!coat) livery(p, shell, 58, 2, 10)
    glass(p, pane)
    reflection(p, pane)
    for (const x of wheels) p.paint(wing(x, 68, 13.4, 13.4), coat ?? BLUE, vertical(55, 67, 1, 0.1))
    p.paint(rect(right - 14, 62.5, right + 1, 67, 2.2), CHROME, vertical(62, 67, 1, 0))
  }, painted()))
  const dy = sunk(frame, 0.45)
  return paintSprite(width, height, p => {
    p.paint(rect(8, 62, right - 4, 69, 2), DARK, flat(0.2))
    body(p.at(0, dy / currentDensity()), frame)
    p.overlay(coachwork, dy)
    face(p, faceX, faceY + dy / currentDensity(), 0.44, 'drive', (frame / DRIVE_FRAMES) * Math.PI * 2)
    for (const x of wheels) {
      p.paint(circle(x, 67, 10), DARK, flat(0), { clip: rect(0, 57, right, 68), outline: false })
      wheel(p, x, 67.2, 8.8, frame)
    }
    front?.(p.at(0, (dy / currentDensity()) * 0.5), frame)
  }, painted())
}

/** Meter reader's van with a ladder on the roof. Drawn facing right, 125x80. */
const METER_VAN: SmallVehicle = {
  size: [125, 80],
  shell: meld(18, plump(10, 25, 76, 66, 15, 2), rect(66, 44, 114, 66.5, 10)),
  pane: rect(62, 31, 80, 45, 5),
  wheels: [30, 88],
  right: 117,
  face: [103, 43],
  body(p) {
    p.paint(union(line(14, 18, 74, 18, 1), line(14, 21.6, 74, 21.6, 1), ...[20, 30, 40, 50, 60, 70].map(x => line(x, 18, x, 21.6, 0.8)), rect(20, 20, 22, 28), rect(62, 20, 64, 28)), AMBER, flat(0))
  },
}

/** Utility pickup with a beacon that flashes. Drawn facing right, 150x80. */
const UTILITY_TRUCK: SmallVehicle = {
  size: [150, 80],
  shell: meld(12, rect(9, 43, 90, 66.5, 7), rect(62, 23, 98, 66, 12), rect(84, 43, 138, 66.5, 11)),
  pane: rect(71, 29, 91, 43, 5.5),
  wheels: [32, 110],
  right: 141,
  face: [126, 42],
  body(p, frame) {
    // What it is carrying, and the light on the roof
    for (const [x, r] of [[22, 6], [35, 7.4], [48, 5.6]]) p.paint(circle(x, 41.5, r), BLUE, ball(x, 41.5, r, r))
    p.paint(line(14, 41, 57, 33, 1.5), AMBER, flat(0))
    p.paint(rect(75, 15.5, 86, 26, 4), AMBER, flat(0), { alpha: frame < DRIVE_FRAMES / 2 ? 1 : 0.55, outline: false })
  },
}

export const renderMeterVan = (frame: number): Raster => renderSmall('meter-van', METER_VAN, frame)

const SNOW = ramp('#c3d6e6', '#ffffff')
const BLADE = ramp('#c98a1c', '#f2bd3a', '#ffe08a')

/** A snowplow with its blade down, whatever the month. Drawn facing right, 184x80. */
const SNOWPLOW: SmallVehicle = {
  size: [184, 80],
  shell: meld(10, rect(9, 45, 84, 66.5, 5), rect(66, 20, 104, 66, 9), rect(88, 41, 138, 66.5, 9)),
  pane: rect(76, 26, 97, 41, 5),
  wheels: [32, 112],
  right: 141,
  face: [125, 41],
  coat: ramp('#c8641f', '#ee8b34', '#ffb45e'),
  body(p, frame) {
    // A load of salt, and a light that is taking all of this very seriously
    p.paint(ellipse(42, 44, 28, 14), SNOW, vertical(30, 46, 1, 0.2))
    p.paint(rect(80, 11.5, 91, 23, 4), AMBER, flat(0), { alpha: frame < DRIVE_FRAMES / 2 ? 1 : 0.55, outline: false })
  },
  front(p, frame) {
    for (const y of [55, 63]) p.paint(line(136, y, 150, y, 1.9), DARK, flat(0.6))
    // Snow of its own, thrown up ahead of it
    for (let i = 0; i < 7; i++) {
      const t = (frame / DRIVE_FRAMES + i / 7) % 1
      const [x, y, r] = [160 + 17 * t, 67 - 34 * t * (1.3 - t) - (i % 3) * 3, 5.2 - 2.6 * t]
      p.paint(circle(x, y, r), SNOW, ball(x, y, r, r), { alpha: 1 - 0.55 * t })
    }
    p.paint(meld(4, circle(163, 65, 7), circle(170, 68, 6), circle(176, 71, 3.4), rect(154, 66, 178, 74, 2)), SNOW, vertical(57, 74, 1, 0.1))
    // Curved, so that the snow rolls over
    p.paint(polygon([[151, 33], [158, 31], [154.5, 42], [154, 54], [157, 66], [163, 74], [152, 74], [147, 62], [146.5, 46]], 1.4), BLADE, vertical(31, 74, 1, 0.1))
  },
}

export const renderSnowplow = (frame: number): Raster => renderSmall('snowplow', SNOWPLOW, frame)
export const renderUtilityTruck = (frame: number): Raster => renderSmall('utility-truck', UTILITY_TRUCK, frame)
