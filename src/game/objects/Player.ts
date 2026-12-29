import Phaser from 'phaser'
import { play } from '../../audio/effects'
import { WILLIE_FRAMES, WILLIE_HEIGHT, WILLIE_MARGIN, WILLIE_WIDTH } from '../../art/willie'
import { prefersStillness } from '../../components/ui/Water'
import { FAR_LANE_TINT } from '../layout'
import { prepareSprite } from '../textures'
import { toReferenceFrames } from '../timing'
import { STATE_FRAMES } from '../../art/states'
import type { State } from '../../types'

type PlayerType = 'willie' | 'jet-willie'

// The truck's picture extends this far below its collision box
const TRUCK_OVERHANG = 32
// Day 5's background lane is drawn higher up, on the road
export const ROAD_LIFT = 36
// The road is dark already, so only a black shadow shows on it
export const ROAD_SHADOW_TINT = 0x000000
const LANE_DEPTH = { near: 100, far: 5 }

const GRAVITY = 5000
/** How he moves when he isn't liquid. A single jump still clears anything, in both states. */
const STATES: Record<State, { gravity: number; jump: number; airJump: number; airJumps: number; height: number }> = {
  ice: { gravity: GRAVITY, jump: -1600, airJump: 0, airJumps: 0, height: 66 },
  steam: { gravity: 2500, jump: -930, airJump: -750, airJumps: 3, height: 74 },
}
const DROP_SPEED = 2400
// How much of a jump it is to be thrown back up
const BOUNCE = 0.72
// Pressed this many seconds before he lands, it is the next jump that is wanted
const TOO_LATE_TO_DROP = 0.13
// How fast he hops off a tap. He is down again before anything else comes along.
const HOP = { usual: 700, steam: 500 }
// His own height, and how far the bottom of his frame is below his feet
const HEIGHT = 88
const BELOW_FEET = 1
// Willie counts as falling a little before the top of a jump, and falls at about the speed he took off with
const FALLING_FROM = 250

