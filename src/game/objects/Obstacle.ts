import Phaser from 'phaser'
import { LIDS } from '../../art/obstacles'
import { play } from '../../audio/effects'
import { FAR_LANE_TINT } from '../layout'
import { grudge } from '../textures'
import { ROAD_LIFT, ROAD_SHADOW_TINT } from './Player'

// How long the lid of a startled hydrant is in the air, how high it goes, and how long its neighbour takes to notice
const LID_MS = 520
const LID_HEIGHT = 46
const NOTICE_MS = 55

export class Obstacle extends Phaser.Physics.Arcade.Sprite {
  /** What it is, whatever it looks like at the moment. */
  kind = ''
  private animKey: string | null = null
  private lids: Phaser.GameObjects.Image[] = []
  /** Milliseconds since it had a fright, if it is still getting over it. */
  private fright: number | null = null
  private shadow: Phaser.GameObjects.Image
  private floor = 0

  /** `shade` is how dark the day's shadows are, from 0 to 1. */
  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, private shade = 1) {
    super(scene, x, y, texture)
    scene.add.existing(this)
    scene.physics.add.existing(this)

    const body = this.body as Phaser.Physics.Arcade.Body
    body.setImmovable(true)
    body.setAllowGravity(false)

    // Origin at bottom-left to match original
    this.setOrigin(0, 1)
    this.setDepth(50)
    this.setActive(false)
    this.setVisible(false)
    this.shadow = scene.add.image(0, 0, 'shadow').setVisible(false)
  }

  /** `floor` is the height of the path, where the shadow falls. */
  spawn(x: number, y: number, texture: string, animKey?: string, floor = y) {
    this.kind = texture
    this.setTexture(texture)
    this.setPosition(x, y)
    this.setActive(true)
    this.setVisible(true)
    this.setData('isBackground', false)
    this.floor = floor
    this.animKey = animKey ?? null
    if (animKey) { this.play(animKey) }

    // Reset body to match new texture dimensions before applying adjustments
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setSize(this.width, this.height, false)
    body.setOffset(0, 0)

    // Tighten collision body to match original
    if (texture === 'water-meter') {
      body.setSize(body.width - 25, body.height / 1.5, false)
    } else if (texture === 'root-ball') {
      // The loose ends don't count
      body.setSize(body.width - 28, body.height - 16, false)
      body.setOffset(14, 14)
    } else if (texture.startsWith('obsticle')) {
      body.setSize(body.width - 10, body.height, false)
      body.setOffset(0, 5)
    }
  }

  /** Whoever had the last laugh can't keep it off their face. */
  gloat() {
    const look = grudge(this.kind)
    if (!this.scene.anims.exists(look)) return
    if (this.animKey) this.play(this.animKey = look)
    else this.setTexture(look)
  }

  /** Day 5 only: puts the obstacle on the road behind the path, or on the path itself. */
  setLane(isBackground: boolean) {
    this.setData('isBackground', isBackground)
    this.setDepth(isBackground ? 5 : 101)
    if (!isBackground) return
    this.setTint(FAR_LANE_TINT)
    this.y -= ROAD_LIFT
    this.floor -= ROAD_LIFT
    // Only the picture moves up; the collision box stays level with the truck's
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setOffset(body.offset.x, body.offset.y + ROAD_LIFT)
  }

  /** Whether a hydrant can see Willie coming over, which each of them only does once. */
  canStartle(): boolean {
    return this.fright === null && !this.getData('hasStartled') && this.kind in LIDS && this.scene.anims.exists(`startled-${this.kind}`)
  }

  /** Hydrants only look brave. As Willie goes over, they gulp and their lids pop off. */
  startle() {
    this.fright = 0
    this.setData('hasStartled', true)
    this.play(`startled-${this.kind}`)
    this.lids = LIDS[this.kind].map(({ size }) => this.scene.add.image(0, 0, 'hydrant-lid').setOrigin(0.5, 1).setScale(size).setDepth(this.depth + 0.5))
    this.placeLids()
    play('gulp')
  }

  /** Puts the lids back on. */
  settle() {
    if (this.fright === null) return
    this.fright = null
    this.lids.forEach(lid => lid.destroy())
    this.lids = []
    this.setTexture(this.kind)
    if (this.animKey) this.play(this.animKey)
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta)
    if (this.fright === null) return
    this.fright += delta
    if (this.fright > LID_MS + (this.lids.length - 1) * NOTICE_MS) {
      this.settle()
      play('clink')
    } else {
      this.placeLids()
    }
  }

  private placeLids() {
    LIDS[this.kind].forEach(({ x, above, size }, i) => {
      const t = Phaser.Math.Clamp(((this.fright ?? 0) - i * NOTICE_MS) / LID_MS, 0, 1)
      this.lids[i]
        .setPosition(this.x + x, this.y - above - 4 * LID_HEIGHT * size * t * (1 - t))
        .setRotation((i % 2 ? -0.5 : 0.5) * Math.sin(t * Math.PI * 2) * (1 - t))
        .setAlpha(this.alpha)
    })
  }

  moveLeft(speed: number) {
    this.x -= speed
    // Things in the air cast a smaller, fainter shadow
    const height = Phaser.Math.Clamp((this.floor - this.y) / 200, 0, 0.6)
    this.shadow
      .setPosition(this.x + this.width / 2, this.floor)
      .setDisplaySize(this.width * 1.25 * (1 - height), 14 * (1 - height))
      .setAlpha((1 - height) * this.alpha * this.shade)
      .setTint(this.getData('isBackground') ? ROAD_SHADOW_TINT : 0xffffff)
      .setDepth(this.depth - 1)
      .setVisible(true)
  }

  isOffScreen(): boolean { return this.x < -this.width }

  recycle() {
    this.settle()
    this.setData('hasStartled', false)
    this.setActive(false)
    this.setVisible(false)
    this.clearTint()
    this.setAlpha(1)
    this.shadow.setVisible(false)
    this.setPosition(-100, -100)
    if (this.animKey) { this.anims.stop() }
  }

  destroy(fromScene?: boolean) {
    this.lids.forEach(lid => lid.destroy(fromScene))
    this.shadow.destroy(fromScene)
    super.destroy(fromScene)
  }
}
