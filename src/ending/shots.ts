import { TAP } from '../art/film'
import { landscape, showing, sized, type Cast, type Shot } from '../opening/reel'
import { dripInTheDark, fireflies, fringe, gate, geyser, housing, lamp, main, puffs, rain, rays, ROUTE, running, rush, SHUT, sky, STOPS, sun, swimmers, town, townMap, willie } from '../opening/set'
import { after, between, chance, clamp, during, ease, easeIn, easeOut, type Stage } from '../opening/stage'
import { CUES } from './script'

// The ending, one shot after another. It goes back over the opening, with everything turned around for the better.

const MORNING = 1
const NIGHT = 5
const BEAT = 0.625
const FLOW = 330

/** How high somebody is who hops on every beat. */
const hopping = (t: number, height: number, late = 0) => height * Math.abs(Math.sin(((t / BEAT) - late) * Math.PI))

/** Where the camera looks so that the path is near the bottom of the picture. */
const levelWith = (zoom: number) => 78 - 200 / zoom

/* ---- 1. The water comes back ---- */

const listen = (stage: Stage, t: number) => stage.shoot({ shake: 5 * easeIn(t, 2.6, CUES.main) }, t, () => {
  stage.glow(0, 70, 420, '#2b66bd', 0.5 * easeIn(t, 2.4, CUES.main))
  for (const lands of CUES.drips) dripInTheDark(stage, t, lands)
})

/** Up to the valve that was the first to shut, which doesn't keep it for long. */
function comesBack(stage: Stage, t: number) {
  const [scale, x] = [1.55, 70]
  const isOpen = t >= CUES.gate
  const front = isOpen ? between(x, 1000, during(t, CUES.gate, CUES.gate + 0.9)) : between(-640, x - 8, easeIn(t, CUES.main + 0.1, CUES.arrives))
  const jolt = (at: number, by: number) => by * (easeOut(t, at, at + 0.16) + 0.12 * after(t, at + 0.12, 0.3) * Math.sin((t - at) * 60))
  const wheel = -jolt(6.5625, 0.2) - jolt(6.875, 0.45) - 13 * easeIn(t, 7, CUES.gate + 0.5)
  stage.shoot({
    x: between(-60, 20, ease(t, CUES.main, CUES.arrives)), y: -44, zoom: 1.02 + 0.06 * easeIn(t, CUES.gate, CUES.map),
    shake: 2 * during(t, CUES.main, CUES.arrives) + 12 * after(t, CUES.arrives, 0.5) + 22 * after(t, CUES.gate, 0.9),
  }, t, () => {
    stage.tile(`earth-${NIGHT}`, -310)
    stage.wash('#070a18', between(0.55, 0.15, during(t, CUES.main, CUES.map)))
    stage.glow(front, 0, 420, '#2b66bd', 0.7)
    main(stage, t, 0, scale, 0, [{ level: 1, flow: FLOW * 1.8 * t, to: front, surge: isOpen || t < CUES.arrives }], () => {
      // They ride along right behind the front of it
      for (let i = 0; i < 15; i++) {
        const [dx, dy] = [front - 52 - i * 47 - 20 * chance(i, 80), (chance(i, 82) - 0.5) * 92 + 7 * Math.sin(t * 5 + i * 1.7)]
        stage.put('drip', dx, dy, { middle: true, scale: scale * 0.76 * (0.8 + 0.4 * chance(i, 83)), frame: stage.frame('drip', t, i), turn: 0.16 * Math.sin(t * 4 + i) })
      }
      gate(stage, x, 0, scale, 1 - easeOut(t, CUES.gate, CUES.gate + 0.4))
    })
    housing(stage, x, 0, scale, wheel)
    stage.splash(x - 20, 0, t - CUES.arrives, { count: 34, reach: 260, height: 260, seed: 7, floor: false })
    stage.splash(x, 40, t - CUES.gate, { count: 60, reach: 520, height: 420, seed: 8, floor: false })
    stage.iris(between(-120, x, ease(t, CUES.main, CUES.arrives)), -20, 400 + 500 * easeIn(t, CUES.gate, CUES.map), 0.85)
    stage.wash('#000000', 1 - ease(t, CUES.main, CUES.main + 0.4))
    stage.flash(Math.max(0.5 * after(t, CUES.gate, 0.2), easeIn(t, 8.35, CUES.map)), '#dcecff')
  })
}

