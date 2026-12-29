import { TAP } from '../art/film'
import { mapRoute, mapStops } from '../art/maps'
import type { Point } from '../art/shapes'
import { PLACES } from '../art/places'
import { CUES, LIGHTNING } from './script'
import { bolt, eyes, floorValve, foe, fringe, gate, geyser, housing, IN_THE_DARK, lamp, lightning, main, rain, running, rush, sky, sun, swimmers, town, willie, type Hop } from './set'
import { after, between, chance, clamp, during, ease, easeIn, easeOut, type Stage } from './stage'

// The opening, one shot after another. Each shot draws whatever there is to see at a time.

interface Shot {
  from: number
  film: (stage: Stage, t: number) => void
}

const NIGHT = 5
/** What a wheel looks like once its valve is shut. */
const SHUT = '#232b45'
const TAU = Math.PI * 2

/* ---- 1. The town asleep ---- */

/** A drop falling into the dark, which lands at a moment. */
function dripInTheDark(stage: Stage, t: number, lands: number) {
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

const listen = (stage: Stage, t: number) => stage.shoot({}, t, () => {
  dripInTheDark(stage, t, CUES.drip)
  dripInTheDark(stage, t, CUES.drip + 1.25)
})

const LAMPS = [-470, -150, 170, 490]
/** The main is this far under the path. */
const DEPTH = 400
const FLOW = 330

/** One long move: over the sleeping town, and down through the street into the main. */
function asleep(stage: Stage, t: number) {
  const down = ease(t, CUES.descent, CUES.main)
  const zoom = between(between(0.6, 0.7, ease(t, CUES.town, CUES.descent)), 1, down)
  const x = between(-46, 30, ease(t, CUES.town, CUES.main)) + 60 * during(t, CUES.main, CUES.wheel)
  stage.shoot({ x, y: between(78 - 200 / zoom, DEPTH, down), zoom, needs: 560 * (1 - down) }, t, () => {
    if (stage.top < 60) {
      town(stage, t, {
        day: NIGHT, x, sun: { x: -165, y: -385, scale: 1.7 }, landmark: -40, tower: 235, clouds: true, trees: 390,
        roadside: place => LAMPS.forEach(at => lamp(stage, place(at, 0.8), 1)),
      })
      fireflies(stage, t)
      fringe(stage, NIGHT, x * 0.4)
    }
    if (stage.bottom > 60) {
      stage.tile(`earth-${NIGHT}`, 52)
      underTheStreet(stage, t)
    }
    stage.wash('#0a1030', 0.14)
  })
  stage.shoot({}, t, () => {
    stage.vignette(0.5)
    stage.wash('#000000', 1 - ease(t, CUES.town, CUES.town + 1.7))
  })
}

function underTheStreet(stage: Stage, t: number) {
  const flow = t * FLOW
  stage.glow(stage.left / 2 + stage.right / 2, DEPTH, 430, '#2b66bd', 0.55)
  main(stage, t, DEPTH, 1.3, 0, [{ level: 1, flow }], () => swimmers(stage, t, DEPTH, 1.3, { count: 15, flow, size: 0.8 }))
}

function fireflies(stage: Stage, t: number) {
  for (let i = 0; i < 12; i++) {
    const light = Math.max(0, Math.sin(t * (0.9 + chance(i, 20)) + i * 2.1)) ** 2
    stage.put('firefly', (chance(i, 21) - 0.5) * 950 + 26 * Math.sin(t * 0.7 + i), -14 - 70 * chance(i, 22) + 12 * Math.sin(t * 1.1 + i * 3), { middle: true, alpha: light, scale: 1.3 })
  }
}

/* ---- 2. The valves ---- */

/** How far the first valve has turned. It sticks twice before it gives. */
function wheelTurn(t: number) {
  const jolt = (at: number, by: number) => by * (easeOut(t, at, at + 0.16) + 0.12 * after(t, at + 0.12, 0.3) * Math.sin((t - at) * 60))
  return jolt(17.5, 0.16) + jolt(18.125, 0.42) + 15 * easeIn(t, 18.5, CUES.slam)
}

const creaks = (t: number) => after(t, 17.5, 0.35) + after(t, 18.125, 0.4)

function wheelAlone(stage: Stage, t: number) {
  const zoom = between(1, 1.13, ease(t, CUES.wheel, CUES.gate))
  stage.shoot({ zoom, shake: 7 * creaks(t), turn: -0.03 }, t, () => {
    stage.wash('#0a0e20')
    stage.tile(`earth-${NIGHT}`, -330, 0, { scale: 1.6 })
    stage.wash('#070a18', 0.72)
    stage.glow(-130, -190, 420, '#4a62a8', 0.55)
    stage.put('housing', 0, 280, { scale: 3.1 })
    stage.wash('#070a18', 0.35)
    stage.put('shadow', 0, 160, { scale: 4, alpha: 0.6 })
    stage.put('wheel', 0, 0, { middle: true, scale: 1.66, turn: wheelTurn(t) })
    // Rust that comes loose
    for (const at of [17.5, 18.125]) {
      stage.splash(0, 110, t - at, { count: 26, reach: 190, height: 90, size: 2.6, seed: 5, colors: ['#a5533088', '#d8604c99', '#6b4a3088'], floor: false })
    }
    stage.iris(-20, -10, 250)
  })
}

/** The gate comes down, on whoever is on their way through. */
function gateFalls(stage: Stage, t: number) {
  const [scale, x] = [1.55, 40]
  const shut = Math.min(1, 0.06 + 0.94 * easeIn(t, CUES.gate - 0.2, CUES.slam))
  const isShut = t >= CUES.slam
  const flow = FLOW * 1.3 * Math.min(t, CUES.slam)
  const gone = ease(t, CUES.slam, CUES.map)
  stage.shoot({ x: 10, y: -44, zoom: 1.02, shake: 3 * during(t, CUES.gate, CUES.slam) + 26 * after(t, CUES.slam, 0.6) }, t, () => {
    stage.tile(`earth-${NIGHT}`, -310)
    stage.wash('#070a18', 0.3)
    stage.glow(-160, 0, 420, '#2b66bd', 0.5)
    main(stage, t, 0, scale, 0, isShut
      ? [{ level: 1, flow, to: x }, { level: 1 - gone, flow: FLOW * 2.4 * t, from: x }]
      : [{ level: 1, flow }], () => {
      swimmers(stage, t, 0, scale, isShut
        ? { count: 13, flow: 30 * Math.sin(t * 13), name: 'drip-scared', to: x - 40, size: 0.76, crowd: 0.7 }
        : { count: 16, flow, name: t > 19.4 ? 'drip-scared' : 'drip', size: 0.76, crowd: between(0.62, 0.36, shut) })
      gate(stage, x, 0, scale, shut)
    })
    housing(stage, x, 0, scale, wheelTurn(t))
    stage.splash(x, 70, t - CUES.slam, { count: 50, reach: 420, height: 420, seed: 7, floor: false })
    stage.iris(x - 40, -20, 400, 0.85)
    stage.flash(0.85 * after(t, CUES.slam, 0.16))
  })
}

const MIDDLE_OF_MAP: Point = [500, 300]
const ROUTE = mapRoute(0, 'wide').map(leg => leg.map(([x, y]): Point => [x - MIDDLE_OF_MAP[0], y - MIDDLE_OF_MAP[1]]))
const STOPS = mapStops(0, 'wide').map(([x, y]): Point => [x - MIDDLE_OF_MAP[0], y - MIDDLE_OF_MAP[1]])
/** When each stop's valve shuts, starting at the near end of town. */
const SHUT_AT = STOPS.map((_, i) => CUES.slams[CUES.slams.length - 1 - i])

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

/** The map from the menus, with the water in its main cut off from the far end to the near one. */
function valvesShut(stage: Stage, t: number) {
  const [first, last] = [CUES.slams[0], CUES.slams[4]]
  // Whips over to each valve just before it shuts
  let [x, y] = [0, 0]
  for (let i = 0; i < 5; i++) {
    const at = CUES.slams[i]
    const [sx, sy] = STOPS[4 - i]
    const k = ease(t, i ? CUES.slams[i - 1] + 0.16 : CUES.map + 0.1, at - 0.04)
    x = between(x, sx, k)
    y = between(y, sy * 0.72, k)
  }
  const back = ease(t, last + 0.3, last + 1.2)
  const near = ease(t, CUES.map + 0.1, first) * (1 - back)
  const punch = CUES.slams.reduce((sum, at) => sum + after(t, at, 0.4), 0)
  stage.shoot({
    x: x * (1 - back), y: y * (1 - back), zoom: between(0.68, 1.5, near) * (1 + 0.1 * punch),
    turn: 0.05 * near * Math.sin(t * 1.3), shake: 20 * punch, needs: 820 * (1 - near),
  }, t, () => {
    const { brush } = stage
    stage.wash('#24140f')
    stage.cover('paper', { scale: 1.5 })
    stage.put('town-wide', 0, 0, { middle: true })
    brush.save()
    brush.lineJoin = 'round'
    const pen = (color: string, width: number) => { brush.strokeStyle = color; brush.lineWidth = width }
    pen('#151a2e', 18)
    for (const leg of ROUTE) trace(brush, leg)
    pen('#8b8676', 12)
    for (const leg of ROUTE) trace(brush, leg)
    // The water drains away from beyond each valve
    const full = ROUTE.map((_, i) => i === 0 ? 1 : 1 - ease(t, SHUT_AT[i - 1], SHUT_AT[i - 1] + 0.55))
    pen('#3f80e0', 12.4)
    ROUTE.forEach((leg, i) => { if (full[i] > 0.01) trace(brush, leg, full[i]) })
    pen('#d8ebff', 2.6)
    brush.lineCap = 'round'
    brush.setLineDash([9, 25])
    brush.lineDashOffset = -t * 90
    ROUTE.forEach((leg, i) => { if (full[i] > 0.01) trace(brush, leg, full[i]) })
    brush.restore()

    STOPS.forEach(([sx, sy], i) => {
      const at = SHUT_AT[i]
      const isShut = t >= at
      const size = 1 + 0.5 * after(t, at, 0.3)
      stage.ripples(sx, sy, t - at, { reach: 120, count: 2, flat: 0.8, color: '#fff3d2' })
      brush.save()
      brush.translate(sx, sy)
      brush.scale(size, size)
      for (const [r, color] of [[38, '#151a2e'], [34, isShut ? '#a39a84' : '#e6dcc0'], [28, '#151a2e'], [26, isShut ? '#4a565c' : '#2b66bd']] as const) {
        brush.fillStyle = color
        brush.beginPath()
        brush.arc(0, 0, r, 0, TAU)
        brush.fill()
      }
      brush.restore()
      const k = clamp((t - (at - 0.6)) / 0.6)
      stage.put('wheel', sx, sy, { middle: true, scale: 0.27 * size, turn: k * k * 9, ...(isShut && { shade: SHUT, shadeAlpha: 0.55 }) })
      stage.splash(sx, sy, t - at, { count: 22, reach: 260, height: 260, size: 3.4, seed: i + 9, floor: false })
    })
    // One light over the table, which goes down with the water
    const left = full.reduce((sum, part) => sum + part, 0) / ROUTE.length
    stage.wash('#101a3c', 0.5 * (1 - left), 'multiply')
    stage.iris(x * (1 - back), y * (1 - back), between(between(560, 330, near), 300, back))
    stage.flash(0.5 * punch, '#fff3d2')
    stage.wash('#000000', ease(t, CUES.lightsOut - 0.35, CUES.lightsOut))
  })
}

/* ---- 3. Dry ---- */

function lightsOut(stage: Stage, t: number) {
  const zoom = between(0.7, 0.74, during(t, CUES.lightsOut, CUES.lastDrop))
  const x = between(30, 0, during(t, CUES.lightsOut, CUES.lastDrop))
  const out = CUES.lamps.filter(at => t >= at).length
  const dark = out / CUES.lamps.length
  const clunk = CUES.lamps.reduce((sum, at) => sum + after(t, at, 0.25), 0)
  // Two thirds of the way in, everybody looks up at the moon
  const up = ease(t, CUES.moonWakes - 0.75, CUES.moonWakes)
  const isAwake = t >= CUES.moonWakes
  const moon = { x: -110, y: -385, scale: 1.7, mood: isAwake ? 'shocked' : 'face' } as const
  stage.shoot({ x: between(x, -96, up), y: between(78 - 200 / zoom, -374, up), zoom: between(zoom, 2.1, up) * (1 + 0.08 * after(t, CUES.moonWakes, 0.4)), shake: 3 * clunk + 5 * after(t, CUES.moonWakes, 0.5), needs: 560 * (1 - up) }, t, () => {
    town(stage, t, {
      day: NIGHT, x, sun: { ...moon, x: moon.x - x }, landmark: -40, tower: 235, clouds: true, trees: 390,
      darkUntil: between(stage.left - 60, stage.right + 60, dark),
      roadside: place => LAMPS.forEach((at, i) => lamp(stage, place(at, 0.8), i < out ? after(t, CUES.lamps[i], 0.18) * 0.7 : 1)),
    })
    fringe(stage, NIGHT, x * 0.4)
    stage.wash('#0b1236', 0.2 + 0.42 * dark, 'multiply')
    stage.wash('#05081a', 0.3 * dark)
    // By now it is the only light there is
    if (isAwake) sun(stage, t, NIGHT, moon)
    stage.vignette(0.55 + 0.3 * dark)
    stage.wash('#000000', 1 - ease(t, CUES.lightsOut, CUES.lightsOut + 0.4))
  })
}

/** One drop, hanging on to an old tap, and then not. */
function lastDrop(stage: Stage, t: number) {
  const age = t - CUES.falls
  const [mx, my] = [0, -40]
  const swell = between(0.35, 1, ease(t, CUES.lastDrop - 0.4, 35.6))
  // It falls slowly at first, as such things do in films
  const fallen = age > 0 ? 40 * age + 640 * age ** 2.6 : 0
  const tremble = t > 35.4 && age < 0 ? 1.6 * Math.sin(t * 52) * during(t, 35.4, CUES.falls) : 0
  const scale = 2.15
  const dy = my + 54 * scale * swell * 0.93 + fallen
  const follow = age > 0 ? fallen * 0.93 : 0
  stage.shoot({ x: 0, y: 12 + follow, zoom: between(1, 1.12, ease(t, CUES.lastDrop, CUES.falls)), needs: 330 }, t, () => {
    const { brush } = stage
    const far = follow * 0.82
    const night = brush.createLinearGradient(0, stage.top, 0, stage.bottom)
    night.addColorStop(0, '#141d3b')
    night.addColorStop(1, '#263461')
    brush.fillStyle = night
    brush.fillRect(stage.left, stage.top, stage.right - stage.left, stage.bottom - stage.top)
    stage.cover('paper', { y: far })
    sun(stage, t, NIGHT, { x: 168, y: -58 + far, scale: 3.3, mood: 'shocked' })
    stage.wash('#1b2745', 0.42)
    // The air going by
    if (age > 0) {
      brush.save()
      brush.strokeStyle = '#cfe4fb'
      for (let i = 0; i < 26; i++) {
        const x = between(stage.left, stage.right, chance(i, 30))
        const y = stage.bottom + 100 - ((chance(i, 31) * 900 + fallen * 1.7) % 700)
        brush.globalAlpha = 0.35 * clamp(age * 1.6) * chance(i, 32)
        brush.lineWidth = 1 + 2 * chance(i, 33)
        brush.beginPath()
        brush.moveTo(x, y)
        brush.lineTo(x, y + 30 + age * 130)
        brush.stroke()
      }
      brush.restore()
    }
    const tap = 1.55
    stage.put('tap', mx + (TAP.width / 2 - TAP.mouth[0]) * tap, my + (TAP.height - TAP.mouth[1]) * tap, { scale: tap })
    // The neck of water it hangs by
    if (age < 0.12) {
      const neck = 13 * swell * (1 - clamp(age / 0.12))
      brush.fillStyle = '#8dbdf6'
      brush.beginPath()
      brush.moveTo(mx - 21 * tap * 0.6, my - 3)
      brush.quadraticCurveTo(mx - neck * 0.5, my + 6, mx - neck * 0.35 + tremble, my + 26 * swell)
      brush.lineTo(mx + neck * 0.35 + tremble, my + 26 * swell)
      brush.quadraticCurveTo(mx + neck * 0.5, my + 6, mx + 21 * tap * 0.6, my - 3)
      brush.fill()
    }
    const stretch = 1 + 0.12 * clamp(age * 2)
    stage.glow(mx + tremble, dy - 50, 110, '#7db0f2', 0.45)
    const frame = age < 0.25 ? 0 : age < 0.45 ? 1 : age < 0.8 ? 2 : 3
    stage.put('last-drop', mx + tremble, dy, { scale: scale * swell, scaleY: stretch, scaleX: 1 / stretch, frame })
    stage.vignette(0.75)
    stage.wash('#000000', Math.max(1 - ease(t, CUES.lastDrop, CUES.lastDrop + 0.5), during(t, CUES.willie - 0.1, CUES.willie)))
  })
}

/* ---- 4. Willie ---- */

/** Where he lands, and how small he turns out to be. */
function oneSmallDrop(stage: Stage, t: number) {
  const age = t - CUES.willie
  const back = ease(t, 38.5, 42.1)
  const zoom = between(2.5, 0.6, back ** 0.8)
  const [hop, lands] = [{ from: CUES.willie - 0.12, to: CUES.willie + 0.66, height: 74 }, CUES.willie + 0.66]
  const { pose, frame, up } = running(t, [hop])
  const isUp = t < lands + 0.16
  stage.shoot({ x: 0, y: between(-52, 84 - 200 / zoom, back), zoom, shake: 7 * after(t, CUES.willie, 0.4), needs: 540 * back }, t, () => {
    town(stage, t, {
      day: NIGHT, sun: { x: -175, y: -430, scale: 1.5, mood: 'shocked' }, tower: 270, landmark: -70, trees: 390, darkUntil: Infinity,
      roadside: () => LAMPS.forEach(at => lamp(stage, at + 130, 0)),
    })
    stage.wash('#0b1236', 0.62, 'multiply')
    stage.wash('#05081a', 0.3)
    // The last light in town
    const flicker = Math.sin(t * 31) * Math.sin(t * 7.3) > 0.72 ? 0.35 : 1
    lamp(stage, 0, 0.95 * flicker)
    stage.put('puddle-5', 0, 12, { scale: 1.1, scaleX: easeOut(t, CUES.willie, CUES.willie + 0.4) })
    stage.ripples(0, 4, age, { reach: 95, count: 4 })
    if (isUp) willie(stage, pose, 0, up, { frame })
    else willie(stage, 'willie-idle', 0, 0, { frame: stage.frame('willie-idle', t * 0.7) })
    stage.splash(0, 2, age, { count: 60, reach: 170, height: 420, size: 4.2, seed: 3 })
    stage.vignette(between(0.6, 0.95, back))
    stage.flash(0.4 * after(t, CUES.willie, 0.18), '#cfe4fb')
  })
}

/** Everybody who is in his way, from the back to the front, and when they open their eyes. */
const FOES: readonly (readonly [name: string, x: number, y: number, scale: number, opens: number])[] = [
  ['obsticle-4', -40, -64, 3.5, 44.7],
  ['root-ball', 210, -70, 3.3, 44.5],
  ['water-meter', -250, -76, 3.2, 44.9],
  ['obsticle-4', 385, -50, 3.5, 44.8],
  ['obsticle-4', -430, -44, 3.6, 44.6],
  ['root-ball', -345, 0, 2.7, 43.75],
  ['water-meter', 330, 0, 2.6, 44.06],
  ['obsticle-4', -150, 4, 2.6, 42.5],
  ['obsticle-4', 148, 4, 2.75, 43.125],
  ['obsticle-4', 505, 10, 3, 44.38],
  ['water-meter', -520, 10, 3, 44.3],
]

function inHisWay(stage: Stage, t: number) {
  const light = lightning(t, LIGHTNING)
  const stomps = CUES.stomps.filter(at => t >= at).length
  const stomp = CUES.stomps.reduce((sum, at) => sum + after(t, at, 0.3), 0)
  const step = CUES.stomps.reduce((sum, at) => sum + easeOut(t, at - 0.12, at), 0)
  const closing = ease(t, CUES.stomps[0], CUES.resolve)
  const isStorm = t >= CUES.storm
  const isAfraid = t > CUES.eyes + 0.75
  const jump = after(t, CUES.storm, 0.35)
  stage.shoot({ x: 0, y: between(-118, -66, closing), zoom: between(0.92, 1.4, closing), shake: 14 * after(t, CUES.storm, 0.8) + 11 * stomp, needs: 370 }, t, () => {
    const { brush } = stage
    sky(stage, t, NIGHT)
    stage.wash('#060a1c', 0.8 - 0.55 * light)
    if (isStorm) {
      bolt(stage, -210, -90, t - CUES.storm, 3)
      bolt(stage, 250, -90, t - LIGHTNING[1], 6)
    }
    // They hold still until the storm shows them, and then they laugh
    const seen = isStorm ? clamp(0.2 + light) : 0
    FOES.forEach(([name, x, y, scale, opens], i) => {
      const open = easeOut(t, opens, opens + 0.14) * (((t + chance(i, 12) * 3) % 2.9) < 0.12 && !isStorm ? 0.1 : 1)
      const size = scale * (1 + 0.055 * step)
      const near = x * (1 - 0.035 * step)
      const bob = isStorm ? 5 * Math.abs(Math.sin(t * 6 + i)) : 0
      const laughing = name === 'obsticle-4' ? 'laughing-hydrant' : name === 'water-meter' ? 'laughing-meter' : 'laughing-roots'
      if (isStorm && i % 3 !== 1 && stomps === 0) stage.put(laughing, near, y - bob, { scale: size, frame: stage.frame(laughing, t, i), shade: IN_THE_DARK, shadeAlpha: 1 - seen })
      else foe(stage, name, near, y - bob, size, seen, name === 'obsticle-4' ? stage.frame(name, t, i) : 0, clamp(-x / 200, -1, 1), open)
    })
    stage.tile(`ground-${NIGHT}`, 60 - 128)
    stage.wash('#0b1236', 0.72 - 0.5 * light, 'multiply')
    stage.wash('#05081a', 0.32 * (1 - light))
    stage.glow(0, -30, 130, '#7f9fe0', 0.3)
    const pose = isAfraid ? 'willie-afraid' : 'willie-idle'
    willie(stage, pose, isAfraid ? -7 * step : 0, 26 * jump, { frame: stage.frame(pose, t * (isAfraid ? 1.4 : 0.7)) })
    if (isStorm) rain(stage, t, 0.75 * during(t, CUES.storm, CUES.storm + 0.8))
    stage.flash(0.5 * light, '#cfe0ff')
    // Their shadow comes down over him
    stage.iris(0, -40, between(640, 74, closing), during(t, CUES.stomps[0], CUES.stomps[1]))
    brush.globalAlpha = 1
    stage.wash('#000000', Math.max(1 - ease(t, CUES.eyes, CUES.eyes + 0.3), ease(t, CUES.resolve - 0.16, CUES.resolve)))
  })
}

/** Close up. He is afraid, and then he isn't. */
function resolve(stage: Stage, t: number) {
  const isResolved = t >= CUES.looksUp
  const light = lightning(t, LIGHTNING)
  const push = ease(t, CUES.looksUp, CUES.run)
  const roll = easeIn(t, 55, CUES.run)
  stage.shoot({ x: 6, y: -6, zoom: between(1, 1.17, push) * (isResolved ? 1 + 0.05 * after(t, CUES.looksUp, 0.5) : 0.94), shake: 5 * roll + 7 * after(t, 55, 0.5), turn: isResolved ? -0.035 : 0, needs: 330 }, t, () => {
    const { brush } = stage
    const storm = brush.createLinearGradient(0, stage.top, 0, stage.bottom)
    storm.addColorStop(0, '#0b1024')
    storm.addColorStop(1, isResolved ? '#2a3a6b' : '#141b38')
    brush.fillStyle = storm
    brush.fillRect(stage.left, stage.top, stage.right - stage.left, stage.bottom - stage.top)
    stage.cover('paper')
    bolt(stage, -190, 60, t - 55, 4)
    // They are still there, out of focus
    for (let i = 0; i < 7; i++) {
      const [x, y] = [-420 + i * 140 + 26 * Math.sin(i * 5), -70 + 60 * Math.sin(i * 2.4)]
      eyes(stage, 'obsticle-4', x * (1 + 0.05 * push), y + 190, 3.4, 1, clamp(-x / 200, -1, 1), 0.2)
    }
    if (isResolved) stage.glow(0, 60, 420, '#4b86e1', 0.25 + 0.4 * push)
    rain(stage, t * 0.55, 0.55)
    const breath = Math.sin(t * 2.6)
    const [pose, scale, foot] = isResolved ? ['willie-resolved', 4.3, 214] as const : ['willie-afraid', 3.9, 196] as const
    stage.brush.save()
    stage.brush.translate(0, foot + 3 * breath)
    willie(stage, pose, 0, 0, { scale, frame: stage.frame(pose, t * (isResolved ? 1 + roll : 1.2)), shadow: 0 })
    stage.brush.restore()
    // Drops running off him
    for (let i = 0; i < 9; i++) {
      const k = (t * (0.5 + 0.5 * chance(i, 25)) + chance(i, 26)) % 1
      stage.put('droplet', (chance(i, 27) - 0.5) * 210, -90 + 330 * k * k, { middle: true, scale: 0.9, alpha: 0.7 * (1 - k) })
    }
    rain(stage, t * 0.55 + 7, 0.7)
    stage.vignette(isResolved ? 0.75 : 0.95)
    stage.flash(0.45 * light, '#dfe9ff')
    stage.flash(0.5 * after(t, CUES.looksUp, 0.2), '#dfe9ff')
    stage.wash('#000000', Math.max(1 - ease(t, CUES.resolve, CUES.resolve + 0.5), t > CUES.looksUp - 0.12 && !isResolved ? 1 : 0))
  })
}

/* ---- 5. The run ---- */

/** Slows time down around the top of his first leap, for a run that is `t` seconds old. */
const slowed = (t: number) => {
  const [from, to, pace] = [2.1, 3.2, 0.3]
  return t < from ? t : t < to ? from + (t - from) * pace : from + (to - from) * pace + (t - to)
}
const SPRINT = 640

function setsOff(stage: Stage, t: number) {
  const age = t - CUES.run
  const run = slowed(age)
  const lastly = slowed(CUES.valves[0] - CUES.run)
  const isSlow = clamp(1 - Math.abs(age - 2.65) / 0.7)
  const light = lightning(t, LIGHTNING)
  const hops: Hop[] = [{ from: 1.86, to: 2.72, height: 176 }, { from: lastly - 0.46, to: lastly, height: 90 }]
  const { pose, frame, up } = running(run, hops)
  const scroll = run * SPRINT
  const x = between(-250, -70, easeOut(age, 0, 0.9))
  const enemy = (at: number) => x + (at - run) * SPRINT
  stage.shoot({ x: 10, y: -98 - up * 0.2, zoom: between(1, 1.24, isSlow), shake: 9 * after(t, CUES.run, 0.7) + 1.6 * (1 - isSlow), turn: -0.02 - 0.03 * isSlow, needs: 400 }, t, () => {
    town(stage, t, { day: NIGHT, scroll, sun: { x: 225, y: -228, scale: 1.6, mood: 'shocked' }, trees: 260, darkUntil: Infinity })
    stage.wash('#0b1236', 0.5 - 0.35 * light, 'multiply')
    bolt(stage, 120, -60, t - LIGHTNING[4], 8)
    for (const [name, at, scale] of [['obsticle-4', 2.29, 1.5], ['obsticle-4', 2.19, 1.05], ['obsticle-4', 2.39, 1.05]] as const) {
      stage.put(name, enemy(at), 4, { scale, frame: stage.frame(name, run) })
    }
    floorValve(stage, enemy(lastly), 0, 0)
    willie(stage, pose, x, up, { frame, turn: up > 0 ? -0.08 : 0, scale: 1.12 })
    puffs(stage, run, x, up)
    for (const { to } of hops) stage.splash(enemy(to), 2, run - to, { count: 24, reach: 150, height: 240 })
    fringe(stage, NIGHT, scroll)
    rush(stage, t, 0.8 * (1 - isSlow))
    rain(stage, run, 0.8)
    stage.vignette(0.6)
    stage.flash(0.85 * after(t, CUES.run, 0.25) + 0.35 * light, '#dfe9ff')
  })
  stage.shoot({ x: 10, y: -98, needs: 400 }, t, () => geyser(stage, t, x, t - CUES.valves[0]))
}

/** Dust behind his boots. */
function puffs(stage: Stage, run: number, x: number, up: number) {
  if (up > 0) return
  for (let i = 0; i < 5; i++) {
    const k = (run * 3.4 + i / 5) % 1
    stage.put('puff', x - 26 - k * 105, 6 - 13 * k, { middle: true, scale: 0.35 + 0.7 * k, alpha: 0.55 * (1 - k) })
  }
}

/** What is in the way in each part of town, and how he gets over it. Times are from when its valve opened. */
const RUNS: readonly { foes: readonly (readonly [name: string, at: number, up: number, scale: number])[]; hops: readonly Hop[] }[] = [
  { foes: [['obsticle-1', 1.36, 0, 1.3], ['obsticle-1', 1.46, 0, 1.1]], hops: [{ from: 1.02, to: 1.78, height: 150 }] },
  { foes: [['obsticle-4', 1.24, 0, 1.2], ['obsticle-4', 1.36, 0, 1.4], ['obsticle-4', 1.48, 0, 1.2]], hops: [{ from: 0.9, to: 1.84, height: 210, spins: true }] },
  { foes: [['root-ball', 1.14, 0, 1.05], ['root-ball', 1.62, 0, 1.2]], hops: [{ from: 0.92, to: 1.36, height: 140 }, { from: 1.4, to: 1.86, height: 160 }] },
  { foes: [['water-meter', 1.1, 0, 1], ['water-meter', 1.36, 190, 1.1], ['water-meter', 1.6, 0, 1]], hops: [{ from: 0.88, to: 1.32, height: 118 }, { from: 1.38, to: 1.84, height: 128, spins: true }] },
]

/** Above, he runs. Below, the water comes after him, one valve at a time. */
function acrossTown(stage: Stage, t: number) {
  const index = clamp(CUES.valves.filter(at => t >= at).length - 1, 0, RUNS.length - 1)
  const day = index + 1
  const opened = CUES.valves[index]
  const next = CUES.valves[index + 1] ?? CUES.truck
  const age = t - opened
  const { foes, hops } = RUNS[index]
  // Thrown into the air by the water, and down onto the next valve on the beat
  const all: Hop[] = [{ from: -0.05, to: 0.72, height: 190 }, ...hops, { from: 2.06, to: 2.5, height: 96 }]
  const { pose, frame, up } = running(age, all)
  const scroll = t * SPRINT
  const x = -70
  const at = (time: number) => x + (time - age) * SPRINT
  const [pipe, scale] = [128, 0.56]
  const [behind, ahead] = [at(0), at(next - opened)]
  const camera = { x: 24, y: -52, zoom: 0.83 + 0.02 * Math.sin(age * 2.5), needs: 470 }
  stage.shoot({ ...camera, shake: 1.4 + 16 * after(t, opened, 0.6), turn: 0.012 * Math.sin(age * 3) }, t, () => {
    const { sun: place } = SUNS[index]
    town(stage, t, { day, scroll, sun: { x: place[0], y: place[1], scale: 1.35, mood: 'cheering' }, trees: 330, clouds: true, tower: 300, landmark: 190 + scroll * 0.05 - age * 60 })
    const flow = scroll * 1.15
    const front = Math.min(x + 130 + 30 * Math.sin(t * 5), ahead - 8)
    main(stage, t, pipe, scale, -scroll, [{ level: 1, flow: flow - scroll, to: front, surge: true }], () => {
      swimmers(stage, t, pipe, scale, { count: 11, flow: 26 * Math.sin(t * 1.4), size: 0.86, from: stage.left - 40, to: front - 34 })
      gate(stage, behind, pipe, scale, 1 - easeOut(age, 0, 0.14))
      gate(stage, ahead, pipe, scale, 1)
    })
    floorValve(stage, behind, 14 * easeOut(age, 0, 0.8), 1)
    floorValve(stage, ahead, 0, 0)
    for (const [name, when, above, size] of foes) stage.put(name, at(when), 4 - above, { scale: size, frame: stage.frame(name, t) })
    willie(stage, pose, x, up, { frame, scale: 1.16 })
    puffs(stage, t, x, up)
    for (const { to } of all.slice(0, -1)) stage.splash(at(to), 2, age - to, { count: 14, reach: 120, height: 190, size: 3.6 })
    fringe(stage, day, scroll)
    rush(stage, t, 0.4)
    stage.splash(x, 0, age, { count: 60, reach: 520, height: 640, size: 6, seed: index })
    stage.vignette(0.32)
  })
  stage.shoot(camera, t, () => {
    geyser(stage, t, x, age)
    if (index < RUNS.length - 1) geyser(stage, t, x, t - next)
    stage.flash(0.55 * after(t, opened, 0.2))
  })
}

const SUNS: readonly { sun: Point }[] = [{ sun: [-205, -212] }, { sun: [60, -222] }, { sun: [200, -208] }, { sun: [130, -196] }]

const ROAD_SPEED = 980
/** What the truck goes through, as places around where it stands. */
const BARRICADE: readonly (readonly [name: string, x: number, y: number, scale: number])[] = [
  ['obsticle-4', 0, 4, 1.35], ['water-meter', 6, -118, 1.1], ['obsticle-4', 62, 4, 1.35], ['root-ball', 66, -116, 1.15],
  ['obsticle-4', 124, 4, 1.35], ['obsticle-4', 34, -190, 1], ['root-ball', 176, 2, 1.2], ['water-meter', 128, -120, 1.1],
]

/** Straight through the lot of them. */
function truck(stage: Stage, t: number) {
  const age = t - CUES.truck
  const [hit, slow] = [CUES.crash - CUES.truck, 0.32]
  // Time holds its breath as he hits them
  const run = age < hit ? age : age < hit + 0.9 ? hit + (age - hit) * slow : hit + 0.9 * slow + (age - hit - 0.9)
  const since = run - hit
  const scroll = run * ROAD_SPEED
  const takeOff = easeIn(t, 76.35, CUES.leap)
  const up = 330 * takeOff + 5 * Math.abs(Math.sin(run * 13)) * (1 - takeOff)
  const x = between(-520, -96, easeOut(age, 0, 0.8))
  const front = x + 158
  stage.shoot({ x: 14, y: -100 - up * 0.42, zoom: between(0.92, 1, ease(t, CUES.truck, CUES.crash)) - 0.12 * takeOff, shake: 3 + 26 * after(t, CUES.crash, 0.9), turn: -0.03 * ease(t, 74, 75) - 0.05 * takeOff, needs: 460 }, t, () => {
    town(stage, t, {
      day: NIGHT, scroll, sun: { x: 190, y: -238, scale: 1.7, mood: 'cheering' }, trees: 420, clouds: true, landmark: 160 + scroll * 0.05 - age * 60,
      roadside: () => {
        for (let i = -1; i < 3; i++) lamp(stage, stage.left - 200 + (((i * 520 - scroll * 0.8 - stage.left) % 1560) + 1560) % 1560, 1)
      },
    })
    stage.wash('#0b1236', 0.22, 'multiply')
    const wall = (dx: number) => front + dx + (hit - run) * ROAD_SPEED
    BARRICADE.forEach(([name, dx, y, scale], i) => {
      if (since < 0) return stage.put(name, wall(dx), y, { scale, frame: name === 'obsticle-4' ? stage.frame(name, t, i) : 0 })
      // Off they go, each its own way
      const [vx, vy] = [240 + 560 * chance(i, 13), -520 - 560 * chance(i, 14)]
      stage.put(name, front + dx + vx * since, y - 40 + vy * since + 620 * since * since, { scale, middle: true, turn: since * (chance(i, 15) - 0.4) * 17, frame: 0 })
    })
    jet(stage, t, front - 6, -66 - up, ease(t, 73.9, 74.5) * (1 - ease(t, 76, 76.4)))
    stage.put('shadow', x + 10, 14, { scale: 3.4, alpha: 0.9 * (1 - takeOff) })
    stage.put('headlights', front + 118, -28 - up, { alpha: 0.95, scale: 1.05 })
    stage.put('jet-willie', x, 15 - up, { scale: 0.86, frame: stage.frame('jet-willie', t * 1.6), turn: -0.3 * takeOff })
    stage.splash(front + 40, -60, since, { count: 90, reach: 760, height: 620, size: 6, seed: 21, floor: false })
    for (let i = 0; i < 6; i++) {
      const k = (run * 4 + i / 6) % 1
      stage.put('puff', x - 120 - k * 170, 8 - 24 * k, { middle: true, scale: 0.6 + 1.2 * k, alpha: 0.5 * (1 - k) * (1 - takeOff) })
    }
    fringe(stage, NIGHT, scroll)
    rush(stage, t, since > 0 && since < 0.3 ? 0.2 : 0.8, 3600)
    stage.vignette(0.5)
    stage.flash(0.9 * after(t, CUES.crash, 0.22) + 0.6 * after(t, CUES.truck, 0.16))
  })
}

/** The truck's water jet. */
function jet(stage: Stage, t: number, x: number, y: number, strength: number) {
  if (strength <= 0) return
  const { brush } = stage
  brush.save()
  brush.lineCap = 'round'
  for (const [color, wide] of [['#151a2e', 17], ['#4b86e1', 12], ['#cfe4fb', 5]] as const) {
    brush.strokeStyle = color
    brush.lineWidth = wide * strength
    brush.beginPath()
    brush.moveTo(x, y)
    brush.quadraticCurveTo(x + 170, y - 26, x + 340 * strength, y + 14 + 5 * Math.sin(t * 40))
    brush.stroke()
  }
  brush.restore()
  for (let i = 0; i < 26; i++) {
    const k = (t * 2.6 + chance(i, 16)) % 1
    stage.put('droplet', x + 380 * k * strength, y - 26 * Math.sin(k * 3) + (chance(i, 17) - 0.5) * 90 * k + 40 * k * k, { middle: true, scale: 0.8 + chance(i, 18), turn: 1.9, alpha: strength * (1 - k * 0.6) })
  }
}

/* ---- 6. One drop ---- */

const LAST_VALVE = 570

/** Across the moon, and down onto the last valve of all. */
function leap(stage: Stage, t: number) {
  const age = t - CUES.leap
  const fall = easeIn(t, CUES.dive, CUES.flood)
  // Up past the moon, where he seems to hang for a while, and then straight down
  const x = between(between(-360, -118, easeOut(t, CUES.leap, 79.8)) + 6 * age, 0, ease(t, 80.3, 82))
  const y = between(between(260, -34, easeOut(t, CUES.leap, 79.8)) - 5 * age, LAST_VALVE - 62, fall) + 5 * Math.sin(age * 1.4)
  // The camera gets there before he does, to show what he is falling towards
  const dive = ease(t, CUES.dive, CUES.flood)
  const cameraY = between(-46, LAST_VALVE - 96, dive)
  const hum = easeIn(t, 81.2, CUES.flood)
  stage.shoot({ y: cameraY, zoom: between(between(1, 1.14, ease(t, CUES.leap, CUES.dive)), 0.86, dive), shake: 7 * hum, needs: 360 }, t, () => {
    // So high up that the horizon is out of sight
    sky(stage, t, NIGHT, 640)
    const moon = [112, -34] as const
    stage.glow(...moon, 480, '#fbf0d2', 0.42)
    stage.put(`sun-cheering-${NIGHT}`, ...moon, { middle: true, scale: 5, turn: 0.06, frame: stage.frame(`sun-cheering-${NIGHT}`, t * 0.5) })
    // Drops that came along with him hang in the air
    for (let i = 0; i < 34; i++) {
      const [dx, dy] = [(chance(i, 35) - 0.5) * 760, (chance(i, 36) - 0.5) * 430 - 20]
      stage.put('droplet', dx + age * 9 * chance(i, 37), dy + age * 14 * (chance(i, 38) - 0.2) + (cameraY + 46) * 0.7, { middle: true, scale: 0.8 + 1.7 * chance(i, 39), turn: age * (chance(i, 34) - 0.5) })
    }
    if (stage.bottom > 260) {
      const { brush } = stage
      const deep = brush.createLinearGradient(0, 230, 0, 520)
      deep.addColorStop(0, '#0b102400')
      deep.addColorStop(1, '#0b1024')
      brush.fillStyle = deep
      brush.fillRect(stage.left, 230, stage.right - stage.left, stage.bottom - 230)
      for (const [name, ex, ey, scale] of [['obsticle-4', -270, LAST_VALVE - 10, 2.4], ['obsticle-4', 275, LAST_VALVE, 2.5], ['root-ball', -390, LAST_VALVE + 80, 2.6], ['water-meter', 400, LAST_VALVE + 80, 2.6]] as const) eyes(stage, name, ex, ey, scale, 1, clamp(-ex / 200, -1, 1))
      stage.glow(0, LAST_VALVE, 380, '#4b86e1', 0.55)
      stage.put('housing', 0, LAST_VALVE + 330, { scale: 3 })
      stage.put('wheel', 0, LAST_VALVE + 46, { middle: true, scale: 1.35, turn: 0.3 })
    }
    const curls = t > 80.9
    const pose = curls ? 'willie-spin' : 'willie-jump'
    const frame = curls ? Math.floor((t - 80.9) * between(10, 30, hum)) % 8 : Math.min(4, Math.floor(during(t, CUES.leap, 80) * 5))
    for (let i = 3; i > 0 && fall > 0.02; i--) willie(stage, pose, x, -(y - i * 34 * fall), { frame, scale: 1.75, alpha: 0.16, shadow: 0 })
    willie(stage, pose, x, -y, { frame, scale: 1.75, turn: curls ? 0 : between(-0.35, 0.12, ease(t, CUES.leap, CUES.dive)), shadow: 0 })
    stage.vignette(0.6)
    stage.flash(0.5 * after(t, CUES.leap, 0.3))
  })
}

/** Everything that was held back, all at once. */
function flood(stage: Stage, t: number) {
  const age = t - CUES.flood
  const scale = 2.1
  const front = between(-430, 760, during(age, 0, 0.52) ** 1.2)
  stage.shoot({ zoom: between(1, 1.12, during(age, 0, 1.25)), shake: 20 + 14 * during(age, 0, 1), turn: 0.03 * Math.sin(age * 9), needs: 380 }, t, () => {
    const flow = t * 1900
    stage.tile(`earth-${NIGHT}`, -300)
    stage.glow(front, 0, 500, '#4b86e1', 0.8)
    main(stage, t, 0, scale, -age * 260, [{ level: 1, flow, to: front, surge: true }], () => {
      swimmers(stage, t, 0, scale, { count: 26, flow: age * 420, size: 0.72, crowd: 0.72, from: -620, to: front - 40 })
    })
    stage.splash(front, 0, age, { count: 70, reach: 700, height: 500, size: 7, floor: false, seed: 31 })
    rush(stage, t, 0.9, 4200)
    stage.flash(Math.max(0.95 * after(t, CUES.flood, 0.3), easeIn(age, 0.7, 1.22)))
  })
}

const dark = (stage: Stage, t: number) => stage.shoot({}, t, () => dripInTheDark(stage, t, CUES.lastDrip))

/** What the name of the game appears on. */
function title(stage: Stage, t: number) {
  const age = t - CUES.title
  stage.shoot({ shake: 16 * after(t, CUES.title, 0.6) }, t, () => {
    const { brush, left, right, top, bottom } = stage
    const deep = brush.createRadialGradient(0, -20, 20, 0, 0, Math.max(right - left, bottom - top) * 0.62)
    deep.addColorStop(0, '#3a78cf')
    deep.addColorStop(0.55, '#1d4685')
    deep.addColorStop(1, '#0b1a38')
    brush.fillStyle = deep
    brush.fillRect(left, top, right - left, bottom - top)
    brush.save()
    brush.translate(0, -20)
    brush.rotate(stage.isSteady ? 0 : age * 0.09)
    brush.fillStyle = '#aad6ff'
    brush.globalAlpha = 0.15
    for (let i = 0; i < 20; i++) {
      brush.beginPath()
      brush.moveTo(0, 0)
      brush.arc(0, 0, 1200, (i / 20) * TAU, ((i + 0.5) / 20) * TAU)
      brush.fill()
    }
    brush.restore()
    stage.cover('paper', { scale: 1.4 })
    // Water thrown up from below, and what is still coming down
    for (const [x, seed] of [[-300, 41], [0, 42], [300, 43]] as const) stage.splash(x, bottom, age, { count: 60, reach: 330, height: 1050, size: 8, seed })
    for (let i = 0; i < 30; i++) {
      const y = top + ((chance(i, 45) * 520 + age * (150 + 120 * chance(i, 46))) % (bottom - top + 60)) - 30
      stage.put('droplet', between(left, right, chance(i, 47)), y, { middle: true, scale: 0.9 + 1.2 * chance(i, 48), alpha: 0.75 * during(age, 0.7, 1.4) })
    }
    stage.vignette(0.55)
    stage.flash(after(t, CUES.title, 0.45))
  })
}

export const SHOTS: readonly Shot[] = [
  { from: 0, film: listen },
  { from: CUES.town, film: asleep },
  { from: CUES.wheel, film: wheelAlone },
  { from: CUES.gate, film: gateFalls },
  { from: CUES.map, film: valvesShut },
  { from: CUES.lightsOut, film: lightsOut },
  { from: CUES.lastDrop, film: lastDrop },
  { from: CUES.willie, film: oneSmallDrop },
  { from: CUES.eyes, film: inHisWay },
  { from: CUES.resolve, film: resolve },
  { from: CUES.run, film: setsOff },
  { from: CUES.valves[0], film: acrossTown },
  { from: CUES.truck, film: truck },
  { from: CUES.leap, film: leap },
  { from: CUES.flood, film: flood },
  { from: CUES.dark, film: dark },
  { from: CUES.title, film: title },
]

/** Draws the film as it is at a time. */
export function film(stage: Stage, t: number) {
  stage.black()
  const shown = SHOTS.filter(({ from }) => t >= from)
  shown[shown.length - 1]?.film(stage, t)
}

/* ---- Who and what is in it ---- */

const LAYERS = ['hills', 'town', 'road', 'lawn', 'ground', 'fringe', 'landmark', 'cloud-a', 'cloud-b', 'cloud-c', 'tower-face']

const landscape = (day: number, density: number) => ({
  ...Object.fromEntries(LAYERS.map(name => [`${name}-${day}`, density])),
  ...Object.fromEntries(PLACES[day].trees.slice(0, 2).map(kind => [`tree-${kind}-${day}`, density])),
  [`water-tower-${day % 2 === 0 ? 1 : 2}-${day}`]: density,
  [`earth-${day}`]: 1,
})

type Cast = Record<string, number>

/** Every picture, and how many pixels per unit it needs on a screen where the picture is 880 pixels high. */
const FIRST_CAST: Cast = {
  // This one takes the longest by far, so it goes first
  'town-wide': 2,
  'paper': 2, 'shadow': 1, 'logo': 3, 'firefly': 2, 'drip': 3.5,
  ...landscape(NIGHT, 2),
  'street-lamp': 2, 'street-lamp-out': 2, 'sun-face-5': 4, 'sun-shocked-5': 5,
  'main': 3, 'gate': 3, 'housing': 4, 'wheel': 4, 'drip-scared': 3,
}

const LATER_CAST: Cast = {
  'tap': 3.5, 'last-drop': 5, 'puddle-5': 3,
  'willie-jump': 4, 'willie-land': 4, 'willie-idle': 3.5, 'willie-fall': 3, 'willie-spin': 3, 'willie': 2.5,
  'obsticle-4': 4, 'water-meter': 3.5, 'root-ball': 4, 'laughing-hydrant': 4, 'laughing-meter': 4, 'laughing-roots': 4,
  'rain': 2, 'droplet': 4, 'puff': 2, 'willie-afraid': 6, 'willie-resolved': 6.5,
  ...landscape(1, 1.5), ...landscape(2, 1.5), ...landscape(3, 1.5), ...landscape(4, 1.5),
  'river-3': 1.5, 'obsticle-1': 3,
  'sun-cheering-1': 2, 'sun-cheering-2': 2, 'sun-cheering-3': 2, 'sun-cheering-4': 2,
  'jet-willie': 2, 'headlights': 1, 'sun-cheering-5': 5,
}

/** From here on, the film needs the second half of the cast. */
export const SECOND_HALF = CUES.lastDrop

const sized = (cast: Cast, pixels: number) =>
  Object.entries(cast).map(([name, density]) => [name, Math.max(1, Math.round(density * clamp(pixels / 880, 0.45, 1.3) * 2) / 2)] as const)

/** The two halves of the cast, with how large each has to be drawn for a screen where the picture is `pixels` high. */
export const castFor = (pixels: number) => ({ first: sized(FIRST_CAST, pixels), later: sized(LATER_CAST, pixels) })

/** Whoever is seen as a mere shadow, and its colour. It is better to have these ready than to make them in the middle of a shot. */
export const SHADOWS = [
  ...['obsticle-4', 'water-meter', 'root-ball', 'laughing-hydrant', 'laughing-meter', 'laughing-roots'].map(name => [name, IN_THE_DARK] as const),
  ['wheel', SHUT] as const,
]
