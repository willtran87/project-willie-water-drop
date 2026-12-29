import type { Boss } from '../types'
import type { Part, Song } from './notation'

// Tunes for a small hot-jazz band of the 1930s: somebody carries the tune, somebody else answers,
// and the rhythm section never sits down. More of the band joins in as a level goes on.

const rest = (bars: number) => Array<string>(bars).fill('.')

/** The same few bars over and over, for something to play along with a tune. */
const repeat = (bars: number, ...phrases: string[]) => Array.from({ length: bars }, (_, i) => phrases[i % phrases.length])

// Ding, ding-a, ding, ding-a
const RIDE = 'x . x x x . x x'
const BACKBEAT = '. x . x'

/** The left hand jumps between low notes and chords, as in ragtime. */
const stride = (volume: number): Part[] => [
  { instrument: 'piano', volume: volume * 1.5, pan: -0.25, low: 'c3', bars: ['1 . 3 .'] },
  { instrument: 'piano', volume: volume * 0.85, pan: -0.25, low: 'e4', bars: [BACKBEAT] },
]

/** Somebody tiptoeing about with a spanner. The tune starts over with every boss, and the band joins in as he gives way. */
export const BOSS_SONG: Song = {
  key: 'd4',
  bpm: 144,
  swing: 0.62,
  chords: [
    'Dm6', 'Dm6', 'A7', 'A7', 'A7', 'A7', 'Dm6', 'Dm6',
    'Gm6', 'Gm6', 'Dm6', 'Dm6', 'E7', 'E7', 'A7', 'A7',
  ],
  parts: [
    { instrument: 'clarinet', volume: 0.15, pan: 0.12, bars: [
      'd4 . f4 . a4 . f4 .', 'b4 - a4 - f4 . . .', 'c#4 . e4 . g4 . e4 .', 'a4 - g4 - e4 . . .',
      'c#5 . a4 . g4 . e4 .', 'bb4 - a4 - g4 . e4 .', 'f4 . a4 . d5 . a4 .', 'd5 - - . . . . .',
      'bb4 . d5 . g5 . d5 .', 'e5 - d5 - bb4 . . .', 'a4 . d5 . f5 . d5 .', 'e5 - d5 - a4 . . .',
      'g#4 . b4 . d5 . e5 .', 'f5 - e5 - d5 . b4 .', 'a4 . c#5 . e5 . g5 .', 'a5 - - . a4 . . .',
    ] },
    { instrument: 'pizzicato', volume: 0.2, pan: -0.25, low: 'd3', bars: ['1 . 3 . 1 . 3 .', '1 . 3 . 1 . 2 .'] },
    { instrument: 'upright', volume: 0.17, low: 'd2', bars: ['1 . 3 .'] },
    { instrument: 'woodblock', volume: 0.1, pan: 0.35, bars: ['. x . x', '. . x . . . x x'] },
    { instrument: 'drip', volume: 0.1, pan: -0.5, bars: ['. . . . . . . x', '. . . x . . . .'] },
    // Slides down behind every other phrase, laughing
    { instrument: 'trombone', volume: 0.12, pan: -0.35, from: 0.3, bars: [
      ...rest(1), '. . . . . a3 g#3 a3', ...rest(1), '. . . . . g3 f#3 g3', ...rest(1), '. . . . . e3 g3 bb3', ...rest(1), '. . d3 - a3 - d3 .',
      ...rest(1), '. . . . . d4 c#4 d4', ...rest(1), '. . . . . a3 g#3 a3', ...rest(1), '. . . . . b3 g#3 e3', ...rest(1), '. . a2 - c#3 - e3 .',
    ] },
    { instrument: 'brush', volume: 0.14, pan: 0.2, from: 0.3, bars: [BACKBEAT] },
    { instrument: 'piano', volume: 0.1, pan: -0.3, low: 'e4', from: 0.3, bars: [BACKBEAT] },
    { instrument: 'kick', volume: 0.2, from: 0.6, bars: ['x . x .'] },
    { instrument: 'banjo', volume: 0.085, pan: 0.4, low: 'e4', from: 0.6, bars: ['x x x x'] },
    { instrument: 'trumpet', volume: 0.12, pan: -0.1, low: 'd5', from: 0.6, bars: ['. . . . . . 1 .', '1 . . . . . . .', '. . . . . . 3 .', '3 . . . . . . .'] },
  ],
}

