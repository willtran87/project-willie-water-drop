import { GATE, HOUSING, MAIN, TAP, TAP_PIPE } from '../art/film'
import { mapRoute, mapStops } from '../art/maps'
import { DAY_INKS } from '../art/palette'
import { PLACES } from '../art/places'
import type { RGB } from '../art/raster'
import type { Point } from '../art/shapes'
import { TOWER_FACE_AT } from '../art/sun'
import { RAIN_SLANT } from '../art/weather'
import { WILLIE_FRAMES } from '../art/willie'
import { FOREGROUND, LANDSCAPE, townLine } from '../game/layout'
import { after, between, chance, clamp, ease, type Stage } from './stage'

// The places in the films, and those who play in them. Each of these draws one of them, as it is at a moment.

const TAU = Math.PI * 2
const INK = '#151a2e'
const css = ([r, g, b]: RGB) => `rgb(${r} ${g} ${b})`
const wrap = (v: number, span: number) => ((v % span) + span) % span

/** The last tap, with its mouth at a place. Its pipe goes on for as far as the camera can see. */
export function tap(stage: Stage, x: number, y: number, scale: number) {
  const end = x - TAP.mouth[0] * scale
  stage.put('tap', end + (TAP.width / 2) * scale, y + (TAP.height - TAP.mouth[1]) * scale, { scale })
  for (let joint = end; joint > stage.left; joint -= TAP_PIPE.joint * scale) {
    stage.put('tap-pipe', joint + (TAP_PIPE.width / 2 - TAP_PIPE.joint) * scale, y - TAP_PIPE.above * scale, { scale })
  }
}

/* ---- Above ground ---- */

interface Sun { x: number; y: number; scale?: number; mood?: 'face' | 'shocked' | 'cheering' }

interface Town {
  day: number
  /** How far the path has gone by. */
  scroll?: number
  /** Where the camera is, so that whatever is further away moves less. */
  x?: number
  sun?: Sun
  landmark?: number
  tower?: number
  /** Trees on the lawn, as how often one comes by. */
  trees?: number
  clouds?: boolean
  /** Everything left of this is dark. */
  darkUntil?: number
  /** Stands on the far side of the path. */
  roadside?: (place: (x: number, pace?: number) => number) => void
}

/** The sky, which is at its lightest right over the horizon. */
export function sky(stage: Stage, t: number, day: number, horizon = -70) {
  const { brush, left, right, top, bottom } = stage
  const { sky, stars } = DAY_INKS[day]
  const light = brush.createLinearGradient(0, horizon, 0, horizon - 310)
  light.addColorStop(0, css(sky[2]))
  light.addColorStop(0.42, css(sky[1]))
  light.addColorStop(1, css(sky[0]))
  brush.fillStyle = light
  brush.fillRect(left, top, right - left, bottom - top)
  if (stars) {
    brush.fillStyle = '#fbf0d2'
    for (let i = 0; i < 90; i++) {
      const [x, y] = [(chance(i, 40) - 0.5) * 2400, horizon - 80 - chance(i, 41) * 900]
      if (x < left || x > right || y < top) continue
      brush.globalAlpha = (0.35 + 0.65 * chance(i, 42)) * (0.75 + 0.25 * Math.sin(t * (1 + 2 * chance(i, 43)) + i))
      brush.beginPath()
      brush.arc(x, y, 0.8 + 1.3 * chance(i, 44) ** 3, 0, TAU)
      brush.fill()
    }
    brush.globalAlpha = 1
  }
  stage.cover('paper', { bottom: Math.min(bottom, horizon + 70) })
}

export function sun(stage: Stage, t: number, day: number, { x, y, scale = 1, mood = 'face' }: Sun) {
  const { r, color } = DAY_INKS[day].sun
  const hex = `#${color.map(value => value.toString(16).padStart(2, '0')).join('')}`
  stage.glow(x, y, r * 7 * scale, hex, 0.5)
  const name = `sun-${mood}-${day}`
  stage.put(name, x, y, { middle: true, scale, frame: stage.frame(name, t) })
}

