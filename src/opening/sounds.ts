import { drop, INSTRUMENTS, noise, rainfall, tone } from '../audio/instruments'
import { CUES, LIGHTNING } from './script'

// Everything that can be heard in the opening besides the music.

export type Sound = (out: AudioNode, at: number) => void

/** A drip in an empty place, which answers from further and further away. */
export const drip = (out: AudioNode, at: number, level = 0.5) => {
  for (const [after, share] of [[0, 1], [0.27, 0.3], [0.56, 0.13], [0.88, 0.06]]) drop(out, at + after, 700, level * share, 0.09)
}

/** Water that runs for a while. */
export const stream = (out: AudioNode, at: number, seconds: number, level: number) => {
  noise(out, at, { filter: 'bandpass', pitch: 480, focus: 0.6, attack: seconds * 0.35, hold: seconds * 0.6, decay: 0.3, level })
  noise(out, at, { filter: 'bandpass', pitch: 1500, focus: 0.8, attack: seconds * 0.4, hold: seconds * 0.55, decay: 0.3, level: level * 0.35 })
  for (let after = seconds * 0.2; after < seconds; after += 0.06 + Math.random() * 0.12) drop(out, at + after, 380 + Math.random() * 700, level * 0.5, 0.06)
}

/** Old iron that doesn't want to move. */
export const creak = (out: AudioNode, at: number, pitch: number) => {
  for (let i = 0; i < 22; i++) {
    const when = at + 0.36 * (i / 22) ** 1.4
    tone(out, when, { wave: 'sawtooth', pitch: pitch * (1 + 0.5 * Math.sin((i / 22) * 3)) * (0.96 + Math.random() * 0.08), decay: 0.035, level: 0.13 })
    noise(out, when, { filter: 'bandpass', pitch: pitch * 7, focus: 9, decay: 0.03, level: 0.4 })
  }
  tone(out, at + 0.03, { wave: 'square', pitch: pitch * 5, to: pitch * 6.8, glide: 0.3, attack: 0.05, hold: 0.16, decay: 0.12, level: 0.018 })
}

/** A wheel that turns faster and faster. */
const spin: Sound = (out, at) => {
  const seconds = CUES.slam - 18.6
  for (let i = 0; i < 40; i++) {
    const k = Math.sqrt(i / 40)
    noise(out, at + seconds * k, { filter: 'bandpass', pitch: 1300 + 1500 * k, focus: 5, decay: 0.035, level: 0.12 + 0.2 * k })
  }
  tone(out, at, { wave: 'sawtooth', pitch: 55, to: 150, glide: seconds, attack: seconds * 0.8, hold: seconds * 0.15, decay: 0.06, level: 0.09 })
}

export const thud = (out: AudioNode, at: number, level: number) => {
  tone(out, at, { pitch: 95, to: 31, glide: 0.28, decay: 0.75, level })
  noise(out, at, { filter: 'lowpass', pitch: 500, to: 70, decay: 0.35, level: level * 0.7 })
}

/** Iron on iron, in a pipe that goes on for miles. */
export const slam = (out: AudioNode, at: number, level: number) => {
  thud(out, at, level)
  noise(out, at, { filter: 'highpass', pitch: 2200, decay: 0.12, level: level * 0.45 })
  // Metal rings at pitches that don't belong together
  for (const [part, seconds, share] of [[1, 1.7, 0.3], [1.51, 1.3, 0.2], [2.76, 0.9, 0.16], [5.4, 0.5, 0.1], [8.93, 0.25, 0.07]]) {
    tone(out, at, { wave: 'triangle', pitch: 138 * part, attack: 0.001, decay: seconds, level: level * share })
  }
}

/** A street lamp going out. */
export const clunk = (out: AudioNode, at: number) => {
  tone(out, at, { wave: 'square', pitch: 190, to: 62, glide: 0.05, decay: 0.12, level: 0.2 })
  noise(out, at, { filter: 'bandpass', pitch: 2600, focus: 2, decay: 0.05, level: 0.3 })
  tone(out, at + 0.02, { wave: 'sawtooth', pitch: 120, to: 38, glide: 0.5, decay: 0.5, level: 0.05 })
}

/** A pair of eyes opening. */
const blink = (out: AudioNode, at: number, pitch: number) => {
  INSTRUMENTS.pizzicato(out, at, pitch, 0.1, 0.2)
  INSTRUMENTS.woodblock(out, at, pitch * 4, 0.1, 0.05)
}

