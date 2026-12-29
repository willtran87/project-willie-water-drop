import Phaser from 'phaser'
import { Player, ROAD_SHADOW_TINT } from '../objects/Player'
import { Obstacle } from '../objects/Obstacle'
import { ObstacleSpawner } from '../objects/ObstacleSpawner'
import { gameEventEmitter, GameEvents, pendingLevelId, pendingScore, setPendingLevel } from '../events'
import type { BossFight } from '../objects/BossFight'
import { BOSS_FIGHTS } from '../objects/bosses'
import { RoadSigns } from '../objects/RoadSigns'
import { RunawayDuck } from '../objects/RunawayDuck'
import { DuckParade } from '../objects/DuckParade'
import { LeakyTap } from '../objects/LeakyTap'
import { bossSprites, extraSprites, finaleSprites, grudge, levelSprites, orderGameSheet, prepareSprite, trafficSprites, undergroundSprites } from '../textures'
import { clampFrameDelta, toReferenceFrames } from '../timing'
import { FOREGROUND, LANDSCAPE, pictureSize, sharpness, showsUnderground, sunPlace, TOWER, townLine, viewWidth, wouldHide } from '../layout'
import { play } from '../../audio/effects'
import { beatNow, isOnBeat, setMusicProgress } from '../../audio/music'
import { FRINGE_HEIGHT, GROUND_HEIGHT, MEADOW_HEIGHT } from '../../art/backdrop'
import { deepestSoil, PIPE, STREAM, UNDERGROUND } from '../../art/underground'
import { BLOOM_FRAMES, BLOOMS } from '../../art/critters'
import { DAY_INKS } from '../../art/palette'
import { PLACES } from '../../art/places'
import { BOSS_SPRITES, daySprite } from '../../art/sprites'
import { TOWER_FACE_AT } from '../../art/sun'
import { inLight, RAIN_SLANT, WEATHER } from '../../art/weather'
import { DRAIN_MS, prefersStillness } from '../../components/ui/Water'
import { countDucks, countTaps, isDuckFound, rivalAt } from '../../hooks/useGameProgress'
import { getBossScore, getCheckpoint, getCheckpoints, getLevelById, getSpeed } from '../../data/levels'
import type { LevelConfig } from '../../types'

// The landscape is stacked behind everything that moves at Willie's depth or closer
const DEPTH = {
  stream: 152, underground: 151, rain: 150, fringe: 140, fireflies: 12, puddles: 11, sky: -30, sun: -29, birds: -27.5, clouds: -28, hills: -27, waterTower: -26, distantLandmark: -25, town: -24, river: -23, ducks: -22.5, landmark: -22,
  farTrees: -21, road: -20, roadside: -19, traffic: -18, lawn: 9, lawnFurniture: 9.5, ground: 10,
}

// How fast each strip of ground goes by, compared with the path. Whatever stands on a strip moves with it.
const PACE = { fringe: 1.7, lawn: 0.45, road: 0.2, town: 0.05 }
// The skyline is far enough away that it barely moves, in units per second
const DRIFT = 0.5
// Scenery goes back to the start of its strip once it is this far out of view
const OUT_OF_VIEW = 400
// What a road sign can't be put up in front of
const FURNITURE = /^(bench|signpost|water-fountain|traffic-cone|street-lamp)$/
// The landscape reaches this far past the picture, so a shaking camera never sees its edge
const OVERSCAN = 16
// The most that plants along the bottom edge are enlarged, and how much path there is below Willie's feet
const NEAREST = 2.6
const PATH_BELOW = 22
// How long Willie takes to stop once he has reached his target
const RUN_OUT_MS = 1100
// How long he takes to get up to speed after going back, once the water that hid it has drained
const RUN_UP_MS = 350
// A run from a checkpoint sets off fast, so give the player a moment to settle in
const HEAD_START_MS = 900
// How far above a level a second jump can take the top of Willie's head. Any more, and wide screens would lose sight of him.
const HIGHEST = 20
// A jump asked for this soon before landing still counts
const EARLY_JUMP_MS = 130
// Where the truck's back wheel is, and where the light of its headlamps starts
const BACK_WHEEL = 90
const HEADLAMP = { x: 370, y: 150 }
// How fast rain falls, in units per second
const RAINFALL = 1100
// Phones held upright show a little more of the level each time this many points go by
const STEP_BACK_EVERY = 200
// Seconds between one vehicle leaving and the next arriving
const TRAFFIC_GAP = 2.5
const TRAFFIC_SPEED = 190
const PASSING_SPEED = 1600
// How fast the water in the main under the path runs, in units per second
const STREAM_SPEED = 130
// Any faster, and what comes along the path stays hidden behind it. Only bonus runs get there.
const PASSING_TOP_SPEED = 18
// How long the sun cheers when Willie passes a checkpoint
const CHEER_MS = 1800
// Seconds between one bird and the next
const BIRD_GAP = 9
// How often it is a goose instead
const GOOSE_ODDS = 0.2
const HONK_EVERY = 280
// How often a level has a snowplow among its traffic
const PLOW_ODDS = 0.3
// Seconds before somebody down in the creek has a look round, at the least and at the most
const PERISCOPE_GAP = [5, 26] as const
// The score at which a runaway duck may turn up, and how much later it tries again. It has to arrive before the first target.
const DUCK_DUE = [10, 30] as const
const DUCK_AGAIN = 100
// Seconds between one look at who is in the picture and the next, and how much of them has to be in it
const LOOK_EVERY = 0.1
const GLIMPSE = 20
// The same for a leaky tap, and how much later there is another
const TAP_DUE = [35, 80] as const
const TAP_AGAIN = [110, 170] as const
// Any faster, and he would hardly be down again before the next obstacle
const TAP_TOP_SPEED = 22
// How far ahead of Willie a flower comes up when he keeps time, and how many there is room for
const FLOWER_AHEAD = [230, 480] as const
const MOST_FLOWERS = 18
// Bonus runs have no target, so the music has built up in full by this score
const BONUS_BUILD_UP = 500
// How much of the level has to be in view to see a boss coming
const BOSS_VIEW = { 'willie': 800, 'jet-willie': 1060 }

interface Strip {
  pace: number
  /** How long the strip is before it repeats. */
  loop: number
  travelled: number
  items: Standing[]
}

interface Standing {
  object: Phaser.GameObjects.Image
  x: number
  /** Its size at rest, for whatever dances to the music. */
  dances?: { size: number; sway: number }
}

type SunMood = 'face' | 'shocked' | 'cheering'

export class PlayScene extends Phaser.Scene {
  private player!: Player
  private obstacleSpawner!: ObstacleSpawner
  private sky!: Phaser.GameObjects.Image
  private sun!: Phaser.GameObjects.Image
  private sunFace!: Phaser.GameObjects.Sprite
  private calmSun?: Phaser.Time.TimerEvent
  private towerFace!: Phaser.GameObjects.Sprite
  /** Where the water tower set out from. The view gets wider meanwhile, so it can't be worked out later. */
  private towerFrom = 0
  /** How large the sun, clouds, hills and water tower are drawn. */
  private grandeur = 1
  private bird!: Phaser.GameObjects.Sprite
  private birdWait = 3
  private ducks!: Phaser.GameObjects.Sprite
  private periscope!: Phaser.GameObjects.Sprite
  private periscopeWait = 0
  /** Where a goose honks next. */
  private honkAt = 0
  private duck!: RunawayDuck
  /** The score at which this level's rubber duck sets out. */
  private duckDue = Infinity
  /** Only there from the moment he turns up. */
  private fight?: BossFight
  /** The score at which he does. */
  private bossDue = Infinity
  /** The ones that have been caught. */
  private parade!: DuckParade
  private tap!: LeakyTap
  private tapDue = Infinity
  /** Whether the player has ever shut one off. */
  private knowsTaps = false
  private fireflies!: Phaser.GameObjects.Particles.ParticleEmitter
  private hills!: Phaser.GameObjects.TileSprite
  private town!: Phaser.GameObjects.TileSprite
  private river!: Phaser.GameObjects.TileSprite
  private road!: Phaser.GameObjects.TileSprite
  private lawn!: Phaser.GameObjects.TileSprite
  private ground!: Phaser.GameObjects.TileSprite
  private fringe!: Phaser.GameObjects.TileSprite
  private apron!: Phaser.GameObjects.Rectangle
  private meadow!: Phaser.GameObjects.TileSprite
  private underground!: Phaser.GameObjects.TileSprite
  private stream!: Phaser.GameObjects.TileSprite
  private clouds: Phaser.GameObjects.Image[] = []
  private waterTower!: Phaser.GameObjects.Image
  private strips: Strip[] = []
  private roadSigns?: RoadSigns
  private puddles: Phaser.GameObjects.Image[] = []
  /** The puddle Willie is running through. */
  private wading?: Phaser.GameObjects.Image
  private rain!: Phaser.GameObjects.TileSprite
  private rainSplashes!: Phaser.GameObjects.Particles.ParticleEmitter
  /** How much of the level's width is in view. */
  private view = 0

