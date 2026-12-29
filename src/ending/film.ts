import type { Reel } from '../opening/reel'
import { SCORE } from './score'
import type { Trip } from './script'
import { castFor, filmFor, SECOND_HALF, SHADOWS } from './shots'
import { sounds } from './sounds'

// Everything a showing of the ending needs, in one download that only those who get there have to wait for.

export { Projector } from '../opening/projector'
export { Orchestra } from '../opening/orchestra'

export const reelFor = ({ ducks }: Trip): Reel =>
  ({ film: filmFor(ducks), castFor, secondHalf: SECOND_HALF, shadows: SHADOWS, score: SCORE, sounds: () => sounds(ducks) })
