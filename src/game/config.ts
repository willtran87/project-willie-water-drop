import Phaser from 'phaser'
import { PreloadScene } from './scenes/PreloadScene'
import { PlayScene } from './scenes/PlayScene'
import { pendingLevelId } from './events'
import { getLevelById } from '../data/levels'
import { pictureSize, pixelsPerUnit } from './layout'

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  // Use the pending level's background color to avoid a flash of wrong color
  const level = pendingLevelId ? getLevelById(pendingLevelId) : null
  const bgColor = level?.backgroundColor ?? '#87CEEB'
  const container = document.getElementById(parent)
  const aspect = container?.clientHeight ? container.clientWidth / container.clientHeight : undefined
  const { width, height } = pictureSize(level ?? { canvasSize: [1000, 340] }, aspect)
  const density = pixelsPerUnit(width)

  return {
    type: Phaser.AUTO,
    width: width * density,
    height: height * density,
    parent,
    antialias: true,
    transparent: false,
    backgroundColor: bgColor,
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
      },
    },
    // Sound comes from src/audio, for the menus as well
    audio: { noAudio: true },
    scene: [PreloadScene, PlayScene],
    callbacks: {
      preBoot: game => { game.registry.set({ density, aspect }) },
    },
    scale: {
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
  }
}