export const thunder = (out: AudioNode, at: number, level: number) => {
  noise(out, at, { filter: 'highpass', pitch: 1400, decay: 0.16, level: level * 0.5 })
  noise(out, at + 0.05, { filter: 'lowpass', pitch: 1500, to: 60, decay: 3.4, level })
  for (let i = 0; i < 5; i++) noise(out, at + 0.2 + i * 0.27 + Math.random() * 0.15, { filter: 'lowpass', pitch: 260, to: 50, attack: 0.06, decay: 0.8, level: level * (0.7 - i * 0.11) })
  tone(out, at, { pitch: 62, to: 28, glide: 1.4, decay: 2, level: level * 0.7 })
}

/** Ho, ho, ho, from somebody very large. */
const laugh = (out: AudioNode, at: number, pitch: number, pan: number) => {
  const side = out.context.createStereoPanner()
  side.pan.value = pan
  side.connect(out)
  for (let i = 0; i < 4; i++) INSTRUMENTS.trombone(side, at + i * 0.2, pitch * (1 - i * 0.045), 0.1, 0.17)
}

const heartbeat = (out: AudioNode, at: number, level: number) => {
  tone(out, at, { pitch: 70, to: 40, glide: 0.09, decay: 0.2, level })
  tone(out, at + 0.24, { pitch: 60, to: 36, glide: 0.09, decay: 0.24, level: level * 0.7 })
}

export const whoosh = (out: AudioNode, at: number, seconds: number, level: number) =>
  noise(out, at, { filter: 'bandpass', pitch: 260, to: 3400, focus: 0.9, attack: seconds * 0.8, decay: seconds * 0.4, level })

/** Cymbals played with soft sticks, louder and louder up to a moment. */
export const swell = (out: AudioNode, until: number, seconds: number, level: number) =>
  noise(out, until - seconds, { filter: 'highpass', pitch: 3400, attack: seconds, decay: 0.12, level })

export const splash = (out: AudioNode, at: number, level: number) => {
  noise(out, at, { filter: 'bandpass', pitch: 700, to: 4200, focus: 0.5, attack: 0.01, decay: 0.5, level })
  tone(out, at, { pitch: 180, to: 60, glide: 0.12, decay: 0.2, level: level * 1.2 })
  for (let i = 0; i < 9; i++) drop(out, at + 0.08 + i * 0.05 + Math.random() * 0.03, 420 + Math.random() * 900, level * 0.4, 0.07)
}

/** A valve that opens under a lot of water. */
export const gush = (out: AudioNode, at: number, level: number) => {
  whoosh(out, at - 0.13, 0.13, level * 0.5)
  thud(out, at, level)
  noise(out, at, { filter: 'lowpass', pitch: 900, to: 6500, attack: 0.03, hold: 0.12, decay: 0.75, level: level * 0.55 })
  for (let i = 0; i < 10; i++) drop(out, at + 0.2 + i * 0.05, 380 + Math.random() * 900, level * 0.16, 0.06)
}

export const jump = (out: AudioNode, at: number) => {
  drop(out, at, 330, 0.24, 0.13)
  noise(out, at, { filter: 'bandpass', pitch: 1400, to: 3200, decay: 0.12, level: 0.04 })
}

const engine: Sound = (out, at) => {
  const seconds = CUES.leap - CUES.truck
  for (const [part, level] of [[1, 0.13], [1.5, 0.06], [2.01, 0.05]]) {
    tone(out, at, { wave: 'sawtooth', pitch: 46 * part, to: 118 * part, glide: seconds, attack: 0.15, hold: seconds - 0.3, decay: 0.3, level })
  }
  noise(out, at, { filter: 'lowpass', pitch: 420, attack: 0.2, hold: seconds - 0.4, decay: 0.3, level: 0.1 })
}

const honk: Sound = (out, at) => {
  for (const after of [0, 0.22]) for (const pitch of [349, 440]) tone(out, at + after, { wave: 'square', pitch, attack: 0.01, hold: after ? 0.24 : 0.08, decay: 0.05, level: 0.045 })
}

