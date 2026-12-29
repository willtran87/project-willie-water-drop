import { drop, INSTRUMENTS, noise, rainfall, tone } from '../audio/instruments'
import { creak, drip, gush, jump, splash, stream, swell, thud, thunder, whoosh, type Sound } from '../opening/sounds'
import { CUES } from './script'

// Everything that can be heard in the ending besides the music.

/** A street lamp coming on, each a little higher than the one before. */
const ping = (out: AudioNode, at: number, pitch: number) => {
  noise(out, at, { filter: 'bandpass', pitch: 2600, focus: 2, decay: 0.04, level: 0.2 })
  INSTRUMENTS.marimba(out, at + 0.02, pitch, 0.2, 0.12)
}

const chirp = (out: AudioNode, at: number, pitch: number) => {
  for (let i = 0; i < 3; i++) tone(out, at + i * 0.11, { pitch, to: pitch * (i % 2 ? 0.86 : 1.22), glide: 0.07, attack: 0.01, decay: 0.07, level: 0.035 })
}

/** A lot of small drops, for as long as the hydrants are open. */
const fountains = (out: AudioNode, at: number, seconds: number) => {
  noise(out, at, { filter: 'bandpass', pitch: 2600, focus: 0.5, attack: 0.8, hold: seconds - 1.6, decay: 0.8, level: 0.05 })
  for (let after = 0.3; after < seconds - 0.5; after += 0.1 + Math.random() * 0.12) drop(out, at + after, 700 + Math.random() * 1200, 0.03 + Math.random() * 0.03, 0.04)
}

const quack = (out: AudioNode, at: number) => {
  tone(out, at, { wave: 'sawtooth', pitch: 520, to: 380, glide: 0.09, attack: 0.008, hold: 0.05, decay: 0.05, level: 0.03 })
}

const hiss = (out: AudioNode, at: number, seconds: number, level: number) =>
  noise(out, at, { filter: 'highpass', pitch: 2600, attack: 0.08, hold: seconds * 0.3, decay: seconds * 0.7, level })

/** Somebody pleased with the way things have turned out. */
const giggle = (out: AudioNode, at: number, pitch: number) => {
  for (let i = 0; i < 4; i++) tone(out, at + i * 0.1, { wave: 'triangle', pitch: pitch * (1 + 0.12 * (i % 2)), to: pitch * 1.2, glide: 0.05, attack: 0.01, decay: 0.07, level: 0.07 })
}

