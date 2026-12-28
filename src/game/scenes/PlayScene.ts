import Phaser from 'phaser'
import { Player } from '../objects/Player'
import { ObstacleSpawner } from '../objects/ObstacleSpawner'
import { gameEventEmitter, GameEvents, pendingLevelId, setPendingLevel } from '../events'
import { levelSprites, prepareSprite } from '../textures'
import { toReferenceFrames } from '../timing'
import { FOREGROUND, pictureSize } from '../layout'
import { GROUND_HEIGHT } from '../../art/backdrop'
import { DAY_INKS } from '../../art/palette'
import { daySprite } from '../../art/sprites'
import { getLevelById } from '../../data/levels'
import type { LevelConfig } from '../../types'

// The landscape is stacked behind everything that moves at Willie's depth or closer
const DEPTH = { sky: -20, clouds: -19, hills: -18, waterTower: -17, town: -16, road: -15, traffic: -14 }

// How far above the path each part of the landscape sits
const LANDSCAPE = { hills: 40, town: 38, road: 12, props: 27, traffic: 33 }
// Seconds between one vehicle leaving and the next arriving
const TRAFFIC_GAP = 2.5
const TRAFFIC_SPEED = 190
const PASSING_SPEED = 1600

export class PlayScene extends Phaser.Scene {
  private player!: Player
  private obstacleSpawner!: ObstacleSpawner
  private sky!: Phaser.GameObjects.Image
  private hills!: Phaser.GameObjects.TileSprite
  private town!: Phaser.GameObjects.TileSprite
  private road!: Phaser.GameObjects.TileSprite
  private ground!: Phaser.GameObjects.TileSprite
  private clouds: Phaser.GameObjects.Image[] = []
  private trees: Phaser.GameObjects.Image[] = []
  private waterTower!: Phaser.GameObjects.Image
  private fountain!: Phaser.GameObjects.Image
  private bench!: Phaser.GameObjects.Image
  private signpost!: Phaser.GameObjects.Image
  private trafficCone!: Phaser.GameObjects.Image

  // Decorative vehicles (Days 1-4 only). One at a time drives along the road, and
  // after some of them a large one rushes back past the camera.
  private traffic: { vehicle: Phaser.GameObjects.Sprite; passing?: Phaser.GameObjects.Sprite }[] = []
  private trafficTurn = 0
  private trafficWait = 0
  private shadow!: Phaser.GameObjects.Image

  private config!: LevelConfig
  private gameSpeed = 0
  private score = 0
  private isGameRunning = false
  private isDead = false
  private scoreTimer?: Phaser.Time.TimerEvent
  private collider?: Phaser.Physics.Arcade.Collider

  private jumpParticles!: Phaser.GameObjects.Particles.ParticleEmitter
  private trailParticles!: Phaser.GameObjects.Particles.ParticleEmitter

  private hitSound!: Phaser.Sound.BaseSound
  private reachSound!: Phaser.Sound.BaseSound

  constructor() {
    super('PlayScene')
  }

