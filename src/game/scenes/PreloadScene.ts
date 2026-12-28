import Phaser from 'phaser'
import { SPRITES } from '../../art/sprites'
import { getLevelById } from '../../data/levels'
import { pendingLevelId } from '../events'
import { addSpriteTexture, backdropSprites, GAME_SPRITES } from '../textures'

// How long to spend drawing sprites before letting the progress bar update
const FRAME_BUDGET_MS = 60

const ANIMATIONS = [
  { key: 'willie-run', sprite: 'willie', frameRate: 16 },
  { key: 'willie-jet', sprite: 'jet-willie', frameRate: 12 },
  { key: 'floating-water-meter', sprite: 'water-meter', frameRate: 14 },
  { key: 'floating-root-ball', sprite: 'root-ball', frameRate: 6 },
  { key: 'vroom-vroom', sprite: 'vroom-vroom_small', frameRate: 10 },
  { key: 'anim-vroom-big', sprite: 'vroom-vroom_big', frameRate: 10 },
  { key: 'anim-jet-small', sprite: 'jet-small', frameRate: 10 },
  { key: 'anim-jet-big', sprite: 'jet-big', frameRate: 10 },
  { key: 'anim-meter-van', sprite: 'meter-van', frameRate: 10 },
  { key: 'anim-utility-truck', sprite: 'utility-truck', frameRate: 10 },
]

export class PreloadScene extends Phaser.Scene {
  private waiting: string[] = []
  private total = 0
  private progressBar!: Phaser.GameObjects.Graphics

  constructor() {
    super('PreloadScene')
  }

  preload() {
    this.load.audio('jump', 'assets/audio/jump.m4a')
    this.load.audio('hit', 'assets/audio/hit.m4a')
    this.load.audio('reach', 'assets/audio/reach.m4a')
  }

  create() {
    const day = pendingLevelId === null ? undefined : getLevelById(pendingLevelId)?.day
    this.waiting = [...GAME_SPRITES, ...(day ? backdropSprites(day) : [])]
    this.total = this.waiting.length
    this.progressBar = this.add.graphics()
  }

  update() {
    const start = performance.now()
    while (this.waiting.length > 0 && performance.now() - start < FRAME_BUDGET_MS) {
      addSpriteTexture(this.textures, this.waiting.shift()!)
    }
    this.drawProgress(1 - this.waiting.length / this.total)
    if (this.waiting.length > 0) return

    ANIMATIONS.forEach(({ key, sprite, frameRate }) => {
      const frames = this.anims.generateFrameNumbers(sprite, { start: 0, end: SPRITES[sprite].frames - 1 })
      this.anims.create({ key, frames, frameRate, repeat: -1 })
    })
    this.scene.start('PlayScene')
  }

  private drawProgress(progress: number) {
    const { width, height } = this.scale
    const [barWidth, barHeight] = [240, 14]
    const [x, y] = [Math.round((width - barWidth) / 2), Math.round((height - barHeight) / 2)]
    this.progressBar.clear()
      .fillStyle(0x0f172a).fillRect(x - 4, y - 4, barWidth + 8, barHeight + 8)
      .fillStyle(0x38bdf8).fillRect(x, y, Math.round(barWidth * progress), barHeight)
      .fillStyle(0xffffff, 0.4).fillRect(x, y, Math.round(barWidth * progress), 4)
  }
}
