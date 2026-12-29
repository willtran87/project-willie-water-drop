import { dig, FAST, passage, ROLL, SLOW, TOMS, type Passage } from '../opening/score'
import { CUES } from './script'

// The music for the ending. The tune is Willie's own once more. The opening took it from the music box into a minor key,
// and this brings it back: the whole band for the party, the music box for the way up, and the band again for the end.

const itComesBack = passage(CUES.main, SLOW, ['G7', 'G7'], [
  { instrument: 'chug', volume: 0.3, bars: ['g1 . . . g1 . . . g1 . g1 . g1 g1 g1 g1', dig(['g1', 8], ['b1', 4], ['d2', 4])] },
  { instrument: 'tremolo', volume: 0.055, pan: -0.3, bars: ['g4 - a4 b4', 'd5 - f5 g5'] },
  { instrument: 'horn', volume: 0.13, pan: 0.15, bars: ['. . g3 -', 'b3 - d4 f4'] },
  { instrument: 'timpani', volume: 0.26, bars: ['. . . g2', 'g2 . g2 . g2 g2 g2 g2'] },
  { instrument: 'snare', volume: 0.06, pan: -0.1, bars: ['.', ROLL] },
], [0.4, 1.2])

/** The same five blows as in the opening, but climbing up instead of falling down. */
const fiveValves = passage(CUES.map, SLOW, ['G7 G7 C C', 'D7 D7 E7 F', 'G7'], [
  { instrument: 'horn', volume: 0.1, pan: -0.2, low: 'c4', bars: ['. . x .', 'x . x x', 'x - . .'] },
  { instrument: 'horn', volume: 0.08, pan: 0.25, low: 'g4', bars: ['. . x .', 'x . x x', 'x - . .'] },
  { instrument: 'trumpet', volume: 0.17, pan: 0.12, bars: ['. . c5 -', 'd5 - e5 f5', 'g5 - . .'] },
  { instrument: 'chug', volume: 0.26, bars: ['g1 g1 g1 g1 g1 g1 g1 g1 c2 c2 c2 c2 c2 c2 c2 c2', dig(['d2', 8], ['e2', 4], ['f2', 4]), 'g2 . . . . . . . . . . . . . . .'] },
  { instrument: 'marimba', volume: 0.08, pan: 0.35, low: 'c5', bars: ['. . . . . . . . 1 2 3 4 5 4 3 2', '1 2 3 4 5 4 3 2 1 2 3 4 1 2 3 4', '1 2 3 4 5 6 7 8 . . . . . . . .'] },
  { instrument: 'timpani', volume: 0.26, bars: ['. . c2 .', 'd2 . e2 f2', 'g2 . . .'] },
  { instrument: 'cymbal', volume: 0.09, pan: 0.3, bars: ['. . x .', 'x . x x', 'x . . .'] },
], [0.85, 1.15])

/** Just as the town went to sleep, and this time it gets to the end of the tune. */
const theLampsComeOn = passage(CUES.lights, SLOW, ['C6', 'C6'], [
  { instrument: 'celesta', volume: 0.2, pan: 0.1, bars: ['e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 - .'] },
  { instrument: 'strings', volume: 0.026, pan: -0.25, low: 'e4', bars: ['x', 'x'] },
  { instrument: 'strings', volume: 0.05, pan: 0.25, bars: ['c3', 'g2'] },
  { instrument: 'pizzicato', volume: 0.12, pan: -0.2, bars: ['. e4 g4 c5', 'e5 . . .'] },
  { instrument: 'cricket', volume: 0.014, pan: -0.6, bars: ['. x . .', '. . . x'] },
], [0.8, 1.05])