/** A part of Bloomington, with everything up to the path. */
export function town(stage: Stage, t: number, { day, scroll = 0, x = 0, sun: star, landmark, tower, trees, clouds = false, darkUntil = -Infinity, roadside }: Town) {
  const { river, distantLandmark, trees: [first, second] } = PLACES[day]
  const place = (at: number, pace = 1) => at - scroll * pace + x * (1 - pace)
  const layer = (name: string, above: number, pace: number) => {
    const full = `${name}-${day}`
    stage.tile(full, -above - (stage.wardrobe.get(full)?.height ?? 0), place(0, pace))
  }
  const lights = distantLandmark ? 0.02 : 0.05

  sky(stage, t, day)
  if (star) sun(stage, t, day, { ...star, x: star.x + x })
  if (clouds) {
    for (const [name, at, above] of [['cloud-b', -330, 300], ['cloud-a', 40, 262], ['cloud-c', 400, 330]] as const) {
      stage.put(`${name}-${day}`, place(at + t * 4, 0.02), -above, { scale: 1.25 })
    }
  }
  layer('hills', LANDSCAPE.hills, 0.01)
  if (tower !== undefined) {
    const name = day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'
    const at = place(tower, 0.03)
    stage.put(`${name}-${day}`, at, 90)
    stage.put(`tower-face-${day}`, at, 90 - 400 + (TOWER_FACE_AT[name] ?? 60), { middle: true, frame: stage.frame(`tower-face-${day}`, t) })
  }
  const standing = () => { if (landmark !== undefined) stage.put(`landmark-${day}`, place(landmark, lights), -LANDSCAPE.landmark) }
  if (distantLandmark) standing()
  layer('town', townLine(day), 0.05)
  if (river) layer('river', LANDSCAPE.river, 0.1)
  if (!distantLandmark) standing()
  if (darkUntil > stage.left) blackout(stage, day, darkUntil)
  layer('road', LANDSCAPE.road, 0.2)
  layer('lawn', LANDSCAPE.lawn, 0.45)
  if (trees) {
    const span = trees * 2
    for (let i = Math.floor((stage.left - 150 - place(0, 0.45)) / span); place(i * span, 0.45) < stage.right + 150; i++) {
      stage.put(`tree-${first}-${day}`, place(i * span, 0.45), -18)
      stage.put(`tree-${second}-${day}`, place(i * span + trees, 0.45), -16, { scale: 1.08 })
    }
  }
  roadside?.(place)
  if (stage.bottom > FOREGROUND - 10) stage.tile(`earth-${day}`, FOREGROUND - 8, place(0))
  layer('ground', -FOREGROUND, 1)
}

/** The lights of the town go out as far as a place. The windows are part of the picture, so night is painted over them. */
function blackout({ brush, left, right, wardrobe }: Stage, day: number, until: number) {
  const height = wardrobe.get(`town-${day}`)?.height ?? 64
  // All of them can be out, but a gradient has to end somewhere
  until = Math.min(until, right + 60)
  const dark = brush.createLinearGradient(until - 50, 0, until + 50, 0)
  const color = css(DAY_INKS[day].town)
  dark.addColorStop(0, color)
  dark.addColorStop(1, color.replace(')', ' / 0)'))
  brush.save()
  brush.fillStyle = dark
  brush.globalAlpha = 0.9
  brush.fillRect(left, -townLine(day) - height * 0.52, Math.min(right, until + 50) - left, height * 0.52)
  brush.restore()
}

/** A street lamp, lit or not. It stands on the far side of the path. */
export function lamp(stage: Stage, x: number, light: number) {
  stage.put('street-lamp-out', x, -16)
  stage.put('street-lamp', x, -16, { alpha: light })
  stage.glow(x, -186, 120, '#f8cf83', 0.35 * light)
}

/** Grass right in front of the camera. */
export const fringe = (stage: Stage, day: number, scroll: number) => stage.tile(`fringe-${day}`, FOREGROUND - 46 + 2, -scroll * 1.7)