  // Decorative vehicles (Days 1-4 only). One at a time drives along the road, and
  // after some of them a large one rushes back past the camera.
  private traffic: { vehicle: Phaser.GameObjects.Sprite; passing?: Phaser.GameObjects.Sprite }[] = []
  private trafficShadow!: Phaser.GameObjects.Image
  private trafficTurn = 0
  private plow?: Phaser.GameObjects.Sprite
  /** The vehicle that the snowplow goes in front of, on a level that has one. */
  private plowTurn: number | null = null
  private trafficWait = 0
  /** The vehicle that goes by close to the camera as soon as there is nothing for it to hide. */
  private passingDue?: Phaser.GameObjects.Sprite
  private shadow!: Phaser.GameObjects.Image
  private headlights?: Phaser.GameObjects.Image

  private config!: LevelConfig
  private gameSpeed = 0
  /** How fast the path is going by, which is nothing once Willie has stopped. */
  private pathSpeed = 0
  private score = 0
  private isGameRunning = false
  private isDead = false
  /** Milliseconds for which a jump asked for in mid-air is still remembered. */
  private jumpWanted = 0
  /** Milliseconds since Willie reached his target, while he slows down. */
  private runOut: number | null = null
  /** Milliseconds since Willie set off. Below zero, he is still waiting to. */
  private runUp = RUN_UP_MS
  private scoreTimer?: Phaser.Time.TimerEvent
  private collider?: Phaser.Physics.Arcade.Collider

  private jumpParticles!: Phaser.GameObjects.Particles.ParticleEmitter
  private trailParticles!: Phaser.GameObjects.Particles.ParticleEmitter
  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter

  /** The sprites that have come into the picture so far. */
  private readonly seen = new Set<string>()
  private lookWait = 0

  constructor() {
    super('PlayScene')
  }

