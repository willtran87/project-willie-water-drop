import { AlGBloom } from './AlGBloom'
import { BigGreasy } from './BigGreasy'
import type { BossFight, Setting } from './BossFight'
import { Drippy } from './Drippy'
import { Murk } from './Murk'
import { PhantomFlusher } from './PhantomFlusher'
import type { Boss } from '../../types'

export const BOSS_FIGHTS: Record<Boss, new (setting: Setting) => BossFight> = {
  drippy: Drippy, murk: Murk, al: AlGBloom, flusher: PhantomFlusher, greasy: BigGreasy,
}