  create() {
    const { width, height } = pictureSize({ canvasSize: [1000, 340] })

    // Landscape, from back to front. startLevel() picks the day's textures.
    this.sky = this.add.image(0, height, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.sky)
    this.hills = this.add.tileSprite(0, height, width, 128, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.hills)
    this.town = this.add.tileSprite(0, height, width, 64, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.town)
    this.road = this.add.tileSprite(0, height, width, 32, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.road)
    this.ground = this.add.tileSprite(0, height, width, GROUND_HEIGHT, '__DEFAULT')
      .setOrigin(0, 1)
      .setDepth(10)

    // Clouds (parallax layer)
    this.clouds = [
      this.add.image(width / 2, 130, '__DEFAULT').setDepth(DEPTH.clouds),
      this.add.image(width - 80, 60, '__DEFAULT').setDepth(DEPTH.clouds),
      this.add.image(width / 4, 85, '__DEFAULT').setDepth(DEPTH.clouds),
    ]

    // Water tower (slow-drifting background decoration)
    this.waterTower = this.add.image(650, height + 85, '__DEFAULT')
      .setOrigin(0, 1)
      .setDepth(DEPTH.waterTower)

    // Background trees (matching reference positions)
    this.trees = [
      this.add.image(700, 335, '__DEFAULT').setOrigin(0, 1).setDepth(2),
      this.add.image(1000, 355, '__DEFAULT').setOrigin(0, 1).setDepth(1),
      this.add.image(600, 380, '__DEFAULT').setOrigin(0, 1).setDepth(1),
    ]

    // Background props (matching reference)
    this.fountain = this.add.image(1500, 330, 'water-fountain')
      .setOrigin(0, 1).setDepth(3)
    this.bench = this.add.image(1200, 330, 'bench')
      .setOrigin(0, 1).setDepth(1)
    this.signpost = this.add.image(900, 330, 'signpost')
      .setOrigin(0, 1).setDepth(3)
    this.trafficCone = this.add.image(1850, 330, 'traffic-cone')
      .setOrigin(0, 1).setDepth(4)

    // Player — gravity and collideWorldBounds settle it on the path
    this.shadow = this.add.image(0, 0, 'shadow').setVisible(false)
    this.player = new Player(this, 50, height)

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

    // Sounds
    this.hitSound = this.sound.add('hit', { volume: 0.2 })
    this.reachSound = this.sound.add('reach', { volume: 0.2 })

    // Input
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-SPACE', (event: KeyboardEvent) => {
        // Holding the key auto-repeats keydown; one press should be one jump
        if (!event.repeat) this.handleJump()
      })
    }
    this.input.on('pointerdown', () => this.handleJump())

    // Listen for React events
    gameEventEmitter.on(GameEvents.START_LEVEL, this.startLevel, this)
    gameEventEmitter.on(GameEvents.RESTART, this.restartLevel, this)
    gameEventEmitter.on(GameEvents.TRIVIA_ANSWERED, this.onTriviaAnswered, this)
    gameEventEmitter.on(GameEvents.PAUSE, this.onPause, this)
    gameEventEmitter.on(GameEvents.RESUME, this.onResume, this)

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

  private startLevel(levelId: number) {
    // Guard: ignore if game was destroyed (stale listener from React StrictMode)
    if (!this.scene || !this.game?.canvas) return

    const config = getLevelById(levelId)
    if (!config) return

    this.config = config
    this.gameSpeed = config.startSpeed
    this.score = 0
    this.isGameRunning = true
    this.isDead = false

    // Usually all drawn already, while the progress bar was showing
    levelSprites(config).forEach(name => prepareSprite(this, name))

    // Fit the picture to this day's dimensions. Everything is laid out in game units;
    // the camera scales them up when the canvas has more pixels than that.
    const [canvasW, canvasH] = config.canvasSize
    const { width, height } = pictureSize(config)
    const { density } = this
    if (this.scale.width !== width * density || this.scale.height !== height * density) {
      this.scale.resize(width * density, height * density)
    }
    this.cameras.main.setSize(width * density, height * density).setOrigin(0, 0).setZoom(density)
    this.physics.world.setBounds(0, 0, canvasW, canvasH)

    // Landscape, in the colours of the day
    const { day } = config
    this.sky.setTexture(daySprite('sky', day)).setPosition(0, height)
    const layers = [
      { layer: this.hills, name: 'hills', y: canvasH - LANDSCAPE.hills },
      { layer: this.town, name: 'town', y: canvasH - LANDSCAPE.town },
      { layer: this.road, name: 'road', y: canvasH - LANDSCAPE.road },
      { layer: this.ground, name: 'ground', y: canvasH + FOREGROUND },
    ]
    for (const { layer, name, y } of layers) {
      layer.setTexture(daySprite(name, day)).setPosition(0, y).setTileScale(1 / density)
      layer.width = canvasW
    }
    this.clouds.forEach((cloud, i) => cloud.setTexture(daySprite(['cloud-a', 'cloud-b', 'cloud-c'][i], day)))
    this.waterTower.setTexture(daySprite(config.waterTower, day)).setPosition(650, canvasH + 90)

    // Trees and street furniture stand on the lawn
    const trees = [['tree-maple', 700, 18], ['tree-pine', 1000, 12], ['tree-oak', 600, 16]] as const
    trees.forEach(([name, x, above], i) => this.trees[i].setTexture(daySprite(name, day)).setPosition(x, canvasH - above))
    this.fountain.setPosition(1500, canvasH - LANDSCAPE.props)
    this.bench.setPosition(1200, canvasH - LANDSCAPE.props)
    this.signpost.setPosition(900, canvasH - LANDSCAPE.props)
    this.trafficCone.setPosition(1850, canvasH - LANDSCAPE.props)

    // Vehicles and furniture take on the colour of the day's light; obstacles stay bright so they stand out
    const { ambient } = DAY_INKS[day]
    if (config.playerType !== 'jet-willie' && this.traffic.length === 0) this.traffic = this.createTraffic()
    const vehicles = this.traffic.flatMap(({ vehicle, passing }) => passing ? [vehicle, passing] : [vehicle])
    const tinted = [this.fountain, this.bench, this.signpost, this.trafficCone, ...vehicles]
    tinted.forEach(object => object.setTint(ambient))

    vehicles.forEach(vehicle => vehicle.setVisible(false))
    this.trafficTurn = 0
    this.trafficWait = 0.5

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
    this.obstacleSpawner = new ObstacleSpawner(this, config, obstacleGroup)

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

    gameEventEmitter.emit(GameEvents.GAME_STARTED, { levelId })
    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, { score: 0, target: config.objective })
  }

  private restartLevel() {
    if (!this.config) return
    this.scoreTimer?.remove()
    this.physics.resume()
    this.startLevel(this.config.id)
  }

  private handleJump() {
    if (!this.isGameRunning || this.isDead) return
    const jumped = this.player.jump()
    if (jumped) {
      // Emit particles near player feet
      const px = this.player.x + this.player.displayWidth / 2
      const py = this.config.playerType === 'jet-willie'
        ? this.player.y + 225
        : this.player.y
      this.jumpParticles.emitParticleAt(px, py)
    }
  }

  private incrementScore() {
    if (!this.isGameRunning || this.isDead) return

    this.score++
    this.gameSpeed = this.config.startSpeed + this.score * this.config.speedIncrement

    gameEventEmitter.emit(GameEvents.SCORE_CHANGED, {
      score: this.score,
      target: this.config.objective,
      jumps: this.player.getJumpCount(),
    })

    if (this.score % 100 === 0 && this.score > 0) {
      this.reachSound.play()
    }

    // Check objective
    if (this.config.objective && this.score >= this.config.objective) {
      this.onObjectiveReached()
    }
  }

  private onObjectiveReached() {
    this.isGameRunning = false
    this.scoreTimer?.remove()
    this.physics.pause()
    this.player.reachObjective()
    this.trailParticles.stop()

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
    this.hitSound.play()

    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.cameras.main.shake(160, 0.004)
    }

    gameEventEmitter.emit(GameEvents.PLAYER_DIED, {
      score: this.score,
      jumps: this.player.getJumpCount(),
      levelId: this.config.id,
    })
  }

  private onTriviaAnswered(correct: boolean) {
    if (correct) {
      this.player.celebrate()
    } else {
      this.player.sob()
    }
  }

  update(_time: number, delta: number) {
    if (!this.isGameRunning || this.isDead) return

    const width = this.config.canvasSize[0]
    const frames = toReferenceFrames(delta)

    // Scroll ground at full gameSpeed (matching original)
    this.scroll(this.ground, this.gameSpeed * frames)

    // Water tower and hills — very slow drift matching original (velocityX: -0.5 px/sec)
    this.waterTower.x -= 0.5 * (delta / 1000)
    this.scroll(this.hills, 0.5 * (delta / 1000))
    this.scroll(this.town, this.gameSpeed * 3 * (delta / 1000))
    this.scroll(this.road, this.gameSpeed * 12 * (delta / 1000))

    // Parallax clouds (matching original: IncX -0.5)
    this.clouds.forEach(cloud => {
      cloud.x -= 0.5 * frames
      if (cloud.getBounds().right < 0) {
        cloud.x = width + 30
      }
    })

    // Background trees (matching reference velocities: gameSpeed * 20/10/5)
    const treeMultipliers = [20, 10, 5]
    this.trees.forEach((tree, i) => {
      tree.x -= this.gameSpeed * treeMultipliers[i] * (delta / 1000)
      if (tree.getBounds().left < -400) {
        tree.x = width + (i === 0 ? 400 : 200)
      }
    })

    // Background props (matching reference velocities)
    this.fountain.x -= this.gameSpeed * 25 * (delta / 1000)
    if (this.fountain.getBounds().left < -400) {
      this.fountain.x = width + 500
    }
    this.bench.x -= this.gameSpeed * 20 * (delta / 1000)
    if (this.bench.getBounds().left < -200) {
      this.bench.x = width + 200
    }
    this.signpost.x -= this.gameSpeed * 18 * (delta / 1000)
    if (this.signpost.getBounds().left < -100) {
      this.signpost.x = width + 520
    }
    this.trafficCone.x -= this.gameSpeed * 24 * (delta / 1000)
    if (this.trafficCone.getBounds().left < -80) {
      this.trafficCone.x = width + 760
    }

    // Decorative vehicles (Days 1-4 only, matching reference behavior)
    if (this.config.playerType !== 'jet-willie') this.updateTraffic(delta / 1000)
    this.placeShadow()

    // Update obstacles (pass delta for timer-based spawning)
    this.obstacleSpawner.update(this.gameSpeed, delta)
  }

  /** Canvas pixels per game unit. */
  private get density(): number { return this.registry.get('density') ?? 1 }

  private scroll(layer: Phaser.GameObjects.TileSprite, distance: number) {
    // Tile positions count the texture's own pixels
    layer.tilePositionX += distance * this.density
  }

  private updateTraffic(seconds: number) {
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
    vehicle.x += TRAFFIC_SPEED * seconds
    if (vehicle.x < canvasW) return

    vehicle.setVisible(false)
    // Close to the camera, so its wheels are just out of the picture
    passing?.setPosition(canvasW + 400, canvasH + FOREGROUND + 25).setVisible(true)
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
      .setAlpha(size)
      .setDepth(this.player.depth - 1)
      .setVisible(true)
  }

  private cleanupListeners() {
    gameEventEmitter.off(GameEvents.START_LEVEL, this.startLevel, this)
    gameEventEmitter.off(GameEvents.RESTART, this.restartLevel, this)
    gameEventEmitter.off(GameEvents.TRIVIA_ANSWERED, this.onTriviaAnswered, this)
    gameEventEmitter.off(GameEvents.PAUSE, this.onPause, this)
    gameEventEmitter.off(GameEvents.RESUME, this.onResume, this)
    this.scoreTimer?.remove()
  }

  private onPause() { this.scene.pause() }
  private onResume() { this.scene.resume() }
}
