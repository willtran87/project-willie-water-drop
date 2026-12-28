import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { existsSync } from 'node:fs'
import Phaser from 'phaser'
import { PlayScene } from '../../src/game/scenes/PlayScene'
import { PreloadScene } from '../../src/game/scenes/PreloadScene'
import { gameEventEmitter, GameEvents } from '../../src/game/events'
import { getLevelById } from '../../src/data/levels'

// These tests run the real Phaser engine in headless mode, stepping it by hand.
// jsdom has no canvas or image loading, so stub just enough for Phaser to boot.
vi.hoisted(() => {
  const context = new Proxy({}, {
    get: (_target, key) => key === 'getImageData'
      ? () => ({ data: new Uint8ClampedArray(4) })
      : () => ({}),
    set: () => true,
  })
  HTMLCanvasElement.prototype.getContext = (() => context) as never
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    set(this: HTMLImageElement) { queueMicrotask(() => this.onload?.(new Event('load'))) },
  })
  window.focus = () => {}
})

// Phaser's source entry point needs an optional debugging package; the bundle doesn't.
vi.mock('phaser', () => import('phaser/dist/phaser.js' as string))

// Tests reach into private scene state
type Internals = any

let game: Phaser.Game
let scene: Internals
let now = 0

function step(hz: number, frames: number) {
  const delta = 1000 / hz
  for (let i = 0; i < frames; i++) {
    now += delta
    game.headlessStep(now, delta)
  }
}

function startLevel(levelId: number) {
  gameEventEmitter.emit(GameEvents.START_LEVEL, levelId)
  scene.collider.active = false // keep runs from ending early
}

function restart() {
  gameEventEmitter.emit(GameEvents.RESTART)
  scene.collider.active = false
}

function sendSpace(type: 'keydown' | 'keyup', repeat = false) {
  window.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', keyCode: 32, repeat }))
}

beforeEach(async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {}) // animations aren't loaded here
  game = new Phaser.Game({
    type: Phaser.HEADLESS,
    width: 1000,
    height: 340,
    banner: false,
    audio: { noAudio: true },
    physics: { default: 'arcade' },
    scene: [PlayScene],
  })
  await new Promise<void>(resolve => game.events.once('ready', () => resolve()))
  game.loop.stop()
  now = 0
  step(60, 2)
  scene = game.scene.getScene('PlayScene')
})

afterEach(() => {
  game.destroy(true)
  step(60, 1) // Phaser tears down on the next step
  vi.restoreAllMocks()
})

describe('PlayScene', () => {
  it('moves obstacles and ground at the same speed on every refresh rate', () => {
    startLevel(11)
    const travelled = [30, 60, 144].map(hz => {
      restart()
      const obstacle = scene.obstacleSpawner.getInactive()
      obstacle.spawn(50000, 340, 'obsticle-1')
      const groundStart = scene.ground.tilePositionX
      step(hz, hz * 2)
      return { obstacle: 50000 - obstacle.x, ground: scene.ground.tilePositionX - groundStart }
    })

    // Level 11 starts at 10px per 60fps frame, so about 1200px in two seconds
    travelled.forEach(({ obstacle, ground }) => {
      expect(obstacle).toBeGreaterThan(1190)
      expect(obstacle).toBeLessThan(1230)
      expect(ground).toBeCloseTo(obstacle, 0)
    })
  })

  it.each([[0, 0], [1, 0.4], [2, 0.9]])('spawns two separate meters for Day 4 pattern %i', (_pattern, random) => {
    startLevel(41)
    vi.spyOn(Math, 'random').mockReturnValue(random)
    scene.obstacleSpawner.spawnGrouped()

    const active = scene.obstacleSpawner.pool.filter((o: Internals) => o.active)
    expect(active).toHaveLength(2)
    expect(active[0].x).not.toBe(active[1].x)
  })

  it('jumps once per key press, even while Space is held', () => {
    startLevel(21) // Day 2 has double jump
    step(60, 30)
    sendSpace('keydown')
    for (let i = 0; i < 60; i++) {
      step(60, 2)
      sendSpace('keydown', true)
    }
    expect(scene.player.getJumpCount()).toBe(1)

    sendSpace('keyup')
    sendSpace('keydown')
    expect(scene.player.getJumpCount()).toBe(2)
  })

  it('does not accumulate obstacles across restarts', () => {
    startLevel(11)
    const group = scene.data.get('obstacleGroup')
    const initial = group.getLength()
    for (let i = 0; i < 5; i++) restart()
    expect(group.getLength()).toBe(initial)
  })

  it('preloads every texture the player can switch to', () => {
    const loaded = new Map<string, string>()
    const record = (key: string, path: string) => { loaded.set(key, path) }
    PreloadScene.prototype.preload.call({
      load: { image: record, spritesheet: record, audio: record },
    } as unknown as PreloadScene)

    const setTexture = vi.spyOn(scene.player, 'setTexture')
    for (const levelId of [11, 51]) {
      // Match the level's canvas up front: headless mode has no renderer to resize
      const [width, height] = getLevelById(levelId)!.canvasSize
      Object.assign(game.canvas, { width, height })
      startLevel(levelId)
      scene.player.hurt()
      scene.player.reachObjective()
      scene.player.celebrate()
      scene.player.sob()
    }

    const used = new Set(setTexture.mock.calls.map(([key]) => key as string))
    expect([...used].filter(key => !loaded.has(key))).toEqual([])
    expect([...loaded.values()].filter(path => !existsSync(`public/${path}`))).toEqual([])
  })
})
