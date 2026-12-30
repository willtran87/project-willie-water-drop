import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Phaser from 'phaser'
import { ROAD_LIFT } from '../../src/game/objects/Player'
import { PlayScene } from '../../src/game/scenes/PlayScene'
import { PreloadScene } from '../../src/game/scenes/PreloadScene'
import { play } from '../../src/audio/effects'
import { isOnBeat } from '../../src/audio/music'
import { createGameConfig } from '../../src/game/config'
import { gameEventEmitter, GameEvents, pendingScore, setPendingLevel } from '../../src/game/events'
import { addSpriteTexture, prepareSprite } from '../../src/game/textures'
import { DAY_INKS } from '../../src/art/palette'
import { WEATHER } from '../../src/art/weather'
import { SteadyGame } from '../../src/game/SteadyGame'
import { getLevelById, getSpeed, levels } from '../../src/data/levels'
import { FAR_LANE_TINT, pictureSize, pixelsPerUnit, resetWebGLSupportCache, sunPlace, TOWER, viewWidth, wouldHide } from '../../src/game/layout'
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
  const booted = new SteadyGame({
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

  it('says who has come into the picture, once and not before', () => {
    startLevel(11)
    restart()
    scene.obstacleSpawner.update = () => {}
    scene.updateTraffic = () => {}
    scene.birdWait = Infinity
    const seen: string[] = []
    const onSeen = (name: string) => seen.push(name)
    gameEventEmitter.on(GameEvents.CHARACTER_SEEN, onSeen)

    const hydrant = hydrantAt(scene.view + 30)
    step(60, 12)
    expect(seen).toEqual([])
    hydrant.x = scene.view - 60
    step(60, 12)
    expect(seen).toEqual(['obsticle-2'])
    // Whatever it looks like in the middle of its fright
    prepareSprite(scene, 'startled-obsticle-2')
    hydrant.startle()
    step(60, 12)

    prepareSprite(scene, 'goose')
    scene.bird.setPosition(scene.view / 2, 80).setVisible(true).play('goose')
    step(60, 12)
    expect(seen).toEqual(['obsticle-2', 'goose'])

    prepareSprite(scene, 'leaky-tap')
    scene.tap.release(scene.view + 60, 340)
    step(60, 12)
    expect(seen).toEqual(['obsticle-2', 'goose', 'leaky-tap'])
    gameEventEmitter.off(GameEvents.CHARACTER_SEEN, onSeen)
  })

  it.each([
    ['after a bump', () => scene.onPlayerHit()],
    ['behind the question', () => scene.finishRun()],
  ])('still says who comes by %s', (_when, stop) => {
    startLevel(11)
    restart()
    scene.updateTraffic = () => {}
    scene.birdWait = Infinity
    const seen: string[] = []
    const onSeen = (name: string) => seen.push(name)
    gameEventEmitter.on(GameEvents.CHARACTER_SEEN, onSeen)
    stop()
    step(60, 60)
    expect(seen).not.toContain('goose')

    prepareSprite(scene, 'goose')
    scene.bird.setPosition(scene.view / 2, 80).setVisible(true).play('goose')
    step(60, 12)
    expect(seen.filter(name => name === 'goose')).toHaveLength(1)
    gameEventEmitter.off(GameEvents.CHARACTER_SEEN, onSeen)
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

  describe('the parade of ducks he has caught', () => {
    const follow = (levelId: number, ducks: number) => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ ducks: levels.filter(level => !level.isBonus).slice(0, ducks).map(({ id }) => id) }))
      prepareSprite(scene, 'rubber-duck')
      startLevel(levelId)
      scene.obstacleSpawner.update = () => {}
      step(60, 30)
      return scene.parade.members.map(({ duck }: Internals) => duck)
    }

    it('lines up behind him, then on top of each other, and starts afresh with every run', () => {
      const ducks = follow(12, 25)
      expect(ducks).toHaveLength(25)
      expect(ducks.every((duck: Internals) => duck.visible && duck.x > 0 && duck.x < scene.player.body.left)).toBe(true)
      const [first, second, third, above] = ducks
      expect([first.x > second.x, second.x > third.x]).toEqual([true, true])
      expect(third.y).toBeGreaterThan(335)
      expect(above.y).toBeLessThan(first.y - 9)
      startLevel(12)
      step(60, 2)
      expect(scene.children.list.filter((object: Internals) => object.texture?.key === 'rubber-duck')).toHaveLength(25)
      expect(follow(12, 0)).toEqual([])
    })

    it('jumps when he does, one after another', () => {
      const ducks = follow(12, 3)
      scene.handleJump()
      const [willie, ...line] = [scene.player, ...ducks].map(() => ({ y: Infinity, at: 0 }))
      for (let i = 0; i < 60; i++) {
        step(60, 1)
        for (const [who, peak] of [[scene.player, willie], ...ducks.map((duck: Internals, j: number) => [duck, line[j]])]) {
          if (who.y < peak.y) Object.assign(peak, { y: who.y, at: i })
        }
      }
      expect(line.map(({ at }) => at)).toEqual(line.map(({ at }) => at).sort((a, b) => a - b))
      expect(line[0].at).toBeGreaterThan(willie.at + 3)
      expect(line.every(({ y }) => y < 340 - 200)).toBe(true)
      expect(ducks.every((duck: Internals) => duck.y > 335)).toBe(true)
    })

    it('has room for one more, straight after it is caught', () => {
      follow(12, 2)
      prepareSprite(scene, 'runaway-duck')
      scene.duck.release(98, 340)
      scene.catchDuck()
      step(60, 1)
      expect(scene.parade.size).toBe(3)
      const { duck } = scene.parade.members[2]
      expect(duck.visible).toBe(false) // still up there with its bubble
      step(60, 100)
      expect(duck.visible).toBe(true)
      expect(duck.y).toBeGreaterThan(335)
    })

    it('follows the truck into the other lane', () => {
      const ducks = follow(52, 2)
      scene.handleJump()
      step(60, 60)
      expect(ducks.map((duck: Internals) => duck.tintTopLeft)).toEqual([FAR_LANE_TINT, FAR_LANE_TINT])
      expect(ducks.every((duck: Internals) => duck.depth < 5 && Math.abs(duck.y - (420 - ROAD_LIFT)) < 4)).toBe(true)
    })

    it('waits for its picture to be drawn', () => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ ducks: [11, 12] }))
      startLevel(13)
      scene.obstacleSpawner.update = () => {}
      step(60, 5)
      expect(scene.parade.members).toEqual([])
      prepareSprite(scene, 'rubber-duck')
      step(60, 1)
      expect(scene.parade.members[0].duck.x).toBeLessThan(0)
      step(60, 60)
      expect(scene.parade.members[0].duck.x).toBeGreaterThan(30)
    })
  })

  describe('a leaky tap', () => {
    const open = (levelId: number, taps = 0) => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ taps }))
      for (const name of ['leaky-tap', 'leaky-tap-shut', 'droplet']) prepareSprite(scene, name)
      startLevel(levelId)
      const [ahead, fixed] = [vi.fn(), vi.fn()]
      gameEventEmitter.once(GameEvents.TAP_AHEAD, ahead)
      gameEventEmitter.once(GameEvents.TAP_FIXED, fixed)
      return { ahead, fixed }
    }
    /** Jumps so that he comes down on it. */
    const landOnIt = () => {
      for (let i = 0; i < 200 && scene.tap.isLeaking; i++) {
        if (scene.player.onGround() && (scene.tap.x - 98) / scene.gameSpeed < 33) scene.handleJump()
        step(60, 1)
      }
    }

    it.each([12, 15, 23, 35, 43])('is shut off by landing on its handle on level %i, and he springs up again', levelId => {
      const { fixed } = open(levelId)
      scene.obstacleSpawner.update = () => {}
      scene.tapDue = 0
      expect(scene.releaseTap(900)).toBe(true)
      landOnIt()
      expect(fixed).toHaveBeenCalledTimes(1)
      expect(played('shutOff')).toBe(1)
      expect(scene.tap.anims.getName()).toBe('leaky-tap-shut')
      expect(scene.player.body.velocity.y).toBeLessThan(0)
      const { x } = scene.tap
      step(60, 60)
      expect(scene.player.onGround()).toBe(true)
      expect(scene.tap.x).toBeLessThan(x)
    })

    it('is not fussy about how he lands on it', () => {
      open(12)
      const { left, right } = scene.player.body
      const lands = (at: number, above: number) => {
        scene.tap.release(at, 340)
        // Where he was a moment ago
        scene.tap.wasAt = above + 5
        return scene.tap.isLandedOnBy({ body: { left, right, bottom: 340 - above, velocity: { y: 300 } } })
      }
      // Beside either end of the handle, and well below the top of it
      expect([lands(left - 40, 60), lands(right + 40, 60), lands(left + 27, 25)]).toEqual([true, true, true])
      // But not next to it, or down on the path
      expect([lands(right + 60, 60), lands(left + 27, 10)]).toEqual([false, false])
    })

    it('does nothing to him when he runs past, or jumps up behind it', () => {
      const { fixed } = open(12)
      scene.obstacleSpawner.update = () => {}
      const died = vi.fn()
      gameEventEmitter.once(GameEvents.PLAYER_DIED, died)
      scene.collider.active = true
      scene.tap.release(500, 340)
      step(60, 60)
      scene.tap.release(110, 340)
      scene.handleJump()
      step(60, 40)
      gameEventEmitter.off(GameEvents.PLAYER_DIED, died)
      expect([fixed.mock.calls, died.mock.calls]).toEqual([[], []])
      expect(scene.tap.isOut).toBe(false)
    })

    it('drips on every beat, but keeps still for players who want less motion', () => {
      open(12)
      scene.obstacleSpawner.update = () => {}
      let beat = 0
      const clock = vi.spyOn(performance, 'now').mockImplementation(() => beat * 500) // half a second to a beat
      scene.tap.release(900, 340)
      const seen = new Set()
      for (let i = 0; i < 82; i++) {
        beat += 0.05
        step(60, 1)
        seen.add(scene.tap.frame.name)
      }
      expect(played('leak')).toBe(4)
      expect(seen.size).toBe(6)

      window.matchMedia = () => Object.assign(new EventTarget(), { matches: true }) as MediaQueryList
      scene.tap.release(900, 340)
      beat += 0.8
      step(60, 1)
      const still = [scene.tap.frame.name, scene.tap.drop.visible]
      // There is none in these tests otherwise
      Reflect.deleteProperty(window, 'matchMedia')
      expect(still).toEqual([5, false])
      clock.mockRestore()
    })

    it('says what to do with it, until the player knows', () => {
      const first = open(12)
      scene.tapDue = 0
      scene.releaseTap(500)
      expect(first.ahead).toHaveBeenCalledTimes(1)
      const later = open(12, 1)
      scene.tapDue = 0
      scene.releaseTap(500)
      expect(later.ahead).not.toHaveBeenCalled()
    })

    it('turns up once at a time, where he has long enough to get to it and can land on it', () => {
      open(13)
      expect(scene.tapDue).toBeLessThanOrEqual(80)
      expect(scene.releaseTap(500)).toBe(false)
      scene.score = scene.tapDue
      expect(scene.releaseTap(500)).toBe(true)
      scene.score = scene.tapDue
      expect(scene.releaseTap(500)).toBe(false) // there is one already
      for (const levelId of [11, 41, 52, 55]) {
        open(levelId)
        expect(scene.tapDue).toBe(Infinity)
      }
    })

    it.each([15, 25, 35, 45])('stays away once somebody is waiting on level %i', levelId => {
      open(levelId)
      scene.tapDue = 0
      scene.score = 400
      expect(scene.releaseTap(500)).toBe(false)
      scene.score = 399
      expect(scene.releaseTap(500)).toBe(true)
    })

    it('leaves time to come down again before the next obstacle, at any speed', () => {
      for (const [levelId, score] of [[12, 100], [15, 280], [25, 400], [35, 400], [36, 1200]]) {
        open(levelId)
        scene.score = score
        scene.gameSpeed = getSpeed(getLevelById(levelId)!, score)
        scene.duckDue = Infinity
        // Taps stop coming once a boss is due, which is as fast as these levels get
        scene.bossDue = Infinity
        scene.tapDue = 0
        let nearest = Infinity
        for (let i = 0; i < 60 * 6; i++) {
          step(60, 1)
          scene.tapDue = scene.tap.isOut ? Infinity : scene.tapDue
          if (!scene.tap.isOut) continue
          for (const o of scene.obstacleSpawner.pool) if (o.active && o.x > scene.tap.x) nearest = Math.min(nearest, o.x - scene.tap.x)
        }
        expect(nearest).toBeLessThan(3000)
        // The hop takes 0.28 seconds, and then he needs a moment to jump again
        expect(nearest).toBeGreaterThan(0.5 * 60 * scene.gameSpeed)
      }
    })
  })

  describe('whoever had the last laugh', () => {
    const rivalry = (levelId: number, rival?: string) => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { [levelId]: { rival } } }))
      for (const name of ['obsticle-2', 'startled-obsticle-2', 'grudge-obsticle-2', 'obsticle-1', 'hydrant-lid', 'water-meter', 'grudge-water-meter']) prepareSprite(scene, name)
      startLevel(levelId)
      scene.obstacleSpawner.update = () => {}
      const meet = (type: string) => {
        const obstacle = scene.obstacleSpawner.getInactive()
        scene.obstacleSpawner.place(obstacle, 260, 340, type)
        return obstacle
      }
      return meet
    }

    it('is smug about it, but no harder to get past', () => {
      const usual = rivalry(12)('obsticle-2')
      expect(usual.texture.key).toBe('obsticle-2')
      const box = ({ body, kind }: Internals) => [kind, body.width, body.height, body.offset.x, body.offset.y]
      const before = box(usual)

      const meet = rivalry(12, 'obsticle-2')
      const smug = meet('obsticle-2')
      expect(smug.texture.key).toBe('grudge-obsticle-2')
      expect(box(smug)).toEqual(before)
      expect(meet('obsticle-1').texture.key).toBe('obsticle-1')
      // Only until Willie goes over
      smug.startle()
      expect(smug.texture.key).toBe('startled-obsticle-2')
      smug.settle()
      expect(smug.anims.getName()).toBe('grudge-obsticle-2')
      smug.recycle()
      smug.spawn(260, 340, 'obsticle-2', 'bob-obsticle-2')
      expect(smug.texture.key).toBe('obsticle-2')
    })

    it('can be a meter as well', () => {
      expect(rivalry(43, 'water-meter')('water-meter').texture.key).toBe('grudge-water-meter')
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
        for (let i = 0; i < 82; i++) {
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

  it.each([[21, 'on foot'], [24, 'on foot'], [26, 'as steam']])('never comes down sooner for jumping again, in level %i %s', levelId => {
    startLevel(levelId)
    scene.obstacleSpawner.update = () => {}
    /** Frames in the air and the height reached, if he jumps again after some frames. */
    const jump = (again?: number) => {
      // Far from the target, however often he jumps
      scene.score = 0
      step(60, 60)
      const { body } = scene.player
      const ground = body.bottom
      let [frames, top] = [0, 0]
      scene.handleJump()
      step(60, 1)
      while (!scene.player.onGround()) {
        if (++frames === again) scene.handleJump()
        top = Math.max(top, ground - body.bottom)
        step(60, 1)
      }
      return { frames, top }
    }
    const once = jump()
    for (let again = 1; again < once.frames; again += 2) {
      const twice = jump(again)
      expect(twice.frames, `after ${again} frames`).toBeGreaterThanOrEqual(once.frames)
      expect(twice.top, `after ${again} frames`).toBeGreaterThanOrEqual(once.top)
    }
    // Close to the top it makes a real difference
    const best = jump(Math.round(once.frames / 2))
    expect(best.top - once.top).toBeGreaterThan(20)
    expect(best.frames - once.frames).toBeGreaterThan(5)
  })

  it('stands the truck in the lane where it was bumped', () => {
    startLevel(51)
    scene.obstacleSpawner.update = () => {}
    step(60, 60)
    const near = scene.player.y
    scene.handleJump()
    step(60, 1)
    scene.onPlayerHit()
    step(60, 30)
    expect(near - scene.player.y).toBeGreaterThan(30)
    expect(scene.player.isOnRoad()).toBe(true)
    expect(scene.shadow.y).toBeCloseTo(420 - 36)
    expect(scene.player.texture.key).toBe('jet-willie-hurt')
  })

  it('has the truck land like Willie does', () => {
    vi.mocked(isOnBeat).mockReturnValue(true)
    try {
      startLevel(51)
      scene.obstacleSpawner.update = () => {}
      step(60, 60)
      vi.mocked(play).mockClear()
      scene.handleJump()
      step(60, 10)
      expect(play).not.toHaveBeenCalledWith('land')
      step(60, 30)
      expect(vi.mocked(play).mock.calls.map(([name]) => name).filter(name => name === 'land' || name === 'cymbal')).toEqual(['land', 'cymbal'])
      expect(scene.player.texture.key).toBe('jet-willie')
    } finally {
      vi.mocked(isOnBeat).mockReturnValue(false)
    }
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

  it('sends no big truck past when what comes along the path could stay hidden behind it', () => {
    startLevel(16)
    scene.obstacleSpawner.update = () => {}
    for (const name of ['vroom-vroom_small', 'vroom-vroom_big', 'meter-van', 'jet-small', 'jet-big', 'utility-truck']) prepareSprite(scene, name)
    scene.traffic = scene.createTraffic()
    const hasPassed = (speed: number) => {
      scene.trafficTurn = 0
      scene.plowTurn = null
      const { vehicle, passing } = scene.traffic[0]
      passing.setVisible(false)
      vehicle.setPosition(1200, 300).setVisible(true)
      scene.gameSpeed = speed
      step(60, 1)
      return passing.visible
    }
    step(60, 60)
    expect(hasPassed(15)).toBe(true)
    expect(hasPassed(20)).toBe(false)
  })

  it.each([[46, 12, true], [46, 15, false], [16, 15, true]])('allows for what may turn up any moment in level %i at speed %i', (levelId, speed, isWelcome) => {
    game!.registry.set('aspect', undefined)
    startLevel(levelId)
    scene.obstacleSpawner.update = () => {}
    for (const name of ['vroom-vroom_small', 'vroom-vroom_big', 'meter-van', 'jet-small', 'jet-big', 'utility-truck']) prepareSprite(scene, name)
    scene.traffic = scene.createTraffic()
    step(60, 60)
    const { passing } = scene.traffic[0]
    scene.gameSpeed = speed
    scene.passingDue = passing
    step(60, 1)
    expect(passing.visible).toBe(isWelcome)
  })

  it('sends the big truck past once there is nothing for it to hide', () => {
    game!.registry.set('aspect', undefined)
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    for (const name of ['vroom-vroom_small', 'vroom-vroom_big', 'meter-van', 'jet-small', 'jet-big', 'utility-truck']) prepareSprite(scene, name)
    scene.traffic = scene.createTraffic()
    step(60, 60)
    const { passing } = scene.traffic[0]
    const obstacle = scene.obstacleSpawner.getInactive()
    // Willie is about to jump over it
    obstacle.spawn(700, 340, 'obsticle-4')
    step(60, 1)
    scene.passingDue = passing
    step(60, 1)
    expect(passing.visible).toBe(false)
    obstacle.recycle()
    step(60, 1)
    expect(passing.visible).toBe(true)
    expect(scene.passingDue).toBeUndefined()

    // The main is in the way on an upright phone
    passing.setVisible(false)
    game!.registry.set('aspect', 0.46)
    scene.passingDue = passing
    step(60, 1)
    expect(passing.visible).toBe(false)
    expect(scene.passingDue).toBeUndefined()
  })

  it('knows when a passing truck would hide what Willie has to jump over', () => {
    const willie = { left: 60, right: 104 }
    const truck = { left: 1400, right: 1800, speed: 1600 }
    // Follows both of them, and looks for a moment when it matters
    const isHidden = (left: number, speed: number) => {
      for (let t = 0; t < 4; t += 0.005) {
        const obstacle = { left: left - speed * t, right: left + 40 - speed * t }
        const isUnder = truck.left - truck.speed * t < obstacle.right && truck.right - truck.speed * t > obstacle.left
        if (isUnder && (obstacle.left - willie.right) / speed < 0.5 && obstacle.right > willie.left) return true
      }
      return false
    }
    const answers = new Set<boolean>()
    for (const speed of [480, 700, 1000]) {
      for (let left = 70; left < 1800; left += 37) {
        const answer = wouldHide(truck, { left, right: left + 40, speed }, willie)
        expect(answer, `${left} at ${speed}`).toBe(isHidden(left, speed))
        answers.add(answer)
      }
    }
    expect(answers.size).toBe(2)
  })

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

  it('keeps the face on the water tower, and the tower in the picture', () => {
    const { matchMedia } = window
    const isInPlace = () => {
      const { waterTower: { x, y, displayHeight }, towerFace } = scene
      expect(towerFace.x).toBeCloseTo(x)
      expect(towerFace.y).toBeGreaterThan(y - displayHeight)
      expect(towerFace.y).toBeLessThan(y - displayHeight / 2)
      expect(x).toBeLessThan(scene.view)
    }
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
    try {
      startLevel(11)
      scene.obstacleSpawner.update = () => {}
      step(60, 240)
      isInPlace()
      // Turned while a sign is up, when nothing moves
      const places = [844 / 390, 390 / 844, 844 / 390].map(aspect => {
        game!.registry.set('aspect', aspect)
        isInPlace()
        return scene.waterTower.x
      })
      expect(places[1]).toBeLessThan(places[0])
      expect(places[2]).toBeCloseTo(places[0])
    } finally {
      window.matchMedia = matchMedia
    }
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
      // The score and the notices under it are a quarter as high as the phone is wide
      expect(y - face).toBeGreaterThan(height - headroom - (height * view) / width + view / 4)
      const isAbove = y + face < level.canvasSize[1] + TOWER.sunk - TOWER.height * grandeur
      const isBeside = x + face < view - TOWER.width * grandeur
      expect(isAbove || isBeside).toBe(true)
    }
  })

  it('does not take a level that speeds up for a tower that has moved, when a phone is turned', () => {
    game!.registry.set('aspect', 390 / 844)
    startLevel(36)
    const { view, waterTower } = scene
    scene.score = 1000
    scene.fitView()
    expect(scene.view).toBeGreaterThan(view + 100)
    game!.registry.set('aspect', 844 / 390)
    expect(waterTower.x).toBeCloseTo(scene.waterTowerX, 0)
  })

  it.each([[568, 320], [667, 375], [740, 360], [844, 390], [932, 430]])('keeps the face of the sun clear of the progress bar on a phone of %i by %i', (across, down) => {
    for (const level of levels) {
      const { sun } = DAY_INKS[level.day]
      const { width, headroom } = pictureSize(level, across / down)
      const { y } = sunPlace(level, across / down, width, sun)
      // The bar ends 65 pixels from the top
      expect((y + headroom - sun.r) * (across / width), `level ${level.id}`).toBeGreaterThan(58)
    }
  })

  it('leaves the sun where it was on a wide screen', () => {
    const { sun } = DAY_INKS[1]
    expect(sunPlace(levels[0], undefined, 1000, sun)).toEqual({ x: sun.x, y: sun.y })
  })

  it('has grass at the bottom of a square picture only', () => {
    game!.registry.set('aspect', 1.2)
    startLevel(11)
    expect(scene.meadow.visible).toBe(true)
    game!.registry.set('aspect', 2.6)
    expect(scene.meadow.visible).toBe(false)
  })

  it.each([11, 44, 53])('shows the water main under the path of level %i on an upright phone', levelId => {
    game!.registry.set('aspect', 0.46)
    startLevel(levelId)
    const { underground, stream, meadow, fringe, config: { canvasSize: [width, ground] } } = scene
    expect([underground, stream, meadow, fringe].map(({ visible }) => visible)).toEqual([true, true, false, false])
    // All of the pipe is in the picture, and clear of the path
    const { height, headroom } = pictureSize(scene.config, 0.46)
    expect(stream.y - stream.height).toBeGreaterThan(ground + 60)
    expect(stream.y).toBeLessThan(height - headroom - 10)
    expect(underground.width).toBeGreaterThan(width)
    // The water runs along with Willie, but not as fast as he does
    const [soil, water] = [underground.tilePositionX, stream.tilePositionX]
    step(60, 30)
    expect(underground.tilePositionX - soil).toBeGreaterThan(stream.tilePositionX - water)
    expect(stream.tilePositionX).toBeGreaterThan(water)
  })

  it('keeps the water in the main running after a bump', () => {
    game!.registry.set('aspect', 0.46)
    startLevel(11)
    step(60, 30)
    scene.onPlayerHit(scene.obstacleSpawner.pool[0])
    step(60, 60)
    const [soil, water] = [scene.underground.tilePositionX, scene.stream.tilePositionX]
    step(60, 60)
    expect(scene.underground.tilePositionX).toBe(soil)
    expect(scene.stream.tilePositionX).toBeLessThan(water - 100)
  })

  it('has no rain in the soil', () => {
    game!.registry.set('aspect', 0.46)
    startLevel(55)
    expect(scene.rain.visible).toBe(true)
    expect(scene.rain.y).toBeLessThanOrEqual(scene.underground.y - scene.underground.height)
    // It still reaches the top of the picture
    const { height, headroom } = pictureSize(scene.config, 0.46)
    expect(scene.rain.y - scene.rain.height).toBeLessThanOrEqual(-headroom)
    game!.registry.set('aspect', 2.2)
    expect(scene.rain.y).toBeGreaterThanOrEqual(height - headroom - 300)
  })

  it('digs down when a phone is turned upright', async () => {
    game!.registry.set('aspect', 2.2)
    startLevel(21)
    scene.textures.remove('stream')
    expect(scene.underground.visible).toBe(false)
    game!.registry.set('aspect', 0.46)
    // Until it has been drawn there is grass
    expect([scene.underground.visible, scene.meadow.visible]).toEqual([false, true])
    await vi.waitFor(() => expect(scene.underground.visible).toBe(true), 15000)
    expect(scene.meadow.visible).toBe(false)
    game!.registry.set('aspect', 2.2)
    expect([scene.underground.visible, scene.stream.visible, scene.meadow.visible]).toEqual([false, false, true])
  }, 20000)

  it.each([undefined, 0.9, 2.2, 3])('keeps the plants along the bottom edge clear of the path, in a picture of shape %s', aspect => {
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

  it.each([[24, false], [15, true], [54, false]])('waits for the water to drain before going back into level %i (from the start: %s)', (levelId, fromStart) => {
    startLevel(levelId)
    step(60, 30)
    scene.score = 330
    if (fromStart) scene.onPause()
    else scene.onPlayerHit()
    step(60, 5)

    gameEventEmitter.emit(GameEvents.RESTART, fromStart)
    const from = fromStart ? 0 : 300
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

  it.each([11, 51])('takes two fingers at the same moment for one jump in level %i', levelId => {
    startLevel(levelId)
    scene.obstacleSpawner.update = () => {}
    step(60, 30)
    const [jumps, lane] = [scene.player.getJumpCount(), scene.player.isInBackground()]
    scene.handleJump()
    scene.handleJump()
    step(60, 5)
    expect(scene.player.getJumpCount()).toBe(jumps + 1)
    expect(scene.player.isInBackground()).toBe(levelId === 51 ? !lane : lane)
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

  it('starts at full speed on a phone that only shows 30 frames a second', () => {
    const clock = new Phaser.Core.TimeStep(game!, createGameConfig('').fps!)
    const frames: number[] = []
    clock.start((_time: number, delta: number) => frames.push(delta))
    clock.raf.stop()
    const start = performance.now()
    for (let i = 1; i <= 60; i++) clock.step(start + (i * 1000) / 30)
    clock.destroy()
    // The first few are an average with what came before
    expect(frames.length).toBeGreaterThan(50)
    frames.slice(12).forEach(delta => expect(delta).toBeCloseTo(1000 / 30, 1))
  })

  it('gets as far with a jump, and with a score, on a device that can hardly keep up', () => {
    startLevel(12)
    scene.obstacleSpawner.update = () => {}
    step(60, 90)
    const run = (hz: number) => {
      scene.score = 20
      const [from, score] = [scene.ground.tilePositionX, scene.score]
      scene.handleJump()
      do step(hz, 1)
      while (!scene.player.onGround())
      const jump = scene.ground.tilePositionX - from
      while (scene.score < score + 20) step(hz, 1)
      return [jump, scene.ground.tilePositionX - from]
    }
    const [jump, far] = run(60)
    for (const hz of [20, 12, 8]) {
      const [slowJump, slowFar] = run(hz)
      // A frame more or less
      expect(Math.abs(slowJump - jump), `a jump at ${hz}`).toBeLessThan(4 * scene.gameSpeed)
      expect(Math.abs(slowFar - far), `20 points at ${hz}`).toBeLessThan(4 * scene.gameSpeed)
    }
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