/** The water runs on through town, from one stop to the next. */
function valvesOpen(stage: Stage, t: number) {
  const last = CUES.opens[CUES.opens.length - 1]
  let [x, y] = [0, 0]
  STOPS.forEach(([sx, sy], i) => {
    const k = ease(t, i ? CUES.opens[i - 1] + 0.16 : CUES.map + 0.1, CUES.opens[i] - 0.04)
    x = between(x, sx, k)
    y = between(y, sy * 0.72, k)
  })
  const back = ease(t, last + 0.25, last + 1.05)
  const near = ease(t, CUES.map + 0.1, CUES.opens[0]) * (1 - back)
  const punch = CUES.opens.reduce((sum, at) => sum + after(t, at, 0.4), 0)
  stage.shoot({
    x: x * (1 - back), y: y * (1 - back), zoom: between(0.68, 1.5, near) * (1 + 0.08 * punch),
    turn: 0.05 * near * Math.sin(t * 1.3), shake: 11 * punch, needs: 820 * (1 - near),
  }, t, () => {
    const full = ROUTE.map((_, i) => i === 0 ? ease(t, CUES.map, CUES.opens[0]) : ease(t, CUES.opens[i - 1], (CUES.opens[i] ?? last + 0.7) - 0.05))
    townMap(stage, t, full, CUES.opens.map(at => ({ isShut: t < at, age: t - at, turn: -9 * (1 - clamp((t - at) / 0.7)) ** 2 })))
    const dry = 1 - full.reduce((sum, part) => sum + part, 0) / ROUTE.length
    stage.wash('#101a3c', 0.55 * dry, 'multiply')
    stage.iris(x * (1 - back), y * (1 - back), between(between(560, 330, near), 900, back), 0.9)
    stage.flash(Math.max(0.35 * punch, 1 - ease(t, CUES.map, CUES.map + 0.4)), '#fff3d2')
    stage.wash('#000000', ease(t, CUES.lights - 0.3, CUES.lights))
  })
}

const LAMPS = [-470, -150, 170, 490]

/** The lamps come on again, one by one, and the moon is the first to cheer. */
function lightsOn(stage: Stage, t: number) {
  const on = CUES.lamps.filter(at => t >= at).length
  const lit = on / CUES.lamps.length
  const pop = CUES.lamps.reduce((sum, at) => sum + after(t, at, 0.3), 0)
  const x = between(0, 30, during(t, CUES.lights, CUES.dawn))
  const zoom = between(0.74, 0.68, during(t, CUES.lights, CUES.dawn)) * (1 + 0.05 * after(t, CUES.moon, 0.4))
  stage.shoot({ x, y: levelWith(zoom), zoom, shake: 1.5 * pop, needs: 560 }, t, () => {
    town(stage, t, {
      day: NIGHT, x, sun: { x: -150, y: -350, scale: 1.8, mood: t >= CUES.moon ? 'cheering' : 'face' }, landmark: -40, tower: 235, clouds: true, trees: 390,
      // They come on from the far end, which is the right
      darkUntil: lit < 1 ? between(stage.right + 60, stage.left - 60, lit) : undefined,
      roadside: place => LAMPS.forEach((at, i) => {
        const since = t - CUES.lamps[LAMPS.length - 1 - i]
        lamp(stage, place(at, 0.8), since < 0 ? 0 : Math.sin(since * 60) > 0.3 && since < 0.2 ? 0.4 : 1)
      }),
    })
    if (lit === 1) fireflies(stage, t)
    fringe(stage, NIGHT, x * 0.4)
    stage.wash('#0b1236', 0.6 * (1 - lit), 'multiply')
    stage.wash('#05081a', 0.3 * (1 - lit))
    stage.glow(x, -40, 620, '#f8cf83', 0.12 * lit + 0.12 * pop)
    stage.vignette(between(0.85, 0.5, lit))
    stage.wash('#000000', Math.max(1 - ease(t, CUES.lights, CUES.lights + 0.4), ease(t, CUES.dawn - 0.4, CUES.dawn)))
  })
}

/* ---- 2. The morning after ---- */

/** The sun comes up over a town with water in it, and over the one who brought it back. */
function dawn(stage: Stage, t: number) {
  const up = ease(t, CUES.dawn + 0.8, CUES.sunUp)
  const isUp = t >= CUES.sunUp
  const zoom = between(1.75, 0.9, ease(t, CUES.dawn + 0.6, CUES.sunUp - 0.3)) * (1 + 0.05 * after(t, CUES.sunUp, 0.5))
  const x = between(112, 24, up)
  const [sunX, sunY] = [-98, between(70, -216, up)]
  stage.shoot({ x, y: levelWith(zoom), zoom, needs: 400 * up }, t, () => {
    town(stage, t, { day: MORNING, x, sun: { x: sunX - x, y: sunY, scale: 1.55, mood: isUp ? 'cheering' : 'face' }, landmark: 250, tower: 420, trees: 340, clouds: true })
    // The birds are up before anybody else
    for (let i = 0; i < 3; i++) {
      stage.put('bird', 420 - (t - 21.5) * 150 + i * 46, -226 - 22 * i + 9 * Math.sin(t * 4 + i), { frame: stage.frame('bird', t, i * 2), middle: true })
    }
    const pose = isUp ? 'willie-cool' : 'willie-idle'
    willie(stage, pose, 124, 22 * after(t, CUES.sunUp, 0.4), { frame: stage.frame(pose, t * (isUp ? 1 : 0.6)), scale: 1.15 })
    fringe(stage, MORNING, x * 0.4)
    // From the blue of the night, by way of the red of the morning
    stage.wash('#1a2458', 0.82 * (1 - ease(t, CUES.dawn + 0.6, CUES.sunUp - 0.6)), 'multiply')
    stage.wash('#ff8a4c', 0.34 * Math.sin(Math.PI * during(t, CUES.dawn + 0.6, CUES.sunUp + 0.6)), 'soft-light')
    stage.glow(sunX, Math.min(sunY, -30), 520, '#ffb066', 0.5 * Math.sin(Math.PI * during(t, CUES.dawn + 0.6, CUES.sunUp + 0.8)))
    stage.vignette(between(0.8, 0.35, up))
    stage.flash(0.35 * after(t, CUES.sunUp, 0.4), '#fff3d2')
    stage.wash('#000000', 1 - ease(t, CUES.dawn, CUES.dawn + 0.6))
  })
  // On to everybody else
  stage.shoot({ x: 28, y: -98, needs: 400 }, t, () => geyser(stage, t, 28, t - CUES.friends[0]))
}

