import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Phaser from 'phaser'
import { ROUNDS } from '../../src/game/objects/Drippy'
import { ROAD_LIFT } from '../../src/game/objects/Player'
import { PlayScene } from '../../src/game/scenes/PlayScene'
import { PreloadScene } from '../../src/game/scenes/PreloadScene'
import { play } from '../../src/audio/effects'
import { isOnBeat } from '../../src/audio/music'
import { gameEventEmitter, GameEvents, pendingScore, setPendingLevel } from '../../src/game/events'
import { addSpriteTexture, prepareSprite } from '../../src/game/textures'
import { DAY_INKS } from '../../src/art/palette'
import { DRIPPY_SPRITES } from '../../src/art/sprites'
import { WEATHER } from '../../src/art/weather'
import { getBossScore, getLevelById, getSpeed, levels } from '../../src/data/levels'
import { FAR_LANE_TINT, pictureSize, pixelsPerUnit, resetWebGLSupportCache, sunPlace, TOWER, viewWidth } from '../../src/game/layout'
import { isOff } from '../../src/settings'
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
vi.mock('../../src/audio/music', async original => ({ ...await original<object>(), isOnBeat: vi.fn(() => false) }))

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
  scene.startLevel(levelId)
  scene.collider.active = false // keep runs from ending early
}

function restart() {
  gameEventEmitter.emit(GameEvents.RESTART)
  scene.collider.active = false
  // Until Willie is running at full speed
  for (let i = 0; i < 120 && scene.player.anims.timeScale < 1 || !scene.isGameRunning; i++) step(60, 1)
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
  localStorage.clear()
})

const played = (name: string) => vi.mocked(play).mock.calls.filter(([effect]) => effect === name).length

