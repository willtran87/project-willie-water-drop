import type { Part, Song } from '../audio/notation'
import { CUES } from './script'

// The music for the opening. It is Willie's own tune, the one from the menus, all the way through: first as a music
// box over the sleeping town, then in a minor key when the water is gone, and at last with the whole band.

export interface Passage {
  /** In seconds from the start of the film. */
  at: number
  song: Song
  /** How loud it is at its start and at its end. */
  swell: readonly [number, number]
}

export const SLOW = 96
/** Twice as fast, so that both fit the same beat. */
export const FAST = 192

export const passage = (at: number, bpm: number, chords: string[], parts: Part[], swell: Passage['swell'] = [1, 1], swing = 0.5): Passage =>
  ({ at, swell, song: { key: 'c4', bpm, swing, chords, parts } })

/** The same note over and over, as often as it says. */
export const dig = (...notes: [note: string, times: number][]) => notes.flatMap(([note, times]) => Array<string>(times).fill(note)).join(' ')

export const ROLL = dig(['x', 16])
// As drummers played it in 1937, for dancers who wouldn't stop
export const TOMS = 'c3 . c3 c3 g3 . c3 c3'

const theTownSleeps = passage(5, SLOW, ['C6', 'C6', 'A7', 'D7', 'G7'], [
  { instrument: 'celesta', volume: 0.19, pan: 0.1, bars: [
    'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 - .', 'c#5 . e5 c#5 . a4 - .', 'f#5 . a5 f#5 . d5 - .',
    // Somebody lays a hand on the valve, and the tune never gets to its end
    'f5 - d5 . . . . .',
  ] },
  { instrument: 'strings', volume: 0.022, pan: -0.25, low: 'e4', bars: ['x', 'x', 'x', 'x', 'x . . .'] },
  { instrument: 'strings', volume: 0.05, pan: 0.25, bars: ['c3', 'c3', 'a2', 'd3', 'g2 . . .'] },
  { instrument: 'cricket', volume: 0.014, pan: -0.6, bars: ['. x . .', '. . . x', '.', '.', '.'] },
], [0.8, 1.1])

const underTheStreet = passage(CUES.main, SLOW, ['D7', 'G7'], [
  { instrument: 'marimba', volume: 0.07, pan: 0.35, low: 'd4', bars: ['1 2 3 4 5 6 7 8 9 8 7 6 5 4 3 2', '1 2 3 4 5 6 7 8 . . . . . . . .'] },
  { instrument: 'clarinet', volume: 0.05, pan: -0.35, bars: ['a4 - - - c5 - - -', 'b4 - . . . . . .'] },
  { instrument: 'strings', volume: 0.026, low: 'd5', bars: ['x', 'x . . .'] },
])

const theFirstValve = passage(17.5, SLOW, ['Cm', 'Cm'], [
  { instrument: 'chug', volume: 0.3, bars: ['. . . . . . . . c2 . c2 . c2 c2 c2 c2', 'c2 c2 db2 db2 . . . . . . . . . . . .'] },
  { instrument: 'tremolo', volume: 0.06, pan: -0.3, bars: ['. c5 db5 d5', 'eb5 . . .'] },
  { instrument: 'tremolo', volume: 0.06, pan: 0.3, bars: ['. f#4 g4 g#4', 'a4 . . .'] },
], [0.35, 1.3])

const theOtherFour = passage(CUES.map, SLOW, ['Cm', 'Ab Ab Fm Dm7b5', 'G7'], [
  { instrument: 'chug', volume: 0.3, bars: [
    'c2 c2 eb2 c2 c2 c2 d2 c2 c2 c2 eb2 c2 c2 c2 d2 c2',
    'ab1 ab1 c2 ab1 ab1 ab1 bb1 ab1 f1 f1 ab1 f1 d2 d2 f2 d2',
    'g1 . . . . . . . . . . . . . . .',
  ] },
  { instrument: 'horn', volume: 0.1, pan: -0.2, low: 'c3', bars: ['. . x .', 'x . x x', 'x - . .'] },
  { instrument: 'horn', volume: 0.075, pan: 0.25, low: 'g4', bars: ['. . x .', 'x . x x', 'x - . .'] },
  { instrument: 'timpani', volume: 0.26, bars: ['. . c2 .', 'ab2 . f2 d2', 'g2 . . .'] },
  { instrument: 'cymbal', volume: 0.09, pan: 0.3, bars: ['. . x .', 'x . x x', 'x . . .'] },
  { instrument: 'tremolo', volume: 0.05, pan: 0.2, bars: ['g5 - ab5 -', 'ab5 - c6 d6', 'b5 - . .'] },
], [0.85, 1.15])

