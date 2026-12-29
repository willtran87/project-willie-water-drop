import Phaser from 'phaser'
import { play } from '../../audio/effects'
import { WILLIE_FRAMES, WILLIE_HEADROOM, WILLIE_MARGIN, WILLIE_WIDTH } from '../../art/willie'
import { prefersStillness } from '../../components/ui/Water'
import { FAR_LANE_TINT } from '../layout'
import { prepareSprite } from '../textures'
import { toReferenceFrames } from '../timing'

type PlayerType = 'willie' | 'jet-willie'

// The truck's picture extends this far below its collision box
const TRUCK_OVERHANG = 32
// Day 5's background lane is drawn higher up, on the road
export const ROAD_LIFT = 36
// The road is dark already, so only a black shadow shows on it
export const ROAD_SHADOW_TINT = 0x000000
const LANE_DEPTH = { near: 100, far: 5 }

// Willie counts as falling a little before the top of a jump, and falls at about the speed he took off with
const FALLING_FROM = 250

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
    super(scene, x, y, '__DEFAULT')
    scene.add.existing(this)
    scene.physics.add.existing(this)

    const body = this.body as Phaser.Physics.Arcade.Body
    body.setGravityY(5000)
    body.setCollideWorldBounds(true)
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
      this.setDepth(LANE_DEPTH.near)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(350, 200)
      body.setOffset(0, TRUCK_OVERHANG)
    } else {
      this.setTexture('willie')
      // The room around him is for his arms, and has nothing to do with where he is or what he hits
      this.setOrigin(WILLIE_MARGIN / WILLIE_WIDTH, 1)
      this.setDepth(99)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(54, 88)
      body.setOffset(WILLIE_MARGIN + 21, WILLIE_HEADROOM + 5)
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
      }

      return true
    }

    if (this.doubleJumpEnabled && this.jumpsInAir < this.maxAirJumps) {
      this.jumpsInAir++
      body.setVelocityY(this.jumpVelocity)
      play('jumpAgain')
      if (this.currentType === 'willie') this.play('willie-spin')
      this.jumpCount++
      return true
    }

    return false
  }

  isInBackground(): boolean { return this.inBackground }
  /** Whether he is drawn on the road, which he reaches a moment after setting off for it. */
  isOnRoad(): boolean { return this.depth === LANE_DEPTH.far }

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
      if (this.anims.getName() === 'willie-spin' && this.anims.isPlaying) return
      this.anims.stop()
      this.showFlight(body.velocity.y)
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
      this.play({ key: 'willie-run', startFrame: WILLIE_FRAMES.land })
    }
  }

  /** Stretched at take-off, round at the top and reaching for the ground on the way down, however long that takes. */
  private showFlight(speed: number) {
    const isFalling = speed >= FALLING_FROM
    const pose = isFalling ? 'fall' : 'jump'
    const progress = isFalling
      ? (speed - FALLING_FROM) / (-this.jumpVelocity - FALLING_FROM)
      : (speed - this.jumpVelocity) / (FALLING_FROM - this.jumpVelocity)
    const frames = WILLIE_FRAMES[pose]
    this.setTexture(`willie-${pose}`)
    this.setFrame(Phaser.Math.Clamp(Math.floor(progress * frames), 0, frames - 1))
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

    // The grass lies between the lanes, so he stays in front of it until his wheels are clear of it
    const way = this.lift / ROAD_LIFT
    this.setDepth(way > 0.5 ? LANE_DEPTH.far : LANE_DEPTH.near)
    const { ValueToColor, Interpolate, GetColor } = Phaser.Display.Color
    const { r, g, b } = Interpolate.ColorWithColor(ValueToColor(0xffffff), ValueToColor(FAR_LANE_TINT), 1, way)
    this.setTint(GetColor(r, g, b))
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
    this.setPace(1)
  }

  /** Strikes a pose and keeps it going, unless the player would rather have things keep still. */
  private act(pose: string) {
    // Normally drawn during the run
    prepareSprite(this.scene, pose)
    this.setTexture(pose)
    if (!prefersStillness()) this.play(pose)
  }

  /** Waits at the start of a run. The truck just stands there. */
  getReady() {
    this.stopRunning()
    if (this.currentType === 'willie') this.act('willie-idle')
  }

  hurt() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-hurt')
    } else {
      this.setTexture('willie-hurt')
      // First the bump, and then he sees stars
      if (!prefersStillness()) this.play('willie-hit').chain('willie-hurt')
    }
  }

  reachObjective() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-professor')
    } else {
      this.act('willie-professor')
    }
  }

  celebrate() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-cool')
    } else {
      this.act('willie-cool')
    }
  }

  sob() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-hurt')
    } else {
      this.act('willie-sobbing')
    }
  }

  getJumpCount(): number { return this.jumpCount }
  resetJumpCount() { this.jumpCount = 0; this.jumpsInAir = 0 }
}
