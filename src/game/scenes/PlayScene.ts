import Phaser from 'phaser'
import { Player } from '../objects/Player'
import { ObstacleSpawner } from '../objects/ObstacleSpawner'
import { gameEventEmitter, GameEvents, pendingLevelId, setPendingLevel } from '../events'
import { addSpriteTexture, backdropSprites } from '../textures'
import { toReferenceFrames } from '../timing'
import { DAY_SKIES } from '../../art/backdrop'
import { getLevelById } from '../../data/levels'
import type { LevelConfig } from '../../types'

// The landscape is stacked behind everything that moves at Willie's depth or closer
const DEPTH = { sky: -20, clouds: -19, hills: -18, waterTower: -17, town: -16, road: -15, traffic: -14 }

const GROUND_HEIGHT = 32
// Height of the road's visible strip above the lawn
const ROAD_HEIGHT = 20
// Distance from the bottom of the canvas to the wheels of passing vehicles
const TRAFFIC_BOTTOM = GROUND_HEIGHT + 2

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

  // Decorative vehicles (Days 1-4 only, matching reference)
  private vroom!: Phaser.GameObjects.Sprite
  private vroomBig!: Phaser.GameObjects.Sprite
  private jetSmall!: Phaser.GameObjects.Sprite
  private jetBig!: Phaser.GameObjects.Sprite
  private meterVan!: Phaser.GameObjects.Sprite
  private utilityTruck!: Phaser.GameObjects.Sprite
  private vroomVelocity = 0
  private vroomBigVelocity = 0
  private jetSmallVelocity = 0
  private meterVanVelocity = 0
  private utilityTruckVelocity = 0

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
    const { width, height } = this.scale

    // Landscape, from back to front. startLevel() picks the day's textures.
    this.sky = this.add.image(0, height, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.sky)
    this.hills = this.add.tileSprite(0, height, width, 128, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.hills)
    this.town = this.add.tileSprite(0, height, width, 64, '__DEFAULT').setOrigin(0, 1).setDepth(DEPTH.town)
    this.road = this.add.tileSprite(0, height, width, 32, 'road').setOrigin(0, 1).setDepth(DEPTH.road)
    this.ground = this.add.tileSprite(0, height, width, GROUND_HEIGHT, 'ground')
      .setOrigin(0, 1)
      .setDepth(10)

    // Clouds (parallax layer)
    this.clouds = [
      this.add.image(width / 2, 130, 'cloud-1').setDepth(DEPTH.clouds),
      this.add.image(width - 80, 60, 'cloud-2').setDepth(DEPTH.clouds),
      this.add.image(width / 4, 85, 'cloud-3').setDepth(DEPTH.clouds),
    ]

    // Water tower (slow-drifting background decoration)
    this.waterTower = this.add.image(650, height + 85, 'water-tower-2')
      .setOrigin(0, 1)
      .setDepth(DEPTH.waterTower)

    // Background trees (matching reference positions)
    this.trees = [
      this.add.image(700, 335, 'tree-maple').setOrigin(0, 1).setDepth(2),
      this.add.image(1000, 355, 'tree-pine').setOrigin(0, 1).setDepth(1),
      this.add.image(600, 380, 'tree-oak').setOrigin(0, 1).setDepth(1),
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

    // Decorative vehicles (animated, non-colliding, matching reference)
    this.vroom = this.add.sprite(-200, 0, 'vroom-vroom_small').setDepth(DEPTH.traffic).setVisible(false)
    this.vroom.play('vroom-vroom')

    this.vroomBig = this.add.sprite(-200, 250, 'vroom-vroom_big').setDepth(200).setVisible(false)
    this.vroomBig.play('anim-vroom-big')

    this.jetSmall = this.add.sprite(-500, 0, 'jet-small').setDepth(DEPTH.traffic).setVisible(false)
    this.jetSmall.play('anim-jet-small')

    this.jetBig = this.add.sprite(-200, 245, 'jet-big').setDepth(200).setVisible(false)
    this.jetBig.play('anim-jet-big')

    this.meterVan = this.add.sprite(-1000, 0, 'meter-van').setDepth(DEPTH.traffic).setVisible(false)
    this.meterVan.play('anim-meter-van')

    this.utilityTruck = this.add.sprite(-3000, 0, 'utility-truck').setDepth(DEPTH.traffic).setVisible(false)
    this.utilityTruck.play('anim-utility-truck')

    // Player — positioned at canvas bottom, gravity + collideWorldBounds settles it
    this.player = new Player(this, 50, height)

    // Jump splash particles
    this.jumpParticles = this.add.particles(0, 0, 'droplet', {
      speed: { min: 80, max: 200 },
      angle: { min: 210, max: 330 },
      scale: { start: 0.9, end: 0.2 },
      gravityY: 500,
      lifespan: 450,
      emitting: false,
      quantity: 8,
    })
    this.jumpParticles.setDepth(98)

    // Running trail
    this.trailParticles = this.add.particles(0, 0, 'droplet', {
      speed: { min: 60, max: 130 },
      angle: { min: 190, max: 235 },
      scale: { start: 0.55, end: 0.1 },
      gravityY: 400,
      lifespan: 320,
      frequency: 90,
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

    // Resize game to match this day's dimensions (only if changed)
    const [canvasW, canvasH] = config.canvasSize
    if (this.game.canvas.width !== canvasW || this.game.canvas.height !== canvasH) {
      this.game.canvas.width = canvasW
      this.game.canvas.height = canvasH
      const renderer = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer
      if ('gl' in renderer && renderer.gl) {
        renderer.resize(canvasW, canvasH)
      }
    }
    this.cameras.main.setSize(canvasW, canvasH)
    this.physics.world.setBounds(0, 0, canvasW, canvasH)

    // Landscape for the day, fitted to the new canvas size
    const backdrop = backdropSprites(config.day)
    backdrop.forEach(name => addSpriteTexture(this.textures, name))
    const [skyTexture, hillsTexture, townTexture] = backdrop
    this.sky.setTexture(skyTexture).setPosition(0, canvasH)
    this.hills.setTexture(hillsTexture).setPosition(0, canvasH - GROUND_HEIGHT - ROAD_HEIGHT)
    this.town.setTexture(townTexture).setPosition(0, canvasH - GROUND_HEIGHT - ROAD_HEIGHT + 4)
    this.road.setPosition(0, canvasH - GROUND_HEIGHT + 32 - ROAD_HEIGHT)
    this.ground.setPosition(0, canvasH)
    for (const layer of [this.hills, this.town, this.road, this.ground]) layer.width = canvasW

    // Scenery takes on the colour of the day's light; obstacles stay bright so they stand out
    const { ambient } = DAY_SKIES[config.day]
    const scenery = [
      ...this.clouds, ...this.trees, this.waterTower, this.fountain, this.bench, this.signpost, this.trafficCone,
      this.vroom, this.jetSmall, this.meterVan, this.utilityTruck, this.road, this.ground,
    ]
    scenery.forEach(object => object.setTint(ambient))

    // Water tower — swap texture per day and reposition for canvas height
    this.waterTower.setTexture(config.waterTower)
    this.waterTower.setPosition(650, canvasH + 85)

    // Reposition trees and background props for canvas height
    // Day 5 adds +80 to y positions (1200x420 vs 1000x340)
    const yOff = config.playerType === 'jet-willie' ? 80 : 0
    this.trees[0].setPosition(700, 335 + yOff)
    this.trees[1].setPosition(1000, 355 + yOff)
    this.trees[2].setPosition(600, 380 + yOff)
    this.fountain.setPosition(1500, 330 + yOff)
    this.bench.setPosition(1200, 330 + yOff)
    this.signpost.setPosition(900, 330 + yOff)
    this.trafficCone.setPosition(1850, 330 + yOff)

    // Show/hide vehicles — Day 5 has none (reference PlayScene_51 has no vehicles)
    const showVehicles = config.playerType !== 'jet-willie'
    this.vroom.setVisible(showVehicles)
    this.vroomBig.setVisible(showVehicles)
    this.jetSmall.setVisible(showVehicles)
    this.jetBig.setVisible(showVehicles)
    this.meterVan.setVisible(showVehicles)
    this.utilityTruck.setVisible(showVehicles)

    // Reset vehicle velocities (matching reference reset on death/restart)
    this.vroomVelocity = 160
    this.vroomBigVelocity = -1600
    this.jetSmallVelocity = 250
    this.meterVanVelocity = 300
    this.utilityTruckVelocity = 400

    // Reset vehicle positions
    const trafficY = canvasH - TRAFFIC_BOTTOM
    this.vroom.setPosition(-200, trafficY - 45)
    this.vroomBig.setPosition(-200, 250)
    this.jetSmall.setPosition(-500, trafficY - 45)
    this.jetBig.setPosition(-200, 245)
    this.meterVan.setPosition(-1000, trafficY - 36)
    this.utilityTruck.setPosition(-3000, trafficY - 36)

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
      this.cameras.main.flash(200, 56, 189, 248, true)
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

    // Screen shake
    this.cameras.main.shake(200, 0.01)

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

    const width = this.scale.width
    const frames = toReferenceFrames(delta)

    // Scroll ground at full gameSpeed (matching original)
    this.ground.tilePositionX += this.gameSpeed * frames

    // Water tower and hills — very slow drift matching original (velocityX: -0.5 px/sec)
    this.waterTower.x -= 0.5 * (delta / 1000)
    this.hills.tilePositionX += 0.5 * (delta / 1000)
    this.town.tilePositionX += this.gameSpeed * 3 * (delta / 1000)
    this.road.tilePositionX += this.gameSpeed * 12 * (delta / 1000)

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
    if (this.vroom.visible) {
      this.updateVehicles(delta)
    }

    // Update obstacles (pass delta for timer-based spawning)
    this.obstacleSpawner.update(this.gameSpeed, delta)
  }

  private updateVehicles(delta: number) {
    const width = this.scale.width
    const dt = delta / 1000
    const frames = toReferenceFrames(delta)

    // vroom (small van moving right, decelerates)
    this.vroomVelocity -= 0.015 * frames
    this.vroom.x += this.vroomVelocity * dt

    // When vroom exits right, reset it and spawn vroomBig from right
    if (this.vroom.getBounds().right > width + 400) {
      this.vroom.x = -200
      this.vroomBig.x = width + 400
    }

    // vroomBig (large van zooming left, accelerates left)
    this.vroomBigVelocity -= 0.25 * frames
    this.vroomBig.x += this.vroomBigVelocity * dt

    // jetSmall (small jet moving right, decelerates)
    this.jetSmallVelocity -= 0.025 * frames
    this.jetSmall.x += this.jetSmallVelocity * dt

    // When jetSmall exits right, reset it and spawn jetBig from right
    if (this.jetSmall.getBounds().right > width + 400) {
      this.jetSmall.x = -400
      this.jetBig.x = width + 600
    }

    // jetBig (zooms left, linked to vroomBig velocity)
    this.jetBig.x += this.vroomBigVelocity * dt

    // meterVan (moves right independently, decelerates)
    this.meterVanVelocity -= 0.015 * frames
    this.meterVan.x += this.meterVanVelocity * dt
    if (this.meterVan.getBounds().right > width + 400) {
      this.meterVan.x = -1500
    }

    // utilityTruck (moves right independently, decelerates)
    this.utilityTruckVelocity -= 0.025 * frames
    this.utilityTruck.x += this.utilityTruckVelocity * dt
    if (this.utilityTruck.getBounds().right > width + 200) {
      this.utilityTruck.x = -5000
    }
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
