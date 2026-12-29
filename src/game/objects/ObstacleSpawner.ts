import Phaser from 'phaser'
import { Obstacle } from './Obstacle'
import { clampFrameDelta, toReferenceFrames } from '../timing'
import type { LevelConfig } from '../../types'

const ANIMATED_OBSTACLES: Record<string, { animKey: string }> = {
  'water-meter': { animKey: 'floating-water-meter' },
  'root-ball': { animKey: 'floating-root-ball' },
}

const POOL_SIZE = 8
const FADE_MS = 300

export class ObstacleSpawner {
  private pool: Obstacle[] = []
  private respawnTime = 0
  private isStopped = false
  private config: LevelConfig

  constructor(
    private scene: Phaser.Scene,
    config: LevelConfig,
    public group: Phaser.Physics.Arcade.Group,
    /** Milliseconds to run before anything can appear. */
    private headStart = 0,
  ) {
    this.config = config

    for (let i = 0; i < POOL_SIZE; i++) {
      const obstacle = new Obstacle(scene, -100, -100, config.obstacleTypes[0])
      this.pool.push(obstacle)
      group.add(obstacle)
    }
  }

  update(gameSpeed: number, delta: number) {
    const dt = clampFrameDelta(delta)
    const distance = gameSpeed * toReferenceFrames(dt)
    this.pool.forEach(obstacle => {
      if (!obstacle.active) return
      if (this.isStopped) obstacle.setAlpha(Math.max(0, obstacle.alpha - dt / FADE_MS))
      obstacle.moveLeft(distance)
      if (obstacle.isOffScreen()) { obstacle.recycle() }
    })

    if (this.isStopped) return
    if (this.headStart > 0) {
      this.headStart -= dt
      return
    }

    // Delta-based spawn timer matching original:
    // respawnTime += dt * gameSpeed * spawnRateMultiplier; spawn when >= 1500
    this.respawnTime += dt * gameSpeed * this.config.spawnRateMultiplier
    if (this.respawnTime >= 1500) {
      if (this.config.obstaclePattern === 'grouped') {
        this.spawnGrouped()
      } else {
        this.spawnSingle()
      }
      this.respawnTime = 0
    }
  }

  private spawnSingle() {
    const obstacle = this.getInactive()
    const typeIndex = Math.floor(Math.random() * this.config.obstacleTypes.length)
    const type = this.config.obstacleTypes[typeIndex]
    const animated = ANIMATED_OBSTACLES[type]

    const [width, height] = this.config.canvasSize
    const distance = Phaser.Math.Between(...this.config.spawnRange)

    // Obstacles stand on the path, at the bottom of the play area
    let y = height
    if (type === 'water-meter') {
      // Original: height - enemyHeight where enemyHeight = [22, 104]
      const enemyHeight = [22, 104]
      y = height - enemyHeight[Math.floor(Math.random() * 2)]
    } else if (type === 'root-ball') {
      y -= 60
    }

    obstacle.spawn(width + distance, y, type, animated?.animKey, height)

    // Day 5: randomly assign obstacle to foreground or background lane
    if (this.config.playerType === 'jet-willie') {
      obstacle.setLane(Math.random() < 0.5)
    }
  }

  private spawnGrouped() {
    // One meter on the ground and one up high, in either order, or two in the middle.
    // Those two are far enough apart to land in between.
    const pattern = Math.floor(Math.random() * 3)
    const heights1 = [250, 250, 50]
    const distances1 = [600, 100, 100]
    const heights2 = [0, 0, 50]
    const distances2 = [100, 600, 600]

    const [width, height] = this.config.canvasSize

    // Spawn each meter before fetching the next: getInactive() returns the same
    // obstacle until it is activated.
    this.getInactive().spawn(width + distances1[pattern], height - heights1[pattern], 'water-meter', 'floating-water-meter', height)
    this.getInactive().spawn(width + distances2[pattern], height - heights2[pattern], 'water-meter', 'floating-water-meter', height)
  }

  private getInactive(): Obstacle {
    const inactive = this.pool.find(o => !o.active)
    if (inactive) return inactive
    const obstacle = new Obstacle(this.scene, -100, -100, this.config.obstacleTypes[0])
    this.pool.push(obstacle)
    this.group.add(obstacle)
    return obstacle
  }

  /** Clears the way ahead: nothing new appears, and what is already there fades out. */
  stop() {
    this.isStopped = true
  }

  /** Destroys the pooled obstacles, which also removes them from the physics group. */
  destroy() {
    this.pool.forEach(o => o.destroy())
    this.pool = []
  }
}
