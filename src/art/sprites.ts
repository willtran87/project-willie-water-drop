import type { Raster } from './raster'
import { renderGround, renderHills, renderRoad, renderSky, renderTown } from './backdrop'
import { renderTitle } from './lettering'
import { METER_FRAMES, renderHydrantSprite, renderRootBall, renderTrafficCone, renderWaterMeter, ROOT_FRAMES } from './obstacles'
import { renderBench, renderCloud, renderFountain, renderSignpost, renderTree, renderWaterTower } from './scenery'
import { DRIVE_FRAMES, renderJetBig, renderJetSmall, renderJetWillie, renderMeterVan, renderStepVanBig, renderStepVanSmall, renderUtilityTruck } from './vehicles'
import { renderDroplet, renderMedallion, renderWillie, RUN_FRAMES } from './willie'

interface Sprite {
  frames: number
  render(frame: number): Raster
}

const still = (render: () => Raster): Sprite => ({ frames: 1, render })
const animated = (frames: number, render: (frame: number) => Raster): Sprite => ({ frames, render })

// Trees, clouds, houses and hydrant wear differ on every visit.
const seed = Math.floor(Math.random() * 100000)

export const SPRITES: Record<string, Sprite> = {
  'willie': animated(RUN_FRAMES, i => renderWillie('run', (i / RUN_FRAMES) * Math.PI * 2)),
  'willie-idle': still(() => renderWillie('idle')),
  'willie-jump': still(() => renderWillie('jump')),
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
  'water-medallion': still(renderMedallion),

  ...Object.fromEntries(Object.entries(renderHydrantSprite).map(([name, render], i) => [name, still(() => render(seed + i))])),
  'water-meter': animated(METER_FRAMES, renderWaterMeter),
  'root-ball': animated(ROOT_FRAMES, renderRootBall),

  'vroom-vroom_small': animated(DRIVE_FRAMES, renderStepVanSmall),
  'vroom-vroom_big': animated(2, renderStepVanBig),
  'jet-small': animated(DRIVE_FRAMES, renderJetSmall),
  'jet-big': animated(2, renderJetBig),
  'meter-van': animated(DRIVE_FRAMES, renderMeterVan),
  'utility-truck': animated(DRIVE_FRAMES, renderUtilityTruck),

  'tree-oak': still(() => renderTree('oak', seed)),
  'tree-maple': still(() => renderTree('maple', seed + 1)),
  'tree-pine': still(() => renderTree('pine', seed + 2)),
  'cloud-1': still(() => renderCloud(seed)),
  'cloud-2': still(() => renderCloud(seed + 1)),
  'cloud-3': still(() => renderCloud(seed + 2)),
  'bench': still(renderBench),
  'signpost': still(renderSignpost),
  'traffic-cone': still(renderTrafficCone),
  'water-fountain': still(renderFountain),
  'water-tower-1': still(() => renderWaterTower(1)),
  'water-tower-2': still(() => renderWaterTower(2)),

  'ground': still(() => renderGround(seed)),
  'road': still(renderRoad),
  ...Object.fromEntries([1, 2, 3, 4, 5].flatMap(day => [
    [`sky-${day}`, still(() => renderSky(day))],
    [`hills-${day}`, still(() => renderHills(day))],
    [`town-${day}`, still(() => renderTown(day, seed))],
  ])),

  'game-over': still(() => renderTitle('GAME OVER')),
}
