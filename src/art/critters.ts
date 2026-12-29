import { circle, clamp, ellipse, line, polygon, rect, union, type Point } from './shapes'
import { flat, mix, paintSprite, ramp, rgb, vertical, type Painter, type Raster } from './raster'
import { hose, INK, inked, pieEye, place, stroke, type Pin } from './toon'
import { hazed } from './sun'

// Small lives going on around Willie. None of them are ever in his way.

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const BEAK = ramp('#ee9a34', '#f9c25a')

export const BIRD_FRAMES = 8
const BIRD = ramp('#c9503f', '#e8745a')
const BELLY = ramp('#f7dfb4')

/** A little red bird, flapping from right to left. */
export const renderBird = (frame: number): Raster => hazed(paintSprite(52, 44, sheet => {
  const phase = (frame / BIRD_FRAMES) * TAU
  const flap = Math.sin(phase)
  const p = sheet.at(27, 23 - 2 * Math.cos(phase))
  const pin: Pin = shape => shape
  const wing = (x: number, isFar: boolean) => {
    const tip: Point = [x + 7, -2 - 15 * flap]
    inked(p, polygon([[x - 5, -1], [x + 2, -3 - 9 * flap], tip, [x + 8, 1 - 5 * flap], [x + 5, 2]], 1.6), BIRD, flat(isFar ? 0 : 0.75), 1.1)
  }
  wing(-1, true)
  inked(p, polygon([[8, -2], [20, -5], [18, 0], [21, 4], [8, 3]], 1.2), BIRD, flat(0.2), 1.1)
  inked(p, ellipse(0, 0, 12, 8.4), BIRD, vertical(-8, 7, 1, 0.1), 1.2)
  p.paint(ellipse(-2, 4, 8, 4), BELLY, flat(0), { clip: ellipse(0, 0, 11, 7.6) })
  inked(p, circle(-10, -5, 7), BIRD, vertical(-12, 2, 1, 0.4), 1.2)
  inked(p, polygon([[-15.5, -6.6], [-23.5, -3.6], [-15.5, -1.8]], 0.8), BEAK, flat(0.6), 1)
  pieEye(p, pin, -11.6, -7, { rx: 2.7, ry: 3.7, lookX: -0.6, lookY: 0.4, pupil: 0.52, lidColors: BIRD })
  wing(1, false)
}), rgb('#c9d8cf'), 0.14)

export const GOOSE_FRAMES = 8
const FEATHERS = ramp('#6d5a48', '#a08a70')
const SOOT = ramp('#23242c', '#454650')

/** A goose with somewhere to be, and plenty to say about it. */
export const renderGoose = (frame: number): Raster => hazed(paintSprite(104, 74, sheet => {
  const phase = (frame / GOOSE_FRAMES) * TAU
  const flap = Math.sin(phase)
  const p = sheet.at(58, 40 - 3 * Math.cos(phase))
  const pin: Pin = shape => shape
  const wing = (x: number, isFar: boolean) => {
    const tip: Point = [x + 20, -4 - 27 * flap]
    inked(p, polygon([[x - 10, -3], [x + 3, -6 - 15 * flap], tip, [x + 21, 1 - 14 * flap], [x + 11, 4]], 2.2), FEATHERS, flat(isFar ? 0 : 0.8), 1.2)
  }
  // The head stays level, whatever the rest of it is doing
  const [hx, hy] = [-40, -10 + 3 * Math.cos(phase)]
  const honk = Math.max(0, Math.sin(phase * 2 - 0.6))
  wing(0, true)
  inked(p, polygon([[17, -4], [32, -7], [34, 0], [30, 5], [16, 5]], 1.6), SOOT, flat(0.3), 1.2)
  inked(p, ellipse(0, 1, 22, 11), FEATHERS, vertical(-10, 9, 1, 0.1), 1.3)
  p.paint(ellipse(6, 9, 19, 7), BELLY, flat(0), { clip: ellipse(0, 1, 21, 10.2) })
  inked(p, hose([-15, -1], [-26, -1], [hx + 3, hy + 2], 5, 3.8), SOOT, flat(0.6), 1.2)
  // Its beak opens wide for every honk
  inked(p, polygon([[hx - 4, hy - 2.4], [hx - 16, hy - 2.6 - 4 * honk], [hx - 4, hy + 1.4]], 0.9), BEAK, flat(0.7), 1)
  inked(p, polygon([[hx - 4, hy + 0.6], [hx - 14, hy + 1 + 4 * honk], [hx - 3, hy + 3.6]], 0.9), BEAK, flat(0.2), 1)
  inked(p, circle(hx, hy, 6.8), SOOT, vertical(hy - 7, hy + 7, 1, 0.3), 1.2)
  p.paint(ellipse(hx + 1.6, hy + 3, 3.4, 2.6), WHITE, flat(0))
  pieEye(p, pin, hx - 1.4, hy - 2.6, { rx: 2.7, ry: 3.6, lookX: -0.6, pupil: 0.5, lidColors: SOOT })
  wing(4, false)
}), rgb('#c9d8cf'), 0.12)

