import type Phaser from 'phaser'
import { spriteSheet } from '../art/canvas'
import { HYDRANTS, LAUGHING, SMUG, SULKING } from '../art/obstacles'
import { orderSheet } from '../art/studio'
import { PLACES } from '../art/places'
import { BOSS_SPRITES, daySprite, FILM_SPRITES, isDaySprite, SPRITES } from '../art/sprites'
import { WEATHER } from '../art/weather'
import { showsUnderground } from './layout'
import { rhymeOf, RHYMES, signName } from '../data/rhymes'
import type { LevelConfig } from '../types'

const TRAFFIC = ['vroom-vroom_small', 'vroom-vroom_big', 'jet-small', 'jet-big', 'meter-van', 'utility-truck']
const BLOOMING = Object.keys(SPRITES).filter(name => name.startsWith('bloom-'))
/** What somebody looks like when they had the last laugh. They are only drawn if they did. */
export const grudge = (kind: string) => `grudge-${kind}`
interface Animation { key: string; sprite: string; repeat?: number }
const ANIMATIONS: Animation[] = [
  { key: 'willie-run', sprite: 'willie' },
  { key: 'willie-land', sprite: 'willie-land', repeat: 0 },
  { key: 'willie-spin', sprite: 'willie-spin', repeat: 0 },
  { key: 'willie-hit', sprite: 'willie-hit', repeat: 0 },
  { key: 'willie-hurt', sprite: 'willie-hurt' },
  { key: 'willie-idle', sprite: 'willie-idle' },
  { key: 'willie-cool', sprite: 'willie-cool' },
  { key: 'willie-professor', sprite: 'willie-professor' },
  { key: 'willie-sobbing', sprite: 'willie-sobbing' },
  ...['willie-ice', 'willie-steam'].flatMap(name => [{ key: name, sprite: name }, { key: `${name}-hurt`, sprite: `${name}-hurt` }]),
  { key: 'willie-jet', sprite: 'jet-willie' },
  { key: 'floating-water-meter', sprite: 'water-meter' },
  { key: 'floating-root-ball', sprite: 'root-ball' },
  ...Object.keys(HYDRANTS).flatMap(name => [{ key: `bob-${name}`, sprite: name }, { key: `startled-${name}`, sprite: `startled-${name}` }]),
  ...Object.keys(SMUG).map(name => ({ key: grudge(name), sprite: grudge(name) })),
  { key: 'bird', sprite: 'bird' },
  { key: 'ducks', sprite: 'ducks' },
  { key: 'runaway-duck', sprite: 'runaway-duck' },
  { key: 'goose', sprite: 'goose' },
  ...BLOOMING.map(name => ({ key: name, sprite: name, repeat: 0 })),
  { key: 'periscope', sprite: 'periscope', repeat: 0 },
  { key: 'leaky-tap', sprite: 'leaky-tap' },
  { key: 'leaky-tap-shut', sprite: 'leaky-tap-shut', repeat: 0 },
  { key: 'anim-snowplow', sprite: 'snowplow' },
  ...[...new Set(Object.values(BOSS_SPRITES).flatMap(Object.keys))].filter(name => SPRITES[name].fps).map(name => ({ key: name, sprite: name })),
  { key: 'vroom-vroom', sprite: 'vroom-vroom_small' },
  { key: 'anim-vroom-big', sprite: 'vroom-vroom_big' },
  { key: 'anim-jet-small', sprite: 'jet-small' },
  { key: 'anim-jet-big', sprite: 'jet-big' },
  { key: 'anim-meter-van', sprite: 'meter-van' },
  { key: 'anim-utility-truck', sprite: 'utility-truck' },
]

const DAYLIGHT_ONLY = ['water-fountain', 'traffic-cone', 'bird']
const MENUS_ONLY = ['logo', 'town-wide', 'town-tall', 'flag', 'paper', 'grain', 'stars', 'hydrant-open', ...Object.keys(LAUGHING), ...Object.keys(SULKING).map(name => `sulking-${name}`), ...Object.keys(FILM_SPRITES)]
// What may turn up once a level is under way
const EXTRAS = /^(startled-|grudge-|rhyme-|bloom-|boss-|portrait-|(drippy|murk|al|flusher|greasy)-|(hydrant-lid|r(unaway|ubber)-duck|goose|periscope|snowplow|leaky-tap(-shut)?)$)/
const NIGHT_ONLY = ['street-lamp', 'headlights', 'firefly']
const LANDSCAPE = ['sky', 'sun', 'sun-face', 'tower-face', 'hills', 'town', 'landmark', 'road', 'lawn', 'ground', 'meadow', 'fringe', 'cloud-a', 'cloud-b', 'cloud-c']
// What Willie does once a run is over, and how he waits for the next one
const FINALE = ['willie-idle', 'willie-professor', 'willie-cool', 'willie-sobbing']
// How the sun, or the moon, takes what happens to him
const SUN_MOODS = ['sun-shocked', 'sun-cheering']
const ON_FOOT = /^willie(-|$)/
const NOT_LIQUID = /^willie-(ice|steam)/
const OBSTACLES = /^(obsticle-\d|water-meter|root-ball)$/
const TILED = /^(hills|town|river|road|lawn|ground|meadow|fringe|underground)-|^(rain|stream)$/

/** The water main under the path, for pictures that are tall enough to show it. */
export const undergroundSprites = (level: LevelConfig, aspect?: number): string[] =>
  showsUnderground(level, aspect) ? [daySprite('underground', level.day), 'stream'] : []

