import { circle, custom, drop, ellipse, intersect, line, polygon, rect, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, mix, paintSprite, ramp, rounded, vertical, type Painter, type Raster, type RGB } from './raster'
import { createRandom, noise } from './noise'
import { DAY_INKS } from './palette'
import { hose, INK, inked, openMouth, pieEye, stroke, type Pin } from './toon'

// What only the opening shows: the water main under the town, the valves that shut it off, and those who live in it.

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const IRON = ramp('#232b45', '#47557a', '#8794b4')
const RUST = ramp('#5c1c22', '#a53330', '#d8604c')
const BRASS = ramp('#6f4519', '#c08a34', '#f6d584')
const STEEL = ramp('#46536c', '#8b99ad', '#dfe6ec')
// Paler than Willie, so that he is the one drop that stands out
const PALE = ramp('#4f8fe0', '#8dbdf6', '#d3e7fd')

const asIs: Pin = shape => shape

/* ---- Under the street ---- */

export const EARTH = { width: 1024, height: 600 }

/** The ground under a day's part of town, cut open. It repeats from side to side. */
export const renderEarth = (day: number): Raster => paintSprite(EARTH.width, EARTH.height, p => {
  const { width, height } = EARTH
  const { verge, houses, trunk } = DAY_INKS[day]
  const soil = mix(houses[0], trunk, 0.6)
  const deeper = (by: number) => mix(soil, INK[0], by)
  const random = createRandom(11)
  const layers: [top: number, color: RGB][] = [[0, verge[0]], [26, soil], [120, deeper(0.2)], [250, deeper(0.4)], [400, deeper(0.58)]]
  for (const [i, [top, color]] of layers.entries()) {
    const edge = (x: number) => top + (i ? 22 * (noise((x / width) * 8, i * 7, i, 8) - 0.5) + 7 * noise((x / width) * 32, i, i + 20, 32) : 0)
    const earth = custom([-8, top - 24, width + 8, height + 8], (x, y) => edge(x) - y)
    p.paint(earth, [color], flat(0), { outline: i > 0 && { color: mix(color, INK[0], 0.4), weight: 0.8 } })
  }
  // Stones, larger the further down they are
  for (let i = 0; i < 70; i++) {
    const y = random.between(50, height - 20)
    const [x, r] = [random.between(34, width - 34), random.between(3, 7) + (y / height) * random.between(2, 15)]
    const color = mix(mix(soil, [220, 214, 226], 0.24), INK[0], 0.45 * (y / height))
    p.paint(ellipse(x, y, r * 1.35, r), [mix(color, INK[0], 0.3), color, mix(color, [214, 208, 226], 0.25)], ball(x, y, r * 1.5, r * 1.1), { outline: { color: mix(color, INK[0], 0.65), weight: 0.7 } })
  }
  // Roots that have come down for a drink
  const root = [deeper(0.7)]
  for (let i = 0; i < 11; i++) {
    let [x, y, angle] = [60 + i * 88 + random.between(-20, 20), 8, Math.PI / 2 + random.between(-0.4, 0.4)]
    const steps = Math.round(random.between(4, 9))
    for (let step = 0; step < steps; step++) {
      const [nx, ny] = [x + Math.cos(angle) * 15, y + Math.sin(angle) * 15]
      p.paint(line(x, y, nx, ny, 3 * (1 - step / steps) + 0.6, 3 * (1 - (step + 1) / steps) + 0.6), root)
      if (step > 1) p.paint(line(nx, ny, nx + random.between(-15, 15), ny + random.between(5, 13), 0.9, 0.4), root)
      x = nx
      y = ny
      angle += random.between(-0.45, 0.45)
    }
  }
}, { wash: 1 })

/** The water main with its front cut away. `inner` is half the height of the room inside, and `outer` includes the iron. */
export const MAIN = { width: 512, height: 170, middle: 85, inner: 56, outer: 72 }

/** The iron above and below the water. What is between them is left open. It repeats from side to side. */
export const renderMain = (): Raster => paintSprite(MAIN.width, MAIN.height, p => {
  const { width, middle, inner, outer } = MAIN
  for (const side of [-1, 1]) {
    const [near, far] = [middle + side * inner, middle + side * outer]
    const [top, bottom] = [Math.min(near, far), Math.max(near, far)]
    inked(p, rect(-20, top, width + 20, bottom), IRON, vertical(top, bottom, 0.95, 0.12), 1.5)
    p.paint(rect(-20, top + 3, width + 20, top + 5), WHITE, flat(0), { alpha: 0.22 })
    // Two lengths of pipe meet here
    const [low, high] = side < 0 ? [top - 9, bottom + 3] : [top - 3, bottom + 9]
    for (const x of [244, 268]) inked(p, rect(x - 11, low, x + 11, high, 2), IRON, vertical(low, high, 1, 0.1), 1.4)
    for (const x of [244, 268]) inked(p, circle(x, (low + high) / 2, 3.4), STEEL, ball(x, (low + high) / 2, 4, 4), 0.9)
    for (const x of [58, 122, 186, 326, 390, 454]) p.paint(circle(x, (top + bottom) / 2, 2.1), IRON, flat(0), { alpha: 0.8 })
  }
}, { wash: 0.5 })

