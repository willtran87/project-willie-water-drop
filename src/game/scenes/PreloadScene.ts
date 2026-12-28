import Phaser from 'phaser'
import { getLevelById, levels } from '../../data/levels'
import { pendingLevelId } from '../events'
import { levelSprites, prepareSprite } from '../textures'

// How long to spend drawing sprites before letting the progress bar update
const FRAME_BUDGET_MS = 60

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
    const level = getLevelById(pendingLevelId ?? levels[0].id) ?? levels[0]
    this.waiting = levelSprites(level)
    this.total = this.waiting.length
    this.progressBar = this.add.graphics()
  }

  update() {
    const start = performance.now()
    while (this.waiting.length > 0 && performance.now() - start < FRAME_BUDGET_MS) {
      prepareSprite(this, this.waiting.shift()!)
    }
    this.drawProgress(1 - this.waiting.length / this.total)
    if (this.waiting.length > 0) return

    this.scene.start('PlayScene')
  }

  private get density(): number { return this.registry.get('density') ?? 1 }

  private drawProgress(progress: number) {
    const { width, height } = this.scale
    const barWidth = 180 * this.density
    const thickness = 4 * this.density
    const [x, y] = [(width - barWidth) / 2, (height - thickness) / 2]
    this.progressBar.clear()
      .fillStyle(0xffffff, 0.35).fillRoundedRect(x, y, barWidth, thickness, thickness / 2)
      .fillStyle(0xffffff, 1).fillRoundedRect(x, y, Math.max(thickness, barWidth * progress), thickness, thickness / 2)
  }
}
