import type { Song } from './notation'

const rest = (bars: number) => Array<string>(bars).fill('.')

/** Unhurried, with a tap dripping somewhere. For the title screen and the level map. */
export const MENU_SONG: Song = {
  key: 'c4',
  bpm: 92,
  swing: 0.56,
  chords: [
    'C6', 'Am7', 'Fmaj7', 'G7', 'Em7', 'Am7', 'Dm7', 'G7',
    'Fmaj7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Fm6', 'C6', 'G7',
  ],
  parts: [
    { instrument: 'vibraphone', volume: 0.25, pan: 0.15, bars: [
      'e5 - g5 - c6 - - g5', 'a5 - g5 - e5 - - -', 'f5 - a5 - c6 - - a5', 'b5 - a5 - g5 - - -',
      'g5 - b5 - d6 - - b5', 'c6 - b5 - a5 - g5 -', 'f5 - e5 - d5 - f5 -', 'e5 - d5 - - - . .',
      'a5 - - c6 - - a5 -', 'g5 - - b5 - - g5 -', 'f5 - - a5 - - f5 -', 'e5 - - g5 - - - -',
      'a5 - c6 - e6 - c6 -', 'ab5 - c6 - d6 - c6 -', 'g5 - e5 - g5 - a5 -', 'g5 - - - . . . .',
    ] },
    { instrument: 'kalimba', volume: 0.09, pan: -0.3, low: 'g3', bars: ['1 3 4 3 5 4 3 2'] },
    { instrument: 'pad', volume: 0.035, low: 'e4', bars: ['x - - -'] },
    { instrument: 'bass', volume: 0.14, low: 'e2', bars: ['1 - . 1 3 - - .'] },
    { instrument: 'shaker', volume: 0.05, pan: 0.35, bars: ['. x . x . x . x'] },
    { instrument: 'drip', volume: 0.08, pan: -0.5, bars: ['. . . . . . x .', '.', '. . . x . . . .', '. . . . . x . x'] },
  ],
}

