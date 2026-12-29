import type { Reel } from './reel'
import { SCORE } from './score'
import { CUES } from './script'
import { castFor, film, SECOND_HALF, SHADOWS } from './shots'
import { sounds } from './sounds'

// Everything a showing of the opening needs, in one download that only those who watch it have to wait for.

export { Projector } from './projector'
export { Orchestra } from './orchestra'

export const reel: Reel = { film, castFor, secondHalf: SECOND_HALF, shadows: SHADOWS, score: SCORE, sounds, hush: CUES.dark }
