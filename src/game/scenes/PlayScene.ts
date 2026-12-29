import Phaser from 'phaser'
import { Player } from '../objects/Player'
import { ObstacleSpawner } from '../objects/ObstacleSpawner'
import { gameEventEmitter, GameEvents, pendingLevelId, setPendingLevel } from '../events'
import { finaleSprites, levelSprites, orderGameSheet, prepareSprite, trafficSprites } from '../textures'
import { clampFrameDelta, toReferenceFrames } from '../timing'
import { FOREGROUND, LANDSCAPE, pictureSize, sharpness, townLine, viewWidth } from '../layout'
import { play } from '../../audio/effects'
import { setMusicProgress } from '../../audio/music'
import { GROUND_HEIGHT } from '../../art/backdrop'
import { DAY_INKS } from '../../art/palette'
import { PLACES } from '../../art/places'
import { daySprite } from '../../art/sprites'
import { inLight, RAIN_SLANT, WEATHER } from '../../art/weather'
import { prefersStillness } from '../../components/ui/Water'
import { getCheckpoint, getCheckpoints, getLevelById, getSpeed } from '../../data/levels'
import type { LevelConfig } from '../../types'

// The landscape is stacked behind everything that moves at Willie's depth or closer
const DEPTH = {
  rain: 150, puddles: 11, sky: -30, sun: -29, clouds: -28, hills: -27, waterTower: -26, distantLandmark: -25, town: -24, river: -23, landmark: -22,
  farTrees: -21, road: -20, roadside: -19, traffic: -18, lawnFurniture: 1, lawn: 9, ground: 10,
}

// How fast each strip of ground goes by, compared with the path. Whatever stands on a strip moves with it.
const PACE = { lawn: 0.45, road: 0.2, town: 0.05 }
// The skyline is far enough away that it barely moves, in units per second
const DRIFT = 0.5
// Scenery goes back to the start of its strip once it is this far out of view
const OUT_OF_VIEW = 400
// The landscape reaches this far past the picture, so a shaking camera never sees its edge
const OVERSCAN = 16
// How long Willie takes to stop once he has reached his target
const RUN_OUT_MS = 1100
// A run from a checkpoint sets off fast, so give the player a moment to settle in
const HEAD_START_MS = 900
// A jump asked for this soon before landing still counts
const EARLY_JUMP_MS = 130
// Where the truck's headlamp is in its picture
const HEADLAMP = { x: 379, y: 178 }
// How fast rain falls, in units per second
const RAINFALL = 1100
// Phones held upright show a little more of the level each time this many points go by
const STEP_BACK_EVERY = 400
// Seconds between one vehicle leaving and the next arriving
const TRAFFIC_GAP = 2.5
const TRAFFIC_SPEED = 190
const PASSING_SPEED = 1600
// Bonus runs have no target, so the music has built up in full by this score
const BONUS_BUILD_UP = 1000

interface Strip {
  pace: number
  /** How long the strip is before it repeats. */
  loop: number
  travelled: number
  items: { object: Phaser.GameObjects.Image; x: number }[]
}

export class PlayScene extends Phaser.Scene {
  private player!: Player
  private obstacleSpawner!: ObstacleSpawner
  private sky!: Phaser.GameObjects.Image
  private sun!: Phaser.GameObjects.Image
  private hills!: Phaser.GameObjects.TileSprite
  private town!: Phaser.GameObjects.TileSprite
  private river!: Phaser.GameObjects.TileSprite
  private road!: Phaser.GameObjects.TileSprite
  private lawn!: Phaser.GameObjects.TileSprite
  private ground!: Phaser.GameObjects.TileSprite
  private apron!: Phaser.GameObjects.Rectangle
  private clouds: Phaser.GameObjects.Image[] = []
  private waterTower!: Phaser.GameObjects.Image
  private strips: Strip[] = []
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
  private trafficTurn = 0
  private trafficWait = 0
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
  private scoreTimer?: Phaser.Time.TimerEvent
  private collider?: Phaser.Physics.Arcade.Collider