const theSunComesUp = passage(CUES.dawn, SLOW, ['Fmaj7', 'G7', 'C6'], [
  { instrument: 'clarinet', volume: 0.12, pan: -0.25, bars: ['a4 - - c5 e5 - - -', 'd5 - - b4 g4 - a4 b4', '.'] },
  { instrument: 'horn', volume: 0.15, pan: 0.1, bars: ['.', '. . . . g3 - b3 d4', 'e4 - g4 e4 - c4 - -'] },
  { instrument: 'trumpet', volume: 0.15, pan: 0.2, bars: ['.', '.', 'e5 - g5 e5 - c5 - -'] },
  { instrument: 'strings', volume: 0.03, pan: 0.3, low: 'e4', bars: ['x', 'x', 'x'] },
  { instrument: 'strings', volume: 0.07, bars: ['f2', 'g2', 'c2 - - .'] },
  { instrument: 'choir', volume: 0.05, low: 'c4', bars: ['.', '. x', 'x - - .'] },
  { instrument: 'timpani', volume: 0.26, bars: ['.', `. . . . . . . . ${dig(['g2', 8])}`, 'c2 . . .'] },
  { instrument: 'cymbal', volume: 0.13, pan: 0.3, bars: ['.', '.', 'x . . .'] },
  { instrument: 'snare', volume: 0.08, bars: ['.', '.', `. . . . . . . . ${dig(['x', 8])}`] },
], [0.6, 1.15])

/** Two bars for everybody he looks in on. */
const howIsEverybody = passage(CUES.friends[0], FAST, ['C6', 'C6', 'F6', 'F6', 'D7', 'D7', 'G6', 'G6', 'C6', 'G7'], [
  { instrument: 'trumpet', volume: 0.21, pan: 0.12, bars: [
    'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 - .', 'a5 . c6 a5 . f5 - .', 'd5 . f5 d5 . c5 - .',
    'f#5 . a5 f#5 . d5 - .', 'c5 . d5 c5 . a4 - .', 'b5 . d6 b5 . g5 - .', 'e5 . g5 e5 . d5 - .',
    'c6 . e6 c6 . g5 - .', 'b5 - d6 - f6 - g6 -',
  ] },
  { instrument: 'horn', volume: 0.09, pan: -0.25, low: 'c4', bars: ['x . . x . . x .', '. . . x . x . .'] },
  { instrument: 'clarinet', volume: 0.07, pan: -0.4, low: 'c5', bars: ['.', '. . . . 1 2 3 4'] },
  { instrument: 'banjo', volume: 0.11, pan: 0.4, low: 'c4', bars: ['1 3 2 4 3 2 4 3'] },
  { instrument: 'piano', volume: 0.16, pan: -0.25, low: 'c3', bars: ['1 . 3 .'] },
  { instrument: 'piano', volume: 0.09, pan: -0.25, low: 'e4', bars: ['. x . x'] },
  { instrument: 'upright', volume: 0.22, low: 'e2', bars: ['1 2 3 4', '4 3 2 3'] },
  { instrument: 'kick', volume: 0.28, bars: ['x x x x'] },
  { instrument: 'snare', volume: 0.1, pan: 0.1, bars: ['. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', '. x . x', ROLL] },
  { instrument: 'ride', volume: 0.08, pan: 0.35, bars: ['x . x x x . x x'] },
  { instrument: 'cymbal', volume: 0.1, pan: 0.3, bars: ['x', '.'] },
], [0.95, 1.1], 0.58)