export class Player extends Phaser.Physics.Arcade.Sprite {
  private jumpCount = 0
  private jumpVelocity = -1600
  private jumpsInAir = 0
  private maxAirJumps = 0
  private airJumpVelocity = -1600
  private gravity = GRAVITY
  private water?: State
  private isDropping = false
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
    body.setGravityY(GRAVITY)
    body.setCollideWorldBounds(true)
    this.setVisible(false)
  }

  configure(options: { doubleJump: boolean; jumpVelocity: number; playerType: PlayerType; state?: State }) {
    const { gravity, jump, airJump, airJumps, height } = options.state
      ? STATES[options.state]
      : { gravity: GRAVITY, jump: options.jumpVelocity, airJump: options.jumpVelocity, airJumps: options.doubleJump ? 1 : 0, height: HEIGHT }
    this.water = options.state
    this.gravity = gravity
    this.jumpVelocity = jump
    this.airJumpVelocity = airJump
    this.maxAirJumps = airJumps
    this.isDropping = false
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
      this.setTexture(this.water ? `willie-${this.water}` : 'willie')
      // The room around him is for his arms, and has nothing to do with where he is or what he hits
      this.setOrigin(WILLIE_MARGIN / WILLIE_WIDTH, 1)
      this.setDepth(99)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(54, height)
      body.setOffset(WILLIE_MARGIN + 21, WILLIE_HEIGHT - BELOW_FEET - height)
    }
    ;(this.body as Phaser.Physics.Arcade.Body).setGravityY(gravity)
  }

  jump(): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body

    if (body.onFloor()) {
      // Two fingers at once are one jump. He only leaves the ground with the next step.
      if (body.velocity.y < 0) return false
      this.jumpsInAir = 0
      body.setVelocityY(this.jumpVelocity)
      play(this.currentType === 'jet-willie' ? 'changeLane' : this.water === 'steam' ? 'puff' : 'jump')
      this.jumpCount++

      // Day 5 jet-willie: jump toggles between foreground/background lanes
      if (this.currentType === 'jet-willie') {
        this.inBackground = !this.inBackground
      }

      return true
    }

    if (this.jumpsInAir < this.maxAirJumps) {
      this.jumpsInAir++
      // As far as the top of the level and no further, or he would bump his head and be down again sooner than without it
      const highest = -Math.sqrt(2 * this.gravity * Math.max(0, body.top - this.scene.physics.world.bounds.top))
      // Never slower than he is already going up
      body.setVelocityY(Math.min(body.velocity.y, Math.max(this.airJumpVelocity, highest)))
      play(this.water === 'steam' ? 'puff' : 'jumpAgain')
      if (this.currentType === 'willie' && !this.water) this.play('willie-spin')
      this.jumpCount++
      return true
    }

    return false
  }

  /** Whatever he has landed on throws him back up. */
  bounce() {
    ;(this.body as Phaser.Physics.Arcade.Body).setVelocityY(this.jumpVelocity * BOUNCE)
    this.jumpsInAir = this.maxAirJumps
  }

  /** A block of ice can't jump in mid-air, but it can stop pretending to fly. Says whether it did. */
  drop(): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body
    if (this.water !== 'ice' || body.onFloor()) return false
    const fall = this.scene.physics.world.bounds.bottom - body.bottom
    const landsIn = (Math.sqrt(body.velocity.y ** 2 + 2 * this.gravity * fall) - body.velocity.y) / this.gravity
    if (this.isDropping || landsIn < TOO_LATE_TO_DROP) return false
    this.isDropping = true
    body.setVelocityY(DROP_SPEED)
    play('plunge')
    return true
  }

  /** A small hop off something he has landed on, with his next jump still to come. */
  hop() {
    this.jumpsInAir = 0
    this.isDropping = false
    ;(this.body as Phaser.Physics.Arcade.Body).setVelocityY(-HOP[this.water === 'steam' ? 'steam' : 'usual'])
  }

  /** Seconds from taking off to landing, if he doesn't jump again. */
  get airTime(): number { return (-2 * this.jumpVelocity) / this.gravity }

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
    const isTruck = this.currentType === 'jet-willie'
    // Even after a bump, so that it stands in the lane where it was hit
    if (isTruck) this.easeToLane(delta)
    if (!this.isRunning) return
    const body = this.body as Phaser.Physics.Arcade.Body
    // He starts each run a hair above the path, which shouldn't count as a jump
    if (!body.onFloor() && body.bottom < this.scene.physics.world.bounds.bottom - 2) {
      this.isAirborne = true
      if (isTruck) return
      if (this.anims.getName() === 'willie-spin' && this.anims.isPlaying) return
      this.anims.stop()
      this.showFlight(body.velocity.y)
      return
    }
    if (this.isAirborne) {
      this.isAirborne = false
      if (!this.water && !isTruck) this.play('willie-land')
      this.emit('land', this.isDropping)
      this.isDropping = false
    } else if (isTruck) {
      return
    } else if (this.water) {
      this.play(`willie-${this.water}`, true)
    } else if (this.anims.getName() !== 'willie-land') {
      this.play('willie-run', true)
    } else if (!this.anims.isPlaying) {
      // The landing covers the first few steps, so carry on from there
      this.play({ key: 'willie-run', startFrame: WILLIE_FRAMES.land })
    }
  }

  /** Stretched at take-off, round at the top and reaching for the ground on the way down, however long that takes. */
  private showFlight(speed: number) {
    if (this.water) {
      const progress = (speed - this.jumpVelocity) / (-2 * this.jumpVelocity)
      this.setTexture(`willie-${this.water}-jump`)
      this.setFrame(Phaser.Math.Clamp(Math.floor(progress * STATE_FRAMES.jump), 0, STATE_FRAMES.jump - 1))
      return
    }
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
      this.play(this.water ? `willie-${this.water}` : 'willie-run')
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
    if (this.currentType === 'willie') this.act(this.water ? `willie-${this.water}` : 'willie-idle')
  }

  hurt() {
    this.stopRunning()
    if (this.currentType === 'jet-willie') {
      this.setTexture('jet-willie-hurt')
    } else if (this.water) {
      this.act(`willie-${this.water}-hurt`)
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
