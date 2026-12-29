import Phaser from 'phaser'
import { play } from '../../audio/effects'
import { beatNow } from '../../audio/music'
import { LEAK_FRAMES, SHUT_FRAMES, TAP_SIZE } from '../../art/taps'
import { prefersStillness } from '../../components/ui/Water'
import type { Player } from './Player'

// It stands at the back of the path, out of everybody's way
const BACK = 5
// How far from its middle Willie can land, how far below the handle still counts, and how far above it
const REACH = 47
const GIVE = { below: 60, above: 5 }
// The part of a beat after which a drop lets go. It lands on the next one.
const LETS_GO = 0.55

/** A tap beside the path that drips in time with the music, until Willie shuts it off by landing on its handle. */
export class LeakyTap extends Phaser.GameObjects.Sprite {
  private drop: Phaser.GameObjects.Image
  private isLeaking = false
  private floor = 0
  private beat = 0
  /** How high above the path Willie's feet were a moment ago. */
  private wasAt = 0

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, '__DEFAULT')
    scene.add.existing(this)
    this.setDepth(40).setVisible(false)
    this.drop = scene.add.image(0, 0, 'droplet').setDepth(41).setVisible(false)
  }

  /** Whether there is one about, leaking or not. */
  get isOut(): boolean { return this.visible }

  release(x: number, floor: number) {
    this.isLeaking = true
    this.floor = floor - BACK
    this.beat = beatNow()
    this.wasAt = 0
    // One that keeps still has a drop hanging from it, so that it looks leaky all the same
    this.stop().setTexture('leaky-tap', prefersStillness() ? LEAK_FRAMES - 1 : 0).setOrigin(TAP_SIZE.middle / TAP_SIZE.width, 1).setPosition(x, this.floor).setVisible(true)
  }

  putAway() {
    this.isLeaking = false
    this.setVisible(false)
    this.drop.setVisible(false)
  }

  /** Goes by with the path, dripping. Nobody hears it while Willie stands still. */
  pass(distance: number, isHeard: boolean) {
    if (!this.visible) return
    this.x -= distance
    if (this.x < -TAP_SIZE.width) {
      this.putAway()
      return
    }
    if (!this.isLeaking) return
    const beat = beatNow()
    const [phase, before] = [beat - Math.floor(beat), this.beat - Math.floor(this.beat)]
    // The first drop has yet to form
    if (isHeard && phase < before && this.drop.visible) play('leak')
    this.beat = beat
    const falling = (phase - LETS_GO) / (1 - LETS_GO)
    const swelling = falling > 0 ? 0 : Math.max(0, phase / LETS_GO)
    if (!prefersStillness()) this.setFrame(Math.min(LEAK_FRAMES - 1, Math.floor(swelling * LEAK_FRAMES)))
    this.drop
      .setVisible(falling > 0 && !prefersStillness())
      .setPosition(this.x - TAP_SIZE.middle + TAP_SIZE.mouth.x, this.floor - TAP_SIZE.mouth.above * (1 - falling ** 2) + 2)
  }

  /** Whether Willie is coming down on its handle. Running past does nothing, and neither does jumping up behind it. */
  isLandedOnBy(player: Player): boolean {
    const { left, right, bottom, velocity } = player.body as Phaser.Physics.Arcade.Body
    const [at, before] = [this.floor + BACK - bottom, this.wasAt]
    this.wasAt = at
    if (!this.isLeaking || velocity.y <= 0) return false
    const handle = TAP_SIZE.handle + BACK
    return at < handle + GIVE.above && before > handle - GIVE.below && left < this.x + REACH && right > this.x - REACH
  }

  shut() {
    this.isLeaking = false
    this.drop.setVisible(false)
    play('shutOff')
    if (prefersStillness()) this.setTexture('leaky-tap-shut', SHUT_FRAMES - 1)
    else this.play('leaky-tap-shut')
  }
}
