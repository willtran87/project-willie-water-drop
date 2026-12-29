import { circle, clamp, ellipse, intersect, length, line, polygon, subtract, union, type Point, type Shape } from './shapes'
import { flat, mix, paintSprite, ramp, rgb, type Painter, type Ramp, type Raster } from './raster'
import { DAY_INKS } from './palette'
import { curl } from './scenery'
import { glove, hose, INK, inked, openMouth, pieEye, place, star, stroke, type Pin } from './toon'

// The sun, and the moon on Day 5, watch every run and have feelings about it.

export type SunMood = 'beaming' | 'shocked' | 'cheering'
export const SUN_FRAMES: Record<SunMood, number> = { beaming: 12, shocked: 4, cheering: 8 }

const TAU = Math.PI * 2
/** The face is drawn this large, then scaled to the size of the day's sun. */
const R = 27
/** How much room there is around the middle for flames and arms, compared with the size of the face. */
const ROOM = 1.95

const RAYS = 12
const FLAME = ramp('#ee8f2e', '#f8b93f')
const NOSE = ramp('#ee8a3c')
const BLUSH = rgb('#ee7258')
const WHITE = ramp('#ffffff')
const CAP = ramp('#3d63a8', '#5b86cc')
const TRIM = ramp('#d8deee', '#ffffff')

/** The light around the sun, which stays where it is while the face moves. */
export function renderSun(day: number): Raster {
  const { sun: { r, color } } = DAY_INKS[day]
  const reach = r * 6
  return paintSprite(reach * 2, reach * 2, p => {
    p.paint(circle(reach, reach, reach), [color], flat(0), {
      alpha: (x, y) => 0.5 * clamp(1 - length(x - reach, y - reach) / reach) ** 2,
      dry: true,
    })
  })
}

/** Tongues of flame that lick around the sun. They depend only on where they are, so the last drawing leads back to the first. */
function flames(p: Painter, phase: number, mood: SunMood, y: number) {
  const isShocked = mood === 'shocked'
  for (let i = 0; i < RAYS; i++) {
    const a = ((i + (isShocked ? 0 : phase / TAU)) / RAYS) * TAU
    const reach = isShocked ? 21 + 2 * Math.cos(6 * a + phase) : 14.5 + 4 * Math.cos(6 * a) + (mood === 'cheering' ? 2.5 : 0)
    const bend = isShocked ? 0 : -0.2 + 0.13 * Math.sin(2 * phase + 5 * a)
    const at = (angle: number, away: number): Point => [Math.cos(angle) * away, y + Math.sin(angle) * away]
    inked(p, hose(at(a, R - 4), at(a + 0.1, R + reach * 0.5), at(a + bend, R + reach), 5.2, 0.7), FLAME, flat(i % 2), 1.3)
  }
}

/** A floppy nightcap. The pompom swings a little behind the moon's breathing. */
function nightcap(p: Painter, pin: Pin, phase: number, mood: SunMood) {
  // It jumps right off when the moon wakes with a start
  const [dx, dy] = mood === 'shocked' ? [2, -4 + 0.8 * Math.sin(phase)] : [0, 0]
  const swing = 2.6 * Math.sin(phase - 0.8)
  const put = (shape: Shape) => pin(place(shape, dx, dy))
  inked(p, put(hose([-2, -26], [8, -47], [27, -30 + swing], 12, 3)), CAP, (x, y) => clamp(0.9 - (x + y + 40) / 50), 1.4)
  inked(p, put(circle(30, -25 + swing * 1.4, 5)), TRIM, flat(0.8), 1.3)
  inked(p, put(hose([-20, -19], [0, -30], [19, -20], 4)), TRIM, flat(1), 1.3)
}

/** Letters that rise from a sleeper. */
function snores(p: Painter, phase: number) {
  for (let i = 0; i < 2; i++) {
    const t = (phase / TAU + i / 2) % 1
    const [x, y, size] = [36 + 8 * t + 2 * Math.sin(t * TAU), 0 - 38 * t, 2 + 2.6 * t]
    const z = union(line(x - size, y - size, x + size, y - size, 0.9), line(x + size, y - size, x - size, y + size, 0.9), line(x - size, y + size, x + size, y + size, 0.9))
    p.paint(z, WHITE, flat(0), { alpha: Math.min(1, 3 * (1 - t), 6 * t) })
  }
}