/** Falls the way it does in the game, in two layers. */
export function rain(stage: Stage, t: number, alpha: number) {
  for (const [scale, speed, share] of [[1, 900, 0.8], [1.9, 1500, 1]] as const) {
    stage.cover('rain', { x: -t * speed * RAIN_SLANT, y: t * speed, scale, alpha: alpha * share })
  }
}

/** How bright the storm is: every bolt flickers twice, and then dies away. */
export const lightning = (t: number, bolts: readonly number[]) =>
  bolts.reduce((most, at) => Math.max(most, 0.9 * after(t, at, 0.14), 0.7 * after(t, at + 0.18, 0.7)), 0)

/** The bolt itself, from the top of the picture down to a place. */
export function bolt(stage: Stage, x: number, y: number, age: number, seed: number) {
  if (age < 0 || age > 0.42) return
  const { brush, top } = stage
  const steps = 9
  const fork = (from: number, spread: number, about: number) => {
    brush.beginPath()
    for (let i = from; i <= steps; i++) {
      const k = i / steps
      const across = x + (chance(i, about) - 0.5) * 120 * (1 - k * 0.5) + (i - from) * spread
      if (i === from) brush.moveTo(across, top + (y - top) * k)
      else brush.lineTo(across, top + (y - top) * k)
    }
    brush.stroke()
  }
  brush.save()
  brush.globalAlpha = age < 0.07 || age > 0.17 ? 1 - age / 0.42 : 0.15
  brush.lineJoin = 'round'
  for (const [color, width] of [['#7db0f255', 26], ['#cfe4fb', 9], ['#ffffff', 4]] as const) {
    brush.strokeStyle = color
    brush.lineWidth = width
    fork(0, 0, seed)
    brush.lineWidth = width * 0.5
    fork(4, 26, seed)
  }
  brush.restore()
}

/** Streaks of air going by. */
export function rush(stage: Stage, t: number, alpha: number, speed = 2600) {
  const { brush, left, right, top, bottom } = stage
  const span = right - left + 500
  brush.save()
  brush.strokeStyle = '#ffffff'
  brush.lineCap = 'round'
  for (let i = 0; i < 22; i++) {
    const long = 90 + 210 * chance(i, 50)
    const x = right + 250 - wrap(chance(i, 51) * span + t * speed * (0.7 + 0.6 * chance(i, 52)), span)
    const y = top + (bottom - top) * chance(i, 53)
    brush.globalAlpha = alpha * (0.15 + 0.35 * chance(i, 54))
    brush.lineWidth = 0.8 + 1.8 * chance(i, 55)
    brush.beginPath()
    brush.moveTo(x, y)
    brush.lineTo(x + long, y)
    brush.stroke()
  }
  brush.restore()
}

/** Lights that come and go over the grass. */
export function fireflies(stage: Stage, t: number) {
  for (let i = 0; i < 12; i++) {
    const light = Math.max(0, Math.sin(t * (0.9 + chance(i, 20)) + i * 2.1)) ** 2
    stage.put('firefly', (chance(i, 21) - 0.5) * 950 + 26 * Math.sin(t * 0.7 + i), -14 - 70 * chance(i, 22) + 12 * Math.sin(t * 1.1 + i * 3), { middle: true, alpha: light, scale: 1.3 })
  }
}

/** Beams of light that turn around a place. */
export function rays({ brush, isSteady }: Stage, x: number, y: number, t: number, color: string, alpha: number) {
  if (alpha <= 0) return
  brush.save()
  brush.translate(x, y)
  brush.rotate(isSteady ? 0 : t * 0.09)
  brush.fillStyle = color
  brush.globalAlpha = alpha
  for (let i = 0; i < 20; i++) {
    brush.beginPath()
    brush.moveTo(0, 0)
    brush.arc(0, 0, 1200, (i / 20) * TAU, ((i + 0.5) / 20) * TAU)
    brush.fill()
  }
  brush.restore()
}

/* ---- The map ---- */