  private jumpParticles!: Phaser.GameObjects.Particles.ParticleEmitter
  private trailParticles!: Phaser.GameObjects.Particles.ParticleEmitter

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
    // The second three only come out when it is overcast
    this.clouds = [500, 920, 250, 710, 60, 1080].map(x => this.add.image(x, 0, '__DEFAULT').setDepth(DEPTH.clouds))
    this.hills = layer(128, DEPTH.hills)
    this.waterTower = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(DEPTH.waterTower)
    this.town = layer(64, DEPTH.town)
    this.river = layer(32, DEPTH.river)
    this.road = layer(32, DEPTH.road)
    this.lawn = layer(32, DEPTH.lawn)
    this.ground = layer(GROUND_HEIGHT, DEPTH.ground)
    this.apron = this.add.rectangle(0, 0, width, 1).setOrigin(0, 0).setDepth(DEPTH.ground - 0.5)
    this.rain = this.add.tileSprite(0, 0, width, height, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.rain).setVisible(false)

    // Player — gravity and collideWorldBounds settle it on the path
    this.shadow = this.add.image(0, 0, 'shadow').setVisible(false)
    this.player = new Player(this, 50, height)
    this.player.on('land', () => {
      this.jumpParticles.emitParticleAt(this.player.x + 48, this.player.y - 2, 3)
      play('land')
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
    gameEventEmitter.on(GameEvents.START_LEVEL, this.startLevel, this)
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

    // Check if React already set a level to start (avoids race condition)
    if (pendingLevelId !== null) {
      this.startLevel(pendingLevelId)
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

  /** Sends vehicles along the road, as soon as they have been drawn. */
  private async bringTraffic(config: LevelConfig) {
    const names = trafficSprites(config)
    if (names.length > 0 && this.traffic.length === 0) {
      if (!await this.bring(names)) return
      // The level may have been started again in the meantime
      if (this.traffic.length === 0) this.traffic = this.createTraffic()
    }
    const vehicles = this.traffic.flatMap(({ vehicle, passing }) => passing ? [vehicle, passing] : [vehicle])
    vehicles.forEach(vehicle => vehicle.setTint(inLight(DAY_INKS[config.day].ambient, WEATHER[config.weather].land)).setVisible(false))
    this.trafficTurn = 0
    this.trafficWait = 0.5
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

  /** Starts a level from the beginning, or from the score of a checkpoint. */
  private startLevel(levelId: number, from = 0) {
    // Guard: ignore if game was destroyed (stale listener from React StrictMode)
    if (!this.scene || !this.game?.canvas) return

    const config = getLevelById(levelId)
    if (!config) return

    this.config = config
    this.gameSpeed = getSpeed(config, from)
    this.score = from
    this.isGameRunning = true
    this.isDead = false
    this.jumpWanted = 0
    this.runOut = null
    setMusicProgress(from / (config.objective ?? BONUS_BUILD_UP))

    // Usually all drawn already, while the progress bar was showing
    levelSprites(config).forEach(name => prepareSprite(this, name))

    const [canvasW, canvasH] = config.canvasSize
    this.physics.world.setBounds(0, 0, canvasW, canvasH)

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
    this.clouds.forEach((cloud, i) => cloud
      .setTexture(daySprite(['cloud-a', 'cloud-b', 'cloud-c'][i % 3], day)).setTint(horizon).setVisible(i < 3 || light.overcast))
    this.waterTower.setTexture(daySprite(config.waterTower, day)).setTint(light.land)
    this.fitPicture()
    this.waterTower.x = this.waterTowerX
    this.placeScenery(config)
    this.startRain(config.weather === 'rain' && !prefersStillness())

    // Vehicles take on the colour of the day's light; obstacles stay bright so they stand out
    void this.bringTraffic(config)
    void this.bring(finaleSprites(config).filter(name => !this.textures.exists(name)))

    // Apply per-day settings
    this.cameras.main.setBackgroundColor(config.backgroundColor)
    this.player.configure({
      doubleJump: config.canDoubleJump,
      jumpVelocity: config.jumpVelocity,
      playerType: config.playerType,
    })

    // Set up spawner — destroy the previous one so its obstacles don't pile up on restart
    const obstacleGroup = this.data.get('obstacleGroup') as Phaser.Physics.Arcade.Group
    this.obstacleSpawner?.destroy()
    this.obstacleSpawner = new ObstacleSpawner(this, config, obstacleGroup, from > 0 ? HEAD_START_MS : 0)

    // Collision — destroy previous collider to avoid accumulation on restart
    this.collider?.destroy()
    this.collider = this.physics.add.collider(
      this.player,
      obstacleGroup,
      () => this.onPlayerHit(),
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
    this.player.startRunning()
    // Spray comes from Willie's heels, or from the truck's back wheel
    if (config.playerType === 'jet-willie') this.trailParticles.followOffset.set(90, 230)
    else this.trailParticles.followOffset.set(26, -8)
    this.trailParticles.start()
    this.player.resetJumpCount()

    // Score timer: +1 every 100ms
    this.scoreTimer = this.time.addEvent({
      delay: 100,
      callback: this.incrementScore,
      callbackScope: this,
      loop: true,
    })

    gameEventEmitter.emit(GameEvents.GAME_STARTED, { levelId, from })
    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, { score: from, target: config.objective })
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
    // Only a level speeding up is shown as moving back
    this.view = 0
    this.fitView()

    const bottom = canvasH + FOREGROUND
    const verge = Phaser.Display.Color.GetColor(...DAY_INKS[day].verge[0] as [number, number, number])
    this.apron.setPosition(-OVERSCAN, bottom - 1).setSize(width + 2 * OVERSCAN, apron + OVERSCAN + 1).setFillStyle(inLight(verge, WEATHER[weather].land))
    this.rain.setPosition(-OVERSCAN, bottom + apron + OVERSCAN).setSize(width + 2 * OVERSCAN, height + 2 * OVERSCAN)
    this.sky.setPosition(-OVERSCAN, bottom).setScale((bottom + headroom + 2 * OVERSCAN) / bottom)

    // The higher the sun already is, the more it makes of a taller sky
    const { sun } = DAY_INKS[day]
    this.sun.setPosition(sun.x + WEATHER[weather].sunShift, sun.y - headroom * Math.max(0, 1 - sun.y / 200)).setScale(grandeur)
    this.clouds.forEach((cloud, i) => {
      cloud.setScale(grandeur * (i < 3 ? 1 : 1.25)).y = [130, 60, 85, 100, 40, 72][i] - headroom * [0.28, 0.72, 0.5, 0.4, 0.6, 0.16][i]
    })
    // Leave out the first row, or the last one shows through above it when the hills are enlarged
    this.hills.setTileScale(grandeur / density).setTilePosition(this.hills.tilePositionX, density).height = 127 * grandeur
    this.waterTower.setScale(grandeur).y = canvasH + 90
  }

  /** Shows as much of the picture as the level's speed calls for, from the bottom left corner. */
  private fitView() {
    const aspect = this.registry.get('aspect')
    const { width, height, headroom } = pictureSize(this.config, aspect)
    const soon = (Math.floor(this.score / STEP_BACK_EVERY) + 1) * STEP_BACK_EVERY
    const view = viewWidth(this.config, aspect, getSpeed(this.config, Math.min(soon, this.config.objective ?? soon)))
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
    const size = this.waterTower.scaleX
    return Math.min(850 - (size - 1) * 150, this.view - 105 * size)
  }

  /** Sets out everything that stands beside the road. */
  private placeScenery({ canvasSize: [, canvasH], day, playerType, weather }: LevelConfig) {
    const { land, wet } = WEATHER[weather]
    this.strips.forEach(strip => strip.items.forEach(({ object }) => object.destroy()))

    const stand = (name: string, x: number, above: number, depth: number, scale = 1) => ({
      x, object: this.add.image(x, canvasH - above, name).setOrigin(0, 1).setDepth(depth).setScale(scale).setTint(land),
    })
    const { trees: [first, second, far], distantLandmark } = PLACES[day]
    const tree = (kind: string, x: number, above: number, depth: number, scale?: number) =>
      stand(daySprite(`tree-${kind}`, day), x, above, depth, scale)
    const farTree = (kind: string, x: number, scale: number) => tree(kind, x, LANDSCAPE.roadside, DEPTH.farTrees, scale)
    const furniture = (name: string, x: number, above: number, depth: number) => {
      const item = stand(name, x, above, depth)
      item.object.setTint(inLight(DAY_INKS[day].ambient, land))
      return item
    }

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
    const onLawn = (name: string, x: number) => furniture(name, x, LANDSCAPE.furniture, DEPTH.lawnFurniture)
    this.strips = [
      { pace: PACE.town, loop: 1900, travelled: 0, items: [landmark] },
      { pace: PACE.road, loop: 1700, travelled: 0, items: farTrees },
      { pace: PACE.lawn, loop: 2300, travelled: 0, items: [
        tree(first, 590, 16, DEPTH.lawnFurniture), onLawn('signpost', 830), onLawn('bench', 1010),
        tree(second, 1180, 12, DEPTH.lawnFurniture), onLawn('water-fountain', 1430),
        tree(first, 1620, 18, DEPTH.lawnFurniture), onLawn('traffic-cone', 1880),
      ] },
    ]
    this.strips.unshift(onPath)
  }

  /** Goes back to the last checkpoint, or all the way to the start. */
  private restartLevel(fromStart = false) {
    if (!this.config) return
    this.scoreTimer?.remove()
    this.physics.resume()
    this.startLevel(this.config.id, fromStart ? 0 : getCheckpoint(this.config, this.score))
  }

  private handleJump() {
    if (!this.isGameRunning || this.isDead) return
    const jumped = this.player.jump()
    this.jumpWanted = jumped ? 0 : EARLY_JUMP_MS
    if (jumped) {
      // Emit particles near player feet
      const px = this.player.getFooting(0).center
      const py = this.config.playerType === 'jet-willie'
        ? this.player.y + 225
        : this.player.y
      this.jumpParticles.emitParticleAt(px, py)
    }
  }

  private incrementScore() {
    if (!this.isGameRunning || this.isDead) return

    this.score++
    this.gameSpeed = getSpeed(this.config, this.score)

    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, {
      score: this.score,
      target: this.config.objective,
      jumps: this.player.getJumpCount(),
    })

    setMusicProgress(this.score / (this.config.objective ?? BONUS_BUILD_UP))
    if (this.score % STEP_BACK_EVERY === 0 && this.score !== this.config.objective) this.fitView()

    // Check objective
    if (this.config.objective && this.score >= this.config.objective) {
      this.onObjectiveReached()
    } else if (this.score % 100 === 0) {
      play(getCheckpoints(this.config).includes(this.score) ? 'checkpoint' : 'milestone')
    }
  }

  /** Willie slows to a stop on the path before his question appears. */
  private onObjectiveReached() {
    this.isGameRunning = false
    this.scoreTimer?.remove()
    this.runOut = 0
    if (this.collider) this.collider.active = false
    this.obstacleSpawner.stop()
    this.trailParticles.stop()
    play('goal')
  }

  private finishRun() {
    this.runOut = null
    this.physics.pause()
    this.player.reachObjective()

    gameEventEmitter.emit(GameEvents.OBJECTIVE_REACHED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
      levelId: this.config.id,
    })
  }

  private onPlayerHit() {
    if (this.isDead) return
    this.isDead = true
    this.isGameRunning = false
    this.scoreTimer?.remove()
    this.physics.pause()

    this.player.hurt()
    this.trailParticles.stop()
    this.obstacleSpawner.halt()
    // He is a drop of water, after all
    this.splash(16)
    play('hit')

    if (!prefersStillness()) {
      this.cameras.main.shake(160, 0.004)
    }

    gameEventEmitter.emit(GameEvents.PLAYER_DIED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
      levelId: this.config.id,
    })
  }

  private onTriviaAnswered(correct: boolean) {
    play(correct ? 'right' : 'wrong')
    if (correct) {
      this.player.celebrate()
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
    if (this.runOut !== null) {
      this.runOut += dt
      if (this.runOut >= RUN_OUT_MS && this.player.onGround()) {
        this.finishRun()
        return
      }
    } else if (!this.isGameRunning || this.isDead) {
      if (this.config) this.passTime(0, dt)
      return
    }

    if (this.jumpWanted > 0) {
      this.jumpWanted -= dt
      if (this.player.onGround()) this.handleJump()
    }

    const pace = this.runOut === null ? 1 : Math.max(0, 1 - this.runOut / RUN_OUT_MS)
    if (pace < 1) this.player.setPace(pace)
    const speed = this.gameSpeed * pace
    const distance = speed * toReferenceFrames(dt)
    const seconds = dt / 1000

    // On Day 5 the truck drives on the road and the lawn's edge, so they keep up with the path
    const isTruckDay = this.config.playerType === 'jet-willie'
    this.scroll(this.ground, distance)
    this.scroll(this.lawn, distance * (isTruckDay ? 1 : PACE.lawn))
    this.scroll(this.road, distance * (isTruckDay ? 1 : PACE.road))
    this.scroll(this.town, distance * PACE.town)
    this.scroll(this.hills, DRIFT * seconds)
    this.waterTower.x -= DRIFT * seconds

    for (const strip of this.strips) {
      strip.travelled += distance * strip.pace
      for (const { object, x } of strip.items) {
        object.x = Phaser.Math.Wrap(x - strip.travelled, -OUT_OF_VIEW, strip.loop - OUT_OF_VIEW)
      }
    }

    this.passTime(speed, dt)
    this.placeShadow()
    this.placeHeadlights()
    this.wade()

    // Update obstacles (pass clamped delta for timer-based spawning)
    this.obstacleSpawner.update(speed, dt)
  }

  /** What goes on whether or not Willie is running. `speed` is how fast the path goes by. */
  private passTime(speed: number, dt: number) {
    const seconds = dt / 1000
    this.pathSpeed = speed
    // The creek flows a little faster than its banks go by
    this.scroll(this.river, speed * toReferenceFrames(dt) * PACE.town + 14 * seconds)

    // Most of the clouds' speed is Willie's own
    const drift = DRIFT * WEATHER[this.config.weather].wind * (0.25 + (0.75 * speed) / this.gameSpeed)
    this.clouds.forEach(cloud => {
      cloud.x -= drift * toReferenceFrames(dt)
      if (cloud.getBounds().right < 0) cloud.x = this.config.canvasSize[0] + cloud.displayWidth / 2
    })

    // Decorative vehicles (Days 1-4 only, matching reference behavior)
    if (this.config.playerType !== 'jet-willie') this.updateTraffic(speed, seconds)

    if (this.rain.visible) {
      this.scroll(this.rain, RAINFALL * RAIN_SLANT * seconds)
      this.rain.tilePositionY -= RAINFALL * seconds * this.density
    }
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
    const under = height < 4 && !this.player.isInBackground()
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

    const { vehicle, passing } = this.traffic[this.trafficTurn]
    if (!vehicle.visible) {
      this.trafficWait -= seconds
      if (this.trafficWait <= 0) vehicle.setPosition(-vehicle.width, canvasH - LANDSCAPE.traffic).setVisible(true)
      return
    }
    // It keeps its own speed, so it pulls ahead when Willie stops
    vehicle.x += (TRAFFIC_SPEED + (this.gameSpeed - speed) * 60 * PACE.road) * seconds
    if (vehicle.x < canvasW) return

    vehicle.setVisible(false)
    // Close to the camera, so its wheels are just out of the picture
    if (passing && speed > 0) {
      passing.setPosition(canvasW + 400, canvasH + FOREGROUND + 25).setVisible(true)
      play('pass')
    }
    this.trafficTurn = (this.trafficTurn + 1) % this.traffic.length
    this.trafficWait = TRAFFIC_GAP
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
      .setVisible(true)
  }

  private placeHeadlights() {
    const { x, y, depth } = this.player
    this.headlights?.setPosition(x + HEADLAMP.x, y + HEADLAMP.y).setDepth(depth + 0.5)
  }

  private cleanupListeners() {
    gameEventEmitter.off(GameEvents.START_LEVEL, this.startLevel, this)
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