/* ---- The valves ---- */

export const WHEEL = 200

/** The hand wheel of a valve, seen from the front. */
export const renderWheel = (): Raster => paintSprite(WHEEL, WHEEL, p => {
  const [c, r] = [WHEEL / 2, 78]
  // Lumps around the rim, for a better grip
  const rim = custom([4, 4, WHEEL - 4, WHEEL - 4], (x, y) => {
    const [dx, dy] = [x - c, y - c]
    return Math.abs(Math.hypot(dx, dy) - r) - 9.5 - 2.4 * Math.cos(Math.atan2(dy, dx) * 15)
  })
  const spokes = Array.from({ length: 5 }, (_, i): Shape => {
    const at = (angle: number, away: number): Point => [c + Math.cos(angle) * away, c + Math.sin(angle) * away]
    const a = (i / 5) * TAU - Math.PI / 2
    return hose(at(a, 10), at(a + 0.42, 46), at(a, r), 8.5, 6.5)
  })
  for (const spoke of spokes) inked(p, spoke, RUST, rounded(8), 2)
  inked(p, rim, RUST, rounded(10), 2.2)
  for (const spoke of spokes) p.paint(intersect(spoke, circle(c, c, r - 2)), RUST, rounded(8))
  inked(p, circle(c, c, 25), RUST, ball(c, c, 29, 29), 2)
  inked(p, polygon(Array.from({ length: 6 }, (_, i): Point => [c + Math.cos((i / 6) * TAU) * 11, c + Math.sin((i / 6) * TAU) * 11]), 1), STEEL, ball(c, c, 15, 15), 1.5)
}, { wash: 0.35 })

export const GATE = { width: 90, height: 150 }

/** What comes down into the main when a valve is shut. */
export const renderGate = (): Raster => paintSprite(GATE.width, GATE.height, p => {
  const plate = polygon([[14, 6], [76, 6], [76, 122], [45, 145], [14, 122]], 2)
  inked(p, plate, STEEL, (x, y) => 0.62 - 0.4 * ((x - 14) / 62) - 0.14 * (y / 150), 2.2)
  p.paint(polygon([[20, 116], [45, 134], [70, 116], [70, 121], [45, 140], [20, 121]]), WHITE, flat(0), { alpha: 0.45 })
  for (const x of [23, 67]) for (const y of [18, 48, 78, 106]) inked(p, circle(x, y, 3), STEEL, ball(x, y, 3.6, 3.6), 0.9)
  for (const [x, y, reach] of [[34, 30, 22], [50, 58, 16], [38, 84, 20]]) p.paint(line(x, y, x + reach, y + reach * 0.5, 0.7, 0.2), INK, flat(0), { alpha: 0.35 })
}, { wash: 0.5 })

export const HOUSING = { width: 170, height: 130 }

/** The iron box over the main that a gate is kept in. */
export const renderHousing = (): Raster => paintSprite(HOUSING.width, HOUSING.height, p => {
  inked(p, polygon([[42, 6], [128, 6], [138, 104], [32, 104]], 3), IRON, cylinder(85, 58), 2)
  inked(p, rect(24, 100, 146, 124, 3), IRON, vertical(100, 124, 0.95, 0.15), 2)
  inked(p, rect(34, 1.5, 136, 14, 3), IRON, vertical(0, 14, 1, 0.3), 1.6)
  for (const x of [34, 60, 110, 136]) inked(p, circle(x, 112, 4), STEEL, ball(x, 112, 5, 5), 1)
}, { wash: 0.5 })

/* ---- The last tap ---- */

/** `mouth` is where the water comes out. */
export const TAP = { width: 260, height: 220, mouth: [196, 176] as Point }

/** An old brass tap, reaching in from the left. */
export const renderTap = (): Raster => paintSprite(TAP.width, TAP.height, p => {
  const [mx, my] = TAP.mouth
  inked(p, rect(-20, 84, 96, 122), BRASS, vertical(84, 122, 0.95, 0.05), 2.4)
  inked(p, hose([100, 103], [mx + 4, 92], [mx, my - 12], 22, 17), BRASS, rounded(20), 2.4)
  inked(p, rect(mx - 21, my - 20, mx + 21, my, 3), BRASS, cylinder(mx, 22), 2.2)
  p.paint(ellipse(mx, my - 1, 15, 2.6), INK, flat(0), { alpha: 0.8 })
  inked(p, rect(70, 74, 88, 132, 3), BRASS, vertical(74, 132, 1, 0.05), 2)
  // The handle
  inked(p, rect(110, 42, 126, 90, 2), BRASS, cylinder(118, 9), 2)
  inked(p, rect(98, 72, 138, 88, 4), BRASS, vertical(72, 88, 1, 0.2), 2)
  inked(p, hose([76, 38], [118, 28], [160, 38], 8, 8), BRASS, rounded(8), 2.2)
  for (const x of [74, 162]) inked(p, circle(x, 38, 11.5), RUST, ball(x, 38, 14, 14), 2)
  inked(p, circle(118, 32, 9), BRASS, ball(118, 32, 12, 12), 1.8)
  // Moonlight along the top, and years of drips down the side
  p.paint(hose([106, 88], [mx - 8, 78], [mx + 6, 132], 2.6, 0.8), WHITE, flat(0), { alpha: 0.6 })
  p.paint(rect(0, 90, 64, 93, 1.4), WHITE, flat(0), { alpha: 0.45 })
  p.paint(line(mx + 9, my - 60, mx + 10, my - 24, 2.4, 1), ramp('#5fa08c'), flat(0), { alpha: 0.5 })
}, { wash: 0.4 })