/** Everything a level shows from the start, in a picture of this shape. Drawing takes time, so nothing else is included. */
export function levelSprites(level: LevelConfig, aspect?: number): string[] {
  const { day, waterTower, playerType, obstacleTypes, weather, canDoubleJump, state } = level
  const { trees, river } = PLACES[day]
  const unused = (name: string) => MENUS_ONLY.includes(name) || name === 'stream' || TRAFFIC.includes(name) || FINALE.includes(name) || EXTRAS.test(name)
    || (name === 'willie-spin' && !canDoubleJump)
    || (state ? ON_FOOT.test(name) && !name.startsWith(`willie-${state}`) : NOT_LIQUID.test(name))
    || (OBSTACLES.test(name) && !obstacleTypes.includes(name))
    || (name === 'rain' && weather !== 'rain')
    || (name === 'ducks' && !river)
    || (playerType === 'jet-willie' ? DAYLIGHT_ONLY.includes(name) || ON_FOOT.test(name) : NIGHT_ONLY.includes(name) || name.startsWith('jet-willie'))
  const landscape = [...LANDSCAPE, waterTower, ...new Set(trees.map(kind => `tree-${kind}`))]
  if (river) landscape.push('river')
  if (WEATHER[weather].wet) landscape.push('puddle')
  return [
    ...Object.keys(SPRITES).filter(name => !isDaySprite(name) && !unused(name)),
    ...landscape.map(name => daySprite(name, day)),
    ...undergroundSprites(level, aspect),
  ]
}

/** Vehicles that go by later on. They only decorate the road, so a level can start without them. */
export const trafficSprites = ({ playerType }: LevelConfig): string[] => playerType === 'jet-willie' ? [] : TRAFFIC

/**
 * Whatever else a level can do without at first, in groups that are only of use together. Until one of them has been
 * drawn, nothing happens where it would have been.
 */
export function extraSprites(config: LevelConfig): string[][] {
  const { day, playerType, obstacleTypes, weather, isBonus } = config
  const isOnFoot = playerType === 'willie'
  const hydrants = !isOnFoot ? [] : [...new Set(obstacleTypes)].filter(name => name in HYDRANTS)
  const rhyme = rhymeOf(config)
  return [
    // The first level is over in ten seconds, so there is no time to lose. The ones already caught come along everywhere.
    ['rubber-duck'],
    ...isBonus ? [] : [['rubber-duck', 'runaway-duck']],
    RHYMES[day][rhyme].map((_, sign) => signName(day, rhyme, sign)),
    ...hydrants.map(name => ['hydrant-lid', `startled-${name}`]),
    ...isOnFoot ? [['leaky-tap', 'leaky-tap-shut'], BLOOMING, ['snowplow']] : [],
    ...isOnFoot && weather !== 'rain' ? [['goose']] : [],
    ...PLACES[day].river ? [['periscope']] : [],
  ]
}

/** How Willie takes the end of a run. There is time to draw these while he is still running. */
export const finaleSprites = ({ day, playerType, state }: LevelConfig): string[] =>
  [...SUN_MOODS.map(name => daySprite(name, day)), ...playerType === 'jet-willie' || state ? [] : FINALE]

/** The boss of a level, if it has one. The score waits for him, so nothing else that comes later is as urgent. */
export const bossSprites = ({ boss }: LevelConfig): string[] => boss ? Object.keys(BOSS_SPRITES[boss]) : []

/** Makes a sprite and its animation ready to use in a scene, if they aren't already. */
export function prepareSprite({ textures, anims, registry }: Phaser.Scene, name: string) {
  addSpriteTexture(textures, name, registry.get('density') ?? 1)
  // Whatever moves in the landscape has the same name as its picture
  const inLandscape: Animation[] = isDaySprite(name) && SPRITES[name].frames > 1 ? [{ key: name, sprite: name }] : []
  for (const { key, sprite, repeat = -1 } of [...ANIMATIONS, ...inLandscape]) {
    if (sprite !== name || anims.exists(key)) continue
    const { frames, fps } = SPRITES[sprite]
    anims.create({ key, frames: anims.generateFrameNumbers(sprite, { start: 0, end: frames - 1 }), frameRate: fps, repeat })
  }
}

// Soft gradients gain nothing from extra pixels, which would only make them slower to draw
const detail = (name: string, density: number) => /^sky-|^sun-\d$|^headlights$/.test(name) ? 1 : density

/** Has a sprite drawn at the detail the game wants. */
export const orderGameSheet = (name: string, density: number, urgent?: boolean) => orderSheet(name, detail(name, density), urgent)

/** Registers a generated sprite with Phaser, with numbered frames if it is animated. */
export function addSpriteTexture(textures: Phaser.Textures.TextureManager, name: string, density: number) {
  if (textures.exists(name)) return
  const pixelsPerUnit = detail(name, density)
  const sheet = spriteSheet(name, pixelsPerUnit)
  // Declaring the size in game units keeps positions and hitboxes the same at any density.
  // Tiled layers are the exception: Phaser copies their pixels, so they are scaled when placed.
  const scale = TILED.test(name) ? 1 : pixelsPerUnit
  const [width, height] = [sheet.width / scale, sheet.height / scale]
  const texture = textures.create(name, sheet as unknown as HTMLImageElement, width, height)
  if (!texture) return
  texture.add('__BASE', 0, 0, 0, width, height)
  const { frames } = SPRITES[name]
  if (frames === 1) return
  for (let frame = 0; frame < frames; frame++) texture.add(frame, 0, (frame * width) / frames, 0, width / frames, height)
}