interface Friend {
  portrait: string
  x: number
  scale: number
  sun: readonly [x: number, y: number]
  /** How far the trees are moved out from behind the two of them. On Willie, one would look like a hat. */
  aside: number
}

/** One at each stop, and in good health. */
const FRIENDS: readonly Friend[] = [
  { portrait: 'portrait-drippy-fixed', x: 112, scale: 0.84, sun: [-104, -232], aside: -190 },
  { portrait: 'portrait-murk-fixed', x: 104, scale: 0.98, sun: [-100, -236], aside: -190 },
  { portrait: 'portrait-al-fixed', x: 108, scale: 1.15, sun: [-60, -226], aside: -440 },
  { portrait: 'portrait-flusher-fixed', x: 108, scale: 0.86, sun: [-92, -212], aside: -190 },
  { portrait: 'portrait-greasy-fixed', x: 150, scale: 1.12, sun: [10, -232], aside: -190 },
]

/** He looks in on each of them, with the truck for the last. */
function friends(stage: Stage, t: number) {
  const index = clamp(CUES.friends.filter(at => t >= at).length - 1, 0, FRIENDS.length - 1)
  const { portrait, x: at, scale, sun: [sunX, sunY], aside } = FRIENDS[index]
  const day = index + 1
  const age = t - CUES.friends[index]
  const inTruck = day === NIGHT
  const stops = 0.95
  const x = between(-430, -102, inTruck ? easeOut(age, 0, 1.1) : during(age, 0, stops))
  const camera = { x: 28 + 6 * age, y: -98, zoom: between(1, 1.05, during(age, 0, 2.5)), needs: inTruck ? 500 : 410 }
  stage.shoot({ ...camera, shake: 3 * after(age, stops, 0.3) }, t, () => {
    town(stage, t, {
      day, x: camera.x, scroll: aside, sun: { x: sunX - camera.x, y: sunY, scale: 1.35, mood: 'cheering' }, trees: 370, clouds: true, landmark: -120 + index * 17,
      roadside: inTruck ? place => LAMPS.forEach(lampAt => lamp(stage, place(lampAt, 0.8) - 110, 1)) : undefined,
    })
    // Glad to see him, with a hop as he gets there
    const hop = age > stops ? hopping(age - stops, 13) : 0
    const squash = 1 + 0.05 * Math.cos(((age - stops) / BEAT) * Math.PI * 2) * during(age, stops - 0.2, stops)
    stage.put('shadow', at, 12, { scale: 1.9 * scale, alpha: 0.8 })
    stage.put(portrait, at, 7 - hop, { scale, scaleY: squash, scaleX: 2 - squash })
    if (inTruck) {
      stage.put('shadow', x + 4, 14, { scale: 2.7, alpha: 0.8 })
      stage.put('jet-willie-cool', x, 15 - 3 * Math.abs(Math.sin(age * 13)) * (1 - during(age, 0.7, 1.1)), { scale: 0.66 })
      for (let i = 0; i < 4 && age < 1; i++) {
        const k = (age * 3.4 + i / 4) % 1
        stage.put('puff', x - 126 - k * 90, 6 - 14 * k, { middle: true, scale: 0.4 + 0.8 * k, alpha: 0.5 * (1 - k) * (1 - age) })
      }
    } else {
      const { pose, frame, up } = running(age, [{ from: 0.42, to: stops, height: 86, spins: true }])
      if (age < stops + 0.16) {
        willie(stage, pose, x, up, { frame, scale: 1.25 })
        puffs(stage, age, x, up)
      } else willie(stage, 'willie-cool', x, 0, { frame: stage.frame('willie-cool', age), scale: 1.25 })
    }
    if (day === 4 && age > 0.8) snore(stage, at + 74, -190, age)
    fringe(stage, day, aside)
    stage.splash(at, -70, age - stops, { count: 16, reach: 190, height: 260, size: 3.4, seed: index + 60 })
    stage.vignette(0.35)
  })
  stage.shoot(camera, t, () => {
    const next = CUES.friends[index + 1] ?? CUES.party
    geyser(stage, t, camera.x, age)
    geyser(stage, t, camera.x, t - next)
    stage.flash(0.4 * after(t, CUES.friends[index], 0.2))
  })
}

/** Little breaths of somebody who sleeps well. */
function snore(stage: Stage, x: number, y: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1
    stage.put('puff', x + 46 * k, y - 60 * k, { middle: true, scale: 0.25 + 0.4 * k, alpha: 0.6 * Math.sin(Math.PI * k) })
  }
}

/* ---- 3. The party ---- */

