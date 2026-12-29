import type { Boss } from '../types'

interface BossInfo {
  name: string
  /** The part of his name that is left out where there is no room for it. */
  middle?: string
  /** What his lesson is about, for anything in it that can't be told by looking. */
  lesson?: string
  /** What there is to do about him, on the maps. */
  task: string
  /** How he is getting on once that is done, after his name. */
  since: string
}

export const BOSS_INFO: Record<Boss, BossInfo> = {
  drippy: { name: 'Drippy', task: 'Fix Drippy', since: "doesn't leak anymore" },
  murk: { name: 'The Murk', task: 'Clear The Murk', since: 'is crystal clear now' },
  al: { name: 'Al G. Bloom', task: 'Shrink Al G. Bloom', since: 'is back to a healthy size' },
  flusher: { name: 'The Phantom Flusher', middle: 'Phantom ', lesson: 'Food coloring shows if a toilet leaks', task: 'Fix the Flusher', since: 'sleeps through the night now' },
  greasy: { name: 'Big Greasy', task: 'Clean up Big Greasy', since: 'is out of the sewer and in a can' },
}
