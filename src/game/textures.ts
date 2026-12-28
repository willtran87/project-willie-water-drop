import type Phaser from 'phaser'
import { spriteSheet } from '../art/canvas'
import { daySprite, isDaySprite, SPRITES } from '../art/sprites'
import type { LevelConfig } from '../types'

const TRAFFIC = ['vroom-vroom_small', 'vroom-vroom_big', 'jet-small', 'jet-big', 'meter-van', 'utility-truck']
const ANIMATIONS = [
  { key: 'willie-run', sprite: 'willie', frameRate: 22 },
  { key: 'willie-jet', sprite: 'jet-willie', frameRate: 14 },
  { key: 'floating-water-meter', sprite: 'water-meter', frameRate: 16 },
  { key: 'floating-root-ball', sprite: 'root-ball', frameRate: 6 },
  { key: 'vroom-vroom', sprite: 'vroom-vroom_small', frameRate: 10 },
  { key: 'anim-vroom-big', sprite: 'vroom-vroom_big', frameRate: 10 },
  { key: 'anim-jet-small', sprite: 'jet-small', frameRate: 10 },
  { key: 'anim-jet-big', sprite: 'jet-big', frameRate: 10 },
  { key: 'anim-meter-van', sprite: 'meter-van', frameRate: 10 },
  { key: 'anim-utility-truck', sprite: 'utility-truck', frameRate: 10 },
]

const LANDSCAPE = ['sky', 'hills', 'town', 'road', 'ground', 'cloud-a', 'cloud-b', 'cloud-c', 'tree-oak', 'tree-maple', 'tree-pine']
const TILED = /^(hills|town|road|ground)-/

/** Everything a level shows. Drawing takes time, so nothing else is included. */
export function levelSprites({ day, waterTower, playerType }: LevelConfig): string[] {
  const isTruckDay = playerType === 'jet-willie'
  const unused = (name: string) => name === 'logo' || (isTruckDay ? TRAFFIC.includes(name) : name.startsWith('jet-willie'))
  return [
    ...Object.keys(SPRITES).filter(name => !isDaySprite(name) && !unused(name)),
    ...[...LANDSCAPE, waterTower].map(name => daySprite(name, day)),
  ]
}

/** Makes a sprite and its animation ready to use in a scene, if they aren't already. */
export function prepareSprite({ textures, anims, registry }: Phaser.Scene, name: string) {
  addSpriteTexture(textures, name, registry.get('density') ?? 1)
  for (const { key, sprite, frameRate } of ANIMATIONS) {
    if (sprite !== name || anims.exists(key)) continue
    const frames = anims.generateFrameNumbers(sprite, { start: 0, end: SPRITES[sprite].frames - 1 })
    anims.create({ key, frames, frameRate, repeat: -1 })
  }
}

/** Registers a generated sprite with Phaser, with numbered frames if it is animated. */
export function addSpriteTexture(textures: Phaser.Textures.TextureManager, name: string, density: number) {
  if (textures.exists(name)) return
  // The sky is all soft gradients, so extra pixels would only make it slower to draw
  if (name.startsWith('sky-')) density = 1
  const sheet = spriteSheet(name, density)
  // Declaring the size in game units keeps positions and hitboxes the same at any density.
  // Tiled layers are the exception: Phaser copies their pixels, so they are scaled when placed.
  const scale = TILED.test(name) ? 1 : density
  const [width, height] = [sheet.width / scale, sheet.height / scale]
  const texture = textures.create(name, sheet as unknown as HTMLImageElement, width, height)
  if (!texture) return
  texture.add('__BASE', 0, 0, 0, width, height)
  const { frames } = SPRITES[name]
  if (frames === 1) return
  for (let frame = 0; frame < frames; frame++) texture.add(frame, 0, (frame * width) / frames, 0, width / frames, height)
}
