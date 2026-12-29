import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Phaser from 'phaser'
import { PlayScene } from '../../src/game/scenes/PlayScene'
import { PreloadScene } from '../../src/game/scenes/PreloadScene'
import { play } from '../../src/audio/effects'
import { gameEventEmitter, GameEvents } from '../../src/game/events'
import { addSpriteTexture } from '../../src/game/textures'
import { getLevelById } from '../../src/data/levels'
import { pixelsPerUnit, resetWebGLSupportCache } from '../../src/game/layout'
import { isOff } from '../../src/audio/settings'
import { clampFrameDelta, MAX_FRAME_DELTA_MS, toReferenceFrames } from '../../src/game/timing'

// These tests run the real Phaser engine in headless mode, stepping it by hand.
// jsdom has no canvas or image loading, so stub just enough for Phaser to boot.
vi.hoisted(() => {
  const context = new Proxy({}, {
    get: (_target, key) => {
      if (key === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) })
      if (key === 'createImageData') return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
      return () => ({})
    },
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

vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))

// Tests reach into private scene state
type Internals = any

let game: Phaser.Game | undefined
let scene: Internals
let now = 0

function step(hz: number, frames: number) {
  const delta = 1000 / hz
  for (let i = 0; i < frames; i++) {
    now += delta
    game?.headlessStep(now, delta)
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

async function boot(scenes: Phaser.Types.Scenes.SceneType[]) {
  const booted = new Phaser.Game({
    type: Phaser.HEADLESS,
    width: 1000,
    height: 340,
    banner: false,
    audio: { noAudio: true },
    physics: { default: 'arcade' },
    scene: scenes,
  })
  game = booted
  await new Promise<void>(resolve => booted.events.once('ready', () => resolve()))
  booted.loop.stop()
  now = 0
  step(60, 2)
  scene = booted.scene.getScene('PlayScene')
}

afterEach(() => {
  game?.destroy(true)
  step(60, 1) // Phaser tears down on the next step
  game = undefined
  vi.restoreAllMocks()
})

describe('PlayScene', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}) // animations aren't loaded here
    await boot([PlayScene])
  })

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

  it('keeps the truck wheels in view without moving its collision box', () => {
    Object.assign(game!.canvas, { width: 1200, height: 420 })
    startLevel(51)
    step(60, 60)
    const wheels = () => scene.player.y + 232 // lowest pixel of the truck in its frame
    expect(wheels()).toBeCloseTo(420, 0)
    expect(scene.player.body.bottom).toBeCloseTo(420, 0)

    scene.handleJump() // into the background lane, up on the road
    step(60, 90)
    expect(wheels()).toBeCloseTo(384, 0)
    expect(scene.player.body.bottom).toBeCloseTo(420, 0)

    scene.handleJump()
    step(60, 90)
    expect(wheels()).toBeCloseTo(420, 0)
    expect(scene.player.body.bottom).toBeCloseTo(420, 0)
  })

  it('moves only the picture of a far-lane obstacle, not its collision box', () => {
    startLevel(51)
    const [near, far] = [false, true].map(isBackground => {
      const obstacle = scene.obstacleSpawner.getInactive()
      obstacle.spawn(600, 420, 'obsticle-4')
      obstacle.setLane(isBackground)
      step(60, 1)
      return { picture: obstacle.y, top: obstacle.body.top, bottom: obstacle.body.bottom }
    })
    expect(far.picture).toBeLessThan(near.picture)
    expect(far.top).toBeCloseTo(near.top)
    expect(far.bottom).toBeCloseTo(near.bottom)
  })

  it('sends vehicles along the road one at a time', async () => {
    startLevel(11)
    step(60, 60) // a level doesn't wait for them
    await vi.waitFor(() => expect(scene.traffic).not.toHaveLength(0), 15000)
    scene.obstacleSpawner.update = () => {}
    const seen = new Set<Internals>()
    for (let i = 0; i < 60 * 38; i++) {
      step(60, 1)
      const driving = scene.traffic.filter((t: Internals) => t.vehicle.visible)
      expect(driving.length).toBeLessThanOrEqual(1)
      driving.forEach((t: Internals) => seen.add(t))
    }
    expect(seen.size).toBe(scene.traffic.length)

    startLevel(51) // the truck has the road to itself on Day 5
    step(60, 120)
    expect(scene.traffic.some((t: Internals) => t.vehicle.visible)).toBe(false)
  }, 20000)

  it.each([11, 51])('moves everything on a strip of ground together in level %i', levelId => {
    startLevel(levelId)
    scene.obstacleSpawner.update = () => {}
    step(60, 1)
    const lawnStrip = scene.strips.at(-1)
    const places = () => lawnStrip.items.map(({ object }: Internals) => object.x)
    const [before, lawn, road] = [places(), scene.lawn.tilePositionX, scene.road.tilePositionX]
    step(60, 6)
    const ground = levelId === 51 ? scene.road.tilePositionX - road : scene.lawn.tilePositionX - lawn
    expect(ground).toBeGreaterThan(20)
    places().forEach((x: number, i: number) => {
      // Something that has just gone round to the start of its strip has moved by its whole length too
      const moved = (before[i] - x + lawnStrip.loop) % lawnStrip.loop
      expect(moved).toBeCloseTo(ground, 3)
    })
  })

  it('lets Willie land and stop before asking the question', () => {
    startLevel(11)
    step(60, 30)
    const reached = vi.fn()
    gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, reached)
    const obstacle = scene.obstacleSpawner.getInactive()
    obstacle.spawn(700, 340, 'obsticle-4')
    scene.collider.active = true
    scene.handleJump()
    step(60, 10)

    scene.score = 399
    scene.incrementScore()
    step(60, 20)
    expect(reached).not.toHaveBeenCalled()
    step(60, 80)
    gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, reached)

    expect(reached).toHaveBeenCalledExactlyOnceWith({ score: 400, jumps: 1, levelId: 11 })
    expect(scene.isDead).toBe(false)
    expect(scene.player.onGround()).toBe(true)
    expect(scene.player.texture.key).toBe('willie-professor')
    expect(obstacle.alpha).toBe(0)

    restart()
    step(60, 30)
    expect(scene.isGameRunning).toBe(true)
    expect(scene.obstacleSpawner.pool.every((o: Internals) => o.alpha === 1)).toBe(true)
  })

  it('shows more sky and ground on a tall screen without changing the level', () => {
    startLevel(11)
    const level = () => ({ bounds: scene.physics.world.bounds.height, floor: scene.player.body.bottom, width: scene.scale.width })
    step(60, 30)
    const before = level()
    // Headless mode has no renderer to resize, so only the camera is checked
    scene.scale.resize = vi.fn()
    game!.registry.set('aspect', 2.5)
    game!.registry.set('aspect', 375 / 700)
    expect(scene.scale.resize).toHaveBeenLastCalledWith(1000, 1867)
    expect(scene.cameras.main.scrollY).toBeLessThan(-1000)
    step(60, 30)
    expect(level()).toEqual(before)
  })

  it('carries on from the last checkpoint after a bump, at the speed it had there', () => {
    const started = vi.fn()
    gameEventEmitter.on(GameEvents.GAME_STARTED, started)
    startLevel(15)
    scene.score = 949
    scene.incrementScore()
    scene.onPlayerHit()
    restart()
    expect(started).toHaveBeenLastCalledWith({ levelId: 15, from: 800 })
    expect(scene.score).toBe(800)
    expect(scene.gameSpeed).toBeCloseTo(18)

    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(started).toHaveBeenLastCalledWith({ levelId: 15, from: 0 })
    expect(scene.gameSpeed).toBe(10)
    gameEventEmitter.off(GameEvents.GAME_STARTED, started)
  })

  it.each([[11, 20], [31, 29], [41, 10], [51, 18]])('keeps level %i busy, with at least %i obstacles', (levelId, least) => {
    startLevel(levelId)
    const spawn = vi.spyOn(scene.obstacleSpawner, levelId === 41 ? 'spawnGrouped' : 'spawnSingle')
    step(60, 60 * 40)
    expect(spawn.mock.calls.length).toBeGreaterThanOrEqual(least)
  })

  it('remembers a jump asked for just before landing, but not one from long before', () => {
    startLevel(11)
    scene.obstacleSpawner.update = () => {}
    step(60, 30)
    const jumps = () => scene.player.getJumpCount()
    const untilLanding = () => { for (let i = 0; i < 90 && !scene.player.onGround(); i++) step(60, 1) }
    scene.handleJump()
    step(60, 10)
    scene.handleJump() // far too early
    untilLanding()
    step(60, 3)
    expect(jumps()).toBe(1)

    scene.handleJump()
    step(60, 1)
    while (scene.player.body.velocity.y < 0 || scene.player.y < 325) step(60, 1)
    scene.handleJump()
    expect(jumps()).toBe(2)
    step(60, 8)
    expect(jumps()).toBe(3)
    expect(scene.player.onGround()).toBe(false)
  })

  it.each([['ArrowUp', 38], ['w', 87], [' ', 32]])('jumps with the "%s" key', (key, keyCode) => {
    startLevel(11)
    step(60, 30)
    window.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode }))
    step(60, 2)
    window.dispatchEvent(new KeyboardEvent('keyup', { key, keyCode }))
    expect(scene.player.getJumpCount()).toBe(1)
  })

  it('does not accumulate obstacles across restarts', () => {
    startLevel(11)
    const group = scene.data.get('obstacleGroup')
    const initial = group.getLength()
    for (let i = 0; i < 5; i++) restart()
    expect(group.getLength()).toBe(initial)
  })

  it('has a sound for everything Willie does', () => {
    const heard = () => vi.mocked(play).mock.calls.splice(0).map(([effect]) => effect).filter(effect => effect !== 'pass')
    startLevel(21) // Day 2 has double jump, and a target of 400
    step(60, 30)
    heard()

    scene.handleJump()
    step(60, 5)
    scene.handleJump()
    expect(heard()).toEqual(['jump', 'jumpAgain'])
    step(60, 90)
    expect(heard()).toEqual(['land'])

    scene.score = 99
    scene.incrementScore()
    scene.score = 399
    scene.incrementScore()
    expect(heard()).toEqual(['milestone', 'goal'])

    restart()
    scene.onPlayerHit()
    expect(heard()).toEqual(['hit'])
    gameEventEmitter.emit(GameEvents.TRIVIA_ANSWERED, true)
    gameEventEmitter.emit(GameEvents.TRIVIA_ANSWERED, false)
    expect(heard()).toEqual(['right', 'wrong'])

    startLevel(51)
    step(60, 30)
    scene.handleJump()
    expect(heard()).toEqual(['changeLane'])

    startLevel(12) // A target of 800, so 400 is a checkpoint
    heard()
    scene.score = 399
    scene.incrementScore()
    expect(heard()).toEqual(['checkpoint'])
  })

  it('shows Willie jumping in the air and running on the ground', () => {
    startLevel(11)
    step(60, 30)
    const setTexture = vi.spyOn(scene.player, 'setTexture')
    const play = vi.spyOn(scene.player, 'play')
    scene.handleJump()
    step(60, 5)
    expect(setTexture).toHaveBeenLastCalledWith('willie-jump')
    step(60, 25)
    expect(setTexture).toHaveBeenLastCalledWith('willie-fall')

    play.mockClear()
    step(60, 40)
    expect(play).toHaveBeenNthCalledWith(1, 'willie-land')
    expect(play).toHaveBeenLastCalledWith('willie-run', true)

    // Once he has crashed he should stay that way
    scene.player.hurt()
    play.mockClear()
    step(60, 2)
    expect(setTexture).toHaveBeenLastCalledWith('willie-hurt')
    expect(play).not.toHaveBeenCalled()
  })

  it('clamps large frame delta spikes so obstacles cannot tunnel past Willie', () => {
    expect(clampFrameDelta(1000)).toBe(MAX_FRAME_DELTA_MS)
    expect(clampFrameDelta(-10)).toBe(0)
    expect(clampFrameDelta(Number.NaN)).toBe(0)
    expect(toReferenceFrames(1000)).toBeCloseTo(MAX_FRAME_DELTA_MS / (1000 / 60), 5)

    startLevel(11)
    const obstacle = scene.obstacleSpawner.getInactive()
    obstacle.spawn(50000, 340, 'obsticle-1')
    const startX = obstacle.x
    const groundStart = scene.ground.tilePositionX

    // Simulate a 1-second tab-switch stall in a single update tick
    scene.update(1000, 1000)

    const expectedDistance = scene.gameSpeed * (MAX_FRAME_DELTA_MS / (1000 / 60))
    expect(startX - obstacle.x).toBeCloseTo(expectedDistance, 2)
    expect(scene.ground.tilePositionX - groundStart).toBeCloseTo(expectedDistance, 2)
  })

  it('handles unavailable audio settings storage safely without crashing gameplay', () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError: storage unavailable')
    })
    try {
      expect(isOff('sound')).toBe(false)
      expect(isOff('music')).toBe(false)
    } finally {
      getItemSpy.mockRestore()
    }

    // Verify full gameplay actions work safely when audio playback is mocked/silent
    startLevel(11)
    step(60, 10)
    expect(() => scene.handleJump()).not.toThrow()
    scene.score = 99
    expect(() => scene.incrementScore()).not.toThrow()
    expect(() => scene.onPlayerHit()).not.toThrow()
  })

  it('releases the probe WebGL context via WEBGL_lose_context and caches detection', () => {
    resetWebGLSupportCache()
    const loseContext = vi.fn()
    const getExtension = vi.fn(() => ({ loseContext }))
    const originalGetContext = HTMLCanvasElement.prototype.getContext
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId: string) => {
      if (contextId === 'webgl') {
        return { getExtension } as unknown as WebGLRenderingContext
      }
      return null
    })
    const originalInnerWidth = window.innerWidth
    const originalDpr = window.devicePixelRatio
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 })
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })

    try {
      expect(pixelsPerUnit(1000)).toBe(2)
      expect(pixelsPerUnit(1000)).toBe(2)
      expect(spy).toHaveBeenCalledTimes(1)
      expect(getExtension).toHaveBeenCalledWith('WEBGL_lose_context')
      expect(loseContext).toHaveBeenCalledTimes(1)
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth })
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: originalDpr })
      HTMLCanvasElement.prototype.getContext = originalGetContext
      resetWebGLSupportCache()
    }
  })
})