const MIDDLE_OF_MAP: Point = [500, 300]
export const ROUTE = mapRoute(0, 'wide').map(leg => leg.map(([x, y]): Point => [x - MIDDLE_OF_MAP[0], y - MIDDLE_OF_MAP[1]]))
export const STOPS = mapStops(0, 'wide').map(([x, y]): Point => [x - MIDDLE_OF_MAP[0], y - MIDDLE_OF_MAP[1]])
/** What a wheel looks like once its valve is shut. */
export const SHUT = '#232b45'

/** Draws along a line, as far as a part of its length. */
function trace(brush: CanvasRenderingContext2D, points: readonly Point[], part = 1) {
  const lengths = points.map((point, i) => i ? Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]) : 0)
  let left = part * lengths.reduce((sum, length) => sum + length, 0)
  brush.beginPath()
  brush.moveTo(...(points[0] as [number, number]))
  for (let i = 1; i < points.length && left > 0; i++) {
    const k = Math.min(1, left / lengths[i])
    brush.lineTo(between(points[i - 1][0], points[i][0], k), between(points[i - 1][1], points[i][1], k))
    left -= lengths[i]
  }
  brush.stroke()
}

interface Valve {
  isShut: boolean
  /** Seconds since it was opened or shut, or until it will be if there are fewer than none. */
  age: number
  turn: number
}

/** The map from the menus, with the water main on it. `full` is how much of each stretch has water in it. */
export function townMap(stage: Stage, t: number, full: readonly number[], valves: readonly Valve[]) {
  const { brush } = stage
  stage.wash('#24140f')
  stage.cover('paper', { scale: 1.5 })
  stage.put('town-wide', 0, 0, { middle: true })
  brush.save()
  brush.lineJoin = 'round'
  const pen = (color: string, width: number) => { brush.strokeStyle = color; brush.lineWidth = width }
  pen(INK, 18)
  for (const leg of ROUTE) trace(brush, leg)
  pen('#8b8676', 12)
  for (const leg of ROUTE) trace(brush, leg)
  pen('#3f80e0', 12.4)
  ROUTE.forEach((leg, i) => { if (full[i] > 0.01) trace(brush, leg, full[i]) })
  pen('#d8ebff', 2.6)
  brush.lineCap = 'round'
  brush.setLineDash([9, 25])
  brush.lineDashOffset = -t * 90
  ROUTE.forEach((leg, i) => { if (full[i] > 0.01) trace(brush, leg, full[i]) })
  brush.restore()

  STOPS.forEach(([x, y], i) => {
    const { isShut, age, turn } = valves[i]
    const size = 1 + 0.5 * after(age, 0, 0.3)
    stage.ripples(x, y, age, { reach: 120, count: 2, flat: 0.8, color: '#fff3d2' })
    brush.save()
    brush.translate(x, y)
    brush.scale(size, size)
    for (const [r, color] of [[38, INK], [34, isShut ? '#a39a84' : '#e6dcc0'], [28, INK], [26, isShut ? '#4a565c' : '#2b66bd']] as const) {
      brush.fillStyle = color
      brush.beginPath()
      brush.arc(0, 0, r, 0, TAU)
      brush.fill()
    }
    brush.restore()
    stage.put('wheel', x, y, { middle: true, scale: 0.27 * size, turn, ...(isShut && { shade: SHUT, shadeAlpha: 0.55 }) })
    stage.splash(x, y, age, { count: 22, reach: 260, height: 260, size: 3.4, seed: i + 9, floor: false })
  })
}

/* ---- Under ground ---- */