const lightsOut = passage(CUES.lightsOut, SLOW, ['Cm', 'Cm'], [
  { instrument: 'piano', volume: 0.3, pan: -0.1, bars: ['. eb3 c3 ab2', 'g2 . . .'] },
  { instrument: 'strings', volume: 0.07, bars: ['c2', 'c2'] },
  { instrument: 'strings', volume: 0.03, pan: 0.3, bars: ['g3', 'g3 . . .'] },
], [1, 0.7])

const oneDropLeft = passage(CUES.lastDrop, SLOW, ['Cm', 'Ab'], [
  { instrument: 'celesta', volume: 0.21, bars: ['eb5 . g5 eb5 . c5 - .', 'ab4 . c5 . . . . .'] },
  { instrument: 'strings', volume: 0.02, pan: 0.3, bars: ['g5', 'ab5 .'] },
  { instrument: 'strings', volume: 0.02, pan: -0.3, bars: ['c5', 'c5 .'] },
])

const oneSmallDrop = passage(CUES.willie, SLOW, ['Ab6', 'G7'], [
  { instrument: 'celesta', volume: 0.13, bars: ['ab4 c5 eb5 f5 ab5 c6 eb6 f6 . . . . . . . .', '.'] },
  { instrument: 'clarinet', volume: 0.17, pan: 0.1, bars: ['. . . . eb5 . g5 eb5', '. c5 - b4 - - . .'] },
  { instrument: 'strings', volume: 0.022, pan: -0.2, low: 'c4', bars: ['x', 'x'] },
  { instrument: 'strings', volume: 0.05, pan: 0.2, bars: ['ab2', 'g2 - - .'] },
], [1, 0.75])

const eyesInTheDark = passage(CUES.eyes, SLOW, ['Cm'], [
  { instrument: 'tremolo', volume: 0.07, pan: -0.3, bars: ['c4 - db4 d4'] },
  { instrument: 'tremolo', volume: 0.07, pan: 0.3, bars: ['g3 - ab3 a3'] },
  { instrument: 'chug', volume: 0.3, bars: ['. . . . . . . . c2 . c2 . c2 c2 c2 c2'] },
], [0.4, 1.2])

const everybodyInHisWay = passage(CUES.storm, SLOW, ['Cm', 'Cm Dbm Dm Ebm'], [
  { instrument: 'chug', volume: 0.36, bars: [
    'c2 c2 db2 c2 c2 c2 db2 c2 c2 c2 eb2 c2 c2 db2 d2 db2',
    dig(['c2', 4], ['db2', 4], ['d2', 4], ['eb2', 4]),
  ] },
  { instrument: 'horn', volume: 0.15, pan: -0.2, bars: ['c3 - - db3 - - c3 -', '. . . .'] },
  { instrument: 'horn', volume: 0.15, pan: 0.2, bars: ['g2 - - ab2 - - g2 -', '. . . .'] },
  { instrument: 'horn', volume: 0.09, low: 'c3', bars: ['. . . .', 'x x x x'] },
  { instrument: 'horn', volume: 0.06, pan: 0.2, low: 'c4', bars: ['. . . .', 'x x x x'] },
  { instrument: 'timpani', volume: 0.3, bars: ['c2 . . .', 'c2 db2 d2 eb2'] },
  { instrument: 'tremolo', volume: 0.055, pan: 0.3, bars: ['c5 - - db5', 'eb5 e5 f5 f#5'] },
], [0.95, 1.2])

