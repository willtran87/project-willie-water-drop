import type { Raster } from './raster'
import { renderFringe, renderGround, renderHills, renderGrain, renderLawn, renderMeadow, renderPaper, renderPuddle, renderRain, renderRiver, renderRoad, renderSky, renderStars, renderTown } from './backdrop'
import { BAG, LEAVES, renderAl, renderAlPortrait, renderBag, renderLeaf, renderLeaves, renderPond } from './al'
import { BIRD_FRAMES, BLOOM_FRAMES, BLOOMS, DUCK_FRAMES, GOOSE_FRAMES, PERISCOPE_FRAMES, RUNAWAY_FRAMES, renderBird, renderBloom, renderDucks, renderFirefly, renderGoose, renderPeriscope, renderPuff, renderRubberDuck, renderRunawayDuck } from './critters'
import { BOSS_FRAMES, MOODS, renderCue, type Mood } from './boss'
import { HANDLE_FRAMES, PLOP_FRAMES, renderDribble, renderDrippy, renderHandle, renderHole, renderPlop, renderPortrait, renderStandpipe } from './drippy'
import { renderStream, renderUnderground } from './underground'
import { DRIP_FRAMES, LAST_DROP_FRAMES, renderDrip, renderEarth, renderGate, renderHousing, renderLastDrop, renderMain, renderScaredDrip, renderTap, renderTapPipe, renderWheel } from './film'
import { renderDyeDrop, renderFlusher, renderFlusherPortrait, renderFlusherWater, renderMist } from './flusher'
import { JET, LUMP, renderGreasy, renderGreasyPortrait, renderJet, renderLump, renderSlick, renderSplat, renderWipe, renderWipes, SPLAT } from './greasy'
import { renderHeadlights, renderLandmark, renderStreetLamp } from './landmarks'
import { renderFlag, renderMap } from './maps'
import { renderMachine, renderMurk, renderMurkPortrait, renderMurkSpecks, renderMurkWater, renderPlunger, renderPool, renderWave, WAVE } from './murk'
import { LEAK_FRAMES, renderLeakyTap, renderShutTap, SHUT_FRAMES } from './taps'
import { HYDRANT_FRAMES, HYDRANTS, LAUGH_FRAMES, LAUGHING, METER_FRAMES, renderLid, renderRootBall, renderShadow, renderTrafficCone, renderWaterMeter, ROOT_FRAMES, SMUG, STARTLED_FRAMES, SULKING } from './obstacles'
import { RHYMES, signName } from '../data/rhymes'
import { renderBench, renderCloud, renderFountain, renderSignpost, renderTree, renderWaterTower } from './scenery'
import { renderRoadSign } from './signs'
import { renderSun, renderSunFace, renderTowerFace, SUN_FRAMES, TOWER_FACE_FRAMES } from './sun'
import { DRIVE_FRAMES, renderJetBig, renderJetSmall, renderJetWillie, renderMeterVan, renderSnowplow, renderStepVanBig, renderStepVanSmall, renderUtilityTruck } from './vehicles'
import type { Boss, State } from '../types'
import { renderState, STATE_FRAMES, type StatePose } from './states'
import { renderDroplet, renderLogo, renderWillie, WILLIE_FRAMES } from './willie'

interface Sprite {
  frames: number
  /** Drawings per second, for those that go by the clock. */
  fps?: number
  render(frame: number): Raster
}

const still = (render: () => Raster): Sprite => ({ frames: 1, render })
const animated = (frames: number, fps: number, render: (frame: number) => Raster): Sprite => ({ frames, fps, render })
const state = (kind: State, pose: StatePose, fps?: number): Sprite => ({ frames: STATE_FRAMES[pose], fps, render: frame => renderState(kind, pose, frame) })
const willie = (pose: keyof typeof WILLIE_FRAMES, fps?: number): Sprite => ({ frames: WILLIE_FRAMES[pose], fps, render: frame => renderWillie(pose, frame) })

// Trees and houses are arranged a little differently on every visit.
let seed = Math.floor(Math.random() * 100000)

/** Every thread that draws has to use the same arrangement. */
export const arrangement = () => seed
export const arrangeBy = (value: number) => { seed = value }