/** A drop falling into the dark, which lands at a moment. */
export function dripInTheDark(stage: Stage, t: number, lands: number) {
  const { brush } = stage
  const fall = t - (lands - 0.62)
  const floor = 70
  if (fall > 0 && t < lands) {
    const y = between(-260, floor, (fall / 0.62) ** 2)
    stage.glow(0, y, 60, '#4b86e1', 0.5)
    stage.put('logo', 0, y, { middle: true, scale: 0.5, scaleY: 1.15 })
  }
  const age = t - lands
  if (age < 0) return
  const sheen = clamp(1 - age / 2.3)
  stage.glow(0, floor, 260, '#2b66bd', 0.4 * sheen)
  brush.save()
  brush.globalAlpha = sheen
  stage.ripples(0, floor, age, { reach: 270, count: 5, flat: 0.13 })
  brush.restore()
  stage.splash(0, floor, age, { count: 9, reach: 60, height: 230, size: 3 })
}


interface Stretch {
  /** Where this water is, if it doesn't go all the way across. */
  from?: number
  to?: number
  /** How full the main is here, from 0 to 1. */
  level: number
  /** How far the water has run. */
  flow: number
  /** Whether it is rushing in, with a wave at its right-hand end. */
  surge?: boolean
}

/** The water main, with whatever water is in it. `y` is its middle. */
export function main(stage: Stage, t: number, y: number, scale: number, by: number, stretches: readonly Stretch[], inside?: () => void) {
  const { brush, left, right } = stage
  const inner = MAIN.inner * scale
  const wall = brush.createLinearGradient(0, y - inner, 0, y + inner)
  wall.addColorStop(0, '#0b1024')
  wall.addColorStop(0.5, '#1d2747')
  wall.addColorStop(1, '#0d1229')
  brush.fillStyle = wall
  brush.fillRect(left, y - inner, right - left, inner * 2)
  // Seams on the wall at the back
  brush.fillStyle = '#0a0e20'
  const seam = 128 * scale
  for (let x = by - Math.floor((by - left) / seam) * seam; x < right; x += seam) brush.fillRect(x, y - inner, 2 * scale, inner * 2)

  brush.save()
  brush.beginPath()
  brush.rect(left, y - inner, right - left, inner * 2)
  brush.clip()
  for (const stretch of stretches) water(stage, t, y, inner, scale, stretch)
  inside?.()
  brush.restore()
  stage.tile('main', y - MAIN.middle * scale, by, { scale })
}

function water({ brush, left, right }: Stage, t: number, y: number, inner: number, scale: number, { from = -Infinity, to = Infinity, level, flow, surge = false }: Stretch) {
  const [start, end] = [Math.max(from, left), Math.min(to, right)]
  if (level <= 0.01 || end <= start) return
  const bottom = y + inner
  const surface = bottom - inner * 2 * Math.min(level, 1.04)
  const isFull = level >= 0.99
  const wave = (x: number) => isFull ? 0 : (Math.sin(x / (34 * scale) - t * 7) * 3 + Math.sin(x / (15 * scale) + t * 11) * 1.4) * scale

  brush.save()
  brush.beginPath()
  brush.moveTo(start, bottom)
  brush.lineTo(start, surface + wave(start))
  const step = 9 * scale
  const last = surge ? end - inner * 0.9 : end
  for (let x = start; x < last; x += step) brush.lineTo(x, surface + wave(x))
  if (surge) {
    // The head of the wave rolls over
    const roll = Math.sin(t * 21) * 5 * scale
    brush.lineTo(last, surface)
    brush.bezierCurveTo(end - inner * 0.2, surface, end + roll, y - inner * 0.7, end + roll, y - inner * 0.1)
    brush.bezierCurveTo(end + roll - inner * 0.1, y + inner * 0.5, end + inner * 0.25, y + inner * 0.75, end + inner * 0.4, bottom)
  } else {
    brush.lineTo(end, surface + wave(end))
    brush.lineTo(end, bottom)
  }
  brush.closePath()
  const depth = brush.createLinearGradient(0, surface, 0, bottom)
  depth.addColorStop(0, '#7db0f2')
  depth.addColorStop(0.3, '#4b86e1')
  depth.addColorStop(1, '#2a5fbd')
  brush.fillStyle = depth
  brush.fill()
  brush.lineWidth = 2.4 * scale
  brush.strokeStyle = INK
  if (!isFull || surge) brush.stroke()
  brush.clip()

  // Streaks and bubbles that show how fast it runs
  const span = right - left + 300 * scale
  brush.lineCap = 'round'
  for (let i = 0; i < 34; i++) {
    const pace = 0.75 + 0.5 * chance(i, 61)
    const x = left - 150 * scale + wrap(chance(i, 60) * span + flow * pace - left, span)
    const at = surface + (bottom - surface) * (0.06 + 0.9 * chance(i, 62))
    if (i % 3) {
      brush.globalAlpha = 0.16 + 0.3 * chance(i, 63)
      brush.strokeStyle = '#e4f1ff'
      brush.lineWidth = (1 + 1.6 * chance(i, 64)) * scale
      brush.beginPath()
      brush.moveTo(x, at)
      brush.lineTo(x + (28 + 70 * chance(i, 65)) * scale, at)
      brush.stroke()
    } else {
      brush.globalAlpha = 0.6
      brush.strokeStyle = '#ffffff'
      brush.lineWidth = 1.2 * scale
      brush.beginPath()
      brush.arc(x, at + Math.sin(t * 3 + i) * 4 * scale, (1.8 + 4 * chance(i, 66)) * scale, 0, TAU)
      brush.stroke()
    }
  }
  brush.restore()

  if (surge) {
    brush.save()
    brush.fillStyle = '#ffffff'
    for (let i = 0; i < 34; i++) {
      const spin = t * (9 + 8 * chance(i, 67)) + i
      const [fx, fy] = [end - inner * 0.35 * chance(i, 68) + Math.cos(spin) * 9 * scale, y - inner * 0.75 + inner * 1.6 * chance(i, 69) + Math.sin(spin) * 7 * scale]
      brush.globalAlpha = 0.55 + 0.45 * chance(i, 70)
      brush.beginPath()
      brush.arc(fx, fy, (2 + 6 * chance(i, 71)) * scale, 0, TAU)
      brush.fill()
    }
    brush.restore()
  }
}