/** From the back to the front. Nobody bears a grudge. */
const GUESTS: readonly (readonly [name: string, x: number, y: number, scale: number, hop: number])[] = [
  ['portrait-flusher-fixed', 236, -16, 0.66, 9],
  ['portrait-drippy-fixed', -238, -16, 0.68, 9],
  ['portrait-murk-fixed', -128, -8, 0.6, 11],
  ['portrait-greasy-fixed', 134, -8, 0.72, 11],
  ['laughing-hydrant', -188, 8, 0.9, 16],
  ['laughing-hydrant', 186, 8, 0.9, 16],
  ['laughing-meter', -92, 14, 0.9, 26],
  ['laughing-roots', 84, 14, 0.72, 20],
]
const HYDRANTS = 318

/** The same for the party, and for whatever comes right after it. */
const PARTY_ASIDE = -330

/**
 * Everybody is there. The camera starts with him, and finds the rest. `ducks` is how many of the runaways the player has caught.
 * There is no sun in the picture: whoever sees a rainbow always has it behind them.
 */
function party(stage: Stage, t: number, ducks: number) {
  const age = t - CUES.party
  const back = ease(t, CUES.party + 0.5, CUES.party + 4.2)
  const punch = CUES.tally.reduce((sum, at) => sum + after(t, at, 0.35), 0)
  // And back to him for the last of the numbers
  const home = ease(t, CUES.tally[3] - 0.5, CUES.tally[3] + 0.7)
  const wide = back * (1 - home)
  const zoom = between(1.7, 0.94, wide) * (1 + 0.025 * punch)
  const camera = { x: 0, y: between(-62, -104, wide), zoom, needs: between(230, 730, wide) }
  stage.shoot(camera, t, () => {
    town(stage, t, { day: MORNING, scroll: PARTY_ASIDE, landmark: 30, tower: 330, trees: 620, clouds: true })
    rainbow(stage, 0, -6, 300, 0.5 * ease(t, CUES.party + 1.5, CUES.party + 4))
    GUESTS.forEach(([name, x, y, scale, hop], i) => {
      const up = hopping(age, hop, i * 0.37)
      stage.put('shadow', x, y + 5, { scale: scale * (name.startsWith('portrait') ? 1.7 : 0.8), alpha: 0.7 * (1 - up / 60) })
      stage.put(name, x, y - up, { scale, frame: stage.frame(name, t, i) })
    })
    stage.put('shadow', -44 - 230, 26, { scale: 1.6, alpha: 0.6 })
    stage.put('portrait-al-fixed', -274, 30 - hopping(age, 7, 0.5), { scale: 0.62 })
    for (const side of [-1, 1]) stage.put('hydrant-open', side * HYDRANTS, 12, { scale: 1.2 })
    spray(stage, t, -HYDRANTS + 16, -62, 1)
    spray(stage, t, HYDRANTS - 16, -62, -1)
    willie(stage, 'willie-cool', 0, 0, { frame: stage.frame('willie-cool', t), scale: 1.5 })
    // All the ducks in a row, in as much of a hurry as they need to be for the last to be seen
    const hurry = Math.max(92, (250 + 38 * ducks) / 8)
    for (let i = 0; i < ducks; i++) {
      const x = 470 - age * hurry + i * 38
      stage.put('rubber-duck', x, 50 - hopping(t, 5, i * 0.23), { scale: 0.7, flip: true, turn: 0.07 * Math.sin(t * 7 + i) })
    }
    fringe(stage, MORNING, 0)
    stage.vignette(0.3)
    stage.flash(0.4 * after(t, CUES.party, 0.3))
  })
  stage.shoot(camera, t, () => geyser(stage, t, 0, age))
}

/** What the sun makes of all that water in the air. */
function rainbow({ brush }: Stage, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0) return
  brush.save()
  brush.globalAlpha = alpha
  brush.lineWidth = 8.4
  ;['#e8604c', '#f0a04b', '#f3d35e', '#74b86a', '#5b9be0', '#7f6cc4'].forEach((color, i) => {
    brush.strokeStyle = color
    brush.beginPath()
    brush.arc(x, y, r - i * 8, Math.PI, Math.PI * 2)
    brush.stroke()
  })
  brush.restore()
}

/** Water out of an open hydrant, in a bow to the other side. */
function spray({ brush }: Stage, t: number, x: number, y: number, toward: number) {
  const [across, up, gravity] = [410, 480, 900]
  const at = (age: number, wide = 0, high = 0) => [x + toward * (across + wide) * age, y - (up + high) * age + (gravity / 2) * age * age] as const
  brush.save()
  brush.lineCap = 'round'
  // It breaks up as it goes
  for (const [color, more] of [['#151a2e', 5], ['#9cc6f5', 0]] as const) {
    brush.strokeStyle = color
    for (let age = 0; age < 0.95; age += 0.05) {
      brush.globalAlpha = 0.8 * (1 - age)
      brush.lineWidth = 7 + age * 9 + more
      brush.beginPath()
      brush.moveTo(...at(age))
      brush.lineTo(...at(age + 0.05))
      brush.stroke()
    }
  }
  for (let i = 0; i < 90; i++) {
    const age = ((t * 0.85 + chance(i, 100)) % 1) * 1.2
    const stray = chance(i, 101) < 0.25 ? 60 : 20
    const [wide, high] = [(chance(i, 102) - 0.5) * 2 * stray, (chance(i, 103) - 0.5) * 2 * stray]
    brush.globalAlpha = 0.85
    brush.strokeStyle = ['#ffffff', '#cfe4fb', '#9cc6f5', '#6fa6ec'][i % 4]
    brush.lineWidth = 1.4 + 3.2 * chance(i, 104) ** 2
    brush.beginPath()
    brush.moveTo(...at(age, wide, high))
    brush.lineTo(...at(age + 0.012, wide, high))
    brush.stroke()
  }
  brush.restore()
}