/** Drawn separately for each day, in that day's colours, and named like `sky-3`. */
const DAY_SPRITES: Record<string, (day: number) => Raster> = {
  'sky': renderSky,
  // The light around it. Its face is a drawing of its own.
  'sun': renderSun,
  'hills': renderHills,
  'town': day => renderTown(day, seed),
  'river': renderRiver,
  'landmark': renderLandmark,
  'map-wide': day => renderMap(day, 'wide'),
  'map-tall': day => renderMap(day, 'tall'),
  'road': renderRoad,
  'lawn': day => renderLawn(day, seed),
  'ground': day => renderGround(day, seed),
  'meadow': day => renderMeadow(day, seed),
  'fringe': day => renderFringe(day, seed),
  'puddle': renderPuddle,
  'earth': renderEarth,
  'underground': day => renderUnderground(day, seed),
  'cloud-a': day => renderCloud(0, day),
  'cloud-b': day => renderCloud(1, day),
  'cloud-c': day => renderCloud(2, day),
  'tree-oak': day => renderTree('oak', day, seed),
  'tree-maple': day => renderTree('maple', day, seed + 1),
  'tree-pine': day => renderTree('pine', day, seed + 2),
  'tree-birch': day => renderTree('birch', day, seed + 3),
  'tree-willow': day => renderTree('willow', day, seed + 4),
  'tree-poplar': day => renderTree('poplar', day, seed + 5),
  'water-tower-1': day => renderWaterTower(1, day),
  'water-tower-2': day => renderWaterTower(2, day),
}

/** The same, for those that move. */
const MOVING_DAY_SPRITES: Record<string, (day: number) => Sprite> = {
  'sun-face': day => animated(SUN_FRAMES.beaming, 10, frame => renderSunFace(day, 'beaming', frame)),
  'sun-shocked': day => animated(SUN_FRAMES.shocked, 12, frame => renderSunFace(day, 'shocked', frame)),
  'sun-cheering': day => animated(SUN_FRAMES.cheering, 12, frame => renderSunFace(day, 'cheering', frame)),
  'tower-face': day => animated(TOWER_FACE_FRAMES, 6, frame => renderTowerFace(day, frame)),
}

const MOOD_FPS: Record<Mood, number> = { cheeky: 10, giggling: 16, tired: 12, squeezed: 20, fixed: 8 }
const moods = (boss: Boss, render: (mood: Mood, frame: number) => Raster): Record<string, Sprite> =>
  Object.fromEntries(MOODS.map(mood => [`${boss}-${mood}`, animated(BOSS_FRAMES, MOOD_FPS[mood], frame => render(mood, frame))]))

const CUE = { 'boss-cue': still(renderCue) }
/** One of Willie's own, who shows how it is done. */
const HELPER = { 'boss-helper': still(() => renderPlop(0)) }

/** Whatever only turns up with a boss. */
export const BOSS_SPRITES: Record<Boss, Record<string, Sprite>> = {
  drippy: {
    ...CUE,
    ...moods('drippy', renderDrippy),
    'drippy-handle': animated(HANDLE_FRAMES, 24, renderHandle),
    'drippy-pipe': still(renderStandpipe),
    'drippy-hole': still(renderHole),
    'drippy-plop': animated(PLOP_FRAMES, 14, renderPlop),
    'drippy-dribble': still(renderDribble),
  },
  murk: {
    ...CUE,
    ...HELPER,
    ...moods('murk', renderMurk),
    'murk-water': animated(BOSS_FRAMES, 10, renderMurkWater),
    'murk-specks': animated(BOSS_FRAMES, 10, renderMurkSpecks),
    'murk-pool': still(renderPool),
    'murk-wave': animated(WAVE.frames, 12, frame => renderWave(WAVE.short, frame)),
    'murk-wave-long': animated(WAVE.frames, 12, frame => renderWave(WAVE.long, frame)),
    // One for each round
    'murk-machine': { frames: 3, render: renderMachine },
    'murk-plunger': still(renderPlunger),
  },
  al: {
    ...CUE,
    ...moods('al', renderAl),
    'al-pond': still(renderPond),
    'al-leaves': animated(LEAVES.frames, 14, renderLeaves),
    'al-leaf': still(renderLeaf),
    'al-bag': animated(BAG.frames, 10, renderBag),
  },
  flusher: {
    ...CUE,
    ...HELPER,
    ...moods('flusher', renderFlusher),
    'flusher-water': animated(BOSS_FRAMES, 12, renderFlusherWater),
    'flusher-drop': still(renderDyeDrop),
    'flusher-mist': still(renderMist),
  },
  greasy: {
    ...CUE,
    ...moods('greasy', renderGreasy),
    'greasy-slick': still(renderSlick),
    'greasy-lump': animated(LUMP.frames, 14, renderLump),
    // With all of them, and with half
    'greasy-wipes': { frames: 2, render: renderWipes },
    'greasy-wipe': still(renderWipe),
    'greasy-jet': animated(JET.frames, 16, renderJet),
    'greasy-splat': animated(SPLAT.frames, 16, renderSplat),
  },
}