/** All of them, by the time they are heard. `ducks` is how many of the runaways the player has caught. */
export function sounds(ducks: number): (readonly [at: number, sound: Sound])[] {
  let rain: ReturnType<typeof rainfall> | undefined
  // It hears right away when to stop, as nobody may be there to say so by then
  const rainAt = (when: number, out: AudioNode, at: number) => {
    if (!rain) {
      rain = rainfall(out, at, 0.06)
      rain.stop(at + CUES.pipe - when)
    }
    return rain
  }
  const patter: number[] = []
  for (let at: number = CUES.turns; at < CUES.pipe; at += 0.12) patter.push(at)

  return [
    ...CUES.drips.map((when, i) => [when, (out: AudioNode, at: number) => drip(out, at, 0.4 + i * 0.05)] as const),
    // Something is on its way
    [2.6, (out, at) => noise(out, at, { filter: 'lowpass', pitch: 90, to: 420, attack: 3, hold: 0.7, decay: 0.4, level: 0.26 })],
    [CUES.main, (out, at) => stream(out, at, CUES.arrives - CUES.main, 0.2)],
    [CUES.arrives, (out, at) => { thud(out, at, 0.4); splash(out, at, 0.2) }],
    [6.5625, (out, at) => creak(out, at, 78)],
    [6.875, (out, at) => creak(out, at, 96)],
    [CUES.gate, (out, at) => gush(out, at, 0.42)],
    [CUES.gate + 0.1, (out, at) => stream(out, at, 1.2, 0.2)],
    ...CUES.opens.flatMap(when => [
      [when - 0.4, (out: AudioNode, at: number) => whoosh(out, at, 0.36, 0.08)],
      [when, (out: AudioNode, at: number) => gush(out, at, 0.26)],
    ] as const),
    ...CUES.lamps.map((when, i) => [when, (out: AudioNode, at: number) => ping(out, at, [523, 659, 784, 1047][i])] as const),
    [CUES.moon, (out, at) => giggle(out, at, 520)],
    ...[21.2, 22.1, 23.4, 24.2, 25.6, 26.5].map((when, i) => [when, (out: AudioNode, at: number) => chirp(out, at, [2300, 2700, 2100, 2900, 2500, 2200][i])] as const),
    [CUES.sunUp - 1.2, (out, at) => swell(out, at + 1.2, 1.2, 0.1)],
    ...CUES.friends.map(when => [when, (out: AudioNode, at: number) => gush(out, at, 0.2)] as const),
    ...CUES.friends.slice(0, 4).map(when => [when + 0.42, jump] as const),
    ...CUES.friends.map((when, i) => [when + 0.95, (out: AudioNode, at: number) => {
      splash(out, at, 0.12)
      giggle(out, at + 0.12, [392, 494, 587, 330, 262][i])
    }] as const),
    // The truck says hello
    [CUES.friends[4] + 0.3, (out, at) => {
      for (const after of [0, 0.22]) for (const pitch of [349, 440]) tone(out, at + after, { wave: 'square', pitch, attack: 0.01, hold: after ? 0.24 : 0.08, decay: 0.05, level: 0.035 })
    }],
    [CUES.party, (out, at) => gush(out, at, 0.26)],
    [CUES.party + 0.3, (out, at) => fountains(out, at, CUES.warm - CUES.party - 0.3)],
    ...CUES.tally.map(when => [when, (out: AudioNode, at: number) => ping(out, at, 784)] as const),
    ...Array.from({ length: Math.min(ducks, 6) }, (_, i) => [42.4 + i * 0.71, quack] as const),
    [CUES.warm + 1, (out, at) => hiss(out, at, 1.6, 0.03)],
    [CUES.steam, (out, at) => {
      hiss(out, at, 1.4, 0.13)
      tone(out, at, { pitch: 300, to: 900, glide: 0.4, attack: 0.02, decay: 0.45, level: 0.09 })
    }],
    [CUES.steam + 0.6, (out, at) => whoosh(out, at, CUES.cloud - CUES.steam - 0.8, 0.08)],
    [55.1, (out, at) => { for (const after of [0, 0.3]) tone(out, at + after, { wave: 'sawtooth', pitch: 330, to: 440, glide: 0.08, attack: 0.02, hold: 0.08, decay: 0.08, level: 0.025 }) }],
    [CUES.cloud + 0.5, (out, at) => thunder(out, at, 0.14)],
    [CUES.turns, (out, at) => drop(out, at, 520, 0.3, 0.1)],
    // Whoever has been away for a moment may come back in the middle of it
    ...patter.map(when => [when, (out: AudioNode, at: number) => rainAt(when, out, at).patter(at + Math.random() * 0.1)] as const),
    [CUES.falls, (out, at) => {
      tone(out, at, { pitch: 1700, to: 330, glide: CUES.lands - CUES.falls, attack: 0.1, hold: CUES.lands - CUES.falls - 0.2, decay: 0.08, level: 0.05, vibrato: true })
      whoosh(out, at + 0.2, CUES.lands - CUES.falls - 0.3, 0.1)
    }],
    [CUES.lands, (out, at) => splash(out, at, 0.4)],
    [CUES.pipe, (out, at) => stream(out, at, CUES.tap - CUES.pipe, 0.18)],
    ...[66.3, 66.7, 67, 67.2, 67.36].map((when, i) => [when, (out: AudioNode, at: number) => tone(out, at, { pitch: 520 + i * 45, to: 640 + i * 60, glide: 0.08, attack: 0.02, decay: 0.09, level: 0.045 })] as const),
    [CUES.letsGo, (out, at) => tone(out, at, { pitch: 1500, to: 480, glide: CUES.plop - CUES.letsGo, attack: 0.04, hold: 0.5, decay: 0.06, level: 0.05 })],
    [CUES.plop, (out, at) => { splash(out, at, 0.26); drip(out, at, 0.4) }],
    [CUES.plop + 0.5, (out, at) => giggle(out, at, 494)],
    [CUES.title - 1, (out, at) => swell(out, at + 1, 1, 0.12)],
    [CUES.title, (out, at) => {
      thud(out, at, 0.16)
      splash(out, at, 0.18)
      noise(out, at, { filter: 'lowpass', pitch: 6500, to: 500, decay: 1.8, level: 0.1 })
    }],
  ]
}