describe('what goes on around Willie', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(play).mockClear()
    await boot([PlayScene])
  })

  const hydrantAt = (x: number, type = 'obsticle-2') => {
    const hydrant = scene.obstacleSpawner.getInactive()
    hydrant.spawn(x, 340, type, `bob-${type}`)
    return hydrant
  }

  it('gives the hydrant he jumps over a fright, once, without changing what can hit him', () => {
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    for (const name of ['obsticle-2', 'startled-obsticle-2', 'hydrant-lid']) prepareSprite(scene, name)
    const [near, next] = [hydrantAt(260), hydrantAt(420)]
    const box = () => [near.body.width, near.body.height, near.body.offset.x, near.body.offset.y]
    const before = box()
    scene.handleJump()
    expect(near.texture.key).toBe('startled-obsticle-2')
    expect(near.lids).toHaveLength(2)
    expect(next.texture.key).toBe('obsticle-2')
    expect(played('gulp')).toBe(1)
    step(60, 2)
    expect(box()).toEqual(before)

    step(60, 50)
    expect(near.texture.key).toBe('obsticle-2')
    expect(near.lids).toHaveLength(0)
    expect(played('clink')).toBe(1)
    expect(near.canStartle()).toBe(false)
    near.recycle()
    near.spawn(260, 340, 'obsticle-2')
    expect(near.canStartle()).toBe(true)
  })

  it('leaves hydrants alone that he will not reach', () => {
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    for (const name of ['obsticle-2', 'startled-obsticle-2', 'hydrant-lid']) prepareSprite(scene, name)
    const far = hydrantAt(900)
    scene.handleJump()
    expect(far.texture.key).toBe('obsticle-2')
  })

  it('knows what he bumped into, even in the middle of its fright', () => {
    startLevel(12)
    for (const name of ['obsticle-2', 'startled-obsticle-2', 'hydrant-lid']) prepareSprite(scene, name)
    const hydrant = hydrantAt(200)
    hydrant.startle()
    const died = vi.fn()
    gameEventEmitter.once(GameEvents.PLAYER_DIED, died)
    scene.onPlayerHit(hydrant)
    expect(died).toHaveBeenCalledWith(expect.objectContaining({ hitBy: 'obsticle-2' }))
    expect(hydrant.texture.key).toBe('obsticle-2')
  })

  it('puts up a rhyme beside the road, one sign at a time and in order', () => {
    startLevel(11)
    scene.obstacleSpawner.update = () => {}
    const names = [0, 1, 2, 3].map(sign => `rhyme-1-0-${sign}`)
    const up = () => scene.children.list.filter((object: Internals) => object.texture?.key.startsWith('rhyme-')).map((object: Internals) => object.texture.key)
    step(60, 90)
    expect(up()).toEqual([]) // none of them until all are painted
    names.forEach(name => prepareSprite(scene, name))
    const seen: string[] = []
    for (let i = 0; i < 60 * 12; i++) {
      step(60, 1)
      for (const name of up()) if (!seen.includes(name)) seen.push(name)
    }
    expect(seen).toEqual(names)
    startLevel(11)
    expect(up()).toEqual([])
  })

  it('gives the signs a shadow on the lawn, which goes with them', () => {
    const shadows = () => scene.children.list.filter((object: Internals) => object.texture?.key === 'shadow').length
    startLevel(11)
    scene.obstacleSpawner.update = () => {}
    for (const sign of [0, 1, 2, 3]) prepareSprite(scene, `rhyme-1-0-${sign}`)
    const before = shadows()
    step(60, 75)
    const { signs } = scene.roadSigns
    expect(signs).toHaveLength(1)
    expect(signs[0].shadow.x).toBe(signs[0].board.x)
    expect(shadows()).toBe(before + 1)
    step(60, 60 * 13)
    expect(signs[0].board.active).toBe(false)
    expect(shadows()).toBe(before)

    // Nothing beside the road has one at night
    startLevel(51)
    for (const sign of [0, 1, 2, 3]) prepareSprite(scene, `rhyme-5-0-${sign}`)
    step(60, 75)
    expect(scene.roadSigns.signs[0]).toMatchObject({ shadow: undefined })
  })

  it('opens a flower when he lands on the beat, and only then', () => {
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    for (const kind of [0, 1, 2]) prepareSprite(scene, `bloom-${kind}`)
    const flowers = () => scene.strips[3].items.filter(({ object }: Internals) => object.texture.key.startsWith('bloom-')).length
    const hop = () => { scene.handleJump(); step(60, 45) }
    hop()
    expect([flowers(), played('cymbal')]).toEqual([0, 0])
    vi.mocked(isOnBeat).mockReturnValue(true)
    hop()
    hop()
    expect([flowers(), played('cymbal')]).toEqual([2, 2])
    // The lawn has its limits
    for (let i = 0; i < 20; i++) hop()
    expect([flowers(), played('cymbal')]).toEqual([18, 22])
    vi.mocked(isOnBeat).mockReturnValue(false)
  })

  it('sends a snowplow along the road once in a while, between the others', async () => {
    startLevel(11)
    await vi.waitFor(() => expect(scene.traffic).not.toHaveLength(0), 15000)
    prepareSprite(scene, 'snowplow')
    scene.obstacleSpawner.update = () => {}
    scene.trafficTurn = 1
    scene.plowTurn = 1
    const order: string[] = []
    for (let i = 0; i < 60 * 25; i++) {
      step(60, 1)
      const driving = [...scene.traffic.map((t: Internals) => t.vehicle), scene.plow].filter(vehicle => vehicle?.visible)
      expect(driving.length).toBeLessThanOrEqual(1)
      if (driving[0] && order[order.length - 1] !== driving[0].texture.key) order.push(driving[0].texture.key)
    }
    expect(order.slice(0, 2)).toEqual(['snowplow', 'meter-van'])
    expect(order.filter(name => name === 'snowplow')).toHaveLength(1)
  }, 20000)

  it('honks when the bird turns out to be a goose', () => {
    startLevel(11)
    prepareSprite(scene, 'goose')
    prepareSprite(scene, 'bird')
    vi.spyOn(Math, 'random').mockReturnValue(0.1)
    scene.birdWait = 0
    step(60, 60 * 4)
    expect(scene.bird.anims.getName()).toBe('goose')
    expect(played('honk')).toBeGreaterThan(0)

    // It flies on over a sign, but lets the player read
    vi.mocked(play).mockClear()
    scene.onPlayerHit()
    scene.bird.x = scene.honkAt + 5
    step(60, 60)
    expect(scene.bird.x).toBeLessThan(scene.honkAt + 280)
    expect(played('honk')).toBe(0)
  })

  it('has somebody look out of the creek, where there is one', () => {
    startLevel(31)
    prepareSprite(scene, 'periscope')
    scene.periscopeWait = 0
    for (let i = 0; i < 30 && !scene.periscope.visible; i++) step(60, 1)
    expect(scene.periscope.visible).toBe(true)
    step(60, 60 * 4)
    expect(scene.periscope.visible).toBe(false)
    startLevel(11)
    scene.periscopeWait = 0
    step(60, 30)
    expect(scene.periscope.visible).toBe(false)
  })

  describe('the runaway rubber duck', () => {
    const letLoose = (levelId: number) => {
      for (const name of ['runaway-duck', 'rubber-duck']) prepareSprite(scene, name)
      startLevel(levelId)
      const caught = vi.fn()
      gameEventEmitter.once(GameEvents.DUCK_CAUGHT, caught)
      return caught
    }

    it.each([11, 21, 31, 41, 51])('takes the place of one obstacle, and gets to Willie before the target on level %i', levelId => {
      letLoose(levelId)
      scene.duckDue = 30 // the latest it can be
      step(60, 1) // the truck is in its place from the first step on
      const reach = scene.player.body.right + 42
      for (let i = 0; i < 60 * 12 && !(scene.duck.visible && scene.duck.x < reach); i++) {
        const others = scene.obstacleSpawner.pool.filter((o: Internals) => o.active).length
        const wasLoose = scene.duck.visible
        step(60, 1)
        if (wasLoose || !scene.duck.visible) continue
        expect(scene.obstacleSpawner.pool.filter((o: Internals) => o.active).length).toBeLessThanOrEqual(others)
      }
      expect(scene.duck.visible).toBe(true)
      expect(scene.score).toBeLessThan(97)
    })

    it('leaves room to land after a jump at it, at any speed', () => {
      for (const levelId of [11, 15, 25, 35]) {
        letLoose(levelId)
        scene.score = getLevelById(levelId)!.objective! - 90
        scene.gameSpeed = getSpeed(getLevelById(levelId)!, scene.score)
        scene.duckDue = 0
        let nearest = Infinity
        for (let i = 0; i < 60 * 6; i++) {
          step(60, 1)
          if (!scene.duck.visible) continue
          for (const o of scene.obstacleSpawner.pool) if (o.active) nearest = Math.min(nearest, Math.abs(o.x + o.width / 2 - scene.duck.x))
        }
        // Half a jump, and half of the widest obstacle
        expect(nearest).toBeGreaterThan((scene.player.airTime / 2) * 60 * scene.gameSpeed + 75)
      }
    })

    it('is caught by jumping at it, and not by running under it', () => {
      const caught = letLoose(12)
      scene.obstacleSpawner.update = () => {}
      scene.duckDue = 0
      expect(scene.releaseDuck(400)).toBe(true)
      step(60, 60)
      expect(caught).not.toHaveBeenCalled()
      expect(scene.duck.visible).toBe(false)
      // It tries again later on, but not straight away
      expect(scene.releaseDuck(400)).toBe(false)
      scene.score = scene.duckDue
      expect(scene.releaseDuck(400)).toBe(true)
      step(60, 12)
      scene.handleJump()
      step(60, 25)
      expect(caught).toHaveBeenCalledWith({ levelId: 12 })
      expect(played('squeak')).toBe(1)
      scene.score = 5000
      expect(scene.releaseDuck(400)).toBe(false)
    })

    it('is only caught by the truck in its own lane', () => {
      const caught = letLoose(52)
      scene.obstacleSpawner.update = () => {}
      scene.duck.release(700, 420, 'far')
      step(60, 60)
      expect(caught).not.toHaveBeenCalled()
      scene.duck.release(700, 420, 'near')
      step(60, 60)
      expect(caught).toHaveBeenCalledTimes(1)
    })

    it('stays away once it has been caught, and from bonus runs', () => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ progress: {}, ducks: [12] }))
      letLoose(12)
      expect(scene.duckDue).toBe(Infinity)
      startLevel(16)
      expect(scene.duckDue).toBe(Infinity)
      startLevel(13)
      expect(scene.duckDue).toBeLessThanOrEqual(30)
    })
  })

  describe('when he is not liquid', () => {
    const peak = (presses: number[]) => {
      let highest = 0
      for (let i = 0; i < 400; i++) {
        if (presses.includes(i)) scene.handleJump()
        step(60, 1)
        highest = Math.max(highest, 340 - scene.player.body.bottom)
        if (i > 0 && scene.player.onGround()) return { highest, frames: i }
      }
      throw new Error('He never came down')
    }

    it('drops out of the air as ice, but jumps again if he is about to land anyway', () => {
      startLevel(16)
      scene.obstacleSpawner.update = () => {}
      step(60, 5)
      const whole = peak([0])
      expect(whole.highest).toBeGreaterThan(230)
      step(60, 5)
      const cut = peak([0, 12])
      expect(cut.frames).toBeLessThan(whole.frames - 12)
      expect(played('plunge')).toBe(1)
      step(60, 2)
      expect(played('slam')).toBe(1)

      vi.mocked(play).mockClear()
      peak([0, whole.frames - 4])
      step(60, 3)
      expect(played('plunge')).toBe(0)
      expect(scene.player.onGround()).toBe(false)
    })

    it('floats on three puffs as steam, and gets them back when he lands', () => {
      startLevel(26)
      scene.obstacleSpawner.update = () => {}
      step(60, 5)
      const single = peak([0])
      step(60, 3)
      const floated = peak([0, 25, 50, 75, 100, 125])
      expect(floated.frames).toBeGreaterThan(single.frames * 2.5)
      expect(played('puff')).toBe(5)
      step(60, 3)
      expect(peak([0, 25, 50, 75, 100]).frames).toBe(floated.frames)
    })

    it('still clears the widest hydrants with a single jump, and fits under a high meter', () => {
      for (const levelId of [16, 26]) {
        startLevel(levelId)
        scene.obstacleSpawner.update = () => {}
        step(60, 5)
        expect(scene.player.body.height).toBeLessThan(104)
        const { left, right } = scene.player.body
        // 98 units high and 140 wide, coming at the slowest pace there is
        let clear = 0
        scene.handleJump()
        for (let i = 0; i < 80; i++) {
          step(60, 1)
          if (340 - scene.player.body.bottom > 98) clear++
        }
        expect(clear * 10).toBeGreaterThan(140 + right - left + 60)
      }
    })

    it('moves like water again on every other level', () => {
      startLevel(26)
      startLevel(21)
      scene.obstacleSpawner.update = () => {}
      step(60, 5)
      expect([scene.player.body.height, scene.player.body.gravity.y]).toEqual([88, 5000])
      expect(peak([0]).highest).toBeGreaterThan(230)
      expect(played('jump')).toBe(1)
    })
  })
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

  it.each([[43, 0, [90, 340]], [43, 0.9, [340, 90]], [45, 0.9, [290, 290]]])('spawns two separate meters on level %i for a roll of %d', (levelId, random, heights) => {
    startLevel(levelId)
    vi.spyOn(Math, 'random').mockReturnValue(random)
    scene.obstacleSpawner.spawnGrouped()

    const active = scene.obstacleSpawner.pool.filter((o: Internals) => o.active)
    expect(active).toHaveLength(2)
    expect(active[1].x - active[0].x).toBe(500)
    expect(active.map((o: Internals) => o.y)).toEqual(heights)
  })

  it('keeps everything on Day 5 down in its lane', () => {
    startLevel(55)
    const [, height] = getLevelById(55)!.canvasSize
    for (let i = 0; i < 60; i++) {
      scene.obstacleSpawner.spawnSingle()
      const obstacle = scene.obstacleSpawner.pool.find((o: Internals) => o.active)
      expect(height - obstacle.y - (obstacle.getData('isBackground') ? ROAD_LIFT : 0)).toBeLessThanOrEqual(22)
      obstacle.recycle()
    }
  })

  it('brings the weather with each level, and clears it up for the next', () => {
    startLevel(15)
    expect(scene.rain.visible).toBe(true)
    expect(scene.sun.alpha).toBe(0)
    expect(scene.puddles).not.toHaveLength(0)
    step(60, 30)
    startLevel(21)
    expect(scene.rain.visible).toBe(false)
    expect(scene.sun.alpha).toBe(1)
    expect(scene.puddles).toHaveLength(0)
  })

  it('splashes once in each puddle', () => {
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    vi.mocked(play).mockClear()
    const splash = vi.spyOn(scene.jumpParticles, 'emitParticleAt')
    for (let i = 0; i < 600 && scene.strips[0].travelled < 1000; i++) step(60, 1)
    expect(splash).toHaveBeenCalledTimes(1)
    expect(vi.mocked(play).mock.calls.filter(([effect]) => effect === 'splash')).toHaveLength(1)
  })

  it('keeps the rain, the clouds and the traffic going after a bump, but not what stands in the way', async () => {
    startLevel(15)
    await vi.waitFor(() => expect(scene.traffic).not.toHaveLength(0))
    scene.plowTurn = null
    step(60, 90)
    const roots = scene.obstacleSpawner.pool[0]
    roots.spawn(500, 340, 'root-ball', 'floating-root-ball')
    step(60, 2)
    const { vehicle } = scene.traffic[scene.trafficTurn]
    expect(vehicle.visible).toBe(true)
    const look = () => ({ rain: scene.rain.tilePositionY, cloud: scene.clouds[2].x, van: vehicle.x, path: scene.ground.tilePositionX, roots: [roots.x, roots.frame.name] })

    scene.onPlayerHit()
    const before = look()
    step(60, 30)
    const after = look()
    expect(after.rain).toBeLessThan(before.rain)
    expect(after.cloud).toBeLessThan(before.cloud)
    expect(after.van).toBeGreaterThan(before.van)
    expect(after.path).toBe(before.path)
    expect(after.roots).toEqual(before.roots)
    // The splashes were carried along by the path
    expect(scene.pathSpeed).toBe(0)

    gameEventEmitter.emit(GameEvents.PAUSE)
    step(60, 2)
    const paused = look()
    step(60, 30)
    expect(look()).toEqual(paused)
  })

  it.each([15, 51])('starts closer on a phone held upright, and always leaves time to react on level %i', levelId => {
    const level = getLevelById(levelId)!
    const front = level.playerType === 'jet-willie' ? 500 : 104
    const [width] = level.canvasSize
    const views = Array.from({ length: 50 }, (_, i) => {
      const speed = 10 + i * 0.36
      const view = viewWidth(level, 390 / 844, speed)
      if (view < width) expect((view - front) / (speed * 60)).toBeGreaterThanOrEqual(0.69)
      return view
    })
    expect(views[0]).toBeLessThan(width)
    expect(views.at(-1)).toBe(width)
    expect([...views].sort((a, b) => a - b)).toEqual(views)
    expect(viewWidth(level, 1.8, 10)).toBe(width)
  })

  it('steps back as a level speeds up', () => {
    game!.registry.set('aspect', 390 / 844)
    startLevel(15)
    const closest = scene.view
    const animate = vi.fn()
    Object.assign(game!.canvas, { animate })
    game!.registry.set('aspect', 395 / 844)
    game!.registry.set('aspect', 390 / 844)
    expect(animate).not.toHaveBeenCalled()
    scene.score = 199
    scene.incrementScore()
    expect(animate).toHaveBeenCalledOnce()
    expect(scene.view).toBeGreaterThan(closest)
    expect(scene.view).toBe(viewWidth(scene.config, 390 / 844, getSpeed(scene.config, 400)))
    restart()
    expect(scene.view).toBeGreaterThan(closest)
    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(scene.view).toBe(closest)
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

  it('keeps the truck in front of the grass until its wheels are clear of it', () => {
    startLevel(51)
    step(60, 30)
    scene.obstacleSpawner.update = () => {}
    const grass = 420 - 27 // where it meets the road
    for (const isLeaving of [true, false]) {
      scene.handleJump()
      let changes = 0
      for (let i = 0, last = scene.player.depth; i < 60; i++) {
        step(60, 1)
        if (scene.player.depth !== last) changes++
        last = scene.player.depth
        if (scene.player.depth < scene.lawn.depth) expect(scene.player.y + 232).toBeLessThan(grass)
        expect(scene.shadow.depth).toBeLessThan(scene.player.depth)
      }
      expect(changes).toBe(1)
      expect(scene.player.isOnRoad()).toBe(isLeaving)
      expect(scene.player.tintTopLeft).toBe(isLeaving ? FAR_LANE_TINT : 0xffffff)
    }
  })

  it.each([11, 21, 31, 41])('stands things on the grass, between Willie and the traffic, on level %i', levelId => {
    startLevel(levelId)
    const { items } = scene.strips.at(-1)
    expect(items.length).toBeGreaterThan(0)
    for (const { object } of items) {
      expect(object.depth).toBeGreaterThan(scene.lawn.depth)
      expect(object.depth).toBeLessThan(scene.ground.depth)
      // On the grass itself, which shows between 12 and 27 units above the path
      expect(340 - object.y).toBeGreaterThan(12)
      expect(340 - object.y).toBeLessThan(27)
    }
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
    scene.plowTurn = null
    const seen = new Set<Internals>()
    for (let i = 0; i < 60 * 38; i++) {
      step(60, 1)
      const driving = scene.traffic.filter((t: Internals) => t.vehicle.visible)
      expect(driving.length).toBeLessThanOrEqual(1)
      driving.forEach((t: Internals) => {
        seen.add(t)
        expect(scene.trafficShadow.depth).toBeLessThan(t.vehicle.depth)
      })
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

    scene.score = 99
    scene.incrementScore()
    step(60, 20)
    expect(reached).not.toHaveBeenCalled()
    step(60, 80)
    gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, reached)

    expect(reached).toHaveBeenCalledExactlyOnceWith({ score: 100, jumps: 1, levelId: 11 })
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
    // Upright, it starts closer, in the same proportions
    expect(scene.scale.resize).toHaveBeenLastCalledWith(scene.view, Math.round(scene.view * 1.867))
    expect(scene.view).toBeLessThan(1000)
    expect(scene.cameras.main.scrollY).toBeLessThan(-600)
    step(60, 30)
    expect(level()).toEqual(before)
  })

  it.each([0.42, 0.46, 0.56])('keeps the sun between the score and the water tower on a phone of shape %s', aspect => {
    for (const level of levels) {
      const { sun } = DAY_INKS[level.day]
      const view = viewWidth(level, aspect, level.startSpeed)
      const { width, height, headroom, grandeur } = pictureSize(level, aspect)
      const { x, y } = sunPlace(level, aspect, view, { ...sun, x: sun.x + WEATHER[level.weather].sunShift })
      const face = sun.r * grandeur
      expect(x - face).toBeGreaterThan(0)
      expect(x + face).toBeLessThan(view)
      // The row with the score is a sixth as high as the phone is wide
      expect(y - face).toBeGreaterThan(height - headroom - (height * view) / width + view / 6)
      const isAbove = y + face < level.canvasSize[1] + TOWER.sunk - TOWER.height * grandeur
      const isBeside = x + face < view - TOWER.width * grandeur
      expect(isAbove || isBeside).toBe(true)
    }
  })

  it('leaves the sun where it was on a wide screen', () => {
    const { sun } = DAY_INKS[1]
    expect(sunPlace(levels[0], undefined, 1000, sun)).toEqual({ x: sun.x, y: sun.y })
  })

  it('has grass at the bottom of a tall picture only', () => {
    game!.registry.set('aspect', 0.46)
    startLevel(11)
    expect(scene.meadow.visible).toBe(true)
    game!.registry.set('aspect', 2.6)
    expect(scene.meadow.visible).toBe(false)
  })

  it.each([undefined, 0.46, 2.2, 3])('keeps the plants along the bottom edge clear of the path, in a picture of shape %s', aspect => {
    game!.registry.set('aspect', aspect)
    startLevel(11)
    const { fringe } = scene
    if (fringe.visible) expect(fringe.y - fringe.height).toBeGreaterThanOrEqual(340 + 21)
    expect(fringe.visible).toBe(aspect !== 3)
  })

  it('makes whatever he ran into hop with glee', async () => {
    startLevel(11)
    const hydrant = scene.obstacleSpawner.pool[0]
    hydrant.spawn(500, 340, 'obsticle-1')
    const died = vi.fn()
    gameEventEmitter.once(GameEvents.PLAYER_DIED, died)
    scene.onPlayerHit(hydrant)
    expect(died).toHaveBeenCalledWith(expect.objectContaining({ levelId: 11, hitBy: 'obsticle-1' }))
    // Movements like this one go by the real time
    await vi.waitFor(() => {
      step(60, 1)
      expect(hydrant.y).toBeLessThan(335)
    }, { timeout: 3000, interval: 10 })
  })

  it('carries on from the last checkpoint after a bump, at the speed it had there', () => {
    const started = vi.fn()
    gameEventEmitter.on(GameEvents.GAME_STARTED, started)
    startLevel(15)
    scene.score = 449
    scene.incrementScore()
    scene.onPlayerHit()
    gameEventEmitter.emit(GameEvents.RESTART)
    expect(started).toHaveBeenLastCalledWith({ levelId: 15, from: 400 })
    expect(scene.score).toBe(400)
    expect(scene.gameSpeed).toBeCloseTo(getSpeed(scene.config, 400))

    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(started).toHaveBeenLastCalledWith({ levelId: 15, from: 0 })
    expect(scene.gameSpeed).toBe(scene.config.startSpeed)
    gameEventEmitter.off(GameEvents.GAME_STARTED, started)
  })

  it.each([[12, 10], [32, 14], [42, 5], [52, 9]])('keeps level %i busy, with at least %i obstacles', (levelId, least) => {
    startLevel(levelId)
    const spawn = vi.spyOn(scene.obstacleSpawner, levelId === 42 ? 'spawnGrouped' : 'spawnSingle')
    step(60, 60 * 20)
    expect(spawn.mock.calls.length).toBeGreaterThanOrEqual(least)
  })

  it.each([[25, false], [15, true], [55, false]])('waits for the water to drain before going back into level %i (from the start: %s)', (levelId, fromStart) => {
    startLevel(levelId)
    step(60, 30)
    scene.score = 430
    if (fromStart) scene.onPause()
    else scene.onPlayerHit()
    step(60, 5)

    gameEventEmitter.emit(GameEvents.RESTART, fromStart)
    const from = fromStart ? 0 : 400
    const before = scene.ground.tilePositionX
    step(60, 36) // 600 ms, while the water takes 650
    expect(scene.score).toBe(from)
    expect(scene.ground.tilePositionX).toBe(before)
    expect(scene.player.onGround()).toBe(true)
    sendSpace('keydown')
    sendSpace('keyup')
    expect(scene.player.getJumpCount()).toBe(0)

    // Then he gets up to speed, rather than setting off at a run
    step(60, 6)
    const start = scene.ground.tilePositionX - before
    expect(scene.isGameRunning).toBe(true)
    step(60, 60)
    const travelled = scene.ground.tilePositionX
    step(60, 6)
    expect(start).toBeGreaterThan(0)
    expect(start).toBeLessThan((scene.ground.tilePositionX - travelled) / 2)
    expect(scene.score).toBeGreaterThan(from + 8)
    expect(scene.score).toBeLessThan(from + 13)
  })

  it.each([[15, false], [15, true]])('stands still while the water drains, even after a jump in level %i (from the start: %s)', (levelId, fromStart) => {
    startLevel(levelId)
    step(60, 30)
    sendSpace('keydown')
    sendSpace('keyup')
    step(60, 4)
    expect(scene.player.body.velocity.y).toBeLessThan(0)
    if (fromStart) scene.onPause()
    else scene.onPlayerHit()
    gameEventEmitter.emit(GameEvents.RESTART, fromStart)
    const ground = scene.player.y
    for (let i = 0; i < 30; i++) {
      step(60, 1)
      expect(Math.abs(scene.player.y - ground)).toBeLessThan(2)
    }
  })

  it('has a clear run up to a question that is still to be answered', async () => {
    game?.destroy(true)
    step(60, 1)
    const reached = vi.fn()
    gameEventEmitter.once(GameEvents.OBJECTIVE_REACHED, reached)
    setPendingLevel(55, 480)
    await boot([PlayScene])
    const spawn = vi.spyOn(scene.obstacleSpawner, 'spawnSingle')
    step(60, 60 * 5)
    expect(spawn).not.toHaveBeenCalled()
    expect(reached).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ score: 500, levelId: 55 }))
    expect(pendingScore).toBe(0)
  })

  it('sets off at once when a level opens, since it is already full of water', () => {
    startLevel(11)
    expect(scene.isGameRunning).toBe(true)
    step(60, 1)
    expect(scene.player.anims.timeScale).toBe(1)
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
    startLevel(21) // Day 2 has double jump, and a target of 100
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
    expect(heard()).toEqual(['goal'])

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

    startLevel(12) // A target of 200, so 100 is a checkpoint
    heard()
    scene.score = 99
    scene.incrementScore()
    expect(heard()).toEqual(['checkpoint'])

    startLevel(26) // Bonus runs have no checkpoints
    heard()
    scene.score = 99
    scene.incrementScore()
    expect(heard()).toEqual(['milestone'])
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

  it('keeps the room around Willie out of where he stands and what he hits', () => {
    startLevel(11)
    step(60, 30)
    const { player } = scene
    const { x, y, width, height } = player.body
    expect([x - player.x, player.y - y, width, height]).toEqual([21, 89, 54, 88])
    scene.handleJump()
    step(60, 5)
    expect([player.body.x - player.x, player.body.width, player.body.height]).toEqual([21, 54, 88])
  })

  it('somersaults on a second jump in the air, but not on the first', () => {
    startLevel(21)
    step(60, 30)
    const play = vi.spyOn(scene.player, 'play')
    scene.handleJump()
    step(60, 5)
    expect(play).not.toHaveBeenCalledWith('willie-spin')
    scene.handleJump()
    expect(play).toHaveBeenLastCalledWith('willie-spin')
    step(60, 5)
    expect(scene.player.anims.getName()).toBe('willie-spin')
    step(60, 60)
    expect(scene.player.anims.getName()).toBe('willie-run')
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

describe('Drippy', () => {
  // Where Willie's feet are, and how far ahead his front is
  const [MIDDLE, FRONT] = [98, 125]
  const events = { boss: vi.fn(), died: vi.fn(), reached: vi.fn() }

  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(play).mockClear()
    Object.values(events).forEach(listener => listener.mockClear())
    gameEventEmitter.on(GameEvents.BOSS_CHANGED, events.boss)
    gameEventEmitter.on(GameEvents.PLAYER_DIED, events.died)
    gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, events.reached)
    await boot([PlayScene])
  })

  afterEach(() => {
    gameEventEmitter.off(GameEvents.BOSS_CHANGED, events.boss)
    gameEventEmitter.off(GameEvents.PLAYER_DIED, events.died)
    gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, events.reached)
  })

  const draw = () => Object.keys(DRIPPY_SPRITES).forEach(name => prepareSprite(scene, name))
  const meet = () => {
    scene.startLevel(15, 400)
    draw()
    step(60, 2)
  }
  /** Seconds until the path has brought something to Willie. */
  const until = (x: number, to = FRONT) => (x - to) / (scene.pathSpeed * 60)
  const onPath = () => scene.drippy.drips.filter((drip: Internals) => drip.fall === undefined && drip.hop === undefined && drip.sprite.x > MIDDLE)
  const hopOver = () => { if (onPath().some(({ sprite }: Internals) => until(sprite.x) < 0.16)) scene.handleJump() }
  const landOnHandle = () => { if (scene.drippy.phase === 'waiting' && until(scene.drippy.x, MIDDLE) < 0.5) scene.handleJump() }
  /** Plays on, doing as told in every frame, until something is true. Says how many seconds that took. */
  const playOn = (isDone: () => boolean, ...moves: (() => void)[]) => {
    for (let frame = 0; frame < 60 * 60; frame++) {
      if (isDone()) return frame / 60
      if (scene.player.onGround()) moves.forEach(move => move())
      step(60, 1)
    }
    throw new Error('It took more than a minute.')
  }

  it('waits at the last checkpoint of the first stop, and nowhere else so far', () => {
    expect(levels.filter(({ boss }) => boss).map(({ id }) => id)).toEqual([15])
    expect(getBossScore(getLevelById(15)!)).toBe(400)
    expect(getBossScore(getLevelById(25)!)).toBe(Infinity)

    scene.startLevel(15, 400)
    // Not before he has been drawn. The score waits for him.
    step(60, 60)
    expect(scene.drippy).toBeUndefined()
    expect(scene.score).toBe(400)
    draw()
    step(60, 1)
    expect(scene.drippy).toBeDefined()
    expect(events.boss).toHaveBeenCalledExactlyOnceWith({ turns: 0, of: 3 })
  })

  it('is fixed in under a minute by hopping and landing, and then comes the question', () => {
    meet()
    const scores: number[] = []
    let turns = 0
    const seconds = playOn(() => events.reached.mock.calls.length > 0, hopOver, landOnHandle, () => {
      if (scene.drippy.turns > turns) { turns++; scores.push(scene.score) }
    })
    expect(seconds).toBeGreaterThan(30)
    expect(seconds).toBeLessThan(60)
    expect(scores).toEqual([433, 467, 500])
    expect(events.boss.mock.calls.map(([{ turns }]) => turns)).toEqual([0, 1, 2, 3])
    expect(events.reached).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ score: 500, levelId: 15 }))
    expect(events.died).not.toHaveBeenCalled()
    expect([played('bump'), played('tighten'), played('relief')]).toEqual([0, 4, 1])
    expect(scene.drippy.body.texture.key).toBe('drippy-fixed')
  })

  it('shows how it is done before it counts', () => {
    meet()
    playOn(() => scene.drippy.phase === 'teaching')
    playOn(() => played('tighten') === 1)
    expect(scene.drippy.body.texture.key).toBe('drippy-squeezed')
    expect(scene.drippy.turns).toBe(0)
    playOn(() => scene.drippy.phase === 'dripping')
    expect(scene.score).toBe(400)
    expect(scene.drippy.body.texture.key).toBe('drippy-cheeky')
  })

  it('only laughs at a bump, and starts the round again a little easier', () => {
    meet()
    playOn(() => scene.drippy.turns === 1, hopOver, landOnHandle)
    playOn(() => scene.drippy.phase === 'dripping', hopOver)
    step(60, 90)
    const speed = scene.drippy.speed
    playOn(() => scene.drippy.isLaughing)
    expect(played('bump')).toBe(1)
    // He can't jump until he is back on his feet
    const jumps = scene.player.getJumpCount()
    scene.handleJump()
    expect(scene.player.getJumpCount()).toBe(jumps)
    step(60, 3)
    expect(scene.pathSpeed).toBe(0)

    playOn(() => !scene.drippy.isLaughing)
    expect(scene.drippy).toMatchObject({ phase: 'dripping', dripped: 1, turns: 1 })
    step(60, 60)
    expect(scene.pathSpeed).toBeGreaterThan(0)
    expect(scene.drippy.speed).toBeLessThan(speed)
    expect(scene.isGameRunning).toBe(true)
    expect(events.died).not.toHaveBeenCalled()
    expect(scene.score).toBe(433)
  })

  it('can be bumped into for as long as anyone likes, without the run ever ending', () => {
    meet()
    playOn(() => played('bump') === 3)
    playOn(() => played('bump') === 8, hopOver)
    expect(scene.drippy.turns).toBe(0)
    // Slower still would only make the drips harder to hop over
    expect(scene.drippy.speed).toBeGreaterThan(ROUNDS[0].speed * 0.74)
    expect(events.died).not.toHaveBeenCalled()
    expect(scene.isGameRunning).toBe(true)
    // And he is still there to be fixed
    playOn(() => scene.drippy.turns === 1, hopOver, landOnHandle)
  })

  it.each([0, 1, 2])('leaves plenty of room to land on his handle, and to hop over a drip, in round %i', round => {
    meet()
    const { drippy } = scene
    playOn(() => drippy.phase === 'dripping')
    Object.assign(drippy, { turns: round, speed: ROUNDS[round].speed, drips: [] })
    const distance = ROUNDS[round].speed
    // His feet, one frame at a time, from the moment he jumps
    const feet = (frame: number) => Math.min(340, 340 - 1600 * (frame / 60) + 2500 * (frame / 60) ** 2)
    const runner = (frame: number) => ({ left: 71, right: 125, feet: feet(frame), isFalling: frame / 60 > 0.32 && feet(frame) < 340 })
    const timings = Array.from({ length: 60 }, (_, i) => i)
    const lands = timings.filter(ahead => {
      Object.assign(drippy, { turns: round, height: 114, x: MIDDLE + ahead * distance })
      for (let frame = 0; frame < 60; frame++) {
        const outcome = drippy.meet(runner(frame))
        if (outcome) return outcome === 'tightened'
        drippy.x -= distance
      }
      return false
    })
    expect(lands.length / 60).toBeGreaterThan(0.4)
    const clears = timings.filter(ahead => {
      const drip = { sprite: { x: FRONT + 20 + ahead * distance, width: 72, destroy: () => {} } }
      drippy.drips = [drip]
      for (let frame = 0; frame < 39; frame++) if (drippy.moveDrips(1 / 60, distance, runner(frame))) return false
      return drip.sprite.x + 20 < 71
    })
    expect(clears.length / 60).toBeGreaterThan(0.3)
    drippy.drips = []
  })

  it('keeps still for players who have asked for less motion, and can be fixed all the same', () => {
    const { matchMedia } = window
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
    try {
      meet()
      let moved = 0
      playOn(() => events.reached.mock.calls.length > 0, hopOver, landOnHandle, () => { if (scene.drippy.body.anims.isPlaying) moved++ })
      expect(moved).toBe(0)
      expect(scene.drippy.turns).toBe(3)
    } finally {
      window.matchMedia = matchMedia
    }
  })

  it('is not in the way of a question that is still to be answered, or of a fresh start', () => {
    scene.startLevel(15, 480)
    draw()
    step(60, 30)
    expect(scene.drippy).toBeUndefined()

    meet()
    playOn(() => scene.drippy.phase === 'dripping')
    const { body } = scene.drippy
    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(scene.drippy).toBeUndefined()
    expect(body.active).toBe(false)
    expect(scene.score).toBe(0)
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

    // The last level of a day has everything in it, and the rain
    // On two of the bonus runs he isn't even liquid
    for (const levelId of [15, 25, 35, 45, 55, 16, 26]) {
      // Match the level's canvas up front: headless mode has no renderer to resize
      const [width, height] = getLevelById(levelId)!.canvasSize
      Object.assign(game!.canvas, { width, height })
      startLevel(levelId)
      step(60, 2)

      const shown = [...scene.children.list]
      for (const type of getLevelById(levelId)!.obstacleTypes) {
        const obstacle = scene.obstacleSpawner.getInactive()
        obstacle.spawn(500, 300, type)
        shown.push(obstacle)
      }
      const textures = shown.filter(object => object.texture && object.visible).map(object => object.texture.key)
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
      'willie': [120, 108], 'willie-jump': [120, 108], 'jet-willie': [400, 250], 'water-meter': [90, 90],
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