/** Everybody who lives in the main, on their way with the water. */
export function swimmers(stage: Stage, t: number, y: number, scale: number, { count, flow, name = 'drip', from = stage.left - 60, to = stage.right + 60, size = 0.62, crowd = 0.62 }: { count: number; flow: number; name?: string; from?: number; to?: number; size?: number; crowd?: number }) {
  const span = to - from
  for (let i = 0; i < count; i++) {
    const x = from + wrap((i / count) * span + (chance(i, 80) - 0.5) * 40 * scale + flow * (0.94 + 0.12 * chance(i, 81)) - from, span)
    const across = y + (chance(i, 82) - 0.5) * 2 * MAIN.inner * crowd * scale + Math.sin(t * 2.6 + i * 1.7) * 4 * scale
    stage.put(name, x, across, { middle: true, scale: scale * size * (0.8 + 0.4 * chance(i, 83)), frame: stage.frame(name, t, i), turn: -0.22 + 0.14 * Math.sin(t * 3 + i) })
  }
}

/** The gate of a valve, which hangs in its housing until it is shut. Draw it with what is inside the main. */
export function gate(stage: Stage, x: number, y: number, scale: number, shut: number) {
  const foot = y + (MAIN.inner + 5) * scale - (1 - shut) * (GATE.height - 14) * scale
  stage.put('gate', x, foot, { scale })
}

/** What stands over the main, with the wheel in front of it. */
export function housing(stage: Stage, x: number, y: number, scale: number, turn: number) {
  const foot = y - (MAIN.inner - 2) * scale
  stage.put('housing', x, foot, { scale })
  stage.put('wheel', x, foot - (HOUSING.height * 0.56) * scale, { scale: scale * 0.62, middle: true, turn })
}

/* ---- Everybody ---- */

const FOE_EYES: Record<string, { up: number; size: number }> = {
  'obsticle-4': { up: 57, size: 0.98 },
  'water-meter': { up: 51.4, size: 1.05 },
  'root-ball': { up: 46.4, size: 1.05 },
}

