import type { InstrumentName } from './instruments'

/**
 * Songs are written a bar at a time, as words with spaces between them that share the bar equally:
 *   c5, f#5, bb5   a note
 *   1, 2, 3...     counts up through the notes of the bar's chord, and on into the next octave
 *   x              the whole chord, or a stroke of a drum
 *   -              hold the note before it
 *   .              rest
 */
export interface Part {
  instrument: InstrumentName
  volume: number
  /** From -1 at the left to 1 at the right. */
  pan?: number
  /** Chords are played in the octave that starts at this note. */
  low?: string
  /** Joins in once this much of the level is done, from 0 to 1. */
  from?: number
  /** Starts again when it runs out, so a part can be shorter or longer than the song's chords. */
  bars: string[]
}

export interface Song {
  /** The note that sound effects are tuned to. */
  key: string
  bpm: number
  /** Where the second half of a beat falls: 0.5 is even, and higher has more of a bounce. */
  swing?: number
  /** One chord for each bar, or two with a space between them. */
  chords: string[]
  parts: Part[]
}

/** Times are in beats from the start of the bar. */
export interface Note {
  at: number
  length: number
  /** MIDI note numbers. Drums get a single middle C. */
  pitches: number[]
}

export const BEATS_IN_BAR = 4

const SEMITONES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const ACCIDENTALS: Record<string, number> = { '#': 1, b: -1, '': 0 }
const MIDDLE_C = 60

const CHORDS: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9],
}

export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function pitchOf(name: string): number {
  const [, letter, accidental, octave] = /^([a-g])([#b]?)(\d)$/.exec(name) ?? []
  if (!letter) throw new Error(`"${name}" is not a note`)
  return SEMITONES[letter] + ACCIDENTALS[accidental] + 12 * (Number(octave) + 1)
}

/** The notes of a chord from its root up, with the root in the octave that starts at `low`. */
export function chordNotes(symbol: string, low: number): number[] {
  const [, letter, accidental, quality] = /^([A-G])([#b]?)(.*)$/.exec(symbol) ?? []
  const steps = CHORDS[quality]
  if (!letter || !steps) throw new Error(`"${symbol}" is not a chord`)
  const root = SEMITONES[letter.toLowerCase()] + ACCIDENTALS[accidental]
  return steps.map(step => liftInto(root, low) + step)
}

/** The same note in the octave that starts at `low`. */
const liftInto = (pitch: number, low: number) => low + (((pitch - low) % 12) + 12) % 12

/** What a part plays in one bar, counting from the start of the song. */
export function readBar({ chords, swing = 0.5 }: Song, { bars, low }: Part, bar: number): Note[] {
  const words = bars[bar % bars.length].split(' ')
  const harmony = chords[bar % chords.length].split(' ')
  const wordLength = BEATS_IN_BAR / words.length
  const notes: Note[] = []
  let sounding: Note | undefined

  words.forEach((word, i) => {
    if (word === '-') {
      if (sounding) sounding.length += wordLength
      return
    }
    sounding = undefined
    if (word === '.') return
    const at = (i * BEATS_IN_BAR) / words.length
    let pitches = [MIDDLE_C]
    if (/^[a-g]/.test(word)) {
      pitches = [pitchOf(word)]
    } else if (low) {
      const chord = chordNotes(harmony[Math.floor((i * harmony.length) / words.length)], pitchOf(low))
      if (word === 'x') {
        // Keeping every note in the same octave makes one chord lead smoothly to the next
        pitches = chord.map(pitch => liftInto(pitch, pitchOf(low)))
      } else {
        const step = Number(word) - 1
        pitches = [chord[step % chord.length] + 12 * Math.floor(step / chord.length)]
      }
    }
    sounding = { at: swung(at, swing), length: wordLength, pitches }
    notes.push(sounding)
  })
  return notes
}

function swung(at: number, swing: number) {
  const beat = Math.floor(at)
  const half = (at - beat) * 2
  return beat + (half < 1 ? half * swing : swing + (half - 1) * (1 - swing))
}
