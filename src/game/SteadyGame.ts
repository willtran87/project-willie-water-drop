import Phaser from 'phaser'
import { clampFrameDelta } from './timing'

/**
 * On a slow device the whole game slows down together. If only some of it did, the score and the jumps would get
 * ahead of the path, and nobody could clear a hydrant.
 */
export class SteadyGame extends Phaser.Game {
  step(time: number, delta: number) { super.step(time, clampFrameDelta(delta)) }

  headlessStep(time: number, delta: number) { super.headlessStep(time, clampFrameDelta(delta)) }
}
