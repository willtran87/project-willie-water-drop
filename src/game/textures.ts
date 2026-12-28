import type Phaser from 'phaser'
import { spriteSheet } from '../art/canvas'
import { PLACES } from '../art/places'
import { daySprite, isDaySprite, SPRITES } from '../art/sprites'
import type { LevelConfig } from '../types'

const TRAFFIC = ['vroom-vroom_small', 'vroom-vroom_big', 'jet-small', 'jet-big', 'meter-van', 'utility-truck']
const ANIMATIONS = [
  { key: 'willie-run', sprite: 'willie', frameRate: 22 },
  { key: 'willie-land', sprite: 'willie-land', frameRate: 22, repeat: 0 },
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

const DAYLIGHT_ONLY = [...TRAFFIC, 'water-fountain', 'traffic-cone']
const NIGHT_ONLY = ['street-lamp', 'headlights']
const LANDSCAPE = ['sky', 'sun', 'hills', 'town', 'landmark', 'road', 'lawn', 'ground', 'cloud-a', 'cloud-b', 'cloud-c']
const TILED = /^(hills|town|river|road|lawn|ground)-/

/** Everything a level shows. Drawing takes time, so nothing else is included. */
export function levelSprites({ day, waterTower, playerType }: LevelConfig): string[] {
  const { trees, river } = PLACES[day]
  const unused = (name: string) => name === 'logo' || (playerType === 'jet-willie'
    ? DAYLIGHT_ONLY.includes(name)
    : NIGHT_ONLY.includes(name) || name.startsWith('jet-willie'))
  const landscape = [...LANDSCAPE, waterTower, ...new Set(trees.map(kind => `tree-${kind}`))]
  if (river) landscape.push('river')
  return [
    ...Object.keys(SPRITES).filter(name => !isDaySprite(name) && !unused(name)),
    ...landscape.map(name => daySprite(name, day)),
  ]
}

/** Makes a sprite and its animation ready to use in a scene, if they aren't already. */
export function prepareSprite({ textures, anims, registry }: Phaser.Scene, name: string) {
  addSpriteTexture(textures, name, registry.get('density') ?? 1)
  for (const { key, sprite, frameRate, repeat = -1 } of ANIMATIONS) {
    if (sprite !== name || anims.exists(key)) continue
    const frames = anims.generateFrameNumbers(sprite, { start: 0, end: SPRITES[sprite].frames - 1 })
    anims.create({ key, frames, frameRate, repeat })
  }
}

/** Draws a sprite at the detail the game wants, or fetches it if that has been done before. */
export function gameSheet(name: string, density: number): HTMLCanvasElement {
  // Soft gradients gain nothing from extra pixels, which would only make them slower to draw
  return spriteSheet(name, /^(sky|sun)-|^headlights$/.test(name) ? 1 : density)
}

/** Registers a generated sprite with Phaser, with numbered frames if it is animated. */
export function addSpriteTexture(textures: Phaser.Textures.TextureManager, name: string, density: number) {
  if (textures.exists(name)) return
  const sheet = gameSheet(name, density)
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