const heLooksUp = passage(CUES.resolve, SLOW, ['Cm'], [
  { instrument: 'timpani', volume: 0.4, bars: ['. . . c2'] },
  { instrument: 'strings', volume: 0.1, bars: ['. . . c2'] },
  { instrument: 'strings', volume: 0.07, bars: ['. . . g2'] },
])

const heMakesUpHisMind = passage(52.5, SLOW, ['Ab Bb', 'Cm G7'], [
  { instrument: 'horn', volume: 0.19, pan: 0.1, bars: ['c4 - eb4 c4 d4 - f4 d4', 'eb4 - g4 eb4 f4 - g4 b4'] },
  { instrument: 'horn', volume: 0.09, pan: 0.2, bars: ['.', 'eb5 - g5 eb5 f5 - g5 b5'] },
  { instrument: 'strings', volume: 0.05, pan: -0.3, low: 'g4', bars: ['x x', 'x x'] },
  { instrument: 'choir', volume: 0.05, pan: 0.2, low: 'c4', bars: ['x x', 'x x'] },
  { instrument: 'chug', volume: 0.32, bars: [dig(['ab1', 8], ['bb1', 8]), dig(['c2', 8], ['g1', 8])] },
  { instrument: 'timpani', volume: 0.3, bars: ['ab2 . . . bb2 . . .', `c2 . . . c2 . . . ${dig(['g2', 8])}`] },
  { instrument: 'snare', volume: 0.07, pan: -0.1, bars: ['.', ROLL] },
], [0.4, 1.25])

const heRuns = passage(CUES.run, FAST, ['Cm', 'Cm', 'Cm', 'G7'], [
  { instrument: 'tom', volume: 0.42, pan: -0.1, bars: [TOMS, TOMS, '.', 'g3 g3 c3 c3 g3 g3 c3 c3'] },
  { instrument: 'kick', volume: 0.4, bars: ['x x x x', 'x x x x', '.', 'x x x x'] },
  { instrument: 'horn', volume: 0.17, pan: 0.15, bars: ['eb4 . g4 eb4 . c4 - .', 'ab3 . c4 ab3 . g3 - .', '.', 'g3 - - - g4 - - -'] },
  { instrument: 'trumpet', volume: 0.16, pan: 0.2, bars: ['eb5 . g5 eb5 . c5 - .', 'ab4 . c5 ab4 . g4 - .', '.', 'g4 - - - g5 - - -'] },
  // Everybody holds their breath while he is in the air
  { instrument: 'tremolo', volume: 0.08, pan: -0.3, bars: ['.', '.', 'c6', '.'] },
  { instrument: 'celesta', volume: 0.1, bars: ['.', '.', 'c6 eb6 g6 c7 g6 eb6 c6 g5', '.'] },
  { instrument: 'clarinet', volume: 0.13, pan: -0.3, bars: ['.', '.', '.', 'b4 d5 f5 g5 b5 d6 f6 g6'] },
  { instrument: 'upright', volume: 0.24, low: 'c2', bars: ['1 2 3 2', '1 2 3 2', '.', '1 2 3 4'] },
  { instrument: 'cymbal', volume: 0.12, pan: 0.3, bars: ['x', '.', '.', '.'] },
], [1.05, 1.15], 0.56)