function arms(p: Painter, phase: number, mood: SunMood, y: number, skin: Ramp) {
  for (const side of [-1, 1]) {
    if (mood === 'shocked') {
      // Both hands to its face
      inked(p, hose([side * 24, y + 14], [side * 42, y + 27], [side * 21, y + 19], 2.5), skin, flat(0.2), 1.2)
      glove(p, side * 21, y + 19, side > 0 ? -2.1 : -1.04, 'open')
    } else {
      const wave = Math.sin(phase * 2 + (side > 0 ? 0 : Math.PI / 2))
      const wrist: Point = [side * (36 + 2 * wave), y - 21 - 4 * wave]
      inked(p, hose([side * 24, y + 6], [side * 44, y + 6], wrist, 2.5), skin, flat(0.2), 1.2)
      glove(p, wrist[0], wrist[1], -Math.PI / 2 + side * (0.35 + 0.35 * wave), 'open')
    }
  }
}

function face(p: Painter, pin: Pin, phase: number, mood: SunMood, isNight: boolean, skin: Ramp) {
  for (const side of [-1, 1]) p.paint(pin(ellipse(side * 16.5, 6, 5, 3.4)), [BLUSH], flat(0), { alpha: isNight ? 0.28 : 0.5 })
  const brows = (up: number, tilt = 0) => {
    for (const side of [-1, 1]) stroke(p, pin, [[side * 4.4, -15 - up + tilt], [side * 8.5, -17.4 - up], [side * 12.4, -15.2 - up - tilt]], 1.05)
  }
  if (mood === 'shocked') {
    for (const side of [-1, 1]) pieEye(p, pin, side * 7.6, -4.5, { rx: 6, ry: 9, pupil: 0.5, lookX: -0.6, lookY: 1, lidColors: skin })
    brows(3.5, -1.8)
    openMouth(p, pin, 0, 9.5, 4.6, 8, 0.01)
    return
  }
  if (mood === 'cheering') {
    // Eyes shut tight with laughing
    for (const side of [-1, 1]) stroke(p, pin, [[side * 3.4, -2], [side * 5.2, -6.6], [side * 7.8, -8.2], [side * 10.4, -6.6], [side * 12.2, -2]], 1.25)
    brows(1.5 + Math.cos(phase * 2))
    openMouth(p, pin, 0, 5, 12, 11 + 1.5 * Math.cos(phase * 2), 2)
    return
  }
  if (isNight) {
    for (const side of [-1, 1]) {
      p.paint(pin(place(curl(0, 0, 5, 1.05), side * 8.4, -4.5, Math.PI)), INK)
      // Lashes
      for (const x of [-3.6, 3.6]) p.paint(pin(line(side * 8.4 + x, -1.4, side * 8.4 + x * 1.5, 0.8, 0.6)), INK)
    }
    // A bubble that grows as it breathes out
    const breath = 0.5 - 0.5 * Math.cos(phase)
    openMouth(p, pin, 0, 9.5, 3 + breath, 2 + 2.4 * breath, 0.01)
    inked(p, pin(ellipse(0, 2.6, 3.4, 2.7)), [skin[0], skin[1]], flat(0.8), 1)
    const bubble = 2 + 5.4 * breath
    p.paint(pin(circle(4 + bubble, 4.4, bubble)), WHITE, flat(0), { alpha: 0.42, outline: { color: INK[0], weight: 0.7 } })
    p.paint(pin(circle(4 + bubble * 0.7, 4.4 - bubble * 0.4, bubble * 0.2)), WHITE)
    return
  }
  // Mostly it follows Willie, but now and then it looks about, or winks
  const turn = phase / TAU
  const [lookX, lookY] = turn < 0.45 ? [-1.8, 1.8] : turn < 0.7 ? [1.8, 0.6] : [0.3, 1.4]
  const lid = turn > 0.8 ? (turn < 0.9 ? 1 : 0.5) : 0
  for (const side of [-1, 1]) pieEye(p, pin, side * 7.4, -4.8, { rx: 5.4, ry: 8.2, lookX, lookY, lid: side > 0 ? lid : 0, lidColors: skin })
  brows(1.2 * Math.cos(2 * phase) + (lid ? -1 : 0))
  openMouth(p, pin, 0, 7.4, 11, 6.4 + 1.6 * Math.cos(2 * phase), 2)
  inked(p, pin(ellipse(0, 4.4, 3.8, 3)), NOSE, flat(0), 1)
  p.paint(pin(ellipse(-1, 3.4, 1.1, 0.7)), WHITE, flat(0), { alpha: 0.8 })
}