/** The same tune with somebody else in front of the band. */
function ledBy({ bpm, swing, ...lead }: Pick<Song, 'bpm' | 'swing'> & Partial<Part>, ...extra: Part[]): Song {
  const [tune, ...band] = BOSS_SONG.parts
  return { ...BOSS_SONG, bpm, swing, parts: [{ ...tune, ...lead }, ...band, ...extra] }
}

export const BOSS_SONGS: Record<Boss, Song> = {
  drippy: BOSS_SONG,
  // Heavy on its feet
  murk: ledBy({ bpm: 132, swing: 0.64, instrument: 'trombone', volume: 0.17 }, { instrument: 'tuba', volume: 0.16, low: 'd2', bars: ['1 . . . 3 . . .', '1 . . . 3 . 2 .'] }),
  // Out in the country
  al: ledBy({ bpm: 150, swing: 0.6, instrument: 'banjo', volume: 0.17 }, { instrument: 'bird', volume: 0.05, pan: 0.6, bars: ['. . . .', '. . . x', '. . . .', '. x . .'] }),
  // Past midnight, in a house that is supposed to be empty
  flusher: ledBy({ bpm: 138, swing: 0.62, instrument: 'celesta', volume: 0.2 }, { instrument: 'choir', volume: 0.05, low: 'd4', bars: ['x - - -'] }),
  greasy: ledBy({ bpm: 156, swing: 0.58, instrument: 'trumpet', volume: 0.13 }, { instrument: 'tuba', volume: 0.15, low: 'd2', bars: ['1 . 3 .'] }),
}

/** The easy foxtrot of a theatre lobby. For the title screen, the maps and the facts. */
export const MENU_SONG: Song = {
  key: 'c4',
  bpm: 138,
  swing: 0.65,
  chords: [
    'C6', 'C6', 'A7', 'A7', 'D7', 'G7', 'C6 Am7', 'Dm7 G7',
    'C6', 'C6', 'A7', 'A7', 'D7', 'G7', 'C6', 'C6',
    'F6', 'Fm6', 'C6', 'A7', 'D7', 'D7', 'G7', 'G7',
    'C6', 'C6', 'A7', 'A7', 'D7', 'G7', 'C6', 'C6 G7',
  ],
  parts: [
    { instrument: 'trumpet', volume: 0.198, pan: 0.12, bars: [
      'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 - .', 'c#5 . e5 c#5 . a4 - .', 'g5 - - f#5 e5 - - .',
      'f#5 . a5 f#5 . d5 - .', 'f5 - d5 . b4 - g4 .', 'e5 - d5 c5 . a4 c5 .', 'd5 - - . . . . .',
      'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 . g5', 'a5 . g5 e5 . c#5 - .', 'e5 - - c#5 a4 - - .',
      'd5 . f#5 a5 . c6 - a5', 'b5 - g5 . f5 - d5 .', 'c5 - e5 g5 . a5 g5 .', 'c6 - - - . . . .',
      'a5 - - g5 a5 . f5 .', 'ab5 - - g5 ab5 . f5 .', 'g5 - - f#5 g5 . e5 .', 'e5 - c#5 . a4 - - .',
      'f#5 . f#5 a5 . f#5 d5 .', 'c6 - - b5 a5 . f#5 .', 'g5 . g5 b5 . a5 g5 .', 'd6 - b5 - g5 - f5 .',
      'e5 . g5 e5 . c5 - .', 'a4 . c5 a4 . g4 . g5', 'a5 . c#6 a5 . g5 - e5', 'g5 - - e5 c#5 - - .',
      'd5 . f#5 a5 . c6 - a5', 'b5 . d6 b5 . g5 f5 .', 'e5 - g5 c6 . a5 g5 .', 'c6 - - - . . . .',
    ] },
    // Answers whenever the trumpet stops for breath
    { instrument: 'clarinet', volume: 0.066, pan: -0.35, bars: [
      ...rest(3), '. . . . . e5 g5 a5', ...rest(3), '. . f5 a5 b5 d6 b5 g5',
      ...rest(3), '. . . . . e5 g5 a5', ...rest(3), '. . g5 a5 c6 e6 d6 c6',
      'c6 - - - a5 - - -', 'c6 - - - ab5 - - -', 'c6 - - - g5 - - -', '. . . . a5 c#6 e6 g6',
      'f#6 - - - d6 - - -', 'a5 - - - c6 - - -', 'b5 - - - d6 - - -', 'f6 - d6 - b5 - g5 -',
      ...rest(3), '. . . . . e5 g5 a5', ...rest(3), '. . g5 a5 b5 - d6 -',
    ] },
    ...stride(0.13),
    { instrument: 'upright', volume: 0.156, low: 'e2', bars: ['1 3 4 3', '1 2 3 4'] },
    { instrument: 'brush', volume: 0.128, pan: 0.2, bars: ['x . x x x . x x'] },
    { instrument: 'hat', volume: 0.076, pan: 0.35, bars: [BACKBEAT] },
    { instrument: 'drip', volume: 0.06, pan: -0.5, bars: ['. . . . . . x .', '.', '. . . x . . . .', '. . . . . x . x'] },
  ],
}