const EYES_OPEN = [42.5, 43.125, 43.75, 44.06, 44.3, 44.38, 44.5, 44.6, 44.7, 44.8, 44.9]
const RAIN_STOPS = CUES.valves[0]
const HOPS = [59.36, 62.04, 63.52, 64.56, 65.9, 67.06, 68.42, 68.9, 69.56, 70.88, 71.38, 72.06]

/** All of them, by the time they are heard. They are made afresh for every showing, as each of them has rain of its own. */
export function sounds(): (readonly [at: number, sound: Sound])[] {
  let rain: ReturnType<typeof rainfall> | undefined
  // It hears right away when to stop, as nobody may be there to say so by then
  const rainAt = (when: number, out: AudioNode, at: number) => {
    if (!rain) {
      rain = rainfall(out, at, 0.075)
      rain.stop(at + CUES.valves[0] - when)
    }
    return rain
  }
  const patter: number[] = []
  for (let at: number = CUES.storm; at < RAIN_STOPS; at += 0.12) patter.push(at)

  return [
    [0, (out, at) => tone(out, at, { pitch: 55, attack: 2, hold: 1, decay: 2.4, level: 0.07 })],
    [CUES.drip, (out, at) => drip(out, at)],
    [CUES.drip + 1.25, (out, at) => drip(out, at)],
    // The moon snores
    ...[5.6, 8.1].flatMap(when => [
      [when, (out: AudioNode, at: number) => noise(out, at, { filter: 'bandpass', pitch: 230, to: 340, focus: 5, attack: 0.5, decay: 0.3, level: 0.11 })],
      [when + 1, (out: AudioNode, at: number) => tone(out, at, { pitch: 620, to: 470, glide: 0.6, attack: 0.15, decay: 0.5, level: 0.012 })],
    ] as const),
    [CUES.descent, (out, at) => whoosh(out, at, 2.6, 0.06)],
    [CUES.descent + 1, (out, at) => stream(out, at, CUES.wheel - CUES.descent - 1, 0.17)],
    [CUES.wheel, (out, at) => noise(out, at, { filter: 'lowpass', pitch: 180, attack: 0.6, hold: 3, decay: 1, level: 0.12 })],
    [17.5, (out, at) => creak(out, at, 62)],
    [18.125, (out, at) => creak(out, at, 74)],
    [18.6, spin],
    [CUES.gate, (out, at) => stream(out, at, CUES.slam - CUES.gate, 0.14)],
    [CUES.slam - 1, (out, at) => swell(out, at + 1, 1, 0.1)],
    [CUES.slam, (out, at) => slam(out, at, 0.6)],
    [CUES.slam + 0.08, (out, at) => { for (let i = 0; i < 7; i++) drop(out, at + i * 0.08, 620 - i * 60, 0.13, 0.08) }],
    ...CUES.slams.flatMap(when => [
      [when - 0.4, (out: AudioNode, at: number) => whoosh(out, at, 0.36, 0.1)],
      [when, (out: AudioNode, at: number) => slam(out, at, 0.42)],
    ] as const),
    // Nothing is left but the wind
    [CUES.lightsOut - 0.5, (out, at) => {
      noise(out, at, { filter: 'bandpass', pitch: 420, to: 260, focus: 2.4, attack: 2, hold: 5, decay: 3.5, level: 0.1 })
      noise(out, at + 1.4, { filter: 'bandpass', pitch: 760, to: 520, focus: 5, attack: 1.6, hold: 1, decay: 2.6, level: 0.05 })
    }],
    ...CUES.lamps.map(when => [when, clunk] as const),
    [CUES.moonWakes, (out, at) => {
      tone(out, at, { wave: 'triangle', pitch: 310, to: 980, glide: 0.22, attack: 0.02, hold: 0.16, decay: 0.3, level: 0.11, vibrato: true })
      noise(out, at, { filter: 'bandpass', pitch: 900, to: 2800, focus: 1.4, attack: 0.12, decay: 0.2, level: 0.08 })
    }],
    // It hangs on for as long as it can
    ...[35.42, 35.66, 35.86, 36.02, 36.14].map((when, i) => [when, (out: AudioNode, at: number) => tone(out, at, { pitch: 520 + i * 45, to: 640 + i * 60, glide: 0.08, attack: 0.02, decay: 0.09, level: 0.05 })] as const),
    [CUES.falls, (out, at) => {
      drop(out, at, 520, 0.3, 0.08)
      tone(out, at + 0.08, { pitch: 1750, to: 330, glide: 1.12, attack: 0.1, hold: 0.95, decay: 0.08, level: 0.06, vibrato: true })
      whoosh(out, at + 0.2, 1, 0.09)
    }],
    [CUES.willie, (out, at) => splash(out, at, 0.42)],
    [CUES.willie + 0.66, (out, at) => {
      tone(out, at, { pitch: 230, to: 120, glide: 0.06, decay: 0.1, level: 0.16 })
      drop(out, at, 420, 0.16, 0.08)
    }],
    [40.6, (out, at) => drip(out, at, 0.12)],
    ...EYES_OPEN.map((when, i) => [when, (out: AudioNode, at: number) => blink(out, at, [131, 139, 156, 147, 165, 175, 185, 196, 208, 220, 233][i])] as const),
    [CUES.storm - 1.3, (out, at) => swell(out, at + 1.3, 1.3, 0.13)],
    ...LIGHTNING.map((when, i) => [when, (out: AudioNode, at: number) => thunder(out, at, [0.48, 0.28, 0.4, 0.36, 0.24][i])] as const),
    // Whoever has been away for a moment may come back in the middle of it
    ...patter.map(when => [when, (out: AudioNode, at: number) => rainAt(when, out, at).patter(at + Math.random() * 0.1)] as const),
    [45.7, (out, at) => laugh(out, at, 98, -0.6)],
    [46.2, (out, at) => laugh(out, at, 131, 0.6)],
    [46.6, (out, at) => laugh(out, at, 82, 0)],
    ...CUES.stomps.map((when, i) => [when, (out: AudioNode, at: number) => thud(out, at, 0.33 + i * 0.035)] as const),
    ...[50.2, 51.2, 52.5, 53.75].map(when => [when, (out: AudioNode, at: number) => heartbeat(out, at, 0.55)] as const),
    [CUES.looksUp, (out, at) => {
      thud(out, at, 0.45)
      tone(out, at, { pitch: 1900, to: 2600, glide: 0.2, attack: 0.005, decay: 0.7, level: 0.03 })
    }],
    [CUES.run - 1.6, (out, at) => swell(out, at + 1.6, 1.6, 0.15)],
    ...HOPS.map(when => [when, jump] as const),
    ...CUES.valves.map(when => [when, (out: AudioNode, at: number) => gush(out, at, 0.36)] as const),
    [CUES.truck, (out, at) => gush(out, at, 0.28)],
    [CUES.truck, engine],
    [CUES.truck + 0.35, honk],
    [73.9, (out, at) => noise(out, at, { filter: 'bandpass', pitch: 2400, focus: 0.5, attack: 0.3, hold: 1.8, decay: 0.4, level: 0.09 })],
    [CUES.crash, (out, at) => {
      slam(out, at, 0.32)
      noise(out, at, { filter: 'lowpass', pitch: 5200, to: 300, decay: 1.1, level: 0.28 })
      for (let i = 0; i < 9; i++) INSTRUMENTS.woodblock(out, at + 0.12 + i * 0.09 + Math.random() * 0.05, 300 + Math.random() * 700, 0.1, 0.13)
    }],
    [CUES.leap - 1.2, (out, at) => whoosh(out, at, 1.2, 0.22)],
    ...[78, 79.25, 80.3].map(when => [when, (out: AudioNode, at: number) => heartbeat(out, at, 0.4)] as const),
    [CUES.dive, (out, at) => {
      whoosh(out, at, CUES.flood - CUES.dive, 0.24)
      tone(out, at, { pitch: 240, to: 1500, glide: CUES.flood - CUES.dive, attack: 1, hold: 0.8, decay: 0.08, level: 0.03 })
    }],
    [CUES.flood - 1.2, (out, at) => swell(out, at + 1.2, 1.2, 0.15)],
    [CUES.flood, (out, at) => {
      gush(out, at, 0.45)
      noise(out, at, { filter: 'lowpass', pitch: 700, to: 3800, attack: 0.05, hold: 0.95, decay: 0.2, level: 0.28 })
    }],
    [CUES.lastDrip, (out, at) => drip(out, at, 0.55)],
    [CUES.title, (out, at) => {
      thud(out, at, 0.16)
      splash(out, at, 0.18)
      noise(out, at, { filter: 'lowpass', pitch: 6500, to: 500, decay: 1.8, level: 0.1 })
    }],
  ]
}
