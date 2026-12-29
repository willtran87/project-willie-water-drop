import type { Caption } from '../opening/script'
import type { GameState } from '../types'

// The words and the timing of the ending. It keeps the beat of the opening: 0.625 seconds, with 2.5 to a bar.

/** When each part starts, in seconds. */
export const CUES = {
  /** A single drip in the dark, and then more and more of them. */
  drips: [1.25, 2.5, 3.125],
  main: 3.75,
  /** The water gets as far as the first valve. */
  arrives: 6.25,
  /** Which opens. */
  gate: 7.5,
  map: 8.75,
  /** All five, from the near end of town to the far one. */
  opens: [10, 11.25, 12.5, 13.125, 13.75],
  lights: 15,
  lamps: [15.625, 16.25, 16.875, 17.5],
  moon: 18.125,
  dawn: 20,
  sunUp: 25,
  /** Everybody he has helped, one stop after another. */
  friends: [27.5, 30, 32.5, 35, 37.5],
  party: 40,
  tally: [40.625, 43.125, 45.625, 47.5],
  /** The sun warms him, until he goes up in steam. */
  warm: 50,
  steam: 52.5,
  cloud: 57.5,
  /** A drop again. */
  turns: 58.75,
  falls: 60,
  lands: 62.1875,
  /** With the rest of the water, under the street. */
  pipe: 62.5,
  tap: 65,
  letsGo: 67.5,
  plop: 68.125,
  title: 70,
  /** Water rises over the title, and drains from the menu. */
  end: 76.25,
} as const

/** What the film knows about the player. */
export interface Trip {
  questions: number
  jumps: number
  bumps: number
  ducks: number
}

export const tripOf = ({ facts, totalJumps, totalDeaths, ducks }: Pick<GameState, 'facts' | 'totalJumps' | 'totalDeaths' | 'ducks'>): Trip =>
  ({ questions: facts.length, jumps: totalJumps, bumps: totalDeaths, ducks: ducks.length })

const count = (number: number, thing: string) => `${number.toLocaleString('en-US')} ${thing}${number === 1 ? '' : 's'},`

export const captionsFor = ({ questions, jumps, bumps }: Trip): Caption[] => [
  { from: 1.55, to: 3.4, text: 'Listen.' },
  { from: 4.5, to: 7.2, text: 'The water is coming back.' },
  { from: 9.3, to: 12.3, text: 'One by one, the valves opened,' },
  { from: 15.6, to: 18.4, text: 'and the town woke up.' },
  { from: 21, to: 23.6, text: 'By the next morning,' },
  { from: 24.1, to: 27.1, text: 'everybody was feeling better.' },
  { from: 27.8, to: 29.8, text: 'Drippy has a new washer.' },
  { from: 30.3, to: 32.3, text: 'The Murk is crystal clear.' },
  { from: 32.8, to: 34.8, text: 'Al is down to a healthy size.' },
  { from: 35.3, to: 37.3, text: 'The Flusher sleeps all night.' },
  { from: 37.8, to: 39.8, text: 'Big Greasy stays in his can.' },
  // Saved progress from long ago may not have counted everything
  { from: CUES.tally[0], to: 42.9, text: questions > 0 ? count(questions, 'question') : 'A lot of questions,' },
  { from: CUES.tally[1], to: 45.4, text: jumps > 0 ? count(jumps, 'jump') : 'a lot of jumps,' },
  { from: CUES.tally[2], to: 47.3, text: bumps > 0 ? count(bumps, 'bump') : 'not a single bump,' },
  { from: CUES.tally[3], to: 49.8, text: 'and one small drop.' },
  { from: 50.7, to: 53.5, text: 'But water never stays for long.' },
  { from: 54.3, to: 56.9, text: 'The sun lifts it up,' },
  { from: 57.8, to: 60.4, text: 'the clouds let it go,' },
  { from: 62.3, to: 64.8, text: 'the city makes it clean,' },
  { from: 65.6, to: 69.5, text: 'and it comes back to you.' },
]
