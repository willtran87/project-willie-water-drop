import Phaser from 'phaser'
import { play } from '../../audio/effects'
import { LAND_FRAMES } from '../../art/willie'
import { toReferenceFrames } from '../timing'

type PlayerType = 'willie' | 'jet-willie'

// The truck's picture extends this far below its collision box
const TRUCK_OVERHANG = 32
// Day 5's background lane is drawn higher up, on the road
export const ROAD_LIFT = 36
// Cooler and darker, so whatever is in the background lane looks further away
export const FAR_LANE_TINT = 0x9fa8cf

export class Player extends Phaser.Physics.Arcade.Sprite {
  private jumpCount = 0
  private doubleJumpEnabled = false
  private jumpVelocity = -1600
  private jumpsInAir = 0
  private maxAirJumps = 1
  private currentType: PlayerType = 'willie'
  private inBackground = false
  private isRunning = false
  private isAirborne = false
  private lift = 0

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'willie-idle')
    scene.add.existing(this)
    scene.physics.add.existing(this)

    const body = this.body as Phaser.Physics.Arcade.Body
    body.setGravityY(5000)
    body.setCollideWorldBounds(true)
    body.setSize(54, 88)
    body.setOffset(21, 5)

    this.setOrigin(0, 1)
    this.setDepth(99)
    this.setVisible(false)
  }

  configure(options: { doubleJump: boolean; jumpVelocity: number; playerType: PlayerType }) {
    this.doubleJumpEnabled = options.doubleJump
    this.jumpVelocity = options.jumpVelocity
    this.currentType = options.playerType
    this.inBackground = false
    this.lift = 0
    this.setVisible(true)
    this.clearTint()

    if (options.playerType === 'jet-willie') {
      this.setTexture('jet-willie-idle')
      this.setOrigin(0, 0)
      this.setDepth(100)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(350, 200)
      body.setOffset(0, TRUCK_OVERHANG)
    } else {
      this.setTexture('willie-idle')
      this.setOrigin(0, 1)
      this.setDepth(99)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(54, 88)
      body.setOffset(21, 5)
    }
  }

  jump(): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body

    if (body.onFloor()) {
      this.jumpsInAir = 0
      body.setVelocityY(this.jumpVelocity)
      play(this.currentType === 'jet-willie' ? 'changeLane' : 'jump')
      this.jumpCount++

      // Day 5 jet-willie: jump toggles between foreground/background lanes
      if (this.currentType === 'jet-willie') {
        this.inBackground = !this.inBackground
        this.setDepth(this.inBackground ? 5 : 100)
        if (this.inBackground) this.setTint(FAR_LANE_TINT)
        else this.clearTint()
      }

      return true
    }

    if (this.doubleJumpEnabled && this.jumpsInAir < this.maxAirJumps) {
      this.jumpsInAir++
      body.setVelocityY(this.jumpVelocity)
      play('jumpAgain')
      this.jumpCount++
      return true
    }

    return false
  }

  isInBackground(): boolean { return this.inBackground }

  /** Where the shadow falls: the ground under the player, and the height above it. */
  getFooting(ground: number) {
    const isTruck = this.currentType === 'jet-willie'
    const body = this.body as Phaser.Physics.Arcade.Body
    return {
      floor: ground - this.lift,
      height: ground - body.bottom,
      center: this.x + (isTruck ? 206 : 48),
      width: isTruck ? 380 : 62,
    }
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta)
    if (!this.isRunning) return
    if (this.currentType === 'jet-willie') {
      this.easeToLane(delta)
      return
    }
    const body = this.body as Phaser.Physics.Arcade.Body
    // He starts each run a hair above the path, which shouldn't count as a jump
    if (!body.onFloor() && body.bottom < this.scene.physics.world.bounds.bottom - 2) {
      this.isAirborne = true
      this.anims.stop()
      this.setTexture(body.velocity.y < 250 ? 'willie-jump' : 'willie-fall')
      return
    }
    if (this.isAirborne) {
      this.isAirborne = false
      this.play('willie-land')
      this.emit('land')
    } else if (this.anims.getName() !== 'willie-land') {
      this.play('willie-run', true)
    } else if (!this.anims.isPlaying) {
      // The landing covers the first few steps, so carry on from there
      this.play({ key: 'willie-run', startFrame: LAND_FRAMES })
    }
  }

  /** Moves the picture between the pavement and the road, leaving the collision box where it is. */
  private easeToLane(delta: number) {
    const remaining = (this.inBackground ? ROAD_LIFT : 0) - this.lift
    if (remaining === 0) return
    const step = 3 * toReferenceFrames(delta)
    const change = Phaser.Math.Clamp(remaining, -step, step)
    this.lift += change
    this.y -= change
    this.body?.setOffset(0, TRUCK_OVERHANG + this.lift)
  }

  startRunning() {
    this.isRunning = true
    this.isAirborne = false
    this.setPace(1)
    if (this.currentType === 'jet-willie') {
      this.play('willie-jet')
    } else {
      this.play('willie-run')
    }
  }

  /** Slows the running animation down, from 1 to 0. */
  setPace(pace: number) {
    this.anims.timeScale = Math.max(pace, 0.35)
  }

  onGround(): boolean { return (this.body as Phaser.Physics.Arcade.Body).onFloor() }

  private stopRunning() {
    this.isRunning = false
    this.anims.stop()
  }

  hurt() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-hurt')
    } else {
      this.setTexture('willie-hurt')
    }
  }

  reachObjective() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-professor')
    } else {
      this.setTexture('willie-professor')
    }
  }

  celebrate() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-cool')
    } else {
      this.setTexture('willie-cool')
    }
  }

  sob() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-hurt')
    } else {
      this.setTexture('willie-sobbing')
    }
  }

  getJumpCount(): number { return this.jumpCount }
  resetJumpCount() { this.jumpCount = 0; this.jumpsInAir = 0 }
}
