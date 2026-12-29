import Phaser from 'phaser'
import { Obstacle } from './Obstacle'
import { clampFrameDelta, toReferenceFrames } from '../timing'
import { WEATHER } from '../../art/weather'
import { prefersStillness } from '../../components/ui/Water'
import type { LevelConfig, PairPattern } from '../../types'

const ANIMATIONS: Record<string, string> = {
  'water-meter': 'floating-water-meter',
  'root-ball': 'floating-root-ball',
}
/** Hydrants bob on the spot, which is only for show. */
const animationOf = (type: string) => ANIMATIONS[type] ?? (prefersStillness() ? undefined : `bob-${type}`)

// Far enough apart to land in between
const PAIR_DISTANCES = [100, 600]
const PAIR_HEIGHTS: Record<PairPattern, readonly [first: number, second: number]> = {
  'high-first': [250, 0],
  'low-first': [0, 250],
  'level': [50, 50],
}

const POOL_SIZE = 8
const FADE_MS = 300

export class ObstacleSpawner {
  private pool: Obstacle[] = []
  private respawnTime = 0
  private isStopped = false
  private config: LevelConfig
  /** May put something else where the next obstacle would have gone. Says whether it did. */
  standIn?: (x: number) => boolean
  /** The kind of obstacle that Willie ran into last. */
  rival?: string

  constructor(
    private scene: Phaser.Scene,
    config: LevelConfig,
    public group: Phaser.Physics.Arcade.Group,
    /** Milliseconds to run before anything can appear. */
    private headStart = 0,
  ) {
    this.config = config

    for (let i = 0; i < POOL_SIZE; i++) this.addObstacle()
  }

  /** The closest that anything new can turn up, at any moment. */
  get nearestArrival(): number {
    const { canvasSize: [width], obstaclePattern, spawnRange } = this.config
    return width + (obstaclePattern === 'grouped' ? PAIR_DISTANCES : spawnRange)[0]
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
      const isGrouped = this.config.obstaclePattern === 'grouped'
      const [nearest, farthest] = isGrouped ? PAIR_DISTANCES : this.config.spawnRange
      // Right in the middle, so that there is as much room as possible on both sides
      if (this.standIn?.(this.config.canvasSize[0] + (nearest + farthest) / 2)) {
        this.respawnTime = 0
        return
      }
      if (isGrouped) {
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

    const [width, height] = this.config.canvasSize
    const distance = Phaser.Math.Between(...this.config.spawnRange)

    // Obstacles stand on the path, at the bottom of the play area
    let y = height
    if (type === 'water-meter') {
      // Original: height - enemyHeight where enemyHeight = [22, 104]
      const enemyHeight = [22, 104]
      // Low on Day 5, so it is plain which lane it is in
      y = height - enemyHeight[this.config.playerType === 'jet-willie' ? 0 : Math.floor(Math.random() * 2)]
    }

    this.place(obstacle, width + distance, y, type)

    // Day 5: randomly assign obstacle to foreground or background lane
    if (this.config.playerType === 'jet-willie') {
      obstacle.setLane(Math.random() < 0.5)
    }
  }

  private spawnGrouped() {
    const { pairs, canvasSize: [width, height] } = this.config
    const heights = PAIR_HEIGHTS[pairs[Math.floor(Math.random() * pairs.length)]]
    // Spawn each meter before fetching the next: getInactive() returns the same
    // obstacle until it is activated.
    heights.forEach((above, i) => {
      this.place(this.getInactive(), width + PAIR_DISTANCES[i], height - above, 'water-meter')
    })
  }

  private place(obstacle: Obstacle, x: number, y: number, type: string) {
    obstacle.spawn(x, y, type, animationOf(type), this.config.canvasSize[1])
    if (type === this.rival) obstacle.gloat()
  }

  private getInactive(): Obstacle {
    const inactive = this.pool.find(o => !o.active)
    return inactive ?? this.addObstacle()
  }

  private addObstacle(): Obstacle {
    const { obstacleTypes, weather } = this.config
    const obstacle = new Obstacle(this.scene, -100, -100, obstacleTypes[0], WEATHER[weather].shadows)
    this.pool.push(obstacle)
    this.group.add(obstacle)
    return obstacle
  }

  /** Gives the first hydrant that Willie is about to go over a fright. `reach` is as far as this jump takes him. */
  startleNext(from: number, reach: number) {
    if (prefersStillness()) return
    const ahead = this.pool.filter(obstacle => obstacle.active && obstacle.x + obstacle.width > from && obstacle.x < from + reach)
    const [next] = ahead.sort((a, b) => a.x - b.x)
    if (next?.canStartle()) next.startle()
  }

  /** Leaves everything where it is, so that nothing rolls on the spot. */
  halt() {
    this.pool.forEach(({ anims, kind }) => { if (kind === 'root-ball') anims.pause() })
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