/** More of the pipe that the tap is on. A collar near its right end, at `joint`, goes over the end of whatever comes after it. */
export const TAP_PIPE = { width: 244, height: 66, joint: 230, above: 40 }

export const renderTapPipe = (): Raster => paintSprite(TAP_PIPE.width, TAP_PIPE.height, p => {
  const { joint } = TAP_PIPE
  inked(p, rect(-20, 14, joint + 1, 52), BRASS, vertical(14, 52, 0.95, 0.05), 2.4)
  p.paint(rect(0, 20, joint - 26, 23, 1.4), WHITE, flat(0), { alpha: 0.45 })
  inked(p, rect(joint - 9, 4, joint + 9, 62, 3), BRASS, vertical(4, 62, 1, 0.05), 2)
}, { wash: 0.4 })

/* ---- Everybody else in the main ---- */

interface Drip {
  lean: number
  /** How far the lids are down, up to 1. */
  lid: number
  /** The size of its eyes. */
  pop: number
  look: Point
  mouth: 'laughing' | 'scared' | 'asleep'
  open: number
}

/** A drop like any other: no boots, no gloves and no headband. */
function drip(p: Painter, { lean, lid, pop, look: [lookX, lookY], mouth, open }: Drip) {
  const [x, y, r] = [24, 34, 15]
  inked(p, drop(x, y, r, 5, lean, 0.45), PALE, (px, py) => 0.62 - ((px - x) / r) * 0.24 - ((py - y) / r) * 0.24, 1.6)
  p.paint(hose([x - 11.5, y + 1], [x - 11, y - 9], [x - 5.5, y - 13], 1.5, 0.5), WHITE, flat(0), { alpha: 0.9 })
  for (const side of [-1, 1]) {
    const ex = x + 1 + side * 5
    if (lid >= 1) stroke(p, asIs, [[ex - 3.4, y - 2.4], [ex, y - 0.8], [ex + 3.4, y - 2.4]], 0.85)
    else pieEye(p, asIs, ex, y - 3, { rx: 4 * pop, ry: 5.6 * pop, pupil: pop > 1.1 ? 0.5 : 0.76, lookX, lookY, lid, lidColors: PALE })
  }
  if (mouth === 'laughing') openMouth(p, asIs, x + 1, y + 5, 5, open, 1.2)
  else if (mouth === 'scared') openMouth(p, asIs, x + 1, y + 6, 3 + open * 0.2, open, 0.01)
  else stroke(p, asIs, [[x - 1, y + 6.4], [x + 1, y + 7.2], [x + 3, y + 6.4]], 0.8)
}

export const DRIP_FRAMES = 6
const drawDrip = (drawing: Drip): Raster => paintSprite(48, 54, p => drip(p, drawing))

/** Off to work, with the water. */
export const renderDrip = (frame: number): Raster => {
  const swing = Math.sin((frame / DRIP_FRAMES) * TAU)
  return drawDrip({ lean: -7 + 4 * swing, lid: 0, pop: 1, look: [1.3, 0], mouth: 'laughing', open: 5 + swing })
}

/** Something is wrong up ahead. */
export const renderScaredDrip = (frame: number): Raster => {
  const swing = Math.sin((frame / DRIP_FRAMES) * TAU)
  return drawDrip({ lean: 6 + 3 * swing, lid: 0, pop: 1.2, look: [1.4, -1], mouth: 'scared', open: 5 + swing })
}

export const LAST_DROP_FRAMES = 4

/** The one that is left: fast asleep, then waking up on the way down. */
export const renderLastDrop = (frame: number): Raster => drawDrip([
  { lean: 0, lid: 1, pop: 1, look: [0, 0] as Point, mouth: 'asleep' as const, open: 0 },
  { lean: 1, lid: 0.55, pop: 1, look: [0, 1] as Point, mouth: 'asleep' as const, open: 0 },
  { lean: -1, lid: 0, pop: 1.12, look: [0, 2] as Point, mouth: 'scared' as const, open: 3 },
  { lean: -2, lid: 0, pop: 1.3, look: [0, 2.6] as Point, mouth: 'scared' as const, open: 7 },
][frame])