/* ---- 4. Around again ---- */

const CLOUD_AT = -1500

/** One long move: from the path, past the tower and the birds, and into a cloud. */
function rises(stage: Stage, t: number) {
  const isSteam = t >= CUES.steam
  const lift = during(t, CUES.steam, CUES.cloud)
  const up = isSteam ? 34 * easeOut(t, CUES.steam, CUES.steam + 0.5) + 1400 * lift ** 1.9 : 0
  const heat = ease(t, CUES.warm + 0.7, CUES.steam)
  const x = isSteam ? 26 * Math.sin((t - CUES.steam) * 1.7) * lift : 0
  const zoom = between(1.7, 1.02, ease(t, CUES.warm + 0.4, CUES.steam + 1.6))
  const cameraY = between(-66, -96, ease(t, CUES.warm, CUES.steam + 1)) - up
  // It is much too far away to be left behind
  const [sunX, sunY] = [-118, cameraY - between(92, 118, lift)]
  stage.shoot({ x: 0, y: cameraY, zoom, needs: 330 }, t, () => {
    const high = cameraY < -700
    if (high) {
      sky(stage, t, MORNING)
      sun(stage, t, MORNING, { x: sunX, y: sunY, scale: 1.25, mood: 'cheering' })
    } else town(stage, t, { day: MORNING, sun: { x: sunX, y: sunY, scale: 1.25, mood: 'cheering' }, scroll: PARTY_ASIDE, landmark: 30, tower: 118, trees: 620 })
    // The heat of it
    stage.glow(sunX, sunY, 460, '#ffd27a', 0.35 + 0.3 * heat * (1 - lift))
    for (const [name, at, size] of [['laughing-meter', -122, 0.8], ['hydrant-open', 128, 1]] as const) {
      stage.put(name, at, 2 - hopping(t, isSteam ? 20 : 8, at), { scale: size, frame: stage.frame(name, t) })
    }
    // Everybody else who is on the way up, or lives there
    for (let i = 0; i < 26; i++) {
      const [px, py] = [(chance(i, 110) - 0.5) * 620, -120 - 1500 * chance(i, 111) - 40 * (t - CUES.steam) * (0.5 + chance(i, 112))]
      if (isSteam) stage.put('puff', px + 14 * Math.sin(t * 1.4 + i), py, { middle: true, scale: 0.5 + 0.9 * chance(i, 113), alpha: 0.5 })
    }
    for (const [name, cx, cy, size] of [['cloud-b', -190, -560, 1.5], ['cloud-c', 200, -760, 1.8], ['cloud-a', -170, -1010, 2.2], ['cloud-b', 210, -1200, 2.6]] as const) {
      stage.put(`${name}-${MORNING}`, cx + 10 * (t - CUES.warm), cy, { middle: true, scale: size })
    }
    stage.put('goose', 330 - (t - 54) * 190, -470 + 10 * Math.sin(t * 5), { middle: true, frame: stage.frame('goose', t), scale: 1.1 })
    stage.put('bird', -330 + (t - 53.6) * 170, -300, { middle: true, frame: stage.frame('bird', t), flip: true })

    if (isSteam) {
      const wave = 1 + 0.05 * Math.sin(t * 6)
      for (let i = 0; i < 6; i++) {
        const k = (t * 1.1 + i / 6) % 1
        stage.put('puff', x + 22 * Math.sin(i * 2.4 + t), -up + 20 + 90 * k, { middle: true, scale: 0.9 * (1 - 0.6 * k), alpha: 0.6 * (1 - k) })
      }
      willie(stage, 'willie-steam', x, up, { frame: stage.frame('willie-steam', t), scale: 1.35 * wave, turn: 0.1 * Math.sin(t * 2.2), shadow: 0.8 * (1 - clamp(lift * 6)) })
    } else {
      const shimmer = 0.025 * heat * Math.sin(t * 34)
      stage.brush.save()
      stage.brush.scale(1 + shimmer, 1 - shimmer)
      willie(stage, 'willie-idle', 0, 0, { frame: stage.frame('willie-idle', t * (1 + heat)), scale: 1.35 })
      stage.brush.restore()
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.9 + chance(i, 114)) % 1
        stage.put('puff', (chance(i, 115) - 0.5) * 90, -40 - 130 * k, { middle: true, scale: 0.3 + 0.5 * k, alpha: 0.65 * heat * Math.sin(Math.PI * k) })
      }
    }
    // And there he goes
    for (let i = 0; i < 14; i++) {
      const [since, turn] = [t - CUES.steam, (i / 14) * Math.PI * 2]
      if (since >= 0 && since < 0.7) stage.put('puff', Math.cos(turn) * 150 * since ** 0.5, -56 + Math.sin(turn) * 105 * since ** 0.5, { middle: true, scale: 1.5 - since, alpha: 1 - since / 0.7 })
    }
    if (!high) fringe(stage, MORNING, 0)
    stage.put(`cloud-a-${MORNING}`, 0, CLOUD_AT - 40, { middle: true, scale: 5 })
    stage.wash('#ffb066', 0.16 * heat * (1 - lift), 'soft-light')
    stage.vignette(0.35)
    stage.wash('#eef4fb', ease(t, CUES.cloud - 0.5, CUES.cloud))
  })
}

