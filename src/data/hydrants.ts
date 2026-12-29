import type { Tally } from '../types'

interface Rival {
  name: string
  /** Whether there is more than one of them. */
  isSeveral?: boolean
}

/** What everything in Willie's way is called. The hydrants stand in the same groups as in obstacles.ts. */
export const RIVALS: Record<string, Rival> = {
  'obsticle-1': { name: 'Dot' },
  'obsticle-2': { name: 'Pip and Squeak', isSeveral: true },
  'obsticle-3': { name: 'The Little Squirts', isSeveral: true },
  'obsticle-4': { name: 'Gus' },
  'obsticle-5': { name: 'The Gush Brothers', isSeveral: true },
  'obsticle-6': { name: 'The Spout Quartet', isSeveral: true },
  'water-meter': { name: 'Count Gallon' },
  'root-ball': { name: 'Tangles' },
}

export const NO_BUMPS: Tally = { theirs: 0, willies: 0 }

/** Such as "Gus 7, Willie 0". */
export const scoreline = ({ name }: Rival, { theirs, willies }: Tally) => `${name} ${theirs}, Willie ${willies}`
