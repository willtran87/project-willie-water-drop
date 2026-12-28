import type Phaser from 'phaser'
import { spriteSheet } from '../art/canvas'
import { SPRITES } from '../art/sprites'

const isBackdrop = (name: string) => /^(sky|hills|town)-/.test(name)
const isMenuOnly = (name: string) => ['water-medallion', 'game-over'].includes(name)

/** Everything a level can show, apart from the backdrops, which are drawn for the day being played. */
export const GAME_SPRITES = Object.keys(SPRITES).filter(name => !isBackdrop(name) && !isMenuOnly(name))

export const backdropSprites = (day: number) => [`sky-${day}`, `hills-${day}`, `town-${day}`]

/** Registers a generated sprite with Phaser, with numbered frames if it is animated. */
export function addSpriteTexture(textures: Phaser.Textures.TextureManager, name: string) {
  if (textures.exists(name)) return
  const sheet = spriteSheet(name)
  const texture = textures.addCanvas(name, sheet)
  const { frames } = SPRITES[name]
  if (!texture || frames === 1) return
  const width = sheet.width / frames
  for (let frame = 0; frame < frames; frame++) texture.add(frame, 0, frame * width, 0, width, sheet.height)
}