const SHOWERS = 2

/** It has got cold up there. The cloud can't hold on to him for long. */
function inTheCloud(stage: Stage, t: number) {
  const dark = ease(t, CUES.cloud + 0.4, CUES.turns)
  const isDrop = t >= CUES.turns
  const sinks = easeIn(t, CUES.turns + 0.5, CUES.falls)
  const swell = 1 + 0.03 * Math.sin(t * 5) + 0.06 * after(t, CUES.turns, 0.4)
  stage.shoot({ y: -6, zoom: between(1, 1.1, during(t, CUES.cloud, CUES.falls)), shake: 5 * dark * (1 - sinks) + 8 * after(t, CUES.turns, 0.5), needs: 380 }, t, () => {
    sky(stage, t, SHOWERS, 640)
    stage.wash('#5a6d90', 0.55 * dark, 'multiply')
    for (const [name, x, y, scale] of [['cloud-b', -300, -110, 2.4], ['cloud-c', 310, -96, 2.6]] as const) stage.put(`${name}-${SHOWERS}`, x, y, { middle: true, scale })
    if (dark > 0.5) rain(stage, t, 0.6 * during(t, CUES.turns, CUES.falls))
    const [pose, up] = isDrop ? ['willie-idle', 30 * after(t, CUES.turns, 0.35) - 190 * sinks] : ['willie-steam', 6 * Math.sin(t * 4)]
    willie(stage, pose, 0, 34 + up, { frame: stage.frame(pose, t), scale: 1.4, shadow: 0 })
    stage.put(`cloud-a-${SHOWERS}`, 0, 62, { middle: true, scale: 4.6 * swell, scaleY: 1 / swell })
    stage.wash('#39486b', 0.42 * dark, 'multiply')
    if (isDrop) stage.splash(0, -40, t - CUES.turns, { count: 20, reach: 190, height: 220, size: 3.4, seed: 71, floor: false })
    stage.vignette(between(0.3, 0.6, dark))
    stage.flash(Math.max(0.7 * after(t, CUES.turns, 0.3), 1 - ease(t, CUES.cloud, CUES.cloud + 0.5)), '#eef4fb')
  })
}

/** Down he comes, to where the city takes over. */
function falls(stage: Stage, t: number) {
  const age = t - CUES.falls
  const k = during(t, CUES.falls, CUES.lands)
  const height = 1300 * (1 - k ** 1.25)
  const cameraY = -Math.max(height + 34, 96)
  const hasLanded = t >= CUES.lands
  stage.shoot({ x: 0, y: cameraY, zoom: between(1.12, 0.96, k), shake: 2 + 12 * after(t, CUES.lands, 0.4), needs: 380 }, t, () => {
    const { brush } = stage
    if (cameraY < -700) sky(stage, t, SHOWERS)
    else town(stage, t, { day: SHOWERS, landmark: 130, tower: -230, trees: 520, clouds: true })
    stage.wash('#5a6d90', 0.4, 'multiply')
    // The air going by
    brush.save()
    brush.strokeStyle = '#cfe4fb'
    brush.lineCap = 'round'
    for (let i = 0; i < 30; i++) {
      const y = stage.bottom + 60 - ((chance(i, 31) * 900 + age * 1500) % (stage.bottom - stage.top + 200))
      brush.globalAlpha = 0.5 * chance(i, 32) * (1 - after(k, 1, 1))
      brush.lineWidth = 1 + 2 * chance(i, 33)
      brush.beginPath()
      brush.moveTo(between(stage.left, stage.right, chance(i, 30)), y)
      brush.lineTo(between(stage.left, stage.right, chance(i, 30)), y + 70)
      brush.stroke()
    }
    brush.restore()
    stage.put(`puddle-${SHOWERS}`, 0, 12, { scale: 1.5 })
    if (!hasLanded) {
      const curls = k > 0.55
      const pose = curls ? 'willie-spin' : 'willie-fall'
      willie(stage, pose, 10 * Math.sin(age * 3), height, { frame: curls ? Math.floor(age * 26) % 8 : Math.min(4, Math.floor(age * 5)), scale: 1.6 })
    }
    rain(stage, t, 0.55)
    stage.splash(0, 4, t - CUES.lands, { count: 70, reach: 330, height: 520, size: 6, seed: 72 })
    stage.ripples(0, 6, t - CUES.lands, { reach: 240 })
    fringe(stage, SHOWERS, 0)
    stage.vignette(0.45)
    stage.flash(0.4 * after(age, 0, 0.25), '#cfe4fb')
    stage.wash('#8dbdf6', ease(t, CUES.pipe - 0.16, CUES.pipe))
  })
}

