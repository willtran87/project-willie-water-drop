import { drop, INSTRUMENTS, noise, tone, type InstrumentName } from './instruments'
import { getMixer } from './mixer'
import { chordNow, currentKey } from './music'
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

// Every jump goes one note further up the chord, for a couple of octaves
const HIGHEST_STEP = 7
let step = -1

/** Willie joins in with the band, with a note that fits whatever it is playing. */
function joinIn(out: AudioNode, at: number, up: number) {
  step = (step + 1) % HIGHEST_STEP
  const chord = chordNow()
  const note = step + up
  INSTRUMENTS.marimba(out, at, frequency(chord[note % chord.length] + 12 * Math.floor(note / chord.length)), 0.2, 0.15)
}

const EFFECTS = {
  jump(out, at) {
    joinIn(out, at, 0)
    drop(out, at, 330, 0.38, 0.13)
    noise(out, at, { filter: 'bandpass', pitch: 1400, to: 3200, decay: 0.12, level: 0.05 })
  },
  /** The second jump of a double, higher than the first. */
  jumpAgain(out, at) {
    joinIn(out, at, 2)
    drop(out, at, 480, 0.33, 0.11)
    drop(out, at + 0.07, 760, 0.18, 0.1)
    noise(out, at, { filter: 'bandpass', pitch: 2200, to: 4500, decay: 0.14, level: 0.05 })
  },
  land(out, at) {
    tone(out, at, { pitch: 230, to: 120, glide: 0.06, decay: 0.1, level: 0.14 })
    noise(out, at, { filter: 'bandpass', pitch: 1800, to: 900, decay: 0.09, level: 0.05 })
  },
  /** A hydrant swallowing hard as its lid pops off. */
  gulp(out, at) {
    tone(out, at, { pitch: 300, to: 130, glide: 0.09, attack: 0.008, decay: 0.11, level: 0.16 })
    drop(out, at + 0.09, 190, 0.16, 0.07)
    tone(out, at + 0.03, { wave: 'triangle', pitch: 620, to: 980, glide: 0.05, attack: 0.002, decay: 0.09, level: 0.07 })
  },
  /** The lid coming down again. */
  clink(out, at) {
    for (const [after, pitch] of [[0, 1480], [0.07, 1720]]) tone(out, at + after, { wave: 'triangle', pitch, attack: 0.001, decay: 0.09, level: 0.05 })
  },
  /** Somebody made of water being poked in the tummy. */
  boing(out, at) {
    for (const [i, pitch] of [190, 340, 240, 300].entries()) {
      tone(out, at + i * 0.075, { wave: 'triangle', pitch, to: pitch * 1.7, glide: 0.07, attack: 0.004, decay: 0.12, level: 0.16 - i * 0.03 })
    }
    drop(out, at + 0.05, 420, 0.2, 0.1)
  },
  /** Aah, aaah, choo. */
  sneeze(out, at) {
    for (const [after, pitch, length] of [[0, 330, 0.16], [0.3, 370, 0.3]]) {
      tone(out, at + after, { wave: 'triangle', pitch, to: pitch * 1.35, glide: length, attack: 0.05, hold: length * 0.5, decay: 0.12, level: 0.11 })
    }
    noise(out, at + 0.7, { filter: 'bandpass', pitch: 4200, to: 900, focus: 0.6, attack: 0.006, decay: 0.42, level: 0.34 })
    tone(out, at + 0.72, { wave: 'triangle', pitch: 640, to: 190, glide: 0.16, attack: 0.004, decay: 0.24, level: 0.18 })
  },
  /** A water tower letting some air out. */
  burp(out, at) {
    for (let i = 0; i < 13; i++) {
      const pitch = 82 + 26 * Math.sin((i / 12) * Math.PI) + Math.random() * 6
      tone(out, at + 0.4 + i * 0.036, { wave: 'triangle', pitch, to: pitch * 0.7, glide: 0.03, attack: 0.003, decay: 0.05, level: 0.36 })
      noise(out, at + 0.4 + i * 0.036, { filter: 'bandpass', pitch: 340 + 160 * Math.sin((i / 12) * Math.PI), focus: 1.6, decay: 0.045, level: 0.2 })
    }
    drop(out, at + 0.95, 210, 0.16, 0.09)
  },
  /** A jet of water, straight up. */
  squirt(out, at) {
    noise(out, at, { filter: 'bandpass', pitch: 1300, to: 4200, focus: 0.7, attack: 0.03, hold: 0.18, decay: 0.35, level: 0.17 })
    for (let i = 0; i < 6; i++) drop(out, at + 0.2 + i * 0.09, 500 + Math.random() * 600, 0.1, 0.06)
  },
  /** The horn of the jet truck. */
  toot: phrase('clarinet', 0.2, [[0, 7, 0.09], [0.15, 7, 0.24], [0, 3, 0.09], [0.15, 3, 0.24]]),
  /** A goose going over. */
  honk(out, at) {
    for (const [after, pitch] of [[0, 392], [0.19, 370]]) {
      noise(out, at + after, { filter: 'bandpass', pitch: 1150, focus: 3, attack: 0.012, decay: 0.12, level: 0.05 })
      tone(out, at + after, { wave: 'sawtooth', pitch, to: pitch * 1.32, glide: 0.05, attack: 0.012, hold: 0.04, decay: 0.09, level: 0.05 })
      tone(out, at + after, { wave: 'square', pitch: pitch * 0.5, to: pitch * 0.66, glide: 0.05, attack: 0.012, hold: 0.04, decay: 0.08, level: 0.035 })
    }
  },
  /** A landing right on the beat, which the band can't let go by. */
  cymbal(out, at) {
    INSTRUMENTS.ride(out, at, 0, 0, 0.3)
    noise(out, at, { filter: 'highpass', pitch: 5200, attack: 0.002, decay: 0.7, level: 0.09 })
    INSTRUMENTS.kick(out, at, 0, 0, 0.22)
    chordNow('c6').slice(0, 3).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.05 + i * 0.05, frequency(pitch), 0.2, 0.06))
  },
  /** A rubber duck, caught in both hands. */
  squeak(out, at) {
    for (const [after, pitch, level] of [[0, 760, 0.1], [0.13, 980, 0.12]]) {
      tone(out, at + after, { wave: 'sawtooth', pitch, to: pitch * 1.9, glide: 0.045, attack: 0.006, hold: 0.02, decay: 0.07, level: level * 0.55 })
      tone(out, at + after, { wave: 'triangle', pitch: pitch * 2, to: pitch * 3.6, glide: 0.045, attack: 0.006, hold: 0.02, decay: 0.07, level })
      noise(out, at + after, { filter: 'bandpass', pitch: 3200, focus: 2, attack: 0.004, decay: 0.05, level: 0.05 })
    }
    chordNow('c6').concat(chordNow('c7')[0]).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.24 + i * 0.07, frequency(pitch), 0.2, 0.1))
  },
  /** A leaky tap, which keeps better time than it should, and is in tune as well. */
  leak(out, at) {
    drop(out, at, frequency(chordNow('c6')[0]) / 1.5, 0.2, 0.07)
  },
  /** A rusty handle going round, and what a relief that is. */
  shutOff(out, at) {
    for (const [i, pitch] of [820, 980, 1180].entries()) {
      tone(out, at + i * 0.075, { wave: 'sawtooth', pitch, to: pitch * 1.3, glide: 0.05, attack: 0.012, decay: 0.05, level: 0.04 })
    }
    INSTRUMENTS.woodblock(out, at + 0.24, 520, 0, 0.3)
    chordNow('c5').concat(chordNow('c6')[0]).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.28 + i * 0.06, frequency(pitch), 0.2, 0.13))
  },
  /** A puff of steam, which is as close as it gets to a jump. */
  puff(out, at) {
    joinIn(out, at, 1)
    noise(out, at, { filter: 'bandpass', pitch: 900, to: 3800, focus: 0.7, attack: 0.02, hold: 0.03, decay: 0.24, level: 0.16 })
  },
  /** A block of ice giving up on flying. */
  plunge(out, at) {
    tone(out, at, { wave: 'triangle', pitch: 1500, to: 380, glide: 0.11, attack: 0.004, decay: 0.12, level: 0.14 })
  },
  /** And how that ends. */
  slam(out, at) {
    INSTRUMENTS.kick(out, at, 0, 0, 0.4)
    noise(out, at, { filter: 'highpass', pitch: 3000, attack: 0.001, decay: 0.09, level: 0.16 })
    for (const [i, pitch] of [2350, 3140, 2790, 3950].entries()) tone(out, at + 0.012 + i * 0.035, { wave: 'sine', pitch, to: pitch, glide: 0.01, attack: 0.001, decay: 0.16, level: 0.05 })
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
  /** Something large on its way up through the path. */
  rumble(out, at) {
    for (let i = 0; i < 7; i++) {
      noise(out, at + i * 0.085, { filter: 'lowpass', pitch: 260 + 40 * (i % 3), attack: 0.02, decay: 0.12, level: 0.2 + i * 0.02 })
      tone(out, at + i * 0.085, { pitch: 62 + 9 * (i % 2), to: 48, glide: 0.07, attack: 0.01, decay: 0.1, level: 0.24 })
    }
    tone(out, at + 0.62, { wave: 'triangle', pitch: 150, to: 620, glide: 0.2, attack: 0.01, decay: 0.24, level: 0.2 })
  },
  /** Hee hee hee, with a mouth full of water. */
  giggle(out, at) {
    for (const [i, pitch] of [620, 700, 590, 680, 560, 640].entries()) {
      tone(out, at + 0.1 + i * 0.125, { wave: 'triangle', pitch: pitch * 1.25, to: pitch * 0.86, glide: 0.08, attack: 0.008, hold: 0.015, decay: 0.07, level: 0.15 })
      drop(out, at + 0.14 + i * 0.125, pitch * 0.7, 0.09, 0.05)
    }
  },
  /** A drop letting go of the tap, and then reaching the path. */
  drip: (out, at) => drop(out, at, 700, 0.2, 0.07),
  plop(out, at) {
    drop(out, at, 260, 0.32, 0.12)
    noise(out, at, { filter: 'bandpass', pitch: 1500, to: 3000, focus: 0.7, attack: 0.004, decay: 0.12, level: 0.07 })
  },
  /** Out of breath. */
  pant(out, at) {
    for (let i = 0; i < 4; i++) noise(out, at + i * 0.2, { filter: 'bandpass', pitch: i % 2 ? 900 : 1500, to: i % 2 ? 700 : 1900, focus: 1.4, attack: 0.04, decay: 0.12, level: 0.12 })
  },
  /** A stiff handle going round, and a note to say that it helped. */
  tighten(out, at) {
    for (const [after, pitch] of [[0, 520], [0.11, 690]]) {
      tone(out, at + after, { wave: 'sawtooth', pitch, to: pitch * 1.6, glide: 0.09, attack: 0.008, hold: 0.03, decay: 0.05, level: 0.05 })
      noise(out, at + after, { filter: 'bandpass', pitch: 2600, to: 3400, focus: 4, attack: 0.008, decay: 0.09, level: 0.09 })
    }
    INSTRUMENTS.woodblock(out, at, 440, 0, 0.3)
    chordNow('c5').slice(0, 3).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.2 + i * 0.07, frequency(pitch), 0.2, 0.14))
  },
  /** And coming loose again. */
  unscrew(out, at) {
    for (const [after, pitch] of [[0, 900], [0.1, 680]]) {
      tone(out, at + after, { wave: 'sawtooth', pitch, to: pitch * 0.6, glide: 0.08, attack: 0.008, hold: 0.02, decay: 0.05, level: 0.045 })
    }
  },
  /** Willie sitting down hard, but none the worse for it. */
  bump(out, at) {
    tone(out, at, { pitch: 190, to: 70, glide: 0.12, decay: 0.2, level: 0.4 })
    noise(out, at, { filter: 'lowpass', pitch: 3200, to: 400, attack: 0.004, decay: 0.3, level: 0.2 })
    for (let i = 0; i < 3; i++) drop(out, at + 0.1 + i * 0.07, 500 + Math.random() * 500, 0.11, 0.06)
  },
  /** Not dripping, for the first time in years. */
  relief(out, at) {
    noise(out, at, { filter: 'bandpass', pitch: 1700, to: 500, focus: 0.8, attack: 0.12, hold: 0.1, decay: 0.6, level: 0.14 })
    tone(out, at, { wave: 'triangle', pitch: 520, to: 260, glide: 0.6, attack: 0.08, hold: 0.2, decay: 0.4, level: 0.1 })
    chordNow('c6').concat(chordNow('c7')[0]).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.75 + i * 0.08, frequency(pitch), 0.2, 0.11))
  },
  /** A wave of cloudy water setting off. */
  slosh(out, at) {
    noise(out, at, { filter: 'lowpass', pitch: 420, to: 1500, attack: 0.09, decay: 0.34, level: 0.24 })
    for (let i = 0; i < 3; i++) drop(out, at + 0.1 + i * 0.09, 230 + 60 * i, 0.16, 0.07)
  },
  /** A machine at the treatment plant getting to work. */
  pump(out, at) {
    INSTRUMENTS.kick(out, at, 0, 0, 0.3)
    for (const [i, pitch] of [210, 170, 230].entries()) {
      noise(out, at + 0.05 + i * 0.13, { filter: 'bandpass', pitch: 700 + 200 * i, to: 1900, focus: 1.2, attack: 0.02, decay: 0.09, level: 0.13 })
      tone(out, at + 0.05 + i * 0.13, { wave: 'triangle', pitch, to: pitch * 1.5, glide: 0.07, attack: 0.006, decay: 0.08, level: 0.13 })
    }
  },
  /** Something doing its work in the water, and a note to say that it helped. */
  fizz(out, at) {
    noise(out, at, { filter: 'highpass', pitch: 4200, attack: 0.02, hold: 0.15, decay: 0.5, level: 0.05 })
    for (let i = 0; i < 7; i++) drop(out, at + i * 0.055, 620 + Math.random() * 700, 0.07, 0.045)
    chordNow('c5').slice(0, 3).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.12 + i * 0.07, frequency(pitch), 0.2, 0.13))
  },
  /** A heap of leaves blowing along. */
  rustle(out, at) {
    for (let i = 0; i < 5; i++) noise(out, at + i * 0.07, { filter: 'bandpass', pitch: 3000 + 900 * (i % 2), to: 2200, focus: 0.9, attack: 0.015, decay: 0.07, level: 0.055 })
  },
  /** And being scooped up. */
  scoop(out, at) {
    joinIn(out, at, 2)
    noise(out, at, { filter: 'bandpass', pitch: 1800, to: 5200, focus: 0.8, attack: 0.01, decay: 0.2, level: 0.13 })
    tone(out, at, { wave: 'triangle', pitch: 420, to: 1150, glide: 0.11, attack: 0.006, decay: 0.13, level: 0.12 })
  },
  /** Somebody turning out to be mostly air. */
  shrink(out, at) {
    noise(out, at, { filter: 'bandpass', pitch: 2600, to: 700, focus: 1.4, attack: 0.02, hold: 0.12, decay: 0.3, level: 0.12 })
    for (let i = 0; i < 6; i++) tone(out, at + i * 0.075, { wave: 'triangle', pitch: 520 + 110 * i, to: 460 + 110 * i, glide: 0.05, attack: 0.005, decay: 0.07, level: 0.12 })
  },
  /** A water meter spinning far too fast. */
  whirl(out, at) {
    for (let i = 0; i < 6; i++) tone(out, at + i * 0.045, { wave: 'square', pitch: 900 + 90 * i, to: 1000 + 90 * i, glide: 0.02, attack: 0.002, decay: 0.025, level: 0.03 })
    tone(out, at, { wave: 'triangle', pitch: 260, to: 520, glide: 0.24, attack: 0.03, decay: 0.12, level: 0.08 })
  },
  /** One drop of the trail after another, up and up. */
  ping(out, at) {
    joinIn(out, at, 1)
    drop(out, at, 880, 0.08, 0.05)
  },
  /** For the last time tonight. */
  flush(out, at) {
    INSTRUMENTS.woodblock(out, at, 330, 0, 0.3)
    noise(out, at + 0.04, { filter: 'bandpass', pitch: 1900, to: 320, focus: 0.7, attack: 0.05, hold: 0.25, decay: 0.7, level: 0.24 })
    for (let i = 0; i < 5; i++) drop(out, at + 0.55 + i * 0.09, 420 - 50 * i, 0.13, 0.07)
  },
  /** Something heavy and slippery changing lanes. */
  hop(out, at) {
    tone(out, at, { wave: 'triangle', pitch: 130, to: 300, glide: 0.14, attack: 0.01, decay: 0.15, level: 0.24 })
    noise(out, at + 0.26, { filter: 'lowpass', pitch: 700, to: 220, attack: 0.005, decay: 0.16, level: 0.2 })
  },
  /** Grease letting go of grease. */
  squelch(out, at) {
    for (const [after, pitch] of [[0, 260], [0.09, 170]]) {
      tone(out, at + after, { wave: 'sawtooth', pitch, to: pitch * 0.55, glide: 0.08, attack: 0.008, decay: 0.09, level: 0.06 })
      noise(out, at + after, { filter: 'bandpass', pitch: 620, to: 1500, focus: 2.4, attack: 0.01, decay: 0.1, level: 0.17 })
    }
  },
  /** The jet, a moment at a time for as long as it is on. */
  spray: (out, at) => noise(out, at, { filter: 'bandpass', pitch: 2400, to: 2900, focus: 0.6, attack: 0.05, hold: 0.09, decay: 0.12, level: 0.085 }),
  /** A layer coming off, and a note to say that it helped. */
  scrub(out, at) {
    for (let i = 0; i < 3; i++) noise(out, at + i * 0.1, { filter: 'bandpass', pitch: 1500 + 500 * i, to: 3200, focus: 1.6, attack: 0.02, decay: 0.08, level: 0.12 })
    chordNow('c5').slice(0, 3).forEach((pitch, i) => INSTRUMENTS.marimba(out, at + 0.2 + i * 0.07, frequency(pitch), 0.2, 0.14))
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
