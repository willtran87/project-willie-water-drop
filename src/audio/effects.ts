import { drop, INSTRUMENTS, noise, tone, type InstrumentName } from './instruments'
import { getMixer } from './mixer'
import { currentKey } from './music'
import { frequency, pitchOf } from './notation'

/** `key` is the keynote of the music, so that chimes and fanfares fit in with it. */
type Sound = (out: AudioNode, at: number, key: number) => void

/** Plays notes given as [seconds from now, semitones above the keynote, length]. */
const phrase = (instrument: InstrumentName, level: number, notes: [after: number, step: number, length?: number][]): Sound =>
  (out, at, key) => {
    for (const [after, step, length = 0.2] of notes) {
      INSTRUMENTS[instrument](out, at + after, frequency(key + step), length, level)
    }
  }

// The band plays these as well
const milestone = phrase('marimba', 0.22, [[0, 12], [0.09, 19]])
const checkpoint = phrase('trumpet', 0.2, [[0, 7, 0.07], [0.1, 12, 0.07], [0.2, 16, 0.26]])
const goal = phrase('trumpet', 0.2, [[0, 7, 0.06], [0.09, 12, 0.06], [0.18, 16, 0.06], [0.27, 19, 0.12], [0.43, 24, 0.4]])
const question = phrase('marimba', 0.24, [[0, 7], [0.16, 12], [0.32, 14]])
const right = phrase('marimba', 0.25, [[0, 12], [0.09, 16], [0.18, 19], [0.27, 24], [0.27, 16]])
const wrong = phrase('trombone', 0.24, [[0, 3, 0.16], [0.24, -1, 0.34]])
// Wah, wah, wah, waaah
const oops = phrase('trombone', 0.24, [[0.5, -5, 0.17], [0.76, -6, 0.17], [1.02, -7, 0.17], [1.28, -8, 0.75]])
const fanfare = phrase('trumpet', 0.17, [
  [0, 7, 0.09], [0.14, 7, 0.09], [0.28, 7, 0.09],
  [0.42, 12, 0.3], [0.42, 7, 0.3], [0.42, 4, 0.3],
  [0.78, 14, 0.12], [0.78, 7, 0.12],
  [0.96, 16, 0.8], [0.96, 12, 0.8], [0.96, 7, 0.8],
])
const sparkle = phrase('marimba', 0.12, [[0.96, 24], [1.05, 28], [1.14, 31], [1.23, 36]])

const EFFECTS = {
  jump(out, at) {
    drop(out, at, 330, 0.38, 0.13)
    noise(out, at, { filter: 'bandpass', pitch: 1400, to: 3200, decay: 0.12, level: 0.05 })
  },
  /** The second jump of a double, higher than the first. */
  jumpAgain(out, at) {
    drop(out, at, 480, 0.33, 0.11)
    drop(out, at + 0.07, 760, 0.18, 0.1)
    noise(out, at, { filter: 'bandpass', pitch: 2200, to: 4500, decay: 0.14, level: 0.05 })
  },
  land(out, at) {
    tone(out, at, { pitch: 230, to: 120, glide: 0.06, decay: 0.1, level: 0.14 })
    noise(out, at, { filter: 'bandpass', pitch: 1800, to: 900, decay: 0.09, level: 0.05 })
  },
  /** Running through a puddle. */
  splash(out, at) {
    noise(out, at, { filter: 'bandpass', pitch: 1100, to: 3400, focus: 0.6, attack: 0.012, decay: 0.2, level: 0.1 })
    for (let i = 0; i < 3; i++) drop(out, at + 0.03 + i * 0.045, 480 + Math.random() * 520, 0.08, 0.06)
  },
  /** The jet truck moving over to the other lane. */
  changeLane(out, at) {
    noise(out, at, { filter: 'bandpass', pitch: 700, to: 3000, focus: 1.1, attack: 0.05, decay: 0.4, level: 0.24 })
    tone(out, at, { pitch: 110, to: 210, glide: 0.18, attack: 0.02, decay: 0.3, level: 0.26 })
  },
  hit(out, at, key) {
    tone(out, at, { pitch: 170, to: 45, glide: 0.16, decay: 0.32, level: 0.5 })
    noise(out, at, { filter: 'lowpass', pitch: 5000, to: 350, attack: 0.004, decay: 0.55, level: 0.32 })
    for (let i = 0; i < 5; i++) drop(out, at + 0.12 + i * 0.07, 450 + Math.random() * 700, 0.13, 0.06)
    oops(out, at, key)
  },
  /** Every hundred points of a bonus run, which has no valves to pass. */
  milestone,
  /** Passing a valve that a run can carry on from. */
  checkpoint,
  goal,
  question,
  /** Each number, on the way back from a pause. */
  tick: (out, at) => INSTRUMENTS.woodblock(out, at, 880, 0, 0.22),
  right(out, at, key) {
    right(out, at, key)
    for (let i = 0; i < 6; i++) drop(out, at + 0.17 * (i + 1), 500 + i * 90, 0.09, 0.07)
  },
  wrong,
  cleared(out, at, key) {
    fanfare(out, at, key)
    sparkle(out, at, key)
    INSTRUMENTS.kick(out, at + 0.96, 0, 0, 0.4)
  },
  /** A large vehicle rushing past, from right to left. */
  pass(out, at) {
    const place = out.context.createStereoPanner()
    place.pan.setValueAtTime(0.8, at)
    place.pan.linearRampToValueAtTime(-0.8, at + 0.9)
    place.connect(out)
    noise(place, at, { filter: 'bandpass', pitch: 900, to: 260, focus: 0.6, attack: 0.4, decay: 0.7, level: 0.2 })
    tone(place, at, { wave: 'triangle', pitch: 125, to: 88, glide: 0.7, attack: 0.4, decay: 0.6, level: 0.12 })
  },

  /** Choosing something. */
  press(out, at) {
    drop(out, at, 520, 0.2, 0.06)
  },
  /** Moving between choices with the arrow keys. */
  move(out, at) {
    drop(out, at, 760, 0.09, 0.035)
  },
  /** Water filling the screen, then running out of it. */
  fill(out, at) {
    noise(out, at, { filter: 'lowpass', pitch: 250, to: 2200, attack: 0.3, decay: 0.35, level: 0.32 })
    for (let i = 0; i < 5; i++) drop(out, at + i * 0.08, 220 + i * 70, 0.08, 0.08)
  },
  drain(out, at) {
    noise(out, at, { filter: 'lowpass', pitch: 2000, to: 200, attack: 0.05, decay: 0.75, level: 0.3 })
    for (let i = 0; i < 6; i++) {
      tone(out, at + 0.1 + i * 0.085, { pitch: 420 - i * 45, to: 250 - i * 25, glide: 0.06, decay: 0.1, level: 0.08 })
    }
  },
} satisfies Record<string, Sound>

export type Effect = keyof typeof EFFECTS

const lastPlayed: Partial<Record<Effect, number>> = {}

export function play(effect: Effect) {
  const mixer = getMixer()
  if (!mixer) return
  const now = mixer.context.currentTime
  // Twice at once is only louder. React's strict mode does that on purpose.
  if (now - (lastPlayed[effect] ?? -1) < 0.04) return
  lastPlayed[effect] = now
  try {
    EFFECTS[effect](mixer.effects, now, pitchOf(currentKey()))
  } catch {
    // Ignore WebAudio scheduling errors so gameplay never crashes
  }
}
