import type { Raster } from './raster'
import { renderGround, renderHills, renderLawn, renderPuddle, renderRain, renderRiver, renderRoad, renderSky, renderSun, renderTown } from './backdrop'
import { renderHeadlights, renderLandmark, renderStreetLamp } from './landmarks'
import { HYDRANTS, METER_FRAMES, renderRootBall, renderShadow, renderTrafficCone, renderWaterMeter, ROOT_FRAMES } from './obstacles'
import { renderBench, renderCloud, renderFountain, renderSignpost, renderTree, renderWaterTower } from './scenery'
import { DRIVE_FRAMES, renderJetBig, renderJetSmall, renderJetWillie, renderMeterVan, renderStepVanBig, renderStepVanSmall, renderUtilityTruck } from './vehicles'
import { LAND_FRAMES, renderDroplet, renderLanding, renderLogo, renderWillie, RUN_FRAMES } from './willie'

interface Sprite {
  frames: number
  render(frame: number): Raster
}

const still = (render: () => Raster): Sprite => ({ frames: 1, render })
const animated = (frames: number, render: (frame: number) => Raster): Sprite => ({ frames, render })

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
  'willie': animated(RUN_FRAMES, i => renderWillie('run', (i / RUN_FRAMES) * Math.PI * 2)),
  'willie-idle': still(() => renderWillie('idle')),
  'willie-jump': still(() => renderWillie('jump', 0, 1.05)),
  'willie-fall': still(() => renderWillie('fall', 0, 1.02)),
  'willie-land': animated(LAND_FRAMES, renderLanding),
  'willie-hurt': still(() => renderWillie('hurt')),
  'willie-cool': still(() => renderWillie('cool')),
  'willie-professor': still(() => renderWillie('professor')),
  'willie-sobbing': still(() => renderWillie('sobbing')),
  'jet-willie': animated(DRIVE_FRAMES, i => renderJetWillie('run', i)),
  'jet-willie-idle': still(() => renderJetWillie('run')),
  'jet-willie-hurt': still(() => renderJetWillie('hurt')),
  'jet-willie-cool': still(() => renderJetWillie('cool')),
  'jet-willie-professor': still(() => renderJetWillie('professor')),
  'droplet': still(renderDroplet),
  'logo': still(renderLogo),
  'shadow': still(renderShadow),
  'rain': still(renderRain),

  ...Object.fromEntries(Object.entries(HYDRANTS).map(([name, render]) => [name, still(render)])),
  'water-meter': animated(METER_FRAMES, renderWaterMeter),
  'root-ball': animated(ROOT_FRAMES, renderRootBall),

  'vroom-vroom_small': animated(DRIVE_FRAMES, renderStepVanSmall),
  'vroom-vroom_big': animated(2, renderStepVanBig),
  'jet-small': animated(DRIVE_FRAMES, renderJetSmall),
  'jet-big': animated(2, renderJetBig),
  'meter-van': animated(DRIVE_FRAMES, renderMeterVan),
  'utility-truck': animated(DRIVE_FRAMES, renderUtilityTruck),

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
