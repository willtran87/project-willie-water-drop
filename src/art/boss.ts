import { ellipse, polygon, type Point } from './shapes'
import { flat, paintSprite, ramp, vertical, type Painter, type Ramp, type Raster } from './raster'
import { inked, openMouth, pieEye, stroke, type Pin } from './toon'

// What more than one of the bosses needs: their moods, a face to show them with, and the arrow that says where to
// land.

export type Mood = 'cheeky' | 'giggling' | 'tired' | 'squeezed' | 'fixed'
export const MOODS: readonly Mood[] = ['cheeky', 'giggling', 'tired', 'squeezed', 'fixed']
export const BOSS_FRAMES = 6

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const BLUSH = ramp('#e8674f')

export const asIs: Pin = shape => shape

/** How far a frame is through its loop, as an angle. */
export const phaseOf = (frame: number, frames = BOSS_FRAMES) => (frame / frames) * TAU

/** What a ramp looks like through something of this colour. */
export const through = (colors: Ramp, [r, g, b]: readonly number[]): Ramp =>
  colors.map(color => [(color[0] * r) / 255, (color[1] * g) / 255, (color[2] * b) / 255] as const)

interface Face {
  eyes: Point
  /** Leave it out for a mouth that is drawn some other way. */
  mouth?: Point
  size?: number
  /** From the middle to each of the eyes. */
  apart?: number
  /** From the middle to each of the cheeks, which are level with the mouth. */
  cheeks?: number
  lids: Ramp
}

/** A face for every mood. They look to the left, where Willie is. */
export function paintFace(p: Painter, mood: Mood, phase: number, { eyes: [x, y], mouth, size = 1, apart = 16, cheeks = 34, lids }: Face) {
  const swing = Math.sin(phase)
  for (const side of [-1, 1]) {
    const ex = x + side * apart * size
    if (mood === 'giggling' || mood === 'fixed') {
      const up = (mood === 'giggling' ? 10 + 1.5 * swing : 7) * size
      const [wide, low] = [11 * size, y + 5 * size]
      stroke(p, asIs, [[ex - wide, low], [ex - wide * 0.55, low - up * 0.8], [ex, low - up], [ex + wide * 0.55, low - up * 0.8], [ex + wide, low]], 2 * size)
      continue
    }
    const { rx, ry, pupil, lookX, lookY, lid } = {
      cheeky: { rx: 13, ry: 18.5, pupil: 2, lookX: -5, lookY: 3.5 + swing, lid: 0.24 },
      tired: { rx: 13, ry: 18, pupil: 1.9, lookX: -1 + 2 * swing, lookY: -5, lid: 0.12 },
      squeezed: { rx: 15, ry: 21, pupil: 1.05, lookX: 0, lookY: 1.5 * swing, lid: 0 },
    }[mood]
    pieEye(p, asIs, ex, y, { rx: rx * size, ry: ry * size, pupil: pupil * size, lookX: lookX * size, lookY: lookY * size, lid, lidColors: lids })
  }
  const [inner, outer] = { cheeky: [-17, -27], giggling: [-15, -22], tired: [-27, -19], squeezed: [-31, -25], fixed: [-16, -13] }[mood]
  for (const side of [-1, 1]) {
    const at = (across: number, up: number): Point => [x + side * across * size, y + (up - swing) * size]
    stroke(p, asIs, [at(apart * 0.32, inner), at(apart, (inner + outer) / 2 - 1.5), at(apart * 1.75, outer)], 2.5 * size)
  }

  if (!mouth) return
  const [mx, my] = mouth
  for (const side of [-1, 1]) p.paint(ellipse(mx + side * cheeks * size, my - 8 * size, 8 * size, 5.4 * size), BLUSH, flat(0), { alpha: mood === 'fixed' ? 0.75 : 0.45 })
  if (mood === 'cheeky') openMouth(p, asIs, mx, my, 23 * size, (13 + 2 * swing) * size, 6 * size)
  else if (mood === 'giggling') openMouth(p, asIs, mx, my - 5 * size, 26 * size, (30 + 5 * swing) * size, 4 * size)
  else if (mood === 'tired') openMouth(p, asIs, mx, my + 4 * size, 12 * size, (16 + 4 * swing) * size, -3 * size)
  else if (mood === 'squeezed') stroke(p, asIs, Array.from({ length: 9 }, (_, i): Point => [mx + (i * 6 - 24) * size, my + (6 + (i % 2 ? 4 : -4) * (0.8 + 0.2 * swing)) * size]), 2.2 * size)
  else {
    stroke(p, asIs, ([[-24, -2], [-16, 7], [0, 12], [16, 7], [24, -2]] as const).map(([dx, dy]): Point => [mx + dx * size, my + dy * size]), 2.4 * size)
    for (const side of [-1, 1]) stroke(p, asIs, [[mx + side * 21 * size, my - 5 * size], [mx + side * 28 * size, my - size]], 1.8 * size)
  }
}

/** Sparkles that come and go, for whoever has just been put right. */
export function twinkle(p: Painter, phase: number, places: readonly (readonly [x: number, y: number, size: number])[]) {
  for (const [i, [x, y, r]] of places.entries()) {
    const size = r * (0.55 + 0.45 * Math.sin(phase + i * 2.1))
    const points = Array.from({ length: 8 }, (_, n): Point => {
      const [angle, reach] = [(n * Math.PI) / 4 - Math.PI / 2, n % 2 ? size * 0.3 : size]
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
    })
    inked(p, polygon(points, 0.4), WHITE, flat(0), 1)
  }
}

export const CUE = { width: 60, height: 64 }

/** Land here. */
export const renderCue = (): Raster => paintSprite(CUE.width, CUE.height, p => {
  inked(p, polygon([[20, 6], [40, 6], [40, 30], [54, 30], [30, 57], [6, 30], [20, 30]], 2.4), ramp('#e59a1d', '#ffd23f', '#fff1a8'), vertical(6, 57, 1, 0.3), 2.4)
})