/** Below the street again, where there is plenty of company now. */
function throughThePipes(stage: Stage, t: number) {
  const age = t - CUES.pipe
  const scale = 1.75
  const x = between(-330, 360, during(age, 0, 2.5)) + 46 * Math.sin(age * 2.6)
  stage.shoot({ zoom: 1.02, shake: 1.2, needs: 420 }, t, () => {
    stage.tile(`earth-${SHOWERS}`, -320, -age * 520)
    stage.wash('#0a1030', 0.24)
    stage.glow(0, 0, 460, '#4b86e1', 0.5)
    main(stage, t, 0, scale, -age * 520, [{ level: 1, flow: age * 300 }], () => {
      swimmers(stage, t, 0, scale, { count: 14, flow: age * 120, size: 0.66, crowd: 0.8 })
      // The murk of the street stays behind, as he goes by
      for (let i = 0; i < 16; i++) {
        const k = (age * 1.3 + chance(i, 120)) % 1
        stage.put('droplet', x - 30 - 170 * k, (chance(i, 121) - 0.5) * 60 * (1 + k), { middle: true, scale: 0.8 + chance(i, 122), alpha: 1 - k })
      }
      willie(stage, 'willie-jump', x, -52 + 12 * Math.sin(age * 4), { frame: 2, scale: 1.12, turn: 0.5 + 0.16 * Math.sin(age * 5), shadow: 0 })
    })
    rush(stage, t, 0.3)
    stage.vignette(0.5)
    stage.flash(Math.max(1 - ease(age, 0, 0.35), easeIn(t, CUES.tap - 0.3, CUES.tap)), '#cfe4fb')
  })
}

/** An old tap, a clean glass, and somebody we know. */
function backToYou(stage: Stage, t: number) {
  const [mx, my] = [0, -132]
  const [foot, glass] = [206, 1.05]
  const SUN = [132, -104] as const
  const age = t - CUES.letsGo
  const swell = between(0.2, 1, ease(t, CUES.tap + 0.5, CUES.letsGo - 0.3))
  const tremble = t > CUES.letsGo - 0.6 && age < 0 ? 1.5 * Math.sin(t * 52) : 0
  const rim = foot - 222 * glass + 8
  const since = t - CUES.plop
  const fallen = age > 0 ? (rim + 20 - my - 66) * during(age, 0, CUES.plop - CUES.letsGo) ** 2 : 0
  // Up he comes, and he looks as if nothing had happened
  const pops = since < 0.1 ? 0 : easeOut(since, 0.1, 0.45) * (1 + 0.16 * Math.sin((since - 0.1) * 13) * Math.exp(-(since - 0.1) * 4))
  const wobble = 0.05 * Math.sin(since * 24) * after(since, 0, 0.9)
  stage.shoot({ x: 0, y: 6, zoom: between(0.93, 1.02, ease(t, CUES.tap, CUES.title)), shake: 3 * after(since, 0, 0.3), needs: 330 }, t, () => {
    const { brush } = stage
    const light = brush.createLinearGradient(0, stage.top, 0, stage.bottom)
    light.addColorStop(0, '#f7e3b0')
    light.addColorStop(1, '#f3b98a')
    brush.fillStyle = light
    brush.fillRect(stage.left, stage.top, stage.right - stage.left, stage.bottom - stage.top)
    rays(stage, ...SUN, t, '#fff6dc', 0.4)
    stage.cover('paper')
    sun(stage, t, MORNING, { x: SUN[0], y: SUN[1], scale: 1.4, mood: since > 0 ? 'cheering' : 'face' })
    // What the glass stands on
    brush.fillStyle = '#9a5f3e'
    brush.fillRect(stage.left, foot - 14, stage.right - stage.left, 90)
    brush.fillStyle = '#c27f52'
    brush.fillRect(stage.left, foot - 14, stage.right - stage.left, 9)
    brush.strokeStyle = '#151a2e'
    brush.lineWidth = 3
    brush.beginPath()
    brush.moveTo(stage.left, foot - 14)
    brush.lineTo(stage.right, foot - 14)
    brush.stroke()

    const tap = 1.2
    stage.put('tap', mx + (TAP.width / 2 - TAP.mouth[0]) * tap, my + (TAP.height - TAP.mouth[1]) * tap, { scale: tap })
    if (since < 0) {
      stage.glow(mx, my + 34 + fallen, 80, '#7db0f2', 0.4)
      stage.put('last-drop', mx + tremble, my + 62 * swell + fallen, { scale: 1.25 * swell, frame: age < 0 ? 0 : 1, scaleY: 1 + 0.1 * during(age, 0, 0.3) })
    }
    stage.put('shadow', 0, foot + 5, { scale: 2, alpha: 0.7 })
    if (since >= 0.1) willie(stage, 'willie-cool', 4, 104 * pops - rim - 130, { frame: stage.frame('willie-cool', since), scale: 1.12, shadow: 0 })
    stage.put('portrait-murk-fixed', 0, foot, { scale: glass, scaleX: 1 + wobble, scaleY: 1 - wobble })
    stage.splash(0, rim + 14, since, { count: 34, reach: 170, height: 300, size: 4.2, seed: 73, floor: false })
    stage.vignette(0.35)
    stage.flash(1 - ease(t, CUES.tap, CUES.tap + 0.45), '#cfe4fb')
  })
}

/* ---- 5. The end ---- */

/** One at a time, from the left to the right. */
const BOWS = ['portrait-drippy-fixed', 'portrait-murk-fixed', 'willie-cool', 'portrait-al-fixed', 'portrait-flusher-fixed', 'portrait-greasy-fixed']