export const DAY_SONGS: Record<number, Song> = {
  // Drip Training: a tune for the bandshell in the park
  1: {
    key: 'f4',
    bpm: 112,
    swing: 0.6,
    chords: [
      'F', 'Dm7', 'Bb', 'C7', 'F', 'Dm7', 'Gm7 C7', 'F',
      'Bb', 'F', 'C7', 'F', 'Bb', 'F', 'Gm7 C7', 'F',
    ],
    parts: [
      { instrument: 'marimba', volume: 0.35, pan: 0.1, bars: [
        'c5 . f5 . a5 - f5 .', 'a5 . f5 . d5 - - .', 'd5 . f5 . bb5 - f5 .', 'g5 . e5 . c5 - - .',
        'c5 . f5 . a5 - c6 .', 'a5 . c6 . d6 - - .', 'bb5 . g5 . e5 . g5 .', 'f5 - - . c5 . . .',
        'd6 - bb5 . f5 . bb5 .', 'c6 - a5 . f5 - - .', 'bb5 - g5 . e5 . g5 .', 'a5 - f5 . c5 - - .',
        'd6 - bb5 . f5 . bb5 .', 'c6 . d6 . c6 . a5 .', 'bb5 . a5 . g5 . e5 .', 'f5 - - - . . . .',
        // Then it makes way for the whistle
        ...Array<string>(16).fill('. 3 . 4 . 3 . 5'),
      ], low: 'c4' },
      { instrument: 'whistle', volume: 0.12, pan: -0.15, bars: [
        ...rest(16),
        'c5 - f5 - a5 - g5 f5', 'a5 - f5 - d5 - - .', 'd5 - f5 - bb5 - a5 f5', 'g5 - e5 - c5 - - .',
        'c5 - f5 - a5 - c6 -', 'a5 - c6 - d6 - - .', 'bb5 - g5 - e5 - g5 -', 'f5 - - - - - . .',
        'd6 - c6 bb5 f5 - bb5 -', 'c6 - bb5 a5 f5 - - .', 'bb5 - a5 g5 e5 - g5 -', 'a5 - g5 f5 c5 - - .',
        'd6 - c6 bb5 f5 - bb5 -', 'c6 - d6 - f6 - c6 -', 'bb5 - a5 - g5 - e5 -', 'f5 - - - - - . .',
      ] },
      { instrument: 'ukulele', volume: 0.075, pan: -0.35, low: 'e4', bars: ['. . x . . . x .', '. . x . . . x x'] },
      { instrument: 'bass', volume: 0.17, low: 'e2', bars: ['1 - . . 3 - . .'] },
      { instrument: 'brush', volume: 0.12, pan: 0.2, bars: ['. . x . . . x .'] },
      { instrument: 'bird', volume: 0.023, pan: 0.6, bars: [...rest(5), '. . . . . x . .', ...rest(4), '. x . . . . . .'] },
      { instrument: 'kick', volume: 0.22, from: 0.2, bars: ['x . . . x . . .'] },
      { instrument: 'shaker', volume: 0.07, pan: 0.4, from: 0.2, bars: ['x x x x x x x x'] },
      { instrument: 'drip', volume: 0.1, pan: -0.5, from: 0.45, bars: ['. . . . . . . x', '. . . x . x . .'] },
      { instrument: 'kalimba', volume: 0.07, pan: 0.4, low: 'c5', from: 0.7, bars: ['1 3 2 3 4 3 2 3'] },
    ],
  },

  // Double Splash: notes come in twos, like Willie's jumps
  2: {
    key: 'g4',
    bpm: 118,
    chords: [
      'G', 'C', 'G', 'D7', 'G', 'C', 'D7', 'G',
      'Em7', 'Bm7', 'C', 'G', 'Em7', 'Bm7', 'Am7', 'D7',
    ],
    parts: [
      { instrument: 'steelPan', volume: 0.3, pan: 0.1, bars: [
        'g5 g5 . b5 - . d6 d6', '. e6 . c6 - . g5 .', 'b5 b5 . d6 - . b5 b5', '. a5 . f#5 - . d5 .',
        'g5 g5 . b5 - . d6 d6', '. e6 . g6 - . e6 .', 'd6 d6 . c6 - . a5 f#5', 'g5 - - - . . . .',
        'b5 - . g5 - . e5 .', 'a5 - . f#5 - . d5 .', 'g5 - . e5 - . g5 .', 'b5 - - - . . b5 b5',
        'e6 - . d6 - . b5 .', 'd6 - . b5 - . a5 .', 'c6 c6 . a5 - . c6 c6', 'd6 - . c6 - . a5 .',
      ] },
      { instrument: 'ukulele', volume: 0.075, pan: -0.35, low: 'f#4', bars: ['. x . x . x . x', '. x . x . x x x'] },
      { instrument: 'bass', volume: 0.17, low: 'e2', bars: ['1 - . 3 - . 4 .'] },
      { instrument: 'shaker', volume: 0.07, pan: 0.4, bars: ['x x x x x x x x x x x x x x x x'] },
      { instrument: 'drip', volume: 0.1, pan: -0.5, bars: ['x x . . . . . .', '. . . . . . . .'] },
      { instrument: 'kick', volume: 0.22, from: 0.2, bars: ['x . . . x . . .', 'x . . x x . . .'] },
      { instrument: 'woodblock', volume: 0.07, pan: 0.3, from: 0.2, bars: ['. . g5 . . g5 . c5'] },
      { instrument: 'brush', volume: 0.14, pan: -0.2, from: 0.45, bars: ['. . x . . . x .'] },
      { instrument: 'marimba', volume: 0.09, pan: 0.4, low: 'g4', from: 0.7, bars: ['1 2 3 2 4 3 2 3 1 2 3 2 4 3 2 3'] },
    ],
  },

  // Current Affairs: a jig that runs along with the creek
  3: {
    key: 'd4',
    bpm: 104,
    chords: [
      'D', 'G', 'D', 'A7', 'D', 'G', 'C', 'D',
      'G', 'D', 'Em7', 'Bm7', 'G', 'D', 'A7', 'D',
    ],
    parts: [
      { instrument: 'flute', volume: 0.16, pan: 0.1, bars: [
        'a5 - f#5 d5 - f#5 a5 - - d6 - -', 'b5 - g5 d5 - g5 b5 - - - - .',
        'a5 - f#5 d5 - f#5 a5 - b5 a5 - f#5', 'e5 - f#5 g5 - f#5 e5 - - - - .',
        'a5 - f#5 d5 - f#5 a5 - - d6 - -', 'b5 - c#6 d6 - b5 g5 - - - - .',
        'c6 - g5 e5 - g5 c6 - b5 a5 - g5', 'f#5 - - d5 - - - - - . . .',
        'd6 - b5 g5 - b5 d6 - - e6 - -', 'd6 - a5 f#5 - a5 d6 - - - - .',
        'e6 - b5 g5 - b5 e6 - - d6 - -', 'b5 - - f#5 - - - - - - - .',
        'b5 - g5 d5 - g5 b5 - - d6 - -', 'a5 - f#5 d5 - f#5 a5 - - - - .',
        'g5 - f#5 e5 - f#5 g5 - a5 b5 - c#6', 'd6 - - - - - - - - . . .',
      ] },
      { instrument: 'kalimba', volume: 0.1, pan: -0.3, low: 'g3', bars: ['1 2 3 4 3 2 1 2 3 5 4 3'] },
      { instrument: 'bass', volume: 0.16, low: 'e2', bars: ['1 - - - . . 3 - - - . 3'] },
      { instrument: 'creek', volume: 0.05, pan: -0.4, bars: ['x - - -'] },
      { instrument: 'shaker', volume: 0.08, pan: 0.4, bars: ['x . x x . x x . x x . x'] },
      { instrument: 'kick', volume: 0.24, from: 0.2, bars: ['x . . . . x x . . . . .'] },
      { instrument: 'ukulele', volume: 0.065, pan: 0.3, low: 'f#4', from: 0.2, bars: ['. . . x . x . . . x . x'] },
      { instrument: 'brush', volume: 0.14, pan: -0.2, from: 0.45, bars: ['. . . x . . . . . x . .'] },
      { instrument: 'marimba', volume: 0.08, pan: -0.4, low: 'd4', from: 0.7, bars: ['3 2 1 3 2 1 4 3 2 4 3 2'] },
    ],
  },

  // Meter Madness: evening downtown, with every meter ticking
  4: {
    key: 'a4',
    bpm: 116,
    swing: 0.64,
    chords: [
      'Am7', 'D7', 'Am7', 'E7', 'Am7', 'D7', 'Fmaj7 E7', 'Am7',
      'Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'Bm7b5', 'E7', 'Am7', 'E7',
    ],
    parts: [
      { instrument: 'vibraphone', volume: 0.28, pan: 0.15, bars: [
        '. a5 c6 . e6 . c6 a5', 'f#5 . a5 - - . . .', '. a5 c6 . e6 . g6 e6', 'd6 . b5 - - . . .',
        '. a5 c6 . e6 . c6 a5', 'f#5 . a5 . c6 - a5 .', 'c6 . a5 . b5 . g#5 .', 'a5 - - - . . . .',
        'a5 - . f5 . a5 c6 .', 'b5 - . g5 - . . .', 'g5 - . e5 . g5 b5 .', 'a5 - . f5 - . . .',
        'f5 - . d5 . f5 a5 .', 'g#5 - . b5 - . d6 .', 'c6 . b5 . a5 . e5 .', 'g#5 - b5 - . . . .',
      ] },
      { instrument: 'bass', volume: 0.18, low: 'e2', bars: [
        '1 2 3 4', '1 3 4 3', '1 2 3 4', '1 3 4 2', '1 2 3 4', '1 3 4 3', '1 3 1 3', '1 3 4 3',
      ] },
      { instrument: 'woodblock', volume: 0.075, pan: -0.5, bars: ['c6 . . . c6 . . .'] },
      { instrument: 'woodblock', volume: 0.075, pan: 0.5, bars: ['. . g5 . . . g5 .'] },
      { instrument: 'ukulele', volume: 0.07, pan: -0.3, low: 'e4', bars: ['x . . x . . . .', '. . x . . x . .'] },
      { instrument: 'hat', volume: 0.08, pan: 0.3, from: 0.2, bars: ['x . x x x . x x'] },
      { instrument: 'kick', volume: 0.2, from: 0.2, bars: ['x . . . x . . .'] },
      { instrument: 'brush', volume: 0.14, pan: -0.2, from: 0.45, bars: ['. . x . . . x .', '. . x . . . x x'] },
      { instrument: 'marimba', volume: 0.08, pan: 0.4, low: 'a4', from: 0.7, bars: ['. 4 3 . 2 . 3 .', '. 1 2 . 3 . 4 .'] },
    ],
  },

  // Jet-Willie: the big finish, at night, in a truck
  5: {
    key: 'e4',
    bpm: 132,
    chords: [
      'Em', 'Em', 'C', 'D', 'Em', 'Em', 'C D', 'Em',
      'C', 'G', 'D', 'Em', 'C', 'G', 'Am', 'B7',
    ],
    parts: [
      { instrument: 'synth', volume: 0.26, pan: 0.1, bars: [
        'e5 . g5 . b5 - a5 g5', 'b5 - - a5 g5 . e5 .', 'e5 . g5 . c6 - b5 g5', 'a5 - - f#5 d5 . f#5 .',
        'e5 . g5 . b5 - d6 b5', 'e6 - - d6 b5 . g5 .', 'c6 . g5 . a5 . f#5 .', 'e5 - - - . . . .',
        'g5 - - e5 g5 - c6 -', 'b5 - - g5 d5 - - .', 'f#5 - - d5 f#5 - a5 -', 'g5 - - f#5 e5 - - .',
        'g5 - - e5 g5 - c6 -', 'd6 - - b5 g5 - b5 -', 'c6 . b5 . a5 . c6 .', 'b5 - d#6 - f#6 - - .',
      ] },
      { instrument: 'synthBass', volume: 0.16, low: 'e2', bars: ['1 . 1 1 4 . 1 1', '1 . 1 1 4 . 3 1'] },
      { instrument: 'pad', volume: 0.04, low: 'e4', bars: ['x - - -'] },
      { instrument: 'kick', volume: 0.28, bars: ['x x x x'] },
      { instrument: 'hat', volume: 0.08, pan: 0.3, bars: ['. x . x . x . x'] },
      { instrument: 'cricket', volume: 0.017, pan: -0.6, bars: ['x . . .', '. . x .', '.'] },
      { instrument: 'snare', volume: 0.16, pan: -0.1, from: 0.15, bars: ['. x . x'] },
      { instrument: 'kalimba', volume: 0.08, pan: -0.4, low: 'e4', from: 0.4, bars: ['1 2 3 4 3 2 3 4 1 2 3 4 5 4 3 2'] },
      { instrument: 'shaker', volume: 0.07, pan: 0.45, from: 0.7, bars: ['x x x x x x x x x x x x x x x x'] },
    ],
  },
}
