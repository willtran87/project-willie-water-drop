import { PLACES } from '../art/places'
import type { Passage } from './score'
import type { Sound } from './sounds'
import { clamp, type Stage } from './stage'

// What a film is made of: its shots, whoever is in them, and everything there is to hear.

export interface Shot {
  from: number
  film: (stage: Stage, t: number) => void
}

/** Names of pictures, and how many pixels per unit each needs on a screen where the picture is 880 pixels high. */
export type Cast = Record<string, number>
type Sized = (readonly [name: string, density: number])[]

export interface Reel {
  /** Draws the film as it is at a time. */
  film: Shot['film']
  /** The two halves of the cast, with how large each has to be drawn for a screen where the picture is `pixels` high. */
  castFor: (pixels: number) => { first: Sized; later: Sized }
  /** From here on, the film needs the second half of the cast. */
  secondHalf: number
  /** Whoever is seen as a mere shadow, and its color. It is better to have these ready than to make them in the middle of a shot. */
  shadows: readonly (readonly [name: string, color: string])[]
  score: readonly Passage[]
  /** They are made afresh for every showing. */
  sounds: () => (readonly [at: number, sound: Sound])[]
  /** When everything stops dead for a moment. */
  hush?: number
}

export function showing(shots: readonly Shot[], stage: Stage, t: number) {
  stage.black()
  const shown = shots.filter(({ from }) => t >= from)
  shown[shown.length - 1]?.film(stage, t)
}

const LAYERS = ['hills', 'town', 'road', 'lawn', 'ground', 'fringe', 'landmark', 'cloud-a', 'cloud-b', 'cloud-c', 'tower-face']

/** Everything that town() needs for a part of Bloomington. */
export const landscape = (day: number, density: number): Cast => ({
  ...Object.fromEntries(LAYERS.map(name => [`${name}-${day}`, density])),
  ...Object.fromEntries(PLACES[day].trees.slice(0, 2).map(kind => [`tree-${kind}-${day}`, density])),
  [`water-tower-${day % 2 === 0 ? 1 : 2}-${day}`]: density,
  [`earth-${day}`]: 1,
})

export const sized = (cast: Cast, pixels: number): Sized =>
  Object.entries(cast).map(([name, density]) => [name, Math.max(1, Math.round(density * clamp(pixels / 880, 0.45, 1.3) * 2) / 2)] as const)