describe('sprites', () => {
  it('draws every texture and animation the game uses', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await boot([PreloadScene, PlayScene])
    await vi.waitFor(() => {
      step(60, 1)
      expect(scene.sys.isActive()).toBe(true)
    }, { timeout: 25000, interval: 5 })
    startLevel(11)
    await vi.waitFor(() => expect(scene.traffic).not.toHaveLength(0), 15000)

    for (const levelId of [11, 21, 31, 41, 51]) {
      // Match the level's canvas up front: headless mode has no renderer to resize
      const [width, height] = getLevelById(levelId)!.canvasSize
      Object.assign(game!.canvas, { width, height })
      startLevel(levelId)
      step(60, 2)

      const shown = [...scene.children.list]
      for (const type of [...getLevelById(levelId)!.obstacleTypes, 'root-ball']) {
        const obstacle = scene.obstacleSpawner.getInactive()
        obstacle.spawn(500, 300, type)
        shown.push(obstacle)
      }
      const textures = shown.filter(object => object.texture).map(object => object.texture.key)
      for (const pose of ['hurt', 'reachObjective', 'celebrate', 'sob']) {
        scene.player[pose]()
        textures.push(scene.player.texture.key)
      }
      expect(textures).not.toContain('__MISSING')
      expect(textures).not.toContain('__DEFAULT')
    }
    expect(warn.mock.calls.filter(([message]) => /animation|texture|frame/i.test(String(message)))).toEqual([])
  }, 45000)

  it.each([1, 2])('keeps sizes the same when drawn at %ix resolution', async density => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await boot([PlayScene])
    const sizes = {
      'sky-1': [1200, 480], 'headlights': [300, 130],
      'willie': [88, 94], 'willie-jump': [88, 94], 'jet-willie': [400, 250], 'water-meter': [90, 90],
      'obsticle-1': [34, 70], 'obsticle-2': [68, 70], 'obsticle-3': [102, 70],
      'obsticle-4': [50, 96], 'obsticle-5': [100, 96], 'obsticle-6': [150, 98],
    }
    for (const [name, size] of Object.entries(sizes)) {
      if (game!.textures.exists(name)) game!.textures.remove(name)
      addSpriteTexture(game!.textures, name, density)
      const frame = game!.textures.getFrame(name, 0)
      expect([name, frame.width, frame.height]).toEqual([name, ...size])
    }
  })
})