export const DAY_SONGS: Record<number, Song> = {
  // Drip Training: a rag from the bandshell in the park
  1: {
    key: 'f4',
    bpm: 172,
    swing: 0.57,
    chords: [
      'F', 'F', 'C7', 'C7', 'C7', 'C7', 'F', 'F7',
      'Bb', 'Bdim7', 'F', 'D7', 'G7', 'C7', 'F Dm7', 'Gm7 C7',
    ],
    parts: [
      { instrument: 'clarinet', volume: 0.132, pan: 0.12, bars: [
        'c5 f5 - a5 - c6 a5 .', 'c6 d6 - c6 - a5 f5 .', 'g5 bb5 - g5 - e5 g5 .', 'bb5 - - a5 g5 - - .',
        'e5 g5 - bb5 - d6 bb5 .', 'c6 d6 - c6 - bb5 g5 .', 'a5 c6 - a5 - f5 a5 .', 'c6 - eb6 - d6 - c6 .',
        'd6 f6 - d6 - bb5 f5 .', 'd6 f6 - d6 - b5 ab5 .', 'c6 d6 c6 a5 . f5 a5 .', 'd6 - c6 - a5 - f#5 .',
        'g5 b5 - d6 - b5 g5 .', 'bb5 a5 g5 e5 . c5 e5 .', 'f5 a5 - c6 - a5 f5 .', 'g5 - - . c5 - - .',
        // Then it dances around the trumpet
        ...repeat(16, '. 3 . 4 . 3 . 5'),
      ], low: 'c4' },
      { instrument: 'trumpet', volume: 0.198, pan: -0.1, bars: [
        ...rest(16),
        'f5 . f5 a5 . f5 . .', 'a5 . c6 - a5 - . .', 'g5 . g5 bb5 . g5 . .', 'e5 . g5 - e5 - . .',
        'bb5 . bb5 c6 . bb5 . .', 'g5 . bb5 - g5 - e5 .', 'f5 . a5 c6 . a5 . .', 'eb6 - - d6 c6 - a5 .',
        'bb5 . d6 f6 . d6 . .', 'b5 . d6 f6 . d6 . .', 'c6 - - a5 c6 . f5 .', 'c6 - a5 . f#5 - d5 .',
        'g5 . a5 b5 . d6 . .', 'e6 . d6 c6 . bb5 g5 .', 'a5 - f5 . d5 - f5 .', 'g5 . bb5 . e5 . c5 .',
      ] },
      { instrument: 'tuba', volume: 0.19, low: 'c2', bars: ['1 . 3 .'] },
      { instrument: 'piano', volume: 0.101, pan: -0.3, low: 'e4', bars: [BACKBEAT] },
      { instrument: 'brush', volume: 0.15, pan: 0.2, bars: [BACKBEAT] },
      { instrument: 'bird', volume: 0.02, pan: 0.6, bars: [...rest(7), '. . . . . x . .', ...rest(7), '. . x . . . . .'] },
      { instrument: 'kick', volume: 0.2, from: 0.2, bars: ['x . x .'] },
      { instrument: 'snare', volume: 0.112, pan: 0.15, from: 0.2, bars: ['. . x . . . x .', '. . x . . x x x'] },
      { instrument: 'banjo', volume: 0.088, pan: 0.4, low: 'e4', from: 0.45, bars: ['x x x x'] },
      { instrument: 'trombone', volume: 0.115, pan: -0.4, low: 'c3', from: 0.65, bars: ['1 - - - 3 - - .', '3 - - - 1 - - .', '1 - - - 2 - 3 -', '4 - 3 - 1 - - .'] },
    ],
  },

  // Double Splash: a dance number whose notes come in twos, like Willie's jumps
  2: {
    key: 'g4',
    bpm: 184,
    swing: 0.6,
    chords: [
      'G', 'B7', 'E7', 'E7', 'A7', 'D7', 'G E7', 'A7 D7',
      'G', 'B7', 'E7', 'E7', 'A7', 'D7', 'G C', 'G',
    ],
    parts: [
      { instrument: 'trumpet', volume: 0.198, pan: 0.12, bars: [
        'b5 b5 . g5 - . d5 .', 'f#5 f#5 . d#5 - . b4 .', 'g#5 g#5 . b5 - . d6 .', 'e6 . d6 . b5 . g#5 .',
        'a5 a5 . c#6 - . e6 .', 'd6 d6 . c6 - . a5 .', 'b5 . g5 . g#5 . b5 .', 'a5 . c#6 . c6 . a5 .',
        'd6 d6 . b5 - . g5 .', 'd#6 d#6 . b5 - . f#5 .', 'e6 e6 . d6 - . b5 .', 'g#5 . b5 . d6 . e6 .',
        'e6 - c#6 . a5 . g5 .', 'f#5 . a5 . c6 . d6 .', 'b5 . g5 . c6 . e6 .', 'g6 . . g5 . . g5 .',
      ] },
      // Everybody lands together on one, and just after two
      { instrument: 'piano', volume: 0.135, pan: -0.25, low: 'e4', bars: ['x . . x . . . .', 'x . . x . . x .'] },
      { instrument: 'tuba', volume: 0.19, low: 'e2', bars: ['1 . 3 .', '1 . 3 1'] },
      { instrument: 'hat', volume: 0.102, pan: 0.35, bars: [BACKBEAT] },
      { instrument: 'drip', volume: 0.09, pan: -0.5, bars: ['x x . . . . . .', '. . . . . . . .'] },
      { instrument: 'kick', volume: 0.22, from: 0.2, bars: ['x . . x . . . .', 'x . . x . . x .'] },
      { instrument: 'woodblock', volume: 0.065, pan: 0.3, from: 0.2, bars: ['. . g5 . . g5 c5 .', '. . g5 g5 . g5 c5 .'] },
      { instrument: 'clarinet', volume: 0.066, pan: -0.35, low: 'g4', from: 0.3, bars: [
        '. . . . 3 4 5 6', '. . . . 6 5 4 3', '. . . . 3 4 5 6', '. 5 . 6 . 5 4 3',
      ] },
      { instrument: 'banjo', volume: 0.088, pan: 0.4, low: 'f#4', from: 0.45, bars: ['x x x x', 'x x x x x . x x'] },
      { instrument: 'snare', volume: 0.12, pan: -0.15, from: 0.45, bars: ['. . x . . . x .', '. . x . . . x x'] },
      { instrument: 'marimba', volume: 0.12, pan: 0.3, low: 'g4', from: 0.7, bars: ['1 1 2 2 3 3 4 4', '5 5 4 4 3 3 2 2'] },
    ],
  },

  // Current Affairs: a stomp from the farms along the creek
  3: {
    key: 'd4',
    bpm: 178,
    swing: 0.6,
    chords: [
      'D', 'D', 'G', 'G#dim7', 'D', 'B7', 'E7', 'A7',
      'D', 'D7', 'G', 'Gm6', 'D', 'B7', 'E7 A7', 'D',
    ],
    parts: [
      { instrument: 'clarinet', volume: 0.132, pan: 0.12, bars: [
        'a5 . f#5 a5 . b5 a5 .', 'd6 - b5 a5 . f#5 d5 .', 'b5 . g5 b5 . d6 b5 .', 'b5 - d6 - f6 - d6 .',
        'a5 . d6 a5 . f#5 a5 .', 'b5 - a5 - f#5 - d#5 .', 'e5 g#5 b5 d6 . b5 g#5 .', 'a5 - g5 - e5 - c#5 .',
        'd5 . f#5 a5 . d6 - .', 'c6 . a5 f#5 . d5 - .', 'b5 . d6 g6 . d6 b5 .', 'bb5 . d6 e6 . d6 bb5 .',
        'a5 - d6 a5 f#5 - a5 .', 'b5 - d#6 - f#6 - d#6 .', 'e6 . d6 b5 c#6 . a5 .', 'd6 - - - . . . .',
        // It runs up and down like the water while the trombone has the tune
        ...repeat(16, '3 4 5 4 3 4 5 6', '6 5 4 3 4 5 4 3'),
      ], low: 'd4' },
      { instrument: 'trombone', volume: 0.196, pan: -0.15, bars: [
        ...rest(16),
        'd4 - - f#4 a4 - - .', 'd5 - - b4 a4 - - .', 'b4 - - d5 b4 - g4 .', 'b4 - - d5 f5 - - .',
        'f#4 - a4 - d5 - a4 .', 'd#5 - - b4 a4 - - .', 'g#4 - b4 - d5 - b4 .', 'c#5 - - a4 g4 - - .',
        'a4 - - d5 f#5 - - .', 'f#5 - d5 - c5 - a4 .', 'b4 - - d5 g5 - - .', 'bb4 - - d5 g5 - - .',
        'f#5 - - d5 a4 - - .', 'a4 - b4 - d#5 - f#5 .', 'e5 - d5 . c#5 - a4 .', 'd5 - - - . . . .',
      ] },
      { instrument: 'banjo', volume: 0.12, pan: -0.35, low: 'e4', bars: ['x x x x', 'x x x x x . x x'] },
      { instrument: 'upright', volume: 0.172, low: 'e2', bars: ['1 . 3 .', '1 . 3 2'] },
      { instrument: 'creek', volume: 0.04, pan: -0.4, bars: ['x - - -'] },
      { instrument: 'brush', volume: 0.15, pan: 0.2, bars: [BACKBEAT] },
      { instrument: 'kick', volume: 0.24, from: 0.2, bars: ['x x x x'] },
      { instrument: 'woodblock', volume: 0.055, pan: 0.45, from: 0.2, bars: ['. c5 . c5 . c5 g5 c5'] },
      { instrument: 'piano', volume: 0.101, pan: 0.3, low: 'f#4', from: 0.45, bars: [BACKBEAT] },
      { instrument: 'snare', volume: 0.12, pan: -0.15, from: 0.45, bars: ['. . x . . . x x', '. . x . . x x .'] },
      { instrument: 'trumpet', volume: 0.099, pan: 0.35, low: 'a4', from: 0.7, bars: ['. . . 3 . . 3 .', '. . . 2 . . 3 .'] },
    ],
  },

  // Meter Madness: up to no good downtown, with every meter ticking
  4: {
    key: 'a4',
    bpm: 164,
    swing: 0.66,
    chords: [
      'Am6', 'E7', 'Am6', 'A7', 'Dm6', 'Am6', 'B7', 'E7',
      'Am6', 'E7', 'Am6', 'A7', 'Dm6', 'Am6', 'B7 E7', 'Am6',
    ],
    parts: [
      { instrument: 'trumpet', volume: 0.211, pan: 0.12, bars: [
        'a5 . c6 a5 . e5 - .', 'g#5 . b5 g#5 . e5 - .', 'a5 . c6 e6 . c6 - a5', 'c#6 - - a5 g5 - e5 .',
        'f5 . a5 d6 . a5 - .', 'e5 . a5 c6 . a5 - .', 'd#6 - c6 . b5 - a5 .', 'g#5 . b5 . e5 . . .',
        'e6 . d#6 e6 . c6 - a5', 'e6 . d#6 e6 . b5 - g#5', 'c6 . b5 c6 . a5 - e5', 'g5 - a5 - c#6 - e6 .',
        'f6 - - d6 b5 - a5 .', 'e6 - - c6 a5 - e5 .', 'f#5 . a5 . g#5 . b5 .', 'a5 - - - . . e5 .',
      ] },
      { instrument: 'upright', volume: 0.172, low: 'e2', bars: [
        '1 2 3 4', '1 3 4 3', '1 2 3 4', '1 3 4 2', '1 2 3 4', '1 3 4 3', '1 3 1 3', '1 3 4 3',
      ] },
      { instrument: 'woodblock', volume: 0.07, pan: -0.5, bars: ['c6 . . . c6 . . .'] },
      { instrument: 'woodblock', volume: 0.07, pan: 0.5, bars: ['. . g5 . . . g5 .'] },
      { instrument: 'piano', volume: 0.108, pan: -0.3, low: 'e4', bars: ['. . . x . . x .', '. . . x . . . .'] },
      { instrument: 'ride', volume: 0.075, pan: 0.3, from: 0.2, bars: [RIDE] },
      { instrument: 'hat', volume: 0.093, pan: -0.2, from: 0.2, bars: [BACKBEAT] },
      { instrument: 'clarinet', volume: 0.066, pan: -0.35, low: 'a4', from: 0.35, bars: [
        '. . . . . . 4 5', '6 - - 5 4 - - .', '. . . . . . 3 4', '5 - 4 - 3 - 2 .',
      ] },
      { instrument: 'snare', volume: 0.104, pan: -0.15, from: 0.45, bars: ['. . x . . . x .', '. . x . . x x x'] },
      { instrument: 'trombone', volume: 0.127, pan: 0.4, low: 'a2', from: 0.65, bars: ['1 - - 3 - - . .', '3 - - 4 - - . .'] },
    ],
  },

  // Jet-Willie: the whole band on its feet, with tom-toms, in a truck, at night
  5: {
    key: 'e4',
    bpm: 204,
    swing: 0.6,
    chords: [
      'Em', 'Em', 'Em', 'Em', 'Am6', 'Am6', 'Em', 'B7',
      'Em', 'Em', 'C7', 'B7', 'Em C7', 'F#7 B7', 'Em B7', 'Em',
    ],
    parts: [
      { instrument: 'trumpet', volume: 0.211, pan: 0.12, bars: [
        'b5 . b5 g5 . e5 - .', 'g5 . a5 bb5 b5 - - .', 'b5 . b5 g5 . e5 - .', 'e6 - - d6 b5 - g5 .',
        'c6 . c6 a5 . e5 - .', 'a5 . b5 c6 . e6 - .', 'b5 - - g5 e5 - - .', 'f#5 . a5 . b5 . d#6 .',
        'e6 . e6 b5 . g5 - .', 'b5 . c6 c#6 d6 - b5 .', 'bb5 . g5 bb5 . c6 - .', 'a5 . f#5 a5 . b5 - .',
        'g5 - b5 - bb5 - g5 .', 'f#5 - a#5 . b5 - d#6 .', 'e6 . b5 . d#6 . f#6 .', 'e6 - - - . . . .',
        // The brass drives from below while the clarinet takes off
        ...repeat(16, '3 . . 3 . . 3 .', '3 . . 4 . . . .'),
      ], low: 'g4' },
      { instrument: 'clarinet', volume: 0.114, pan: -0.15, bars: [
        ...rest(16),
        'e6 - - - - - d6 b5', 'g5 - b5 - d6 - b5 .', 'e6 - - - g6 - e6 .', 'b5 - d6 - e6 - - .',
        'c6 - - - e6 - - .', 'f#6 - e6 - c6 - a5 .', 'b5 - - - - - g5 e5', 'd#5 - f#5 - a5 - b5 .',
        'g6 - - - e6 - - .', 'e6 - d6 - b5 - g5 .', 'g6 - - - e6 - c6 .', 'f#6 - - - d#6 - b5 .',
        'e6 - b5 - c6 - g5 .', 'c#6 - a#5 - d#6 - b5 .', 'g6 - e6 - f#6 - d#6 .', 'e6 - - - - - - .',
      ] },
      { instrument: 'tom', volume: 0.24, pan: -0.1, bars: ['g2 . c3 g2 . c3 g2 .', 'g2 . c3 g2 . c3 e3 c3'] },
      { instrument: 'upright', volume: 0.172, low: 'e2', bars: ['1 1 3 4', '1 3 4 3'] },
      { instrument: 'kick', volume: 0.24, bars: ['x x x x'] },
      { instrument: 'cricket', volume: 0.014, pan: -0.6, bars: ['x . . .', '. . x .', '.'] },
      { instrument: 'hat', volume: 0.119, pan: 0.3, from: 0.15, bars: [BACKBEAT] },
      { instrument: 'piano', volume: 0.115, pan: -0.3, low: 'e4', from: 0.15, bars: ['. . . x . . x .', '. x . . . . x .'] },
      { instrument: 'trombone', volume: 0.138, pan: 0.4, low: 'e3', from: 0.35, bars: ['. . . . . 1 3 .', '4 - - . . . . .', '. . . . . 3 2 .', '1 - - . . . . .'] },
      { instrument: 'ride', volume: 0.083, pan: 0.35, from: 0.45, bars: [RIDE] },
      { instrument: 'snare', volume: 0.144, pan: -0.1, from: 0.6, bars: ['. . x . . . x .', '. . x . . x x x'] },
      { instrument: 'banjo', volume: 0.088, pan: -0.45, low: 'e4', from: 0.7, bars: ['x x x x x x x x'] },
    ],
  },
}