/** All of the tune, by all of the band. */
const theParty = passage(CUES.party, FAST, ['C6', 'C6', 'A7', 'D7', 'G7', 'G7', 'C6', 'G7 C6'], [
  { instrument: 'trumpet', volume: 0.24, pan: 0.12, bars: [
    'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 - .', 'c#5 . e5 c#5 . a4 - .', 'f#5 . a5 f#5 . d5 - .',
    'f5 . g5 f5 . d5 - .', 'b4 . d5 b4 . g4 - .', 'e5 - g5 c6 . a5 g5 .', 'b5 . d6 . c6 - - .',
  ] },
  { instrument: 'horn', volume: 0.13, pan: -0.15, bars: [
    'c4 - - - e4 - - -', 'g4 - - - e4 - - -', 'e4 - - - c#4 - - -', 'd4 - - - f#4 - - -',
    'g4 - - - f4 - - -', 'd4 - - - b3 - - -', 'c4 - - - e4 - - -', 'g4 - f4 - e4 - - .',
  ] },
  { instrument: 'clarinet', volume: 0.08, pan: -0.4, low: 'c5', bars: ['1 2 3 4 5 4 3 2', '1 3 2 4 5 . . .'] },
  { instrument: 'banjo', volume: 0.12, pan: 0.4, low: 'c4', bars: ['1 3 2 4 3 2 4 3'] },
  { instrument: 'strings', volume: 0.028, pan: 0.3, low: 'g4', bars: ['x'] },
  { instrument: 'choir', volume: 0.045, low: 'c4', bars: ['x', 'x - - .'] },
  { instrument: 'piano', volume: 0.16, pan: -0.25, low: 'c3', bars: ['1 . 3 .'] },
  { instrument: 'piano', volume: 0.1, pan: -0.25, low: 'e4', bars: ['. x . x'] },
  { instrument: 'upright', volume: 0.24, low: 'e2', bars: ['1 2 3 4', '4 3 2 3'] },
  { instrument: 'tom', volume: 0.24, bars: [TOMS, TOMS, TOMS, 'c3 c3 g3 g3 c3 c3 g3 g3'] },
  { instrument: 'kick', volume: 0.3, bars: ['x x x x'] },
  { instrument: 'snare', volume: 0.12, pan: 0.1, bars: ['. x . x', '. x . x', '. x . x', '. x x x'] },
  { instrument: 'ride', volume: 0.09, pan: 0.35, bars: ['x . x x x . x x'] },
  { instrument: 'cymbal', volume: 0.13, pan: 0.3, bars: ['x', '.', '.', '.'] },
], [1.05, 1.15], 0.58)

const theSunWarmsHim = passage(CUES.warm, SLOW, ['C6', 'Fmaj7', 'Abmaj7 Bb6'], [
  { instrument: 'celesta', volume: 0.18, pan: 0.1, bars: ['e5 . g5 e5 . c5 - .', 'c5 e5 a5 c6 e6 . c6 .', 'eb6 . c6 ab5 f6 . d6 bb5'] },
  { instrument: 'clarinet', volume: 0.1, pan: -0.3, bars: ['.', 'a4 - - - c5 - e5 -', 'g5 - eb5 - f5 - d5 -'] },
  { instrument: 'strings', volume: 0.03, pan: 0.25, low: 'e4', bars: ['x', 'x', 'x x'] },
  { instrument: 'strings', volume: 0.07, bars: ['c3', 'f2', 'ab2 bb2'] },
  { instrument: 'choir', volume: 0.05, pan: -0.2, low: 'c4', bars: ['.', 'x', 'x x'] },
], [0.75, 1.15])

const theCloudLetsGo = passage(CUES.cloud, SLOW, ['Fm6', 'G7'], [
  { instrument: 'strings', volume: 0.05, pan: 0.2, bars: ['f2', 'g2'] },
  { instrument: 'tremolo', volume: 0.05, pan: -0.3, bars: ['ab4 - c5 d5', 'f5 - - .'] },
  { instrument: 'timpani', volume: 0.2, bars: ['. . f2 .', `. . . . . . . . . . ${dig(['g2', 6])}`] },
  { instrument: 'celesta', volume: 0.16, pan: 0.15, bars: ['f5 . ab5 . c6 . . .', 'g6 f6 d6 b5 g5 f5 d5 b4 g5 f5 d5 b4 g4 f4 d4 b3'] },
  { instrument: 'pizzicato', volume: 0.1, pan: -0.2, bars: ['.', 'g5 . d5 . b4 . g4 . d5 . b4 . g4 . d4 .'] },
], [0.9, 1.1])

