import Phaser from 'phaser'
import { PreloadScene } from './scenes/PreloadScene'
import { PlayScene } from './scenes/PlayScene'
import { pendingLevelId } from './events'
import { getLevelById, levels } from '../data/levels'
import { levelDensity, pictureSize } from './layout'

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  // Use the pending level's background color to avoid a flash of wrong color
  const level = (pendingLevelId ? getLevelById(pendingLevelId) : null) ?? levels[0]
  const container = document.getElementById(parent)
  const aspect = container?.clientHeight ? container.clientWidth / container.clientHeight : undefined
  const { width, height } = pictureSize(level, aspect)
  const density = levelDensity(level, aspect)

  return {
    type: Phaser.AUTO,
    width: width * density,
    height: height * density,
    parent,
    antialias: true,
    transparent: false,
    backgroundColor: level.backgroundColor,
    // Otherwise the first 120 frames each count for a 60th of a second at most, so a phone that shows 30 a second
    // to save power would start every level at half speed. Long frames are cut short in timing.ts.
    fps: { panicMax: 0 },
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
      },
    },
    // Thumbs take turns on a phone, and one may still be resting on the screen
    input: { activePointers: 3 },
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