export const PERISCOPE_FRAMES = 22
const TUBE = ramp('#3f5a63', '#7f9da3', '#c4d6d6')

/** Somebody down in the creek having a look round. It comes up, looks one way and then the other, and goes down again. */
export const renderPeriscope = (frame: number): Raster => hazed(paintSprite(46, 58, sheet => {
  const last = PERISCOPE_FRAMES - 1
  const up = clamp(Math.min(frame, last - frame) / 4)
  const waterline = 53
  const p = sheet.at(23, waterline + 46 * (1 - up), 1, rect(-20, -20, 70, waterline))
  // Left until halfway, and then right, seen straight on as it turns
  const way = clamp((frame - last / 2) / 1.6, -1, 1)
  const isBlinking = frame === 7 || frame === 16
  inked(p, rect(-4.6, -34, 4.6, 10, 1), TUBE, vertical(-34, 0, 1, 0.3), 1.2)
  for (const y of [-24, -12]) inked(p, rect(-6, y, 6, y + 3.4, 1.2), TUBE, flat(0.9), 1)
  inked(p, union(circle(0, -38, 7.6), rect(Math.min(0, way * 13), -45, Math.max(0, way * 13), -31, 2.4)), TUBE, vertical(-46, -30, 1, 0.2), 1.25)
  pieEye(p, shape => shape, way * 7.4, -38, { rx: 5.4 - 1.4 * Math.abs(way), ry: 6, lookX: way * 1.2, pupil: 0.7, lid: isBlinking ? 1 : 0, lidColors: TUBE })
  // Rings where it breaks the surface
  const ripple = (frame % 4) * 1.6
  if (up > 0) for (const reach of [9 + ripple, 14 + ripple]) sheet.paint(line(23 - reach, waterline + 0.6, 23 + reach, waterline + 0.6, 0.8), WHITE, flat(0), { alpha: 0.65 - ripple * 0.06 })
}), rgb('#d6d3a8'), 0.08)

export const DUCK_FRAMES = 8
const DOWN = { mother: ramp('#d9cba8', '#fff8e6'), duckling: ramp('#e9b23c', '#fbdc72') }

/** A duck out on the creek with two ducklings behind her, swimming to the left. */
export const renderDucks = (frame: number): Raster => hazed(paintSprite(104, 40, sheet => {
  const phase = (frame / DUCK_FRAMES) * TAU
  const pin: Pin = shape => shape
  const duck = (x: number, size: number, offset: number, down: typeof WHITE) => {
    const p = sheet.at(x, 34 + 1.2 * Math.sin(phase + offset), size)
    const nod = 0.8 * Math.sin(phase * 2 + offset)
    // The water it pushes along
    for (const [dx, long] of [[-15, 6], [14, 9]]) p.paint(ellipse(dx, 1.4, long, 1.1), WHITE, flat(0), { alpha: 0.6 })
    const body = union(ellipse(1, -6, 14, 8), polygon([[8, -9], [19, -17], [15, -4]], 1.6))
    inked(p, body, down, vertical(-14, 1, 1, 0), 1.2)
    inked(p, place(ellipse(0, 0, 7.4, 4), 3, -7, -0.25), down, flat(0.35), 0.9)
    inked(p, hose([-8, -7], [-12, -13], [-10 + nod, -19], 3.4), down, flat(0.9), 1.1)
    inked(p, circle(-10.6 + nod, -21, 5.6), down, vertical(-27, -15, 1, 0.5), 1.2)
    inked(p, polygon([[-15 + nod, -22], [-23 + nod, -20], [-22 + nod, -17.6], [-14.6 + nod, -18]], 1), BEAK, flat(0.5), 1)
    pieEye(p, pin, -12 + nod, -23, { rx: 2, ry: 2.9, lookX: -0.4, pupil: 0.42, lidColors: down })
    // Nothing shows below the water line
    p.paint(ellipse(1, 1.2, 14, 1), WHITE, flat(0), { alpha: 0.5 })
  }
  duck(26, 1, 0, DOWN.mother)
  duck(63, 0.56, 1.4, DOWN.duckling)
  duck(88, 0.56, 2.9, DOWN.duckling)
}), rgb('#d6d3a8'), 0.1)

export const BLOOM_FRAMES = 8
const PETALS = [ramp('#e2603f', '#ff9a72'), ramp('#e6a92c', '#ffe27a'), ramp('#c65a94', '#f7a3c8')]
export const BLOOMS = PETALS.length
const STEM = ramp('#3d7a45', '#68a95a')
const HEART = ramp('#8a5a2c', '#c98d48')