/** One drawing of the day's sun, or of the moon at night. */
export function renderSunFace(day: number, mood: SunMood, frame: number): Raster {
  const { sun: { r, color }, sky, stars: isNight } = DAY_INKS[day]
  const phase = (frame / SUN_FRAMES[mood]) * TAU
  const middle = Math.ceil(r * ROOM)
  const skin: Ramp = isNight
    ? [mix(color, sky[1], 0.35), mix(color, [255, 255, 255], 0.1), mix(color, [255, 255, 255], 0.4)]
    : [rgb('#f3a93a'), rgb('#fbcb55'), mix(color, rgb('#ffe08a'), 0.5)]
  const picture = paintSprite(middle * 2, middle * 2, sheet => {
    const p = sheet.at(middle, middle, r / R)
    // Two bounces for each time round, or one slow breath
    const bounce = mood === 'shocked' ? 0.7 * Math.sin(phase) : isNight && mood === 'beaming' ? 0.5 * Math.cos(phase) : Math.cos(2 * phase)
    const x = mood === 'shocked' ? 0.9 * Math.cos(phase) : 0
    const y = 1.6 * bounce
    const tilt = mood === 'shocked' ? 0 : isNight ? 0.12 + 0.05 * Math.sin(phase) : 0.07 * Math.sin(phase)
    const pin: Pin = shape => place(shape, x, y, tilt)
    const [rx, ry] = [R * (1 + 0.045 * bounce), R * (1 - 0.05 * bounce)]

    if (!isNight) flames(p, phase, mood, y)
    const head = pin(ellipse(0, 0, rx, ry))
    inked(p, head, skin, (px, py) => {
      const [dx, dy] = [(px - x) / rx, (py - y) / ry]
      const shadow = clamp((length(dx + 0.26, dy + 0.3) - 1.06) * R)
      return (0.72 - dx * 0.2 - dy * 0.25) * (1 - 0.55 * shadow)
    }, 1.7)
    if (isNight) {
      for (const [cx, cy, size] of [[-17, 14, 3], [13, 17, 3.6], [-9, 20, 1.8]]) {
        p.paint(pin(ellipse(cx, cy, size, size * 0.8)), [skin[0]], flat(0), { alpha: 0.6, clip: head })
      }
    }
    p.paint(intersect(subtract(pin(ellipse(0, 0, rx * 0.86, ry * 0.86)), pin(ellipse(3.4, 3.8, rx * 0.86, ry * 0.86))), pin(polygon([[-40, -40], [4, -40], [-40, 6]]))), WHITE, flat(0), { alpha: 0.6 })
    face(p, pin, phase, mood, isNight, skin)
    if (isNight) nightcap(p, pin, phase, mood)
    if (mood !== 'beaming') arms(p, phase, mood, y, skin)
    else if (isNight) snores(p, phase)
    if (mood === 'cheering') {
      for (const [i, [sx, sy]] of [[-45, 6], [45, 2], [-30, -43], [31, -44]].entries()) {
        const size = 2.6 + 1.6 * Math.sin(phase * 2 + i * 1.7)
        if (size > 1.5) inked(p, star(sx, sy, size, 4, 0.4), WHITE, flat(0), 0.8)
      }
    }
  })
  return hazed(picture, sky[1], 0.1)
}

/** What something a long way off looks like through the air: a little nearer the colour of the sky. */
export function hazed(picture: Raster, air: readonly [number, number, number], amount: number): Raster {
  const { data } = picture
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue
    for (let c = 0; c < 3; c++) data[i + c] += (air[c] - data[i + c]) * amount
  }
  return picture
}

// The space around a face that stands on something else
const TOWER_FACE = { width: 140, height: 72 }
export const TOWER_FACE_FRAMES = 12
/** How far down a water tower's picture the middle of its face is. */
export const TOWER_FACE_AT: Record<string, number> = { 'water-tower-1': 98, 'water-tower-2': 72 }

/** The face of a water tower, around the drop painted on its tank. */
export function renderTowerFace(day: number, frame: number): Raster {
  const { tower, sky, stars: isNight } = DAY_INKS[day]
  const phase = (frame / TOWER_FACE_FRAMES) * TAU
  const { width, height } = TOWER_FACE
  return hazed(paintSprite(width, height, sheet => {
    const p = sheet.at(width / 2, height / 2)
    const pin: Pin = shape => shape
    const turn = phase / TAU
    const lid = isNight ? 0.5 : turn > 0.6 && turn < 0.8 ? 1 : 0
    const look = turn < 0.5 ? -1.6 : 1.4
    for (const side of [-1, 1]) {
      p.paint(ellipse(side * 45, 11, 8, 5), [BLUSH], flat(0), { alpha: 0.3 })
      pieEye(p, pin, side * 27, -7, { rx: 7.4, ry: 11, lookX: look, lookY: 2.4, pupil: 1.35, lid, lidColors: [tower[0], tower[1]] })
      stroke(p, pin, [[side * 20, -23 - Math.cos(phase)], [side * 27, -26 - Math.cos(phase)], [side * 34, -23.4 - Math.cos(phase)]], 1.3)
    }
    openMouth(p, pin, 0, 13, 15, 5.4 + 1.4 * Math.cos(phase * 2), 3)
  }), sky[1], 0.22)
}