const fourValves = passage(CUES.valves[0], FAST, ['Eb6', 'Eb6', 'F6', 'F6', 'G6', 'G6', 'Ab6', 'G7'], [
  { instrument: 'trumpet', volume: 0.24, pan: 0.12, bars: [
    'g5 . bb5 g5 . eb5 - .', 'c5 . eb5 c5 . bb4 - .', 'a5 . c6 a5 . f5 - .', 'd5 . f5 d5 . c5 - .',
    'b5 . d6 b5 . g5 - .', 'e5 . g5 e5 . d5 - .', 'c6 . eb6 c6 . ab5 - .', 'b5 - d6 - f6 - g6 -',
  ] },
  { instrument: 'horn', volume: 0.1, pan: -0.25, low: 'c4', bars: ['x . . x . . x .', '. . . x . x . .'] },
  { instrument: 'clarinet', volume: 0.075, pan: -0.4, bars: [
    '.', '. . . . g5 bb5 c6 eb6', '.', '. . . . a5 c6 d6 f6', '.', '. . . . b5 d6 e6 g6', '.', 'g5 b5 d6 f6 g6 f6 d6 b5',
  ] },
  { instrument: 'strings', volume: 0.026, pan: 0.3, low: 'g4', bars: ['x'] },
  { instrument: 'piano', volume: 0.17, pan: -0.25, low: 'c3', bars: ['1 . 3 .'] },
  { instrument: 'piano', volume: 0.1, pan: -0.25, low: 'e4', bars: ['. x . x'] },
  { instrument: 'upright', volume: 0.22, low: 'e2', bars: ['1 2 3 4', '4 3 2 3'] },
  { instrument: 'tom', volume: 0.3, bars: [TOMS, TOMS, TOMS, 'c3 c3 g3 g3 c3 c3 g3 g3'] },
  { instrument: 'kick', volume: 0.32, bars: ['x x x x'] },
  { instrument: 'snare', volume: 0.12, pan: 0.1, bars: ['. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', ROLL] },
  { instrument: 'ride', volume: 0.09, pan: 0.35, bars: ['x . x x x . x x'] },
  { instrument: 'cymbal', volume: 0.12, pan: 0.3, bars: ['x', '.'] },
], [0.95, 1.15], 0.58)

const theTruck = passage(CUES.truck, FAST, ['Cm', 'Cm', 'Cm', 'G7'], [
  { instrument: 'horn', volume: 0.24, pan: -0.1, bars: ['c3 c3 . eb3 . c3 f3 -', 'c3 c3 . eb3 . f#3 g3 -', 'c3 - - - - - - -', 'g3 - - - g4 - - -'] },
  { instrument: 'trumpet', volume: 0.2, pan: 0.15, bars: ['c5 c5 . eb5 . c5 f5 -', 'c5 c5 . eb5 . f#5 g5 -', '.', '.'] },
  { instrument: 'horn', volume: 0.08, pan: 0.2, low: 'g4', bars: ['x . . . . . . .', '.', 'x - - - - - - -', '.'] },
  { instrument: 'upright', volume: 0.24, low: 'c2', bars: ['1 2 3 2', '1 2 3 2', '.', '1 1 1 1'] },
  { instrument: 'tom', volume: 0.42, bars: [TOMS, 'c3 c3 g3 g3 c3 c3 g3 g3', '.', dig(['c3', 4], ['g3', 4])] },
  { instrument: 'kick', volume: 0.3, bars: ['x x x x', 'x x x x', 'x . . .', '.'] },
  { instrument: 'snare', volume: 0.14, bars: ['. x . x', '. x x x', '.', ROLL] },
  { instrument: 'timpani', volume: 0.28, bars: ['c2 . . .', '.', 'c2 . . .', dig(['g2', 8])] },
  // Everything goes up with him
  { instrument: 'strings', volume: 0.09, pan: -0.2, bars: ['.', '.', 'g5', 'g3 a3 b3 c4 d4 e4 f4 g4 a4 b4 c5 d5 e5 f5 g5 a5'] },
  { instrument: 'clarinet', volume: 0.11, pan: -0.35, bars: ['.', '.', '.', 'g4 a4 b4 c5 d5 e5 f5 g5 a5 b5 c6 d6 e6 f6 g6 a6'] },
  { instrument: 'cymbal', volume: 0.15, pan: 0.3, bars: ['x', '.', 'x', '.'] },
], [1.05, 1.15])

const pastTheMoon = passage(CUES.leap, SLOW, ['Abmaj7', 'Bb6'], [
  { instrument: 'celesta', volume: 0.17, bars: ['c6 . eb6 c6 . ab5 - .', 'd6 . f6 d6 . bb5 - .'] },
  { instrument: 'choir', volume: 0.055, pan: -0.2, low: 'c4', bars: ['x', 'x'] },
  { instrument: 'strings', volume: 0.032, pan: 0.25, low: 'eb4', bars: ['x', 'x'] },
  { instrument: 'strings', volume: 0.08, bars: ['ab2', 'bb2'] },
], [0.75, 1.1])