const underTheStreet = passage(CUES.pipe, SLOW, ['D7'], [
  { instrument: 'marimba', volume: 0.09, pan: 0.35, low: 'd4', bars: ['1 2 3 4 5 6 7 8 9 8 7 6 5 4 3 2'] },
  { instrument: 'clarinet', volume: 0.09, pan: -0.35, bars: ['a4 - c5 - f#5 - a5 -'] },
  { instrument: 'strings', volume: 0.028, low: 'd4', bars: ['x'] },
  { instrument: 'upright', volume: 0.18, low: 'd2', bars: ['1 3 2 4'] },
])

/** The music box again, all on its own. */
const oneSmallDrop = passage(CUES.tap, SLOW, ['C6', 'G7'], [
  { instrument: 'celesta', volume: 0.22, bars: ['e5 . g5 e5 . c5 - .', '. . . . d5 . g5 .'] },
  { instrument: 'strings', volume: 0.02, pan: 0.3, low: 'e4', bars: ['x', '. x'] },
  { instrument: 'timpani', volume: 0.2, bars: ['.', `. . . . . . . . ${dig(['g2', 8])}`] },
  { instrument: 'snare', volume: 0.06, bars: ['.', `. . . . . . . . ${dig(['x', 8])}`] },
], [1, 1.1])

const theEnd = passage(CUES.title, FAST, ['C6', 'F6 G7', 'C6', 'C6'], [
  { instrument: 'trumpet', volume: 0.26, pan: 0.12, bars: ['e5 - g5 c6 . a5 g5 .', 'a5 - c6 - b5 - d6 -', 'c6 - - - - - - .', 'c6 . . . . . . .'] },
  { instrument: 'horn', volume: 0.1, pan: -0.2, low: 'c4', bars: ['x - . x . . x .', 'x . x . x . x .', 'x - - - - - - .', 'x . . . . . . .'] },
  { instrument: 'horn', volume: 0.18, bars: ['c3 - - - g2 - - -', 'f2 - - - g2 - - -', 'c3 - - - - - - .', 'c3 . . . . . . .'] },
  { instrument: 'strings', volume: 0.035, pan: 0.25, low: 'g4', bars: ['x', 'x x', 'x - - .', 'x . . .'] },
  { instrument: 'choir', volume: 0.05, low: 'c4', bars: ['x', 'x x', 'x - - .', '.'] },
  { instrument: 'clarinet', volume: 0.1, pan: -0.35, bars: ['.', 'f5 a5 c6 f6 d6 b5 g5 d5', 'c5 e5 g5 a5 c6 e6 g6 a6', 'c7 . . . . . . .'] },
  { instrument: 'marimba', volume: 0.12, pan: 0.35, low: 'c5', bars: ['.', '.', '1 2 3 4 5 6 7 8', '9 . . .'] },
  { instrument: 'upright', volume: 0.24, low: 'c2', bars: ['1 2 3 4', '1 2 1 2', '1 2 1 3', '1 . . .'] },
  { instrument: 'tom', volume: 0.3, bars: [TOMS, TOMS, '. . . . g3 g3 c3 c3', 'c3 . . .'] },
  { instrument: 'kick', volume: 0.26, bars: ['x x x x', 'x x x x', 'x x x x', 'x . . .'] },
  { instrument: 'snare', volume: 0.13, bars: ['. x . x', '. x . x', '. x x x', 'x . . .'] },
  { instrument: 'timpani', volume: 0.26, bars: ['c2 . . .', 'f2 . g2 .', 'c2 . g2 g2', 'c2 . . .'] },
  { instrument: 'cymbal', volume: 0.15, pan: 0.3, bars: ['x', '.', 'x', 'x'] },
], [1.05, 1.05], 0.56)

export const SCORE: readonly Passage[] = [
  itComesBack, fiveValves, theLampsComeOn, theSunComesUp, howIsEverybody, theParty, theSunWarmsHim, theCloudLetsGo, underTheStreet, oneSmallDrop, theEnd,
]