/** Only the eyes of somebody in the dark. */
export function eyes({ brush }: Stage, name: string, x: number, y: number, scale: number, open: number, lookX = 0, alpha = 1) {
  const face = FOE_EYES[name]
  if (!face || open <= 0 || alpha <= 0) return
  const size = face.size * scale
  const cy = y - face.up * scale
  brush.save()
  brush.globalAlpha *= clamp(alpha)
  const halo = brush.createRadialGradient(x, cy, 0, x, cy, 26 * size)
  halo.addColorStop(0, `rgb(255 214 130 / ${0.3 * open})`)
  halo.addColorStop(1, 'rgb(255 214 130 / 0)')
  brush.fillStyle = halo
  brush.fillRect(x - 26 * size, cy - 26 * size, 52 * size, 52 * size)
  for (const side of [-1, 1]) {
    const cx = x + side * 5.3 * size
    brush.save()
    // Everything above the brow stays dark
    brush.beginPath()
    brush.moveTo(x + side * 0.4 * size, cy - 2.7 * size)
    brush.lineTo(x + side * 11 * size, cy - 6.6 * size)
    brush.lineTo(x + side * 11 * size, cy + 8 * size)
    brush.lineTo(x + side * 0.4 * size, cy + 8 * size)
    brush.clip()
    brush.fillStyle = '#fff3cf'
    brush.beginPath()
    brush.ellipse(cx, cy, 4.5 * size, 5.9 * size * open, 0, 0, TAU)
    brush.fill()
    brush.fillStyle = '#0b0d18'
    brush.beginPath()
    brush.ellipse(cx + lookX * 1.8 * size, cy + 1.2 * size, 2 * size, 3.4 * size * open, 0, 0, TAU)
    brush.fill()
    brush.restore()
  }
  brush.restore()
}

/** The colour of anybody who can't be seen yet. */
export const IN_THE_DARK = '#090d1d'

/** Somebody who has been waiting for Willie. `light` is how much of them can be seen. */
export function foe(stage: Stage, name: string, x: number, y: number, scale: number, light: number, frame = 0, lookX = 0, open = 1) {
  const dark = clamp(1 - light)
  stage.put(name, x, y, { scale, frame, shade: IN_THE_DARK, shadeAlpha: dark })
  if (dark > 0.35) eyes(stage, name, x, y, scale, open, lookX, clamp((dark - 0.35) * 3))
}

export interface Hop { from: number; to: number; height: number; spins?: boolean }

const LANDING = WILLIE_FRAMES.land / 24

/** What Willie looks like at a moment of a run, and how high he is. */
export function running(t: number, hops: readonly Hop[]): { pose: string; frame: number; up: number } {
  for (const { from, to, height, spins } of hops) {
    if (t >= from && t < to) {
      const k = (t - from) / (to - from)
      const up = 4 * height * k * (1 - k)
      if (spins && k > 0.28 && k < 0.8) return { pose: 'willie-spin', frame: Math.floor(t * 26) % WILLIE_FRAMES.spin, up }
      return k < 0.5
        ? { pose: 'willie-jump', frame: Math.min(4, Math.floor(k * 10)), up }
        : { pose: 'willie-fall', frame: Math.min(4, Math.floor((k - 0.5) * 10)), up }
    }
    if (t >= to && t < to + LANDING) return { pose: 'willie-land', frame: Math.min(3, Math.floor((t - to) * 24)), up: 0 }
  }
  return { pose: 'willie', frame: wrap(Math.floor(t * 24), WILLIE_FRAMES.run), up: 0 }
}

interface Look { frame?: number; scale?: number; turn?: number; alpha?: number; shade?: string; shadeAlpha?: number; shadow?: number }

/** Willie, with the middle of his body over a place on the path. */
export function willie(stage: Stage, pose: string, x: number, up: number, { frame = 0, scale = 1, turn = 0, alpha = 1, shade, shadeAlpha, shadow = 0.8 }: Look = {}) {
  if (shadow > 0) stage.put('shadow', x, 7 * scale, { scale: scale * 0.72 * (1 - clamp(up / 420) * 0.6), alpha: shadow * (1 - clamp(up / 300)) })
  stage.put(pose, x - 4 * scale, 3 * scale - up, { scale, frame, turn, alpha, shade, shadeAlpha })
}