/** A flower that comes up and opens when somebody keeps time. */
export const renderBloom = (kind: number, frame: number): Raster => paintSprite(38, 50, p => {
  const t = frame / (BLOOM_FRAMES - 1)
  const grown = clamp(t / 0.55)
  // It opens a little too wide at first, and settles
  const open = [0, 0, 0, 0.12, 0.5, 1.12, 1.04, 1][frame]
  const [x, y] = [19 + 1.5 * Math.sin(grown * 3), 50 - 33 * grown * (2 - grown) + 1]
  inked(p, hose([19, 51], [16, 40 + 8 * (1 - grown)], [x, y], 1.7, 1.4), STEM, flat(0.6), 1)
  for (const side of [-1, 1]) if (grown > 0.6) inked(p, place(ellipse(0, 0, 6 * grown, 2.4), 19 + side * 6, 44, side * -0.5), STEM, flat(1), 0.95)
  if (open === 0) {
    inked(p, ellipse(x, y, 3.6, 5.4), STEM, flat(0.8), 1)
    return
  }
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TAU + 0.2
    const reach = 3 + 6.2 * open
    inked(p, place(ellipse(0, 0, 2.6 + 2.8 * open, 3.6 * Math.min(open + 0.3, 1)), x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, angle), PETALS[kind], flat(i % 2 ? 0.55 : 1), 1)
  }
  inked(p, circle(x, y, 3 + 3.2 * Math.min(open, 1)), HEART, flat(0.9), 1)
  if (open < 1) return
  for (const side of [-1, 1]) p.paint(ellipse(x + side * 2.2, y - 1.2, 0.8, 1.5), INK)
  stroke(p, shape => shape, [[x - 2.6, y + 1.8], [x - 1, y + 3], [x + 1, y + 3], [x + 2.6, y + 1.8]], 0.5)
})

/** A puff of dust, for a landing or a quick start. */
export const renderPuff = (): Raster => paintSprite(30, 24, p => {
  const shape = union(circle(10, 14, 7), circle(17, 9.5, 7), circle(22, 15, 5.6), circle(15, 16, 6))
  p.paint(shape, ramp('#e6d5b0', '#fffaf0'), vertical(3, 21, 1, 0), { outline: { color: mix(INK[0], [120, 90, 60], 0.35), weight: 1.1 } })
  stroke(p, shape => shape, [[13, 10], [15, 7.4], [18, 7.2]], 0.55)
})

const RUBBER = ramp('#eda528', '#ffd34a', '#ffec94')

/** A rubber duck, sitting on the origin and looking back at whoever is after it. */
function drawRubberDuck(p: Painter) {
  const pin: Pin = shape => shape
  inked(p, polygon([[-9, -11], [-21, -20], [-19, -7], [-10, -3]], 2.4), RUBBER, flat(0.6), 1.3)
  inked(p, ellipse(0, -8.4, 16.4, 9.4), RUBBER, vertical(-17, 1, 1, 0), 1.3)
  inked(p, place(ellipse(0, 0, 8, 5), -3, -9.4, -0.3), RUBBER, flat(0.85), 1)
  inked(p, polygon([[13, -27], [24, -26.4], [25, -23], [14, -20]], 1.8), BEAK, flat(0.6), 1.1)
  inked(p, circle(7, -24, 9.6), RUBBER, vertical(-34, -14, 1, 0.3), 1.3)
  pieEye(p, pin, 8.6, -26.2, { rx: 3, ry: 4.2, lookX: -0.7, pupil: 0.52, lidColors: RUBBER })
}

export const renderRubberDuck = (): Raster => paintSprite(54, 42, sheet => drawRubberDuck(sheet.at(25, 38)))

export const RUNAWAY_FRAMES = 8
const SOAP = ramp('#9ed0ee', '#e9f7ff')

/** A rubber duck making its getaway in a soap bubble. */
export const renderRunawayDuck = (frame: number): Raster => paintSprite(84, 84, sheet => {
  const phase = (frame / RUNAWAY_FRAMES) * TAU
  const [rx, ry] = [37 + 1.6 * Math.sin(phase), 37 - 1.6 * Math.sin(phase)]
  drawRubberDuck(sheet.at(40, 58 + 1.8 * Math.cos(phase), 1.05))
  const film = ellipse(42, 42, rx, ry)
  // Clear in the middle, and only really there around the edge
  sheet.paint(film, SOAP, vertical(5, 79, 1, 0), { alpha: (x, y) => 0.14 + 0.62 * Math.hypot((x - 42) / rx, (y - 42) / ry) ** 7, outline: { color: rgb('#2f5f86'), weight: 1.1 } })
  for (const [x, y, w, h, turn] of [[22, 21, 9, 3.6, -0.8], [14.5, 33, 2.4, 2.4, 0], [61, 64, 6, 2, -0.8]]) {
    sheet.paint(place(ellipse(0, 0, w, h), x, y, turn), WHITE, flat(0), { alpha: 0.9 })
  }
})

/** The light of a firefly, for the last night. */
export const renderFirefly = (): Raster => paintSprite(16, 16, p => {
  p.paint(circle(8, 8, 8), ramp('#f6f29a'), flat(0), { alpha: (x, y) => 0.75 * Math.max(0, 1 - Math.hypot(x - 8, y - 8) / 8) ** 2 })
  p.paint(circle(8, 8, 1.7), ramp('#fffde0'))
})