  create() {
    const { width, height } = pictureSize({ canvasSize: [1000, 340] })

    // Landscape, from back to front. startLevel() picks the day's textures and puts everything in place.
    const layer = (layerHeight: number, depth: number) =>
      this.add.tileSprite(0, height, width, layerHeight, '__DEFAULT').setOrigin(0, 1).setDepth(depth)
    this.sky = this.add.image(0, height, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.sky)
    this.sun = this.add.image(0, 0, '__DEFAULT').setDepth(DEPTH.sun)
    this.sunFace = this.add.sprite(0, 0, '__DEFAULT').setDepth(DEPTH.sun)
    this.bird = this.add.sprite(0, 0, '__DEFAULT').setDepth(DEPTH.birds).setVisible(false)
    this.ducks = this.add.sprite(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(DEPTH.ducks).setVisible(false)
    this.periscope = this.add.sprite(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(DEPTH.ducks - 0.1).setVisible(false)
      .on('animationcomplete', () => this.periscope.setVisible(false))
    // The second three only come out when it is overcast
    this.clouds = [500, 920, 250, 710, 60, 1080].map(x => this.add.image(x, 0, '__DEFAULT').setDepth(DEPTH.clouds))
    this.hills = layer(128, DEPTH.hills)
    this.waterTower = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(DEPTH.waterTower)
    this.towerFace = this.add.sprite(0, 0, '__DEFAULT').setDepth(DEPTH.waterTower)
    this.town = layer(64, DEPTH.town)
    this.river = layer(32, DEPTH.river)
    this.road = layer(32, DEPTH.road)
    this.lawn = layer(32, DEPTH.lawn)
    this.ground = layer(GROUND_HEIGHT, DEPTH.ground)
    this.fringe = layer(FRINGE_HEIGHT, DEPTH.fringe)
    this.apron = this.add.rectangle(0, 0, width, 1).setOrigin(0, 0).setDepth(DEPTH.ground - 0.5)
    this.meadow = layer(MEADOW_HEIGHT, DEPTH.ground - 0.4)
    this.underground = layer(UNDERGROUND.height, DEPTH.underground).setVisible(false)
    this.stream = layer(STREAM.height, DEPTH.stream).setVisible(false)
    this.rain = this.add.tileSprite(0, 0, width, height, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.rain).setVisible(false)

    this.duck = new RunawayDuck(this)
    this.tap = new LeakyTap(this)
    this.parade = new DuckParade(this, { near: 98, far: 5 })

    // Player — gravity and collideWorldBounds settle it on the path
    this.shadow = this.add.image(0, 0, 'shadow').setVisible(false)
    this.trafficShadow = this.add.image(0, 0, 'shadow').setDepth(DEPTH.traffic - 0.5).setTint(ROAD_SHADOW_TINT).setVisible(false)
    this.player = new Player(this, 50, height)
    this.player.on('land', (isHard: boolean) => {
      const { center, floor } = this.player.getFooting(this.config.canvasSize[1])
      const at = this.config.playerType === 'jet-willie' ? this.player.x + BACK_WHEEL : center
      this.jumpParticles.emitParticleAt(at, floor - 2, 3)
      this.puffs.emitParticleAt(at, floor - 4, 4)
      if (isHard) this.slam()
      else if (this.config.state !== 'steam') play('land')
      if (isOnBeat()) this.keepTime()
    })

    // Jump splash particles
    this.jumpParticles = this.add.particles(0, 0, 'droplet', {
      speed: { min: 80, max: 200 },
      angle: { min: 210, max: 330 },
      scale: { start: 0.8, end: 0.2 },
      gravityY: 500,
      lifespan: 420,
      emitting: false,
      quantity: 6,
    })
    this.jumpParticles.setDepth(98)

    // Dust kicked up by a landing
    this.puffs = this.add.particles(0, 0, 'puff', {
      speedX: { min: -190, max: 130 },
      speedY: { min: -60, max: -10 },
      scale: { start: 0.55, end: 1.15 },
      alpha: { start: 0.95, end: 0, ease: 'Quad.easeIn' },
      lifespan: 380,
      emitting: false,
    })
    this.puffs.setDepth(97)

    // Lights drifting over the grass on the last night
    this.fireflies = this.add.particles(0, 0, '__DEFAULT', {
      x: { onEmit: () => Phaser.Math.Between(0, this.view + 300) },
      y: { onEmit: () => this.config.canvasSize[1] - Phaser.Math.Between(20, 170) },
      speedX: { onEmit: () => -22 * this.pathSpeed + Phaser.Math.Between(-20, 20) },
      speedY: { min: -16, max: 16 },
      alpha: { onEmit: () => 0, onUpdate: (_particle: unknown, _key: unknown, t: number) => Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 19)) },
      scale: { min: 0.7, max: 1.5 },
      lifespan: 3200,
      frequency: 260,
      emitting: false,
    })
    this.fireflies.setDepth(DEPTH.fireflies).setVisible(false)

    // Running trail
    this.trailParticles = this.add.particles(0, 0, 'droplet', {
      speed: { min: 60, max: 130 },
      angle: { min: 190, max: 235 },
      scale: { start: 0.45, end: 0.1 },
      gravityY: 400,
      lifespan: 300,
      frequency: 130,
      follow: this.player,
      emitting: false,
    })
    this.trailParticles.setDepth(98)

    // Rain bouncing off the path, which carries it along
    this.rainSplashes = this.add.particles(0, 0, 'droplet', {
      x: { onEmit: () => Phaser.Math.Between(0, this.view + 200) },
      y: { onEmit: () => this.config.canvasSize[1] + Phaser.Math.Between(-8, 20) },
      speedX: { onEmit: () => -60 * this.pathSpeed },
      speedY: { min: -110, max: -60 },
      scale: { start: 0.32, end: 0.1 },
      alpha: 0.7,
      gravityY: 600,
      lifespan: 260,
      frequency: 28,
      emitting: false,
    })
    this.rainSplashes.setDepth(DEPTH.puddles + 1)

    // Input
    if (this.input.keyboard) {
      for (const key of ['SPACE', 'UP', 'W']) {
        this.input.keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
          // Holding the key auto-repeats keydown; one press should be one jump
          if (!event.repeat) this.handleJump()
        })
      }
    }
    this.input.on('pointerdown', () => this.handleJump())

    // Listen for React events
    gameEventEmitter.on(GameEvents.RESTART, this.restartLevel, this)
    gameEventEmitter.on(GameEvents.TRIVIA_ANSWERED, this.onTriviaAnswered, this)
    gameEventEmitter.on(GameEvents.PAUSE, this.onPause, this)
    gameEventEmitter.on(GameEvents.RESUME, this.onResume, this)
    this.registry.events.on('changedata-aspect', this.fitPicture, this)

    // Clean up listeners on both scene shutdown AND game destroy
    this.events.on('shutdown', this.cleanupListeners, this)
    this.events.on('destroy', this.cleanupListeners, this)

    // Store obstacle group reference for spawner setup
    this.data.set('obstacleGroup', this.physics.add.group())

    if (pendingLevelId !== null) {
      this.startLevel(pendingLevelId, pendingScore)
      // Nothing stands between Willie and a question he has already got to
      if (pendingScore > 0) this.obstacleSpawner.stop()
      setPendingLevel(null)
    }
  }

  /** Has sprites drawn during a level. Says whether the level is still there once they are ready. */
  private async bring(names: string[]): Promise<boolean> {
    if (names.length === 0) return true
    const orders = names.map(name => orderGameSheet(name, this.density, false))
    let hasLeft = false
    this.events.once('destroy', () => {
      hasLeft = true
      orders.forEach(({ cancel }) => cancel())
    })
    await Promise.all(orders.map(({ ready }) => ready))
    if (!hasLeft) names.forEach(name => prepareSprite(this, name))
    return !hasLeft
  }

  /** Gets an obstacle ready to be smug about it. */
  private bringGrudge = (kind: string) => this.bring([grudge(kind)].filter(name => !this.textures.exists(name)))

  /** Sends vehicles along the road, as soon as they have been drawn. */
  private async bringTraffic(config: LevelConfig) {
    const names = trafficSprites(config)
    if (names.length > 0 && this.traffic.length === 0) {
      if (!await this.bring(names)) return
      // The level may have been started again in the meantime
      if (this.traffic.length === 0) this.traffic = this.createTraffic()
    }
    const vehicles = [...this.traffic.flatMap(({ vehicle, passing }) => passing ? [vehicle, passing] : [vehicle]), ...this.plow ? [this.plow] : []]
    vehicles.forEach(vehicle => vehicle.setTint(inLight(DAY_INKS[config.day].ambient, WEATHER[config.weather].land)).setVisible(false))
    this.trafficShadow.setVisible(false)
    this.trafficTurn = 0
    this.trafficWait = 0.5
    this.passingDue = undefined
    this.plowTurn = Math.random() < PLOW_ODDS ? Phaser.Math.Between(0, this.traffic.length - 1) : null
  }

  private createTraffic() {
    const vehicle = (texture: string, animation: string, depth = DEPTH.traffic) =>
      this.add.sprite(0, 0, texture).setOrigin(0, 1).setDepth(depth).setVisible(false).play(animation)
    return [
      { vehicle: vehicle('vroom-vroom_small', 'vroom-vroom'), passing: vehicle('vroom-vroom_big', 'anim-vroom-big', 200) },
      { vehicle: vehicle('meter-van', 'anim-meter-van') },
      { vehicle: vehicle('jet-small', 'anim-jet-small'), passing: vehicle('jet-big', 'anim-jet-big', 200) },
      { vehicle: vehicle('utility-truck', 'anim-utility-truck') },
    ]
  }

  /** Starts a level from the beginning, or from the score of a checkpoint. Willie can wait a moment before he sets off. */
  private startLevel(levelId: number, from = 0, wait = 0) {
    // Guard: ignore if game was destroyed (stale listener from React StrictMode)
    if (!this.scene || !this.game?.canvas) return

    const config = getLevelById(levelId)
    if (!config) return

    this.config = config
    this.gameSpeed = getSpeed(config, from)
    this.score = from
    this.isGameRunning = false
    this.isDead = false
    this.jumpWanted = 0
    this.runOut = null
    setMusicProgress(from / (config.objective ?? BONUS_BUILD_UP))

    // Usually all drawn already, while the progress bar was showing
    levelSprites(config, this.registry.get('aspect')).forEach(name => prepareSprite(this, name))

    const [canvasW, canvasH] = config.canvasSize
    this.physics.world.setBounds(0, -HIGHEST, canvasW, canvasH + HIGHEST)

    // Landscape, in the colours of the day
    const { day } = config
    const { river } = PLACES[day]
    const light = WEATHER[config.weather]
    const layers = [
      { layer: this.hills, name: 'hills', y: canvasH - LANDSCAPE.hills },
      { layer: this.town, name: 'town', y: canvasH - townLine(day) },
      { layer: this.road, name: 'road', y: canvasH - LANDSCAPE.road },
      { layer: this.lawn, name: 'lawn', y: canvasH - LANDSCAPE.lawn },
      { layer: this.ground, name: 'ground', y: canvasH + FOREGROUND },
      { layer: this.meadow, name: 'meadow', y: canvasH + FOREGROUND + MEADOW_HEIGHT },
      { layer: this.fringe, name: 'fringe', y: canvasH + FOREGROUND },
    ]
    if (river) layers.push({ layer: this.river, name: 'river', y: canvasH - LANDSCAPE.river })
    this.river.setVisible(Boolean(river))
    for (const { layer, name, y } of layers) {
      layer.setTexture(daySprite(name, day)).setPosition(-OVERSCAN, y).setTileScale(1 / this.density).setTint(light.land)
      layer.width = canvasW + 2 * OVERSCAN
    }
    const [top, horizon] = light.sky
    this.sky.setTexture(daySprite('sky', day)).setTint(top, top, horizon, horizon)
    this.sun.setTexture(daySprite('sun', day)).setAlpha(light.sun)
    // Behind thin cloud its light is weaker, but its face is as plain as ever
    this.sunFace.setTint(horizon).setVisible(light.sun > 0)
    this.setSunMood('face')
    this.clouds.forEach((cloud, i) => cloud
      .setTexture(daySprite(['cloud-a', 'cloud-b', 'cloud-c'][i % 3], day)).setTint(horizon).setVisible(i < 3 || light.overcast))
    this.waterTower.setTexture(daySprite(config.waterTower, day)).setTint(light.land)
    this.towerFace.setTint(light.land).play(daySprite('tower-face', day))
    if (prefersStillness()) this.towerFace.stop()
    this.bird.setVisible(false)
    this.birdWait = 3
    this.ducks.setVisible(Boolean(river)).setPosition(760, canvasH - LANDSCAPE.river - 9).setTint(light.land)
    if (river) this.ducks.play('ducks')
    this.periscope.setVisible(false).setTint(light.land)
    this.periscopeWait = Phaser.Math.FloatBetween(...PERISCOPE_GAP)
    if (prefersStillness()) this.ducks.stop()
    // A boss needs more of the level in view, so he goes first
    this.fight?.destroy()
    this.fight = undefined
    this.fitPicture()
    this.waterTower.x = this.towerFrom = this.waterTowerX
    this.placeTowerFace()
    this.placeScenery(config)
    this.startRain(config.weather === 'rain' && !prefersStillness())
    const hasFireflies = config.playerType === 'jet-willie' && config.weather !== 'rain' && !prefersStillness()
    this.fireflies.setVisible(hasFireflies)
    if (hasFireflies) this.fireflies.setTexture('firefly').start()
    else this.fireflies.stop()

    // Whoever it is may turn up at any moment
    const rival = rivalAt(levelId)
    if (rival) void this.bringGrudge(rival)
    void this.bring(bossSprites(config).filter(name => !this.textures.exists(name)))
    // Vehicles take on the colour of the day's light; obstacles stay bright so they stand out
    void this.bringTraffic(config)
    for (const names of [finaleSprites(config), ...extraSprites(config)]) void this.bring(names.filter(name => !this.textures.exists(name)))

    // Apply per-day settings
    this.cameras.main.setBackgroundColor(config.backgroundColor)
    this.player.configure({
      doubleJump: config.canDoubleJump,
      jumpVelocity: config.jumpVelocity,
      playerType: config.playerType,
      state: config.state,
    })

    // Set up spawner — destroy the previous one so its obstacles don't pile up on restart
    const obstacleGroup = this.data.get('obstacleGroup') as Phaser.Physics.Arcade.Group
    this.obstacleSpawner?.destroy()
    this.obstacleSpawner = new ObstacleSpawner(this, config, obstacleGroup, from > 0 ? HEAD_START_MS : 0)
    this.obstacleSpawner.standIn = x => this.releaseDuck(x) || this.releaseTap(x)
    this.obstacleSpawner.rival = rival
    this.duck.putAway()
    // Whoever has only the question left has already dealt with him
    this.bossDue = from > getBossScore(config) ? Infinity : getBossScore(config)
    this.duckDue = config.isBonus || isDuckFound(levelId) ? Infinity : from + Phaser.Math.Between(...DUCK_DUE)
    this.tap.putAway()
    // The first level of a stop is over too soon, and a truck can't land on anything
    this.tapDue = config.levelInDay === 1 || config.playerType === 'jet-willie' ? Infinity : from + Phaser.Math.Between(...TAP_DUE)
    this.knowsTaps = countTaps() > 0

    // Collision — destroy previous collider to avoid accumulation on restart
    this.collider?.destroy()
    this.collider = this.physics.add.collider(
      this.player,
      obstacleGroup,
      (_player, obstacle) => this.onPlayerHit(obstacle as Obstacle),
      // processCallback: for Day 5, only collide if player and obstacle are in the same lane
      (_player, obstacle) => {
        if (config.playerType === 'jet-willie') {
          const playerBg = this.player.isInBackground()
          const obsBg = (obstacle as Phaser.GameObjects.GameObject).getData('isBackground') ?? false
          return playerBg === obsBg
        }
        return true
      },
    )

    if (config.playerType === 'jet-willie') this.headlights ??= this.add.image(0, 0, 'headlights').setOrigin(0, 0.5)
    this.headlights?.setVisible(config.playerType === 'jet-willie')

    // Position player at ground level
    const playerX = config.playerType === 'jet-willie' ? 150 : 50
    this.player.setPosition(playerX, canvasH)
    // He may have been in the middle of a jump
    this.player.setVelocity(0, 0)
    // Spray comes from Willie's heels, or from the truck's back wheel
    if (config.playerType === 'jet-willie') this.trailParticles.followOffset.set(BACK_WHEEL, 230)
    else this.trailParticles.followOffset.set(26, -8)
    const isSteam = config.state === 'steam'
    this.trailParticles.setTexture(isSteam ? 'puff' : 'droplet')
    this.trailParticles.setParticleGravity(0, isSteam ? -120 : 400)
    this.trailParticles.stop()
    this.player.resetJumpCount()
    this.parade.gather(countDucks(), config.playerType)

    if (wait > 0) {
      this.runUp = -wait
      this.player.getReady()
    } else {
      // Under way already, as the level comes into view
      this.runUp = RUN_UP_MS
      this.setOff()
    }

    gameEventEmitter.emit(GameEvents.GAME_STARTED, { levelId, from })
    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, { score: from })
  }

  private setOff() {
    this.isGameRunning = true
    this.player.startRunning()
    this.trailParticles.start()
    // Score timer: +1 every 100ms
    this.scoreTimer = this.time.addEvent({
      delay: 100,
      callback: this.incrementScore,
      callbackScope: this,
      loop: true,
    })
  }

  /**
   * Shapes the picture to the space it has on screen. Everything is laid out in game units;
   * the camera scales them up when the canvas has more pixels than that.
   */
  private fitPicture() {
    if (!this.config) return
    const { density } = this
    const { canvasSize: [, canvasH], day, weather } = this.config
    const { width, height, headroom, apron, grandeur } = pictureSize(this.config, this.registry.get('aspect'))
    // Turning a phone moves the place the tower set out from, but not how far it has come
    const towerDrift = this.towerFrom - this.waterTower.x
    // Only a level speeding up is shown as moving back
    this.view = 0
    this.fitView()

    const bottom = canvasH + FOREGROUND
    const [verge, soil] = [DAY_INKS[day].verge[0], deepestSoil(day)].map(color => Phaser.Display.Color.GetColor(...color as [number, number, number]))
    const isDeep = this.showUnderground(bottom)
    this.apron.setPosition(-OVERSCAN, bottom - 1).setSize(width + 2 * OVERSCAN, apron + OVERSCAN + 1).setFillStyle(inLight(isDeep ? soil : verge, WEATHER[weather].land))
    this.meadow.setVisible(apron > 0 && !isDeep)
    // What grows nearest stands along the bottom edge, as large as it can be without reaching the path
    const edge = height - headroom
    const size = Math.min(NEAREST, (edge - canvasH - PATH_BELOW) / FRINGE_HEIGHT)
    this.fringe.setVisible(size > 0.5 && !isDeep).setY(edge).setTileScale(size / density).height = FRINGE_HEIGHT * size
    // It doesn't rain in the soil
    this.rain.setPosition(-OVERSCAN, isDeep ? bottom : bottom + apron + OVERSCAN).setSize(width + 2 * OVERSCAN, height + 2 * OVERSCAN)
    this.sky.setPosition(-OVERSCAN, bottom).setScale((bottom + headroom + 2 * OVERSCAN) / bottom)

    this.grandeur = grandeur
    const { sun } = DAY_INKS[day]
    const { x, y } = sunPlace(this.config, this.registry.get('aspect'), this.view, { ...sun, x: sun.x + WEATHER[weather].sunShift })
    this.sun.setPosition(x, y).setScale(grandeur)
    this.sunFace.setPosition(this.sun.x, this.sun.y).setScale(grandeur)
    this.clouds.forEach((cloud, i) => {
      cloud.setScale(grandeur * (i < 3 ? 1 : 1.25)).y = [130, 60, 85, 100, 40, 72][i] - headroom * [0.28, 0.72, 0.5, 0.4, 0.6, 0.16][i]
    })
    // Leave out the first row, or the last one shows through above it when the hills are enlarged
    this.hills.setTileScale(grandeur / density).setTilePosition(this.hills.tilePositionX, density).height = 127 * grandeur
    this.waterTower.setScale(grandeur).y = canvasH + TOWER.sunk
    this.towerFrom = this.waterTowerX
    this.waterTower.x = this.towerFrom - towerDrift
    this.placeTowerFace()
  }

  /** Cuts the ground open below the grass, if the picture is tall enough. Says whether it did. */
  private showUnderground(top: number): boolean {
    const names = undergroundSprites(this.config, this.registry.get('aspect'))
    const isShown = names.length > 0 && names.every(name => this.textures.exists(name))
    // Somebody has just turned their phone upright
    if (names.length > 0 && !isShown) void this.bring(names).then(isReady => { if (isReady) this.fitPicture() })
    const { day, weather, canvasSize: [width] } = this.config
    const { land } = WEATHER[weather]
    // The soil has the day's colours already
    for (const [i, { layer, tint }] of [{ layer: this.underground, tint: land }, { layer: this.stream, tint: inLight(DAY_INKS[day].ambient, land) }].entries()) {
      layer.setVisible(isShown)
      if (isShown) layer.setTexture(names[i]).setTileScale(1 / this.density).setTint(tint).width = width + 2 * OVERSCAN
    }
    this.underground.setPosition(-OVERSCAN, top + UNDERGROUND.height)
    this.stream.setPosition(-OVERSCAN, top + PIPE.middle + PIPE.inner)
    return isShown
  }

  /** Shows as much of the picture as the level's speed calls for, from the bottom left corner. */
  private fitView() {
    const aspect = this.registry.get('aspect')
    const { width, height, headroom } = pictureSize(this.config, aspect)
    const soon = (Math.floor(this.score / STEP_BACK_EVERY) + 1) * STEP_BACK_EVERY
    const needed = viewWidth(this.config, aspect, getSpeed(this.config, Math.min(soon, this.config.objective ?? soon)))
    const view = this.fight ? Math.max(needed, BOSS_VIEW[this.config.playerType]) : needed
    const viewHeight = Math.round((height * view) / width)
    const pixels = sharpness(view, viewHeight, this.density)
    if (this.scale.width !== view * pixels || this.scale.height !== viewHeight * pixels) {
      this.scale.resize(view * pixels, viewHeight * pixels)
    }
    this.cameras.main.setSize(view * pixels, viewHeight * pixels).setOrigin(0, 0).setZoom(pixels).setScroll(0, height - viewHeight - headroom)

    // The page moves the finished picture back, which is smoother than drawing every size in between
    if (this.view > 0 && view > this.view && !prefersStillness()) {
      this.game.canvas.animate?.([{ transform: `scale(${view / this.view})` }, { transform: 'none' }], { duration: 1200, easing: 'ease-in-out' })
    }
    this.view = view
  }

  private startRain(isRaining: boolean) {
    this.rain.setVisible(isRaining)
    if (isRaining) {
      this.rain.setTexture('rain').setTileScale(1 / this.density)
      this.rainSplashes.start()
    } else {
      this.rainSplashes.stop()
    }
  }

  /** Far enough in that the whole tank is in view, however large it is drawn. */
  private get waterTowerX(): number {
    const size = this.grandeur
    // A boss stands at the far end, so there it keeps out from behind him
    const furthest = this.config.boss ? this.config.canvasSize[0] - 380 : 850
    return Math.min(furthest - (size - 1) * 150, this.view - (TOWER.width / 2) * size)
  }

  /** Sets out everything that stands beside the road. */
  private placeScenery(config: LevelConfig) {
    const { canvasSize: [, canvasH], day, playerType, weather } = config
    const { land, wet } = WEATHER[weather]
    this.strips.forEach(strip => strip.items.forEach(({ object }) => object.destroy()))

    const stand = (name: string, x: number, above: number, depth: number, scale = 1): Standing => ({
      x, object: this.add.image(x, canvasH - above, name).setOrigin(0, 1).setDepth(depth).setScale(scale).setTint(land),
    })
    // Dancers keep their feet where they are, so they stretch and lean from the middle of their base
    const dancer = (standing: Standing, sway: number): Standing => {
      const { object, x } = standing
      object.setOrigin(0.5, 1)
      return { object, x: x + object.displayWidth / 2, dances: { size: object.scaleX, sway } }
    }
    const { trees: [first, second, far], distantLandmark } = PLACES[day]
    const tree = (kind: string, x: number, above: number, depth: number, scale?: number) =>
      dancer(stand(daySprite(`tree-${kind}`, day), x, above, depth, scale), 0.035)
    const farTree = (kind: string, x: number, scale: number) => tree(kind, x, LANDSCAPE.roadside, DEPTH.farTrees, scale)
    const furniture = (name: string, x: number, above: number, depth: number) => {
      const item = stand(name, x, above, depth)
      item.object.setTint(inLight(DAY_INKS[day].ambient, land))
      return dancer(item, 0)
    }

    this.roadSigns?.destroy()
    this.roadSigns = new RoadSigns(this, config, {
      ...playerType === 'jet-willie'
        ? { above: LANDSCAPE.roadside, depth: DEPTH.roadside + 0.1 }
        : { above: LANDSCAPE.furniture, depth: DEPTH.lawnFurniture + 0.1, shadow: { depth: DEPTH.lawn + 0.1, alpha: WEATHER[weather].shadows } },
      tint: inLight(DAY_INKS[day].ambient, land),
    })

    const landmark = stand(daySprite('landmark', day), 250, LANDSCAPE.landmark, distantLandmark ? DEPTH.distantLandmark : DEPTH.landmark)
    const farTrees = [farTree(far, 150, 0.6), farTree(first, 940, 0.52), farTree(far, 1260, 0.58)]
    // They lie on the path, so they go by with it
    const puddles = wet ? [420, 1240, 1610].map((x, i) => stand(daySprite('puddle', day), x, -19 - (i % 2) * 5, DEPTH.puddles, i === 1 ? 1.25 : 1)) : []
    this.puddles = puddles.map(({ object }) => object)
    this.wading = undefined
    const onPath: Strip = { pace: 1, loop: 2350, travelled: 0, items: puddles }
    if (playerType === 'jet-willie') {
      // The truck uses the road too, so on Day 5 everything up to its far side goes by at full speed
      const lamp = (x: number) => stand('street-lamp', x, 28, DEPTH.roadside)
      this.strips = [
        { pace: PACE.town, loop: 1900, travelled: 0, items: [landmark] },
        { pace: 0.35, loop: 1900, travelled: 0, items: farTrees },
        { pace: 1, loop: 2250, travelled: 0, items: [
          lamp(-130), lamp(620), lamp(1370),
          furniture('bench', 1120, LANDSCAPE.roadside, DEPTH.roadside), furniture('signpost', 1820, LANDSCAPE.roadside, DEPTH.roadside),
        ] },
      ]
      this.strips.unshift(onPath)
      return
    }
    const onLawn = (item: Standing, width: number): Standing[] => {
      const shadow = this.add.image(item.x, item.object.y, 'shadow').setDepth(DEPTH.lawn + 0.1).setDisplaySize(width, 8).setAlpha(WEATHER[weather].shadows)
      return [{ x: item.x, object: shadow }, item]
    }
    const lawnTree = (kind: string, x: number, above: number) => onLawn(tree(kind, x, above, DEPTH.lawnFurniture), 56)
    const lawnFurniture = (name: string, x: number) => {
      const item = furniture(name, x, LANDSCAPE.furniture, DEPTH.lawnFurniture)
      return onLawn(item, item.object.displayWidth * 1.1)
    }
    this.strips = [
      { pace: PACE.town, loop: 1900, travelled: 0, items: [landmark] },
      { pace: PACE.road, loop: 1700, travelled: 0, items: farTrees },
      { pace: PACE.lawn, loop: 2300, travelled: 0, items: [
        ...lawnTree(first, 590, 18), ...lawnFurniture('signpost', 830), ...lawnFurniture('bench', 1010),
        ...lawnTree(second, 1180, 16), ...lawnFurniture('water-fountain', 1430),
        ...lawnTree(first, 1620, 20), ...lawnFurniture('traffic-cone', 1880),
      ] },
    ]
    this.strips.unshift(onPath)
  }

  /** Lets a rubber duck go where an obstacle would have been, so that nobody who jumps for it lands on anything. */
  private releaseDuck(x: number): boolean {
    if (this.score < this.duckDue || !this.anims.exists('runaway-duck')) return false
    this.duckDue = this.score + DUCK_AGAIN
    const lane = this.config.playerType !== 'jet-willie' ? undefined : Math.random() < 0.5 ? 'near' : 'far'
    this.duck.release(x, this.config.canvasSize[1], lane)
    return true
  }

  private catchDuck() {
    this.duckDue = Infinity
    this.jumpParticles.emitParticleAt(this.duck.x, this.duck.y, 12)
    this.duck.pop()
    this.parade.join()
    gameEventEmitter.emit(GameEvents.DUCK_CAUGHT, { levelId: this.config.id })
  }

  /** The same goes for a tap. Nothing happens to whoever runs past one. */
  private releaseTap(x: number): boolean {
    if (this.score < this.tapDue || this.score >= this.bossDue || this.gameSpeed > TAP_TOP_SPEED || this.tap.isOut || !this.anims.exists('leaky-tap') || !this.anims.exists('leaky-tap-shut')) return false
    this.tapDue = this.score + Phaser.Math.Between(...TAP_AGAIN)
    this.tap.release(x, this.config.canvasSize[1])
    if (!this.knowsTaps) gameEventEmitter.emit(GameEvents.TAP_AHEAD)
    return true
  }

  private shutTap() {
    this.knowsTaps = true
    this.tap.shut()
    this.player.hop()
    this.jumpParticles.emitParticleAt(this.player.getFooting(0).center, this.player.y, 7)
    gameEventEmitter.emit(GameEvents.TAP_FIXED)
  }

  /** Willie landed right on the beat, so a flower comes up ahead of him. It stays there, so the town fills up with them. */
  private keepTime() {
    play('cymbal')
    const lawn = this.strips[this.strips.length - 1]
    const flowers = lawn.items.filter(({ object }) => object.texture.key.startsWith('bloom-'))
    const kind = `bloom-${flowers.length % BLOOMS}`
    if (this.config.playerType === 'jet-willie' || flowers.length >= MOST_FLOWERS || !this.anims.exists(kind)) return
    const ahead = [0, 1, 2, 3].map(() => this.player.x + Phaser.Math.Between(...FLOWER_AHEAD))
    // Wherever there is the most room for it
    const room = (x: number) => Math.min(...lawn.items.map(({ object }) => Math.abs(object.x - x)))
    const x = ahead.reduce((best, x) => room(x) > room(best) ? x : best)
    const y = this.config.canvasSize[1] - LANDSCAPE.lawn - 4
    const flower = this.add.sprite(x, y, kind).setOrigin(0.5, 1).setDepth(DEPTH.lawnFurniture + 0.2).play(kind)
    if (prefersStillness()) flower.stop().setFrame(BLOOM_FRAMES - 1)
    this.jumpParticles.emitParticleAt(x, y, 3)
    lawn.items.push({ object: flower, x: x + lawn.travelled, dances: { size: 1, sway: 0.09 } })
  }

  /** Goes back to the last checkpoint, or all the way to the start. */
  private restartLevel(fromStart = false) {
    if (!this.config) return
    this.scoreTimer?.remove()
    this.physics.resume()
    this.scene.resume()
    this.startLevel(this.config.id, fromStart ? 0 : getCheckpoint(this.config, this.score), DRAIN_MS)
  }

  private handleJump() {
    if (!this.isGameRunning || this.isDead || this.fight?.isLaughing) return
    if (this.player.drop()) {
      this.jumpWanted = 0
      return
    }
    const jumped = this.player.jump()
    this.jumpWanted = jumped ? 0 : EARLY_JUMP_MS
    if (jumped) {
      // Emit particles near player feet
      const px = this.player.getFooting(0).center
      const py = this.config.playerType === 'jet-willie'
        ? this.player.y + 225
        : this.player.y
      if (this.config.state === 'steam') this.puffs.emitParticleAt(px, py - 16, 5)
      else this.jumpParticles.emitParticleAt(px, py)
      this.obstacleSpawner.startleNext(this.player.x + 21, this.player.airTime * 60 * this.gameSpeed)
      // The score stands still for a boss, but the jumps go on
      if (this.fight || this.score >= this.bossDue) gameEventEmitter.emit(GameEvents.SCORE_CHANGED, { score: this.score, jumps: this.player.getJumpCount() })
    }
  }

  /** A block of ice comes down hard. */
  private slam() {
    play('slam')
    this.jumpParticles.emitParticleAt(this.player.getFooting(0).center, this.player.y - 4, 9)
    if (!prefersStillness()) this.cameras.main.shake(90, 0.0025)
  }

  private incrementScore() {
    if (!this.isGameRunning || this.isDead || this.score >= this.bossDue) return

    this.score++
    this.gameSpeed = getSpeed(this.config, this.score)

    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
    })

    setMusicProgress(this.score / (this.config.objective ?? BONUS_BUILD_UP))
    if (this.score % STEP_BACK_EVERY === 0 && this.score !== this.config.objective) this.fitView()

    // Check objective
    if (this.config.objective && this.score >= this.config.objective) {
      this.onObjectiveReached()
    } else if (this.score % 100 === 0) {
      const isCheckpoint = getCheckpoints(this.config).includes(this.score)
      play(isCheckpoint ? 'checkpoint' : 'milestone')
      if (isCheckpoint) this.setSunMood('cheering', CHEER_MS)
    }
  }

  private get isBossReady(): boolean {
    const { boss } = this.config
    return boss !== undefined && this.score >= this.bossDue
      && Object.entries(BOSS_SPRITES[boss]).every(([name, { fps }]) => this.textures.exists(name) && (!fps || this.anims.exists(name)))
  }

  /** The path clears, and somebody comes up through it. From here on, every round counts. */
  private meetBoss() {
    if (this.collider) this.collider.active = false
    this.obstacleSpawner.stop()
    this.duckDue = Infinity
    const light = inLight(DAY_INKS[this.config.day].ambient, WEATHER[this.config.weather].land)
    this.fight = new BOSS_FIGHTS[this.config.boss!]({
      scene: this,
      ground: this.config.canvasSize[1],
      speed: this.gameSpeed,
      tint: light,
      splash: (x, y, drops) => this.jumpParticles.emitParticleAt(x, y, drops),
    })
    this.fitView()
    gameEventEmitter.emit(GameEvents.BOSS_CHANGED, { turns: 0, of: this.fight.of })
  }

  /** Goes on with it, once everybody is where they should be. */
  private standUpTo(fight: BossFight, dt: number, distance: number) {
    const { left, right, bottom, velocity } = this.player.body as Phaser.Physics.Arcade.Body
    const { isLaughing: wasLaughing, isExplaining: wasExplaining } = fight
    const outcome = fight.update(dt, distance, this.view, { left, right, feet: bottom, isFalling: velocity.y > 0, isFar: this.player.isInBackground() })
    const { isExplaining, turns, of } = fight
    if (isExplaining !== wasExplaining) gameEventEmitter.emit(GameEvents.BOSS_CHANGED, { turns, of, isExplaining })
    if (outcome === 'bumped') this.sitDown()
    else if (outcome === 'fixed') this.onObjectiveReached()
    else if (outcome) {
      if (outcome === 'landed') this.player.bounce()
      this.finishRound(fight)
    } else if (wasLaughing && !fight.isLaughing) {
      this.player.startRunning()
      this.trailParticles.start()
      this.runUp = 0
    }
  }

  /** A bump that costs nothing but a moment, though it counts as one. */
  private sitDown() {
    gameEventEmitter.emit(GameEvents.BUMPED)
    this.jumpWanted = 0
    this.player.hurt()
    this.trailParticles.stop()
    this.splash(10)
    play('bump')
    this.setSunMood('shocked', CHEER_MS)
    if (!prefersStillness()) this.cameras.main.shake(120, 0.003)
  }

  private finishRound(fight: BossFight) {
    const { turns, of } = fight
    const { objective } = this.config
    const from = getBossScore(this.config)
    this.splash(9)
    this.score = Math.round(from + ((objective! - from) * turns) / of)
    this.setSunMood('cheering', CHEER_MS)
    if (!prefersStillness()) this.cameras.main.shake(90, 0.0025)
    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, { score: this.score, jumps: this.player.getJumpCount() })
    gameEventEmitter.emit(GameEvents.BOSS_CHANGED, { turns, of })
    // After the last one the level's own song is back, and it has to be told how far along it is
    this.time.delayedCall(300, () => { if (this.fight === fight) setMusicProgress(turns / of) })
  }

  /** Willie slows to a stop on the path before his question appears. */
  private onObjectiveReached() {
    this.isGameRunning = false
    this.scoreTimer?.remove()
    this.runOut = 0
    if (this.collider) this.collider.active = false
    this.obstacleSpawner.stop()
    this.duck.leave()
    this.trailParticles.stop()
    this.setSunMood('cheering', CHEER_MS)
    play('goal')
  }

  private finishRun() {
    this.runOut = null
    this.physics.pause()
    this.player.reachObjective()
    this.parade.rest()

    gameEventEmitter.emit(GameEvents.OBJECTIVE_REACHED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
      levelId: this.config.id,
    })
  }

  private onPlayerHit(obstacle?: Obstacle) {
    if (this.isDead) return
    this.isDead = true
    this.isGameRunning = false
    this.scoreTimer?.remove()
    this.physics.pause()

    this.player.hurt()
    this.trailParticles.stop()
    this.obstacleSpawner.halt()
    this.parade.tumble(this.config.canvasSize[1])
    obstacle?.settle()
    // In time for the next run
    if (obstacle) void this.bringGrudge(obstacle.kind)
    // He is a drop of water, after all
    this.splash(16)
    play('hit')

    this.setSunMood('shocked')
    if (!prefersStillness()) {
      this.cameras.main.shake(160, 0.004)
      // Whatever he ran into can't help hopping with glee
      if (obstacle) this.tweens.add({ targets: obstacle, y: obstacle.y - 16, duration: 130, ease: 'Quad.easeOut', yoyo: true, repeat: 5, delay: 350 })
    }

    gameEventEmitter.emit(GameEvents.PLAYER_DIED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
      levelId: this.config.id,
      hitBy: obstacle?.kind,
    })
  }

  private onTriviaAnswered(correct: boolean) {
    play(correct ? 'right' : 'wrong')
    this.setSunMood(correct ? 'cheering' : 'shocked')
    if (correct) {
      this.player.celebrate()
      this.parade.cheer()
      this.time.addEvent({ delay: 170, repeat: 5, callback: () => this.splash(7) })
    } else {
      this.player.sob()
    }
  }

  /** Droplets flying up from Willie. */
  private splash(drops: number) {
    const [, canvasH] = this.config.canvasSize
    const { center, height } = this.player.getFooting(canvasH)
    this.jumpParticles.emitParticleAt(center, canvasH - height - 50, drops)
  }

  update(_time: number, delta: number) {
    const dt = clampFrameDelta(delta)
    if (this.runUp < RUN_UP_MS) {
      const isWaiting = this.runUp < 0
      this.runUp += dt
      if (isWaiting && this.runUp >= 0) this.setOff()
    }
    if (this.runOut !== null) {
      this.runOut += dt
      if (this.runOut >= RUN_OUT_MS && this.player.onGround()) {
        this.finishRun()
        return
      }
    } else if (!this.isGameRunning || this.isDead) {
      if (!this.config) return
      this.passTime(0, dt)
      // A truck that was bumped in between two lanes still gets to the one it was going to
      if (this.runUp < 0 || this.config.playerType === 'jet-willie') {
        this.placeShadow()
        this.placeHeadlights()
      }
      if (this.runUp < 0) this.leadParade(dt / 1000, false)
      return
    }

    if (this.jumpWanted > 0) {
      this.jumpWanted -= dt
      if (this.player.onGround()) this.handleJump()
    }

    if (!this.fight && this.isBossReady) this.meetBoss()
    if (this.fight) this.gameSpeed = this.fight.speed
    const pace = this.fight?.isLaughing ? 0 : this.runOut === null ? Math.min(this.runUp / RUN_UP_MS, 1) : Math.max(0, 1 - this.runOut / RUN_OUT_MS)
    // While a boss laughs, Willie sees stars at the usual speed
    if (!this.fight?.isLaughing) this.player.setPace(pace)
    const speed = this.gameSpeed * pace
    const distance = speed * toReferenceFrames(dt)
    const seconds = dt / 1000

    // On Day 5 the truck drives on the road and the lawn's edge, so they keep up with the path
    const isTruckDay = this.config.playerType === 'jet-willie'
    this.scroll(this.ground, distance)
    this.scroll(this.meadow, distance)
    this.scroll(this.underground, distance)
    this.scroll(this.stream, distance)
    this.scroll(this.fringe, (distance * PACE.fringe) / (this.fringe.tileScaleX * this.density))
    this.scroll(this.lawn, distance * (isTruckDay ? 1 : PACE.lawn))
    this.scroll(this.road, distance * (isTruckDay ? 1 : PACE.road))
    this.scroll(this.town, distance * PACE.town)
    this.scroll(this.hills, DRIFT * seconds)
    this.waterTower.x -= DRIFT * seconds
    this.placeTowerFace()

    for (const strip of this.strips) {
      strip.travelled += distance * strip.pace
      for (const { object, x } of strip.items) {
        object.x = Phaser.Math.Wrap(x - strip.travelled, -OUT_OF_VIEW, strip.loop - OUT_OF_VIEW)
      }
    }

    // Rhymes wait for a gap between the benches, which are on the same strip of ground. None begins behind a boss.
    const roadside = this.strips[this.strips.length - 1]
    this.roadSigns?.update(speed * roadside.pace, dt, this.view, x => roadside.items.some(({ object }) => FURNITURE.test(object.texture.key) && Math.abs(object.x - x) < 110), this.fight !== undefined)

    this.passTime(speed, dt)
    this.placeShadow()
    this.placeHeadlights()
    this.leadParade(seconds, pace > 0.1)
    this.wade()
    this.dance()

    // Update obstacles (pass clamped delta for timer-based spawning)
    this.obstacleSpawner.update(speed, dt)
    this.duck.float(distance, seconds)
    if (this.duck.isCaughtBy(this.player)) this.catchDuck()
    if (this.tap.isLandedOnBy(this.player)) this.shutTap()
    if (this.fight) this.standUpTo(this.fight, dt, distance)
  }

  /** Says who has come into the picture, once for each of them. Whoever is always there goes without saying. */
  private lookAround(seconds: number) {
    this.lookWait -= seconds
    if (this.lookWait > 0) return
    this.lookWait = LOOK_EVERY
    const obstacles = (this.data.get('obstacleGroup') as Phaser.Physics.Arcade.Group).getChildren() as Obstacle[]
    const passing = [this.bird, this.periscope, this.duck, this.tap, this.plow, ...this.traffic.flatMap(({ vehicle, passing }) => [vehicle, passing])]
    for (const one of [...obstacles, ...passing]) {
      if (!one?.visible) continue
      const name = one instanceof Obstacle ? one.kind : one.texture.key
      const { left, right } = one.getBounds()
      if (left <= this.view - GLIMPSE && right >= GLIMPSE) this.notice(name)
    }
    if (this.fight?.hasMet) this.notice(this.config.boss!)
  }

  private notice(name: string) {
    if (this.seen.has(name)) return
    this.seen.add(name)
    gameEventEmitter.emit(GameEvents.CHARACTER_SEEN, name)
  }

  /** What goes on whether or not Willie is running. `speed` is how fast the path goes by. */
  private passTime(speed: number, dt: number) {
    const seconds = dt / 1000
    this.pathSpeed = speed
    // The creek flows a little faster than its banks go by
    this.scroll(this.river, speed * toReferenceFrames(dt) * PACE.town + 14 * seconds)
    // The water in the main goes the same way as Willie
    if (!prefersStillness()) this.scroll(this.stream, -STREAM_SPEED * seconds)

    // Most of the clouds' speed is Willie's own
    const drift = DRIFT * WEATHER[this.config.weather].wind * (0.25 + (0.75 * speed) / this.gameSpeed)
    this.clouds.forEach(cloud => {
      cloud.x -= drift * toReferenceFrames(dt)
      if (cloud.getBounds().right < 0) cloud.x = this.config.canvasSize[0] + cloud.displayWidth / 2
    })

    // Decorative vehicles (Days 1-4 only, matching reference behavior)
    if (this.config.playerType !== 'jet-willie') {
      this.updateTraffic(speed, seconds)
      this.sendPast(speed)
      this.updateBird(speed, seconds)
    }
    this.updatePeriscope(speed, seconds)
    this.tap.pass(speed * toReferenceFrames(dt), speed > 0)
    // The ducks swim against the creek, so they fall behind slowly
    this.ducks.x = Phaser.Math.Wrap(this.ducks.x - (speed * toReferenceFrames(dt) * PACE.town + 5 * seconds), -OUT_OF_VIEW / 2, 1700)

    if (this.rain.visible) {
      this.scroll(this.rain, RAINFALL * RAIN_SLANT * seconds)
      this.rain.tilePositionY -= RAINFALL * seconds * this.density
    }
    // Somebody may well come by behind a sign
    this.lookAround(seconds)
  }

  /** Trees, benches and the water tower bob to the music, like everything in an old cartoon. */
  private dance() {
    if (prefersStillness()) return
    // Down on one beat and up on the next
    const beat = beatNow() * Math.PI
    for (const { items } of this.strips) {
      for (const { object, dances } of items) {
        if (!dances) continue
        const { size, sway } = dances
        const bob = Math.cos(beat) * (sway ? 0.022 : 0.045)
        object.setScale(size * (1 + bob * 0.7), size * (1 - bob)).setRotation(sway * Math.sin(beat / 2))
      }
    }
    const bob = 0.012 * Math.cos(beat)
    this.waterTower.setScale(this.grandeur * (1 + bob), this.grandeur * (1 - bob))
    this.placeTowerFace()
    this.sunFace.setRotation(0.05 * Math.sin(beat / 4))
  }

  /** Its face moves with the tank. */
  private placeTowerFace() {
    const { x, y, scaleX, scaleY, displayHeight } = this.waterTower
    this.towerFace.setPosition(x, y - displayHeight + TOWER_FACE_AT[this.config.waterTower] * scaleY).setScale(scaleX, scaleY)
  }

  /** Changes how the sun looks, for a while or until something else happens. */
  private setSunMood(mood: SunMood, forMs?: number) {
    this.calmSun?.remove()
    const key = daySprite(`sun-${mood}`, this.config.day)
    // Its other moods are drawn while the level is under way
    if (mood !== 'face' && !this.anims.exists(key)) return
    this.sunFace.play(key)
    if (prefersStillness()) this.sunFace.stop()
    if (forMs) this.calmSun = this.time.delayedCall(forMs, () => this.setSunMood('face'))
  }

  /** Now and then a bird flies over the other way. */
  private updateBird(speed: number, seconds: number) {
    const { bird } = this
    if (!bird.visible) {
      this.birdWait -= seconds
      if (this.birdWait > 0 || this.config.weather === 'rain' || prefersStillness()) return
      const isGoose = Math.random() < GOOSE_ODDS && this.anims.exists('goose')
      bird.setPosition(this.view + 40, Phaser.Math.Between(40, 120)).setTint(WEATHER[this.config.weather].land).setVisible(true).play(isGoose ? 'goose' : 'bird')
      this.honkAt = isGoose ? this.view - 60 : -Infinity
      return
    }
    if (bird.x < this.honkAt) {
      this.honkAt -= HONK_EVERY
      // Not while the player is reading a sign
      if (speed > 0) play('honk')
    }
    bird.x -= (95 + 4 * speed) * seconds
    bird.y += 9 * Math.sin(bird.x / 45) * seconds
    if (bird.x > -bird.width / 2) return
    bird.setVisible(false)
    this.birdWait = BIRD_GAP
  }

  /** Now and then there is somebody in the creek. */
  private updatePeriscope(speed: number, seconds: number) {
    const { periscope, ducks } = this
    periscope.x -= speed * 60 * PACE.town * seconds
    if (!ducks.visible || periscope.visible || prefersStillness() || !this.anims.exists('periscope')) return
    this.periscopeWait -= seconds
    if (this.periscopeWait > 0) return
    // Not right on top of the ducks
    const x = Phaser.Math.Between(120, this.view - 60)
    if (Math.abs(x - ducks.x) < 90) return
    periscope.setPosition(x, ducks.y + 5).setVisible(true).play('periscope')
    this.periscopeWait = Phaser.Math.FloatBetween(...PERISCOPE_GAP)
  }

  /** Canvas pixels per game unit. */
  private get density(): number { return this.registry.get('density') ?? 1 }

  private scroll(layer: Phaser.GameObjects.TileSprite, distance: number) {
    // Tile positions count the texture's own pixels
    layer.tilePositionX += distance * this.density
  }

  /** Every puddle splashes once as Willie steps or lands in it. */
  private wade() {
    const [, canvasH] = this.config.canvasSize
    const { center, height } = this.player.getFooting(canvasH)
    // Steam stays above the water
    const under = height < 4 && this.config.state !== 'steam' && !this.player.isInBackground()
      ? this.puddles.find(({ x, displayWidth }) => center > x + 12 && center < x + displayWidth - 12)
      : undefined
    if (under && under !== this.wading) {
      this.jumpParticles.emitParticleAt(center, canvasH, 5)
      play('splash')
    }
    this.wading = under
  }

  private updateTraffic(speed: number, seconds: number) {
    if (this.traffic.length === 0) return
    const [canvasW, canvasH] = this.config.canvasSize

    for (const { passing } of this.traffic) {
      if (!passing?.visible) continue
      passing.x -= PASSING_SPEED * seconds
      if (passing.x < -passing.width) passing.setVisible(false)
    }

    if (!this.plow && this.anims.exists('anim-snowplow')) {
      this.plow = this.add.sprite(0, 0, 'snowplow').setOrigin(0, 1).setDepth(DEPTH.traffic).setTint(this.traffic[0].vehicle.tintTopLeft).setVisible(false).play('anim-snowplow')
    }
    const isPlowing = this.plow !== undefined && this.plowTurn === this.trafficTurn && !this.traffic[this.trafficTurn].vehicle.visible
    const { vehicle, passing } = isPlowing ? { vehicle: this.plow!, passing: undefined } : this.traffic[this.trafficTurn]
    if (!vehicle.visible) {
      // Nobody drives in front of a boss
      if (this.fight) return
      this.trafficWait -= seconds
      if (this.trafficWait <= 0) vehicle.setPosition(-vehicle.width, canvasH - LANDSCAPE.traffic).setVisible(true)
      return
    }
    // It keeps its own speed, so it pulls ahead when Willie stops
    vehicle.x += (TRAFFIC_SPEED + (this.gameSpeed - speed) * 60 * PACE.road) * seconds
    this.trafficShadow
      .setPosition(vehicle.x + vehicle.width / 2, vehicle.y)
      .setDisplaySize(vehicle.width, 12)
      .setAlpha(WEATHER[this.config.weather].shadows)
      .setVisible(true)
    if (vehicle.x < canvasW) return

    vehicle.setVisible(false)
    this.passingDue = passing
    if (isPlowing) this.plowTurn = null
    else this.trafficTurn = (this.trafficTurn + 1) % this.traffic.length
    this.trafficWait = TRAFFIC_GAP
  }

  /** Sends the next vehicle past, close to the camera. */
  private sendPast(speed: number) {
    const vehicle = this.passingDue
    if (!vehicle) return
    const aspect = this.registry.get('aspect')
    const { width, apron } = pictureSize(this.config, aspect)
    const isWelcome = speed > 0 && this.gameSpeed < PASSING_TOP_SPEED && !this.fight && !showsUnderground(this.config, aspect) && !prefersStillness()
    if (isWelcome) {
      const van = { left: width + 400, right: width + 400 + vehicle.width, speed: PASSING_SPEED }
      const obstacles = (this.data.get('obstacleGroup') as Phaser.Physics.Arcade.Group).getChildren() as Obstacle[]
      // The next one may turn up as soon as the vehicle is on its way
      const next = this.obstacleSpawner.nearestArrival
      const ahead = [{ left: next, right: next }, ...obstacles.flatMap(({ active, body }) => active ? { left: body!.left, right: body!.right } : [])]
      if (ahead.some(span => wouldHide(van, { ...span, speed: this.gameSpeed * 60 }, this.player.body!))) return
      // Its wheels are just out of the picture
      vehicle.setPosition(van.left, this.config.canvasSize[1] + FOREGROUND + apron + 25).setVisible(true)
      play('pass')
    }
    this.passingDue = undefined
  }

  /** Willie's shadow stays on the path and shrinks as he jumps. */
  private placeShadow() {
    const { floor, height, center, width } = this.player.getFooting(this.config.canvasSize[1])
    const size = 1 - Phaser.Math.Clamp(height / 260, 0, 0.6)
    this.shadow
      .setPosition(center, floor)
      .setDisplaySize(width * size, 14 * size)
      .setAlpha(size * WEATHER[this.config.weather].shadows)
      .setDepth(this.player.depth - 1)
      .setTint(this.player.isOnRoad() ? ROAD_SHADOW_TINT : 0xffffff)
      .setVisible(true)
  }

  private leadParade(seconds: number, isMoving: boolean) {
    const ground = this.config.canvasSize[1]
    this.parade.follow({ ground, ...this.player.getFooting(ground) }, seconds, isMoving, WEATHER[this.config.weather].shadows)
  }

  private placeHeadlights() {
    const { x, y, depth } = this.player
    this.headlights?.setPosition(x + HEADLAMP.x, y + HEADLAMP.y).setDepth(depth + 0.5)
  }

  private cleanupListeners() {
    gameEventEmitter.off(GameEvents.RESTART, this.restartLevel, this)
    gameEventEmitter.off(GameEvents.TRIVIA_ANSWERED, this.onTriviaAnswered, this)
    gameEventEmitter.off(GameEvents.PAUSE, this.onPause, this)
    gameEventEmitter.off(GameEvents.RESUME, this.onResume, this)
    this.registry.events.off('changedata-aspect', this.fitPicture, this)
    this.scoreTimer?.remove()
  }

  private onPause() { this.scene.pause() }
  private onResume() { this.scene.resume() }
}
