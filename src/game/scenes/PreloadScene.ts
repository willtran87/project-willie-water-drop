import Phaser from 'phaser'
import { getLevelById, levels } from '../../data/levels'
import { gameEventEmitter, GameEvents, pendingLevelId } from '../events'
import { levelSprites, prepareSprite } from '../textures'

// How long to spend drawing sprites before letting the page show the progress
const FRAME_BUDGET_MS = 60

export class PreloadScene extends Phaser.Scene {
  private waiting: string[] = []
  private total = 0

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
  }

  update() {
    const start = performance.now()
    while (this.waiting.length > 0 && performance.now() - start < FRAME_BUDGET_MS) {
      prepareSprite(this, this.waiting.shift()!)
    }
    gameEventEmitter.emit(GameEvents.LOAD_PROGRESS, 1 - this.waiting.length / this.total)
    if (this.waiting.length > 0) return

    this.scene.start('PlayScene')
  }
}
