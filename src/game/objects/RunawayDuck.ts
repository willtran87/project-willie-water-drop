import Phaser from 'phaser'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'
import { FAR_LANE_TINT } from '../layout'
import type { Player } from './Player'
import { ROAD_LIFT } from './Player'

// How high above the path it floats, for Willie to jump at and for the truck to drive into
const HEIGHT = { willie: 215, truck: 92 }
// It can be caught this far from its middle
const REACH = 42
const BOB = 7

/** A rubber duck making its getaway in a soap bubble. Every level has one, until it is caught. */
export class RunawayDuck extends Phaser.GameObjects.Sprite {
  private isBackground = false
  /** Where the middle of the bubble would be if it kept still, whichever lane it is drawn in. */
  private middle = 0
  private age = 0
  private isLoose = false

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, '__DEFAULT')
    scene.add.existing(this)
    this.setVisible(false)
  }

  /** On Day 5 it is in one of the lanes, like everything else there. */
  release(x: number, floor: number, lane?: 'near' | 'far') {
    this.putAway()
    this.isLoose = true
    this.age = 0
    this.isBackground = lane === 'far'
    this.middle = floor - (lane ? HEIGHT.truck : HEIGHT.willie)
    this.setPosition(x, this.middle).setDepth(lane === 'far' ? 5 : lane ? 101 : 60).setVisible(true).play('runaway-duck')
    if (this.isBackground) this.setTint(FAR_LANE_TINT)
    if (prefersStillness()) this.stop()
  }

  putAway() {
    this.scene.tweens.killTweensOf(this)
    this.isLoose = false
    this.setVisible(false).setAlpha(1).setScale(1).setAngle(0).clearTint()
  }

  /** Goes by with the path. Says whether it has got away. */
  float(distance: number, seconds: number): boolean {
    if (!this.isLoose) return false
    this.age += seconds
    this.x -= distance
    this.y = this.middle - (this.isBackground ? ROAD_LIFT : 0) + (prefersStillness() ? 0 : BOB * Math.sin(this.age * 3.4))
    if (this.x > -REACH) return false
    this.putAway()
    return true
  }

  isCaughtBy(player: Player): boolean {
    if (!this.isLoose || player.isInBackground() !== this.isBackground) return false
    const { left, right, top, bottom } = player.body as Phaser.Physics.Arcade.Body
    return this.x > left - REACH && this.x < right + REACH && this.middle > top - REACH && this.middle < bottom + REACH
  }

  /** The bubble bursts, and up it goes. When it comes down again, it is one of the parade. */
  pop() {
    this.isLoose = false
    this.stop().setTexture('rubber-duck').setDepth(150)
    play('squeak')
    if (prefersStillness()) this.putAway()
    else this.scene.tweens.add({ targets: this, y: this.y - 130, angle: 360, scale: 1.5, alpha: { from: 1, to: 0, ease: 'Quint.easeIn' }, duration: 900, ease: 'Back.easeOut', onComplete: () => this.putAway() })
  }

  /** Floats off once there is nobody left to run away from. */
  leave() {
    if (!this.isLoose) return
    this.isLoose = false
    this.scene.tweens.add({ targets: this, y: this.y - 260, alpha: 0, duration: 1100, ease: 'Quad.easeIn', onComplete: () => this.putAway() })
  }
}