const PORTRAITS: Record<Boss, (mood: Mood) => Raster> = {
  drippy: renderPortrait, murk: renderMurkPortrait, al: renderAlPortrait, flusher: renderFlusherPortrait, greasy: renderGreasyPortrait,
}

/** Whatever only the opening shows. */
export const FILM_SPRITES: Record<string, Sprite> = {
  'willie-afraid': willie('afraid', 12),
  'willie-resolved': willie('resolved', 10),
  'drip': animated(DRIP_FRAMES, 12, renderDrip),
  'drip-scared': animated(DRIP_FRAMES, 14, renderScaredDrip),
  'last-drop': animated(LAST_DROP_FRAMES, 1, renderLastDrop),
  'main': still(renderMain),
  'gate': still(renderGate),
  'housing': still(renderHousing),
  'wheel': still(renderWheel),
  'tap': still(renderTap),
  'tap-pipe': still(renderTapPipe),
  'street-lamp-out': still(() => renderStreetLamp(false)),
}

export const daySprite = (name: string, day: number) => `${name}-${day}`

export const SPRITES: Record<string, Sprite> = {
  // Fast action runs at the 24 drawings a second of a film
  'willie': willie('run', 24),
  'willie-idle': willie('idle', 16),
  'willie-jump': willie('jump'),
  'willie-fall': willie('fall'),
  'willie-land': willie('land', 24),
  'willie-spin': willie('spin', 24),
  'willie-hit': willie('hit', 20),
  'willie-hurt': willie('hurt', 14),
  'willie-cool': willie('cool', 16),
  'willie-professor': willie('professor', 12),
  'willie-sobbing': willie('sobbing', 12),
  'willie-ice': state('ice', 'go', 12),
  'willie-ice-jump': state('ice', 'jump'),
  'willie-ice-hurt': state('ice', 'hurt', 14),
  'willie-steam': state('steam', 'go', 12),
  'willie-steam-jump': state('steam', 'jump'),
  'willie-steam-hurt': state('steam', 'hurt', 14),
  'jet-willie': animated(DRIVE_FRAMES, 14, i => renderJetWillie('drive', i)),
  'jet-willie-idle': still(() => renderJetWillie('drive')),
  'jet-willie-hurt': still(() => renderJetWillie('hurt')),
  // With his arm up, out of the way of his shades
  'jet-willie-cool': still(() => renderJetWillie('cool', 2)),
  'jet-willie-professor': still(() => renderJetWillie('professor')),
  'droplet': still(renderDroplet),
  'logo': still(renderLogo),
  'puff': still(renderPuff),
  'shadow': still(renderShadow),
  'rain': still(renderRain),
  'stream': still(renderStream),
  'town-wide': still(() => renderMap(0, 'wide')),
  'town-tall': still(() => renderMap(0, 'tall')),
  'flag': still(renderFlag),
  'paper': still(renderPaper),
  'grain': still(renderGrain),
  'stars': still(renderStars),

  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [name, animated(HYDRANT_FRAMES, 12, render)])),
  // As he takes off over them
  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [`startled-${name}`, animated(STARTLED_FRAMES, 16, frame => render(frame, 'startled'))])),
  'hydrant-lid': still(renderLid),
  // Once they have got him, and once he has got the better of them
  ...Object.fromEntries(Object.entries(SMUG).map(([name, { frames, render }]) => [`grudge-${name}`, animated(frames, name in HYDRANTS ? 12 : 16, render)])),
  ...Object.fromEntries(Object.entries(SULKING).map(([name, render]) => [`sulking-${name}`, animated(HYDRANT_FRAMES, 5, render)])),
  // Opened for Willie once the work is done, so it is pleased to see him
  'hydrant-open': still(() => HYDRANTS['obsticle-4'](0, 'merry')),
  ...Object.fromEntries(Object.entries(LAUGHING).map(([name, render]) => [name, animated(LAUGH_FRAMES, 12, render)])),
  'water-meter': animated(METER_FRAMES, 16, renderWaterMeter),
  'root-ball': animated(ROOT_FRAMES, 16, renderRootBall),

  'vroom-vroom_small': animated(DRIVE_FRAMES, 10, renderStepVanSmall),
  'vroom-vroom_big': animated(2, 10, renderStepVanBig),
  'jet-small': animated(DRIVE_FRAMES, 10, renderJetSmall),
  'jet-big': animated(2, 10, renderJetBig),
  'meter-van': animated(DRIVE_FRAMES, 10, renderMeterVan),
  'utility-truck': animated(DRIVE_FRAMES, 10, renderUtilityTruck),

  'bird': animated(BIRD_FRAMES, 14, renderBird),
  'ducks': animated(DUCK_FRAMES, 7, renderDucks),
  'rubber-duck': still(renderRubberDuck),
  'runaway-duck': animated(RUNAWAY_FRAMES, 8, renderRunawayDuck),
  // These only turn up once in a while
  'goose': animated(GOOSE_FRAMES, 11, renderGoose),
  'periscope': animated(PERISCOPE_FRAMES, 7, renderPeriscope),
  'snowplow': animated(DRIVE_FRAMES, 10, renderSnowplow),
  'firefly': still(renderFirefly),
  ...Object.fromEntries(Array.from({ length: BLOOMS }, (_, kind) => [`bloom-${kind}`, animated(BLOOM_FRAMES, 16, frame => renderBloom(kind, frame))])),

  // The first is shown by the beat of the music instead of the clock
  'leaky-tap': animated(LEAK_FRAMES, 12, renderLeakyTap),
  'leaky-tap-shut': animated(SHUT_FRAMES, 14, renderShutTap),

  'bench': still(renderBench),
  'signpost': still(renderSignpost),
  'traffic-cone': still(renderTrafficCone),
  'water-fountain': still(renderFountain),
  ...Object.fromEntries(Object.entries(RHYMES).flatMap(([day, rhymes]) => rhymes.flatMap((signs, rhyme) =>
    signs.map((text, sign) => [signName(Number(day), rhyme, sign), still(() => renderRoadSign(text))])))),
  'street-lamp': still(() => renderStreetLamp()),
  'headlights': still(renderHeadlights),

  ...Object.assign({}, ...Object.values(BOSS_SPRITES)) as Record<string, Sprite>,
  // All of a boss at once, for the menus
  ...Object.fromEntries(Object.entries(PORTRAITS).flatMap(([boss, render]) => [
    [`portrait-${boss}`, still(() => render('cheeky'))],
    [`portrait-${boss}-fixed`, still(() => render('fixed'))],
  ])),
  ...FILM_SPRITES,

  ...Object.fromEntries([1, 2, 3, 4, 5].flatMap(day => [
    ...Object.entries(DAY_SPRITES).map(([name, render]) => [daySprite(name, day), still(() => render(day))]),
    ...Object.entries(MOVING_DAY_SPRITES).map(([name, sprite]) => [daySprite(name, day), sprite(day)]),
  ])),
}

/** What a single drawing of something that moves is called. It is done much sooner than all of them. */
export const stillOf = (name: string, frame = 0) => `${name}#${frame}`

/** The sprite with this name, or the drawing that stillOf() stands for. */
export function getSprite(name: string): Sprite {
  const [whole, frame] = name.split('#')
  return frame === undefined ? SPRITES[whole] : still(() => SPRITES[whole].render(Number(frame)))
}

export const isDaySprite = (name: string) => {
  const plain = name.replace(/-[1-5]$/, '')
  return plain !== name && (plain in DAY_SPRITES || plain in MOVING_DAY_SPRITES)
}