/** What the last words appear on, with everybody taking a bow. */
function theEnd(stage: Stage, t: number) {
  const age = t - CUES.title
  stage.shoot({ shake: 12 * after(t, CUES.title, 0.5) }, t, () => {
    const { brush, left, right, top, bottom } = stage
    const light = brush.createRadialGradient(0, -20, 20, 0, 0, Math.max(right - left, bottom - top) * 0.62)
    light.addColorStop(0, '#8fc4f7')
    light.addColorStop(0.55, '#3f80e0')
    light.addColorStop(1, '#1d4685')
    brush.fillStyle = light
    brush.fillRect(left, top, right - left, bottom - top)
    rays(stage, 0, -20, age, '#eaf5ff', 0.2)
    stage.cover('paper', { scale: 1.4 })
    for (const [x, seed] of [[-300, 41], [0, 42], [300, 43]] as const) stage.splash(x, bottom, age, { count: 50, reach: 330, height: 1000, size: 8, seed })
    const every = Math.min(128, (right - left) / (BOWS.length + 0.4))
    BOWS.forEach((name, i) => {
      const comes = 0.625 + i * 0.156
      const size = (every / 128) * (name === 'willie-cool' ? 1.05 : name === 'portrait-al-fixed' ? 0.74 : name === 'portrait-greasy-fixed' ? 0.72 : 0.54)
      const up = easeOut(age, comes, comes + 0.35)
      stage.put(name, (i - (BOWS.length - 1) / 2) * every, bottom + 6 + 190 * (1 - up) - hopping(age, 10, i * 0.5) * up, { scale: size, frame: stage.frame(name, t) })
    })
    for (let i = 0; i < 26; i++) {
      const y = top + ((chance(i, 45) * 520 + age * (150 + 120 * chance(i, 46))) % (bottom - top + 60)) - 30
      stage.put('droplet', between(left, right, chance(i, 47)), y, { middle: true, scale: 0.9 + 1.2 * chance(i, 48), alpha: 0.7 * during(age, 0.7, 1.4) })
    }
    stage.vignette(0.4)
    stage.flash(after(t, CUES.title, 0.45))
  })
}

export const shotsFor = (ducks: number): readonly Shot[] => [
  { from: 0, film: listen },
  { from: CUES.main, film: comesBack },
  { from: CUES.map, film: valvesOpen },
  { from: CUES.lights, film: lightsOn },
  { from: CUES.dawn, film: dawn },
  { from: CUES.friends[0], film: friends },
  { from: CUES.party, film: (stage, t) => party(stage, t, ducks) },
  { from: CUES.warm, film: rises },
  { from: CUES.cloud, film: inTheCloud },
  { from: CUES.falls, film: falls },
  { from: CUES.pipe, film: throughThePipes },
  { from: CUES.tap, film: backToYou },
  { from: CUES.title, film: theEnd },
]

/** Draws the film as it is at a time, for somebody who has caught this many ducks. */
export function filmFor(ducks: number): Shot['film'] {
  const shots = shotsFor(ducks)
  return (stage, t) => showing(shots, stage, t)
}

/* ---- Who and what is in it ---- */

const FIRST_CAST: Cast = {
  // This one takes the longest by far, so it goes first
  'town-wide': 2,
  'paper': 2, 'shadow': 1, 'logo': 3, 'firefly': 2, 'drip': 3.5,
  'main': 3, 'gate': 3, 'housing': 3, 'wheel': 2,
  ...landscape(NIGHT, 2),
  'street-lamp': 2, 'street-lamp-out': 2, 'sun-face-5': 4, 'sun-cheering-5': 4,
}

const withoutTower = (day: number): Cast => Object.fromEntries(Object.entries(landscape(day, 1.5)).filter(([name]) => !name.includes('tower')))

const LATER_CAST: Cast = {
  ...landscape(MORNING, 2),
  'sun-face-1': 4, 'sun-cheering-1': 4, 'bird': 2.5,
  'willie-idle': 4, 'willie-cool': 4, 'willie': 3, 'willie-jump': 3, 'willie-fall': 3.5, 'willie-land': 3, 'willie-spin': 3.5, 'puff': 2, 'droplet': 4,
  ...Object.fromEntries(FRIENDS.map(({ portrait }) => [portrait, 2.5])),
  ...landscape(2, 1.5), ...withoutTower(3), ...withoutTower(4),
  'river-3': 1.5, 'sun-cheering-2': 3, 'sun-cheering-3': 3, 'sun-cheering-4': 3,
  'jet-willie-cool': 1.5,
  'hydrant-open': 3.5, 'laughing-hydrant': 2.5, 'laughing-meter': 3, 'laughing-roots': 2, 'rubber-duck': 2,
  'willie-steam': 4, 'goose': 2.5, 'puddle-2': 3, 'rain': 2, 'tap': 3, 'last-drop': 3,
}

/** From here on, the film needs the second half of the cast. */
export const SECOND_HALF = CUES.dawn

/** The two halves of the cast, with how large each has to be drawn for a screen where the picture is `pixels` high. */
export const castFor = (pixels: number) => ({ first: sized(FIRST_CAST, pixels), later: sized(LATER_CAST, pixels) })

export const SHADOWS = [['wheel', SHUT]] as const
