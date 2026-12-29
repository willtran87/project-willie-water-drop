import Phaser from 'phaser'
import { getLevelById, levels } from '../../data/levels'
import { gameEventEmitter, GameEvents, pendingLevelId } from '../events'
import { levelSprites, orderGameSheet, prepareSprite } from '../textures'

/** Waits for everything the level shows from the start, and reports how far along it is. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene')
  }

  create() {
    const level = getLevelById(pendingLevelId ?? levels[0].id) ?? levels[0]
    const names = levelSprites(level, this.registry.get('aspect'))
    const orders = names.map(name => orderGameSheet(name, this.registry.get('density') ?? 1))
    let isOpen = true
    const close = () => {
      isOpen = false
      orders.forEach(({ cancel }) => cancel())
    }
    this.events.once('shutdown', close)
    this.events.once('destroy', close)

    let done = 0
    orders.forEach(async ({ ready }, i) => {
      await ready
      if (!isOpen) return
      prepareSprite(this, names[i])
      done++
      gameEventEmitter.emit(GameEvents.LOAD_PROGRESS, done / names.length)
      if (done === names.length) this.scene.start('PlayScene')
    })
  }
}
