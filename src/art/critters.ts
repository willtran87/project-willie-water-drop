import { circle, ellipse, polygon, union, type Point } from './shapes'
import { flat, mix, paintSprite, ramp, rgb, vertical, type Raster } from './raster'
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

/** A puff of dust, for a landing or a quick start. */
export const renderPuff = (): Raster => paintSprite(30, 24, p => {
  const shape = union(circle(10, 14, 7), circle(17, 9.5, 7), circle(22, 15, 5.6), circle(15, 16, 6))
  p.paint(shape, ramp('#e6d5b0', '#fffaf0'), vertical(3, 21, 1, 0), { outline: { color: mix(INK[0], [120, 90, 60], 0.35), weight: 1.1 } })
  stroke(p, shape => shape, [[13, 10], [15, 7.4], [18, 7.2]], 0.55)
})

/** The light of a firefly, for the last night. */
export const renderFirefly = (): Raster => paintSprite(16, 16, p => {
  p.paint(circle(8, 8, 8), ramp('#f6f29a'), flat(0), { alpha: (x, y) => 0.75 * Math.max(0, 1 - Math.hypot(x - 8, y - 8) / 8) ** 2 })
  p.paint(circle(8, 8, 1.7), ramp('#fffde0'))
})