/** The wheel that Willie lands on, lying flat on top of its rod. */
export function floorValve(stage: Stage, x: number, turn: number, pressed: number) {
  const { brush } = stage
  if (x < stage.left - 80 || x > stage.right + 80) return
  const up = 22 - 9 * pressed
  brush.save()
  brush.fillStyle = '#47557a'
  brush.strokeStyle = INK
  brush.lineWidth = 2.4
  brush.beginPath()
  brush.rect(x - 6, -up, 12, up + 80)
  brush.fill()
  brush.stroke()
  brush.translate(x, -up)
  brush.scale(0.46, 0.15)
  stage.put('wheel', 0, 0, { middle: true, turn })
  brush.restore()
}

/** A column of water that bursts out of the path, hides everything for a moment, and falls back down. */
export function geyser(stage: Stage, t: number, x: number, age: number) {
  if (age < -0.13 || age > 0.62) return
  const { brush, left, right, top, bottom } = stage
  const reach = Math.max(right - x, x - left) + 60
  const half = age < 0 ? 24 + reach * ((age + 0.13) / 0.13) ** 2 : reach
  // Once it covers everything, it comes down
  const crest = age < 0.05 ? top - 80 : top - 80 + (bottom - top + 160) * ease(age, 0.05, 0.62)
  brush.save()
  brush.beginPath()
  brush.moveTo(x - half, bottom)
  // Heaps of foam along the top
  const heaps = Math.max(3, Math.round(half / 34))
  const wide = half / heaps
  const heap = (i: number) => [x - half + (2 * i + 1) * wide, crest + 30 * Math.sin(i * 1.7 + t * 9) + 20 * Math.sin(i * 2.9 - t * 7)] as const
  brush.lineTo(x - half, heap(0)[1])
  for (let i = 0; i < heaps; i++) {
    const [px, py] = heap(i)
    const next = i + 1 < heaps ? (py + heap(i + 1)[1]) / 2 : py
    brush.bezierCurveTo(px - wide * 1.25, py - wide * 1.5, px + wide * 1.25, py - wide * 1.5, px + wide, next + 6)
  }
  brush.lineTo(x + half, bottom)
  brush.closePath()
  const depth = brush.createLinearGradient(0, crest, 0, bottom)
  depth.addColorStop(0, '#d9ebff')
  depth.addColorStop(0.16, '#8dbdf6')
  depth.addColorStop(0.7, '#4b86e1')
  depth.addColorStop(1, '#2a5fbd')
  brush.fillStyle = depth
  brush.fill()
  brush.lineWidth = 5
  brush.strokeStyle = INK
  brush.stroke()
  brush.clip()
  brush.strokeStyle = '#ffffff'
  brush.lineCap = 'round'
  for (let i = 0; i < 44; i++) {
    const px = x + (chance(i, 91) - 0.5) * 2 * half
    const py = top + wrap(chance(i, 92) * (bottom - top + 200) - t * 1500 * (0.6 + 0.8 * chance(i, 93)), bottom - top + 200)
    brush.globalAlpha = 0.25 + 0.5 * chance(i, 94)
    brush.lineWidth = 2 + 6 * chance(i, 95)
    brush.beginPath()
    brush.moveTo(px, py)
    brush.lineTo(px, py + 60 + 120 * chance(i, 96))
    brush.stroke()
  }
  brush.restore()
}

/** Dust behind his boots. */
export function puffs(stage: Stage, run: number, x: number, up: number) {
  if (up > 0) return
  for (let i = 0; i < 5; i++) {
    const k = (run * 3.4 + i / 5) % 1
    stage.put('puff', x - 26 - k * 105, 6 - 13 * k, { middle: true, scale: 0.35 + 0.7 * k, alpha: 0.55 * (1 - k) })
  }
}
