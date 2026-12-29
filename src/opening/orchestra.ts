import { INSTRUMENTS } from '../audio/instruments'
import type { Mixer } from '../audio/mixer'
import { BEATS_IN_BAR, frequency, readBar } from '../audio/notation'
import type { Reel } from './reel'
import type { Passage } from './score'
import { between } from './stage'

// Plays the score and the sounds along with a film.

/** Everything is handed over this many seconds early, so that a slow frame can't be heard. */
const AHEAD = 0.6
const FADE_SECONDS = 0.4

export interface Entry {
  at: number
  isMusic: boolean
  play: (stage: { music: AudioNode; effects: AudioNode; side: (pan: number) => AudioNode }, at: number) => void
}

const notesOf = ({ at: start, song, swell }: Passage): Entry[] => {
  const beat = 60 / song.bpm
  const beats = song.chords.length * BEATS_IN_BAR
  return song.parts.flatMap(part => song.chords.flatMap((_, bar) => readBar(song, part, bar).flatMap(note => {
    const from = bar * BEATS_IN_BAR + note.at
    const level = part.volume * between(...swell, from / beats) * (note.at === 0 ? 1 : 0.92)
    return note.pitches.map((pitch): Entry => ({
      at: start + from * beat,
      isMusic: true,
      play: ({ side }, at) => INSTRUMENTS[part.instrument](side(part.pan ?? 0), at, frequency(pitch), note.length * beat, level),
    }))
  })))
}

/** Every note and every sound, in the order they are heard. */
export const programme = ({ score, sounds }: Pick<Reel, 'score' | 'sounds'>): Entry[] => [
  ...score.flatMap(notesOf),
  ...sounds().map(([at, sound]): Entry => ({ at, isMusic: false, play: ({ effects }, when) => sound(effects, when) })),
].sort((a, b) => a.at - b.at)

export class Orchestra {
  private readonly entries: Entry[]
  private next = 0
  private readonly start: number
  private readonly music: GainNode
  private readonly effects: GainNode
  private readonly sides = new Map<number, AudioNode>()

  /** `from` is how much of the film has been shown already. */
  constructor(reel: Reel, private readonly mixer: Mixer, from = 0) {
    this.entries = programme(reel)
    const { context } = mixer
    this.start = context.currentTime - from
    this.music = context.createGain()
    this.effects = context.createGain()
    this.music.connect(mixer.music)
    this.effects.connect(mixer.effects)
    for (const { gain } of [this.music, this.effects]) {
      if (reel.hush === undefined || from >= reel.hush) continue
      const dark = this.start + reel.hush
      gain.setValueAtTime(1, dark - 0.04)
      gain.linearRampToValueAtTime(0, dark + 0.05)
      gain.setValueAtTime(1, dark + 0.45)
    }
    while (this.entries[this.next]?.at < from) this.next++
  }

  /** How far the film should be. */
  get time() { return this.mixer.context.currentTime - this.start }

  /** Plays whatever comes up soon. Has to be called all the time. */
  keepUp(withMusic: boolean, until = this.time + AHEAD) {
    const now = this.time
    for (; this.entries[this.next]?.at < until; this.next++) {
      const { at, isMusic, play } = this.entries[this.next]
      // It is better to leave something out than to play it late
      if (at < now - 0.12 || (isMusic && !withMusic)) continue
      play({ music: this.music, effects: this.effects, side: this.side }, this.start + Math.max(at, now))
    }
  }

  private readonly side = (pan: number): AudioNode => {
    let side = this.sides.get(pan)
    if (!side) {
      const panner = this.mixer.context.createStereoPanner()
      panner.pan.value = pan
      panner.connect(this.music)
      this.sides.set(pan, side = panner)
    }
    return side
  }

  stop() {
    this.next = this.entries.length
    const { currentTime } = this.mixer.context
    for (const out of [this.music, this.effects]) {
      out.gain.cancelScheduledValues(currentTime)
      out.gain.setTargetAtTime(0, currentTime, FADE_SECONDS / 3)
      setTimeout(() => out.disconnect(), 2000)
    }
  }
}