const straightDown = passage(CUES.leap + 2.5, SLOW, ['Bb6'], [
  { instrument: 'timpani', volume: 0.26, bars: [`. . . . . . . . ${dig(['g2', 8])}`] },
  { instrument: 'snare', volume: 0.09, bars: [`. . . . . . . . ${dig(['x', 8])}`] },
  { instrument: 'tremolo', volume: 0.07, pan: 0.3, bars: ['. bb5 b5 d6'] },
  { instrument: 'tremolo', volume: 0.07, pan: -0.3, bars: ['. f5 g5 g5'] },
], [0.2, 1.5])

/** The first chord in a major key since the water stopped. */
const theLastValve = passage(CUES.flood, SLOW, ['C'], [
  { instrument: 'horn', volume: 0.12, pan: -0.2, low: 'c4', bars: ['x - . .'] },
  { instrument: 'horn', volume: 0.09, pan: 0.2, low: 'g4', bars: ['x - . .'] },
  { instrument: 'horn', volume: 0.2, bars: ['c3 - . .'] },
  { instrument: 'trumpet', volume: 0.15, pan: 0.15, bars: ['e5 . g5 e5 . . . .'] },
  { instrument: 'strings', volume: 0.05, low: 'c5', bars: ['x - . .'] },
  { instrument: 'choir', volume: 0.07, low: 'e4', bars: ['x - . .'] },
  { instrument: 'timpani', volume: 0.36, bars: [`${dig(['c2', 8])} . . . . . . . .`] },
  { instrument: 'cymbal', volume: 0.16, pan: 0.2, bars: ['x . . .'] },
], [1.1, 1.1])

const title = passage(CUES.title, FAST, ['C6', 'C6 G7', 'C6'], [
  { instrument: 'trumpet', volume: 0.27, pan: 0.12, bars: ['e5 - g5 c6 . a5 g5 .', 'c6 - - - - - - .', 'c6 . . . . . . .'] },
  { instrument: 'horn', volume: 0.1, pan: -0.2, low: 'c4', bars: ['x - . x . . x .', 'x - - . x . x .', 'x . . . . . . .'] },
  { instrument: 'horn', volume: 0.2, bars: ['c3 - - - g2 - - -', 'c3 - - . g2 . g2 .', 'c3 . . . . . . .'] },
  { instrument: 'strings', volume: 0.035, pan: 0.25, low: 'g4', bars: ['x', 'x', 'x . . .'] },
  { instrument: 'choir', volume: 0.05, low: 'c4', bars: ['x', 'x - - .', '.'] },
  { instrument: 'clarinet', volume: 0.1, pan: -0.35, bars: ['.', 'c5 e5 g5 a5 c6 e6 g6 a6', 'c7 . . . . . . .'] },
  { instrument: 'marimba', volume: 0.12, pan: 0.35, low: 'c5', bars: ['.', '1 2 3 4 5 6 7 8', '9 . . .'] },
  { instrument: 'upright', volume: 0.24, low: 'c2', bars: ['1 2 3 4', '1 2 1 3', '1 . . .'] },
  { instrument: 'tom', volume: 0.32, bars: [TOMS, '. . . . g3 g3 c3 c3', 'c3 . . .'] },
  { instrument: 'kick', volume: 0.26, bars: ['x x x x', 'x x x x', 'x . . .'] },
  { instrument: 'snare', volume: 0.13, bars: ['. x . x', '. x x x', 'x . . .'] },
  { instrument: 'timpani', volume: 0.26, bars: ['c2 . . .', '. . g2 g2', 'c2 . . .'] },
  { instrument: 'cymbal', volume: 0.16, pan: 0.3, bars: ['x', '.', 'x'] },
], [1.05, 1.05], 0.56)

export const SCORE: readonly Passage[] = [
  theTownSleeps, underTheStreet, theFirstValve, theOtherFour, lightsOut, oneDropLeft, oneSmallDrop, eyesInTheDark,
  everybodyInHisWay, heLooksUp, heMakesUpHisMind, heRuns, fourValves, theTruck, pastTheMoon, straightDown, theLastValve, title,
]
