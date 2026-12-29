import type { Raster } from './raster'
import { renderGround, renderHills, renderGrain, renderLawn, renderPaper, renderPuddle, renderRain, renderRiver, renderRoad, renderSky, renderSun, renderTown } from './backdrop'
import { renderHeadlights, renderLandmark, renderStreetLamp } from './landmarks'
import { HYDRANT_FRAMES, HYDRANTS, METER_FRAMES, renderRootBall, renderShadow, renderTrafficCone, renderWaterMeter, ROOT_FRAMES } from './obstacles'
import { renderBench, renderCloud, renderFountain, renderSignpost, renderTree, renderWaterTower } from './scenery'
import { DRIVE_FRAMES, renderJetBig, renderJetSmall, renderJetWillie, renderMeterVan, renderStepVanBig, renderStepVanSmall, renderUtilityTruck } from './vehicles'
import { renderDroplet, renderLogo, renderWillie, WILLIE_FRAMES } from './willie'

interface Sprite {
  frames: number
  /** Drawings per second, for those that go by the clock. */
  fps?: number
  render(frame: number): Raster
}

const still = (render: () => Raster): Sprite => ({ frames: 1, render })
const animated = (frames: number, fps: number, render: (frame: number) => Raster): Sprite => ({ frames, fps, render })
const willie = (pose: keyof typeof WILLIE_FRAMES, fps?: number): Sprite => ({ frames: WILLIE_FRAMES[pose], fps, render: frame => renderWillie(pose, frame) })

// Trees and houses are arranged a little differently on every visit.
let seed = Math.floor(Math.random() * 100000)

/** Every thread that draws has to use the same arrangement. */
export const arrangement = () => seed
export const arrangeBy = (value: number) => { seed = value }

/** Drawn separately for each day, in that day's colours, and named like `sky-3`. */
const DAY_SPRITES: Record<string, (day: number) => Raster> = {
  'sky': renderSky,
  'sun': renderSun,
  'hills': renderHills,
  'town': day => renderTown(day, seed),
  'river': renderRiver,
  'landmark': renderLandmark,
  'road': renderRoad,
  'lawn': day => renderLawn(day, seed),
  'ground': day => renderGround(day, seed),
  'puddle': renderPuddle,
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
  'jet-willie': animated(DRIVE_FRAMES, 14, i => renderJetWillie('drive', i)),
  'jet-willie-idle': still(() => renderJetWillie('drive')),
  'jet-willie-hurt': still(() => renderJetWillie('hurt')),
  // With his arm up, out of the way of his shades
  'jet-willie-cool': still(() => renderJetWillie('cool', 2)),
  'jet-willie-professor': still(() => renderJetWillie('professor')),
  'droplet': still(renderDroplet),
  'logo': still(renderLogo),
  'shadow': still(renderShadow),
  'rain': still(renderRain),
  'paper': still(renderPaper),
  'grain': still(renderGrain),

  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [name, animated(HYDRANT_FRAMES, 12, render)])),
  // Opened for Willie once the work is done, so it is pleased to see him
  'hydrant-open': still(() => HYDRANTS['obsticle-4'](0, 'merry')),
  'water-meter': animated(METER_FRAMES, 16, renderWaterMeter),
  'root-ball': animated(ROOT_FRAMES, 16, renderRootBall),

  'vroom-vroom_small': animated(DRIVE_FRAMES, 10, renderStepVanSmall),
  'vroom-vroom_big': animated(2, 10, renderStepVanBig),
  'jet-small': animated(DRIVE_FRAMES, 10, renderJetSmall),
  'jet-big': animated(2, 10, renderJetBig),
  'meter-van': animated(DRIVE_FRAMES, 10, renderMeterVan),
  'utility-truck': animated(DRIVE_FRAMES, 10, renderUtilityTruck),

  'bench': still(renderBench),
  'signpost': still(renderSignpost),
  'traffic-cone': still(renderTrafficCone),
  'water-fountain': still(renderFountain),
  'street-lamp': still(renderStreetLamp),
  'headlights': still(renderHeadlights),

  ...Object.fromEntries([1, 2, 3, 4, 5].flatMap(day =>
    Object.entries(DAY_SPRITES).map(([name, render]) => [daySprite(name, day), still(() => render(day))]))),
}

export const isDaySprite = (name: string) => /^(.+)-[1-5]$/.test(name) && name.replace(/-[1-5]$/, '') in DAY_SPRITES
