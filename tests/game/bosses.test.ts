import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Phaser from 'phaser'
import { PlayScene } from '../../src/game/scenes/PlayScene'
import { play } from '../../src/audio/effects'
import { setMusicProgress } from '../../src/audio/music'
import { gameEventEmitter, GameEvents } from '../../src/game/events'
import { SteadyGame } from '../../src/game/SteadyGame'
import { ROUNDS as AL_ROUNDS, WANTED } from '../../src/game/objects/AlGBloom'
import { FROM_EDGE } from '../../src/game/objects/BossFight'
import { ROUNDS as DRIPPY_ROUNDS } from '../../src/game/objects/Drippy'
import { ROUNDS as MURK_ROUNDS } from '../../src/game/objects/Murk'
import { prepareSprite } from '../../src/game/textures'
import { BOSS_SPRITES } from '../../src/art/sprites'
import { getBossScore, getLevelById, levels } from '../../src/data/levels'
import type { Boss } from '../../src/types'

// Whole fights in the real Phaser engine, stepped by hand, with somebody at the controls who knows what to do. As in
// PlayScene.test.ts, jsdom gets just enough of a canvas for Phaser to start.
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

vi.mock('phaser', () => import('phaser/dist/phaser.js' as string))
vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))
vi.mock('../../src/audio/music', async original => ({ ...await original<object>(), isOnBeat: vi.fn(() => false), setMusicProgress: vi.fn() }))
// Only where things are matters here, and drawing them takes a while
vi.mock('../../src/art/canvas', async original => {
  const { SPRITES } = await import('../../src/art/sprites')
  return {
    ...await original<object>(),
    spriteSheet: (name: string, density = 1) => Object.assign(document.createElement('canvas'), { width: 240 * SPRITES[name].frames * density, height: 230 * density }),
  }
})

// Tests reach into private state
type Internals = any

let game: Phaser.Game | undefined
let scene: Internals
let now = 0

const step = (frames: number) => {
  for (let i = 0; i < frames; i++) game?.headlessStep(now += 1000 / 60, 1000 / 60)
}

const played = (name: string) => vi.mocked(play).mock.calls.filter(([effect]) => effect === name).length
const events = { boss: vi.fn(), died: vi.fn(), reached: vi.fn(), seen: vi.fn() }

beforeEach(async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.mocked(play).mockClear()
  Object.values(events).forEach(listener => listener.mockClear())
  gameEventEmitter.on(GameEvents.BOSS_CHANGED, events.boss)
  gameEventEmitter.on(GameEvents.PLAYER_DIED, events.died)
  gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, events.reached)
  gameEventEmitter.on(GameEvents.CHARACTER_SEEN, events.seen)
  const booted = new SteadyGame({
    type: Phaser.HEADLESS, width: 1000, height: 340, banner: false, audio: { noAudio: true }, physics: { default: 'arcade' }, scene: [PlayScene],
  })
  game = booted
  await new Promise<void>(resolve => booted.events.once('ready', () => resolve()))
  booted.loop.stop()
  now = 0
  step(2)
  scene = booted.scene.getScene('PlayScene')
})

afterEach(() => {
  gameEventEmitter.off(GameEvents.BOSS_CHANGED, events.boss)
  gameEventEmitter.off(GameEvents.PLAYER_DIED, events.died)
  gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, events.reached)
  gameEventEmitter.off(GameEvents.CHARACTER_SEEN, events.seen)
  game?.destroy(true)
  step(1) // Phaser tears down on the next step
  game = undefined
  vi.restoreAllMocks()
  localStorage.clear()
})

const LEVELS: Record<Boss, number> = { drippy: 15, murk: 25, al: 35, flusher: 45, greasy: 55 }
const BOSSES = Object.keys(LEVELS) as Boss[]
const ON_FOOT = BOSSES.filter(boss => boss !== 'greasy')

const draw = (boss: Boss) => Object.keys(BOSS_SPRITES[boss]).forEach(name => prepareSprite(scene, name))
const meet = (boss: Boss) => {
  scene.startLevel(LEVELS[boss], 400)
  draw(boss)
  step(2)
}

// Where Willie's front is on foot, and the middle of him
const [FRONT, MIDDLE] = [125, 98]
/** Seconds until the path has brought something to Willie. */
const until = (x: number, to = FRONT) => (x - to) / (scene.pathSpeed * 60)
const isSoon = (x: number, seconds: number) => x > MIDDLE - 40 && until(x) < seconds
const landOn = (x: number) => scene.fight.phase === 'waiting' && x > MIDDLE && until(x, MIDDLE) < 0.5
const isInSameLane = ({ isFar }: Internals) => isFar === scene.player.isInBackground()

/** Whether somebody who is good at this would press the button now. */
const isTime: Record<Boss, (fight: Internals) => boolean> = {
  drippy: ({ drips, x }) => landOn(x) || drips.some(({ sprite, fall, hop }: Internals) => fall === undefined && hop === undefined && isSoon(sprite.x - 20, 0.13)),
  murk: ({ surges, machineX }) => landOn(machineX) || surges.some(({ sprite, half, isWaiting }: Internals) => !isWaiting && sprite.x > MIDDLE && isSoon(Math.max(FRONT - 4, sprite.x - half), 0.06)),
  al: ({ things }) => things.some(({ sprite, isBag }: Internals) => isSoon(sprite.x - 24, isBag ? 0.13 : sprite.y < 200 ? 0.22 : -9)),
  flusher: ({ meters, x }) => landOn(x) || meters.some(({ sprite, way }: Internals) => way === 'over' && isSoon(sprite.x - 28, 0.12)),
  greasy: fight => fight.phase === 'waiting' ? !isInSameLane(fight) : fight.rolling.some((lump: Internals) => isInSameLane(lump) && lump.sprite.x > 400 && lump.sprite.x < 760),
}

/** Plays on until something is true, and says how many seconds that took. Without a boss to deal with, nobody presses anything. */
const playOn = (isDone: () => boolean, boss?: Boss, onFrame?: () => void) => {
  let lastPress = -60
  for (let frame = 0; frame < 60 * 90; frame++) {
    if (isDone()) return frame / 60
    onFrame?.()
    if (boss && frame - lastPress > 24 && scene.player.onGround() && isTime[boss](scene.fight)) {
      scene.handleJump()
      lastPress = frame
    }
    step(1)
  }
  throw new Error('It took more than a minute and a half.')
}
const isOver = () => events.reached.mock.calls.length > 0

it('has somebody waiting at the last checkpoint of every stop', () => {
  expect(levels.filter(({ boss }) => boss).map(({ id, boss }) => [boss, id])).toEqual(Object.entries(LEVELS))
  for (const { id, boss, objective } of levels) expect(getBossScore(getLevelById(id)!)).toBe(boss ? objective! - 100 : Infinity)
})

describe.each(BOSSES)('the fight with %s', boss => {
  it('waits until he has been drawn', () => {
    scene.startLevel(LEVELS[boss], 400)
    step(60)
    expect(scene.fight).toBeUndefined()
    expect(scene.score).toBe(400)
    // Jumps count while he keeps them waiting
    const onScore = vi.fn()
    gameEventEmitter.on(GameEvents.SCORE_CHANGED, onScore)
    scene.handleJump()
    gameEventEmitter.off(GameEvents.SCORE_CHANGED, onScore)
    expect(onScore).toHaveBeenCalledExactlyOnceWith({ score: 400, jumps: 1 })
    draw(boss)
    step(1)
    expect(scene.fight).toBeDefined()
    expect(events.boss).toHaveBeenCalledExactlyOnceWith({ turns: 0, of: 3 })
  })

  it('is over in about a minute, and then comes the question', () => {
    meet(boss)
    const scores: number[] = []
    const seconds = playOn(isOver, boss, () => { if (scene.fight.turns > scores.length) scores.push(scene.score) })
    expect(played('bump')).toBe(0)
    expect(seconds).toBeGreaterThan(30)
    expect(seconds).toBeLessThan(60)
    expect(scores).toEqual([433, 467, 500])
    expect([...new Set(events.boss.mock.calls.map(([{ turns }]) => turns))]).toEqual([0, 1, 2, 3])
    expect(events.reached).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ score: 500, levelId: LEVELS[boss] }))
    expect(events.died).not.toHaveBeenCalled()
    expect(played('relief')).toBe(1)
    expect(scene.fight.body.texture.key).toBe(`${boss}-fixed`)
  })

  it('joins the cast once he has come up, and only once', () => {
    meet(boss)
    const sightings = () => events.seen.mock.calls.filter(([name]) => name === boss).length
    playOn(() => scene.fight.phase === 'rising')
    step(20)
    expect(sightings()).toBe(0)
    playOn(() => scene.fight.phase === 'busy')
    expect(sightings()).toBe(1)
    playOn(() => scene.fight.turns === 1, boss)
    expect(sightings()).toBe(1)
  })

  it('shows how it is done before it counts', () => {
    meet(boss)
    playOn(() => scene.fight.phase === 'teaching')
    let wasSqueezed = false
    playOn(() => scene.fight.phase === 'busy', undefined, () => { wasSqueezed ||= scene.fight.body.texture.key === `${boss}-squeezed` })
    expect(wasSqueezed).toBe(true)
    expect(scene.fight.turns).toBe(0)
    expect(scene.score).toBe(400)
    expect(played('bump')).toBe(0)
    expect(scene.fight.body.texture.key).toBe(`${boss}-cheeky`)
  })

  it('goes on after a bump, a little easier than before', () => {
    meet(boss)
    playOn(() => scene.fight.turns === 1, boss)
    playOn(() => scene.fight.phase === 'busy')
    step(50)
    const { speed } = scene.fight
    playOn(() => scene.fight.isLaughing)
    expect(played('bump')).toBe(1)
    // Nobody can jump sitting down
    const jumps = scene.player.getJumpCount()
    scene.handleJump()
    expect(scene.player.getJumpCount()).toBe(jumps)
    step(3)
    expect(scene.pathSpeed).toBe(0)
    // Only the path stands still, not whoever is seeing stars
    expect(scene.player.anims.timeScale).toBe(1)

    playOn(() => !scene.fight.isLaughing)
    expect(scene.fight).toMatchObject({ phase: 'busy', next: 1, turns: 1 })
    step(50)
    expect(scene.pathSpeed).toBeGreaterThan(0)
    expect(scene.fight.speed).toBeLessThan(speed)
    expect(scene.score).toBe(433)
    expect(events.died).not.toHaveBeenCalled()
  })

  it('can go on for as long as it takes', () => {
    meet(boss)
    const { speed } = scene.fight.round
    // Al gives in by himself after a while, as some of the leaves blow right into Willie
    playOn(() => played('bump') === 5 || scene.fight.turns > 0)
    expect(played('bump')).toBeGreaterThanOrEqual(3)
    // Any slower, and everything would only get harder to hop over
    expect(scene.fight.speed).toBeGreaterThan(speed * 0.74)
    expect(events.died).not.toHaveBeenCalled()
    expect(scene.isGameRunning).toBe(true)
    playOn(() => scene.fight.turns > 0, boss)
  })

  it('keeps still for players who have asked for less motion, and can be won all the same', () => {
    const { matchMedia } = window
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
    try {
      meet(boss)
      let moved = 0
      playOn(isOver, boss, () => { if (scene.fight.body.anims.isPlaying) moved++ })
      expect(moved).toBe(0)
      expect(scene.fight.turns).toBe(3)
    } finally {
      window.matchMedia = matchMedia
    }
  })

  it('is not in the way of a question that is still to be answered, or of a fresh start', () => {
    scene.startLevel(LEVELS[boss], 480)
    draw(boss)
    step(30)
    expect(scene.fight).toBeUndefined()

    meet(boss)
    playOn(() => scene.fight.phase === 'busy')
    step(90)
    const hisOwn = () => scene.children.list.map(({ texture }: Internals) => texture?.key).filter((name: string) => name in BOSS_SPRITES[boss])
    expect(hisOwn().length).toBeGreaterThan(2)
    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(scene.fight).toBeUndefined()
    expect(hisOwn()).toEqual([])
    expect(scene.score).toBe(0)
  })

  it('hears about every jump and bump, though the score stands still', () => {
    const [onScore, onBump] = [vi.fn(), vi.fn()]
    gameEventEmitter.on(GameEvents.SCORE_CHANGED, onScore)
    gameEventEmitter.on(GameEvents.BUMPED, onBump)
    meet(boss)
    playOn(() => scene.fight.phase === 'busy')
    scene.handleJump()
    expect(onScore).toHaveBeenLastCalledWith({ score: 400, jumps: scene.player.getJumpCount() })
    playOn(() => scene.fight.isLaughing)
    expect(onBump).toHaveBeenCalledTimes(played('bump'))
    gameEventEmitter.off(GameEvents.SCORE_CHANGED, onScore)
    gameEventEmitter.off(GameEvents.BUMPED, onBump)
  })

  it('leaves the music alone if the level is started over right after a round', () => {
    meet(boss)
    playOn(() => scene.fight.turns === 1, boss)
    gameEventEmitter.emit(GameEvents.RESTART, true)
    vi.mocked(setMusicProgress).mockClear()
    step(40)
    vi.mocked(setMusicProgress).mock.calls.forEach(([progress]) => expect(progress).toBeLessThan(0.1))
  })

  it('stays in view when a phone is turned, and leaves the view as it was', () => {
    game!.registry.set('aspect', 390 / 844)
    scene.startLevel(LEVELS[boss], 0)
    const { view } = scene
    game!.registry.set('aspect', 844 / 390)
    meet(boss)
    playOn(() => scene.fight.phase === 'busy')
    const wide = scene.view
    game!.registry.set('aspect', 390 / 844)
    scene.fitView()
    expect(scene.view).toBeLessThan(wide)
    step(1)
    expect(scene.fight.x).toBe(scene.view - FROM_EDGE)
    gameEventEmitter.emit(GameEvents.RESTART, true)
    expect(scene.view).toBe(view)
  })
})

it.each(['murk', 'greasy'] as const)('stays in view when a phone is turned while %s is out of breath', boss => {
  game!.registry.set('aspect', 844 / 390)
  meet(boss)
  playOn(() => scene.fight.phase === 'tired', boss)
  game!.registry.set('aspect', 390 / 844)
  step(1)
  expect(scene.fight.x).toBe(scene.view - FROM_EDGE)
})

it('sinks only once when Willie jumps right over the machine', () => {
  meet('murk')
  playOn(() => scene.fight.phase === 'waiting', 'murk')
  const { height, machineX } = scene.fight
  scene.fight.tryAgain()
  for (let i = 0; i < 40; i++) {
    step(1)
    expect(scene.fight.height).toBeCloseTo(height)
  }
  expect(scene.fight.machineX).toBeGreaterThan(machineX - 1)
})

it('is not in front of the water tower, or of a rhyme that has only begun', () => {
  for (const boss of BOSSES) {
    meet(boss)
    playOn(() => scene.fight.phase === 'busy')
    const { body, x } = scene.fight
    expect(scene.waterTower.x, boss).toBeLessThan(x - body.width / 2)
  }
})

describe('room for error', () => {
  // His feet, one frame at a time, from the moment he jumps
  const feet = (frame: number) => Math.min(340, 340 - 1600 * (frame / 60) + 2500 * (frame / 60) ** 2)
  const runner = (frame: number) => ({ left: 71, right: 125, feet: feet(frame), isFalling: frame / 60 > 0.32 && feet(frame) < 340, isFar: false })
  const timings = Array.from({ length: 60 }, (_, i) => i)
  /** For how many seconds a single jump gets over something, and is back down on the other side. */
  const timeToHop = (put: (ahead: number) => void, half: number, distance: number, isClear: () => boolean) => timings.filter(ahead => {
    put(FRONT + half + ahead * distance)
    for (let frame = 0; frame < 39; frame++) if (scene.fight.move(1 / 60, distance, runner(frame))) return false
    return isClear()
  }).length / 60
  const thing = (x: number) => ({ x, y: 340, width: 72, destroy: () => {} })
  const start = (boss: Boss, round: number, bumps: number) => {
    meet(boss)
    playOn(() => scene.fight.phase === 'busy')
    scene.fight.clear()
    Object.assign(scene.fight, { turns: round, bumps })
  }

  it.each([0, 1, 2])('is enough to land on whatever needs landing on, and to hop over a drip, in round %i', round => {
    start('drippy', round, 0)
    const { fight } = scene
    const distance = DRIPPY_ROUNDS[round].speed
    const lands = timings.filter(ahead => {
      fight.x = MIDDLE + ahead * distance
      fight.height = 114
      for (let frame = 0; frame < 60; frame++) {
        const outcome = fight.giveIn(1 / 60, distance, runner(frame))
        if (outcome) return outcome === 'landed'
      }
      return false
    })
    expect(lands.length / 60).toBeGreaterThan(0.4)
    expect(timeToHop(x => { fight.drips = [{ sprite: thing(x) }] }, 20, distance, () => fight.drips.every(({ sprite }: Internals) => sprite.x + 20 < 71))).toBeGreaterThan(0.3)
    fight.drips = []
  })

  // A second jump gives a good deal more
  it.each([[0, 0], [1, 0], [2, 0], [0, 4], [2, 4]])('is enough to hop over even a long wave with a single jump, in round %i after %i bumps', (round, bumps) => {
    start('murk', round, bumps)
    const { fight } = scene
    const distance = MURK_ROUNDS[round].speed * fight.slowness
    fight.surge(500, true)
    const { half } = fight.surges[0]
    fight.clear()
    expect(timeToHop(x => { fight.surges = [{ sprite: thing(x), half }] }, half, distance, () => fight.surges.every(({ sprite }: Internals) => sprite.x + half < 71))).toBeGreaterThan(0.1)
    fight.surges = []
  })

  it.each([0, 1, 2])('is enough to hop over a bag and take the leaves above it, in round %i', round => {
    start('al', round, 0)
    const { fight } = scene
    const distance = AL_ROUNDS[round].speed
    const isBoth = timings.filter(ahead => {
      const x = FRONT + 24 + ahead * distance
      fight.scooped = 0
      fight.things = [{ sprite: thing(x), isBag: true, y: 340, age: 0 }, { sprite: { ...thing(x), y: 128 }, isBag: false, y: 128, age: 0 }]
      for (let frame = 0; frame < 39; frame++) if (fight.move(1 / 60, distance, runner(frame))) return false
      return fight.scooped === 1
    })
    fight.things = []
    expect(isBoth.length / 60).toBeGreaterThan(0.2)
  })
})

it.each(ON_FOOT.filter(boss => boss !== 'al'))('gives another chance to land when Willie jumps right over, against %s', boss => {
  meet(boss)
  playOn(() => scene.fight.phase === 'waiting', boss)
  scene.fight[boss === 'murk' ? 'machineX' : 'x'] = -80
  step(2)
  expect(scene.fight.phase).not.toBe('waiting')
  playOn(() => scene.fight.phase === 'waiting')
  expect(scene.fight.goal).toBeGreaterThan(400)
  expect(scene.fight).toMatchObject({ turns: 0, bumps: 0 })
  expect(played('bump')).toBe(0)
  playOn(() => scene.fight.turns === 1, boss)
})

it('gives Al whatever leaves are missed, which only makes him bigger for a while', () => {
  meet('al')
  playOn(() => scene.fight.phase === 'busy')
  // The first ones are up in the air
  playOn(() => scene.fight.eaten === 1)
  const { size } = scene.fight
  step(20)
  expect(scene.fight.size).toBeGreaterThan(size)
  expect(scene.fight.turns).toBe(0)
  playOn(() => scene.fight.turns === 1, 'al')
  step(20)
  expect(scene.fight.size).toBeLessThan(size)
  expect(WANTED).toHaveLength(scene.fight.of)
})

it('lays the trail of colored water where Willie should go', () => {
  meet('flusher')
  playOn(() => scene.fight.phase === 'busy')
  const heights = new Set<string>()
  playOn(() => scene.fight.turns === 1, 'flusher', () => {
    for (const { sprite, way } of scene.fight.meters) {
      const nearest = scene.fight.trail.filter((drop: Internals) => Math.abs(drop.x - sprite.x) < 50)
      for (const drop of nearest) heights.add(`${way} ${340 - drop.y > 88 ? 'high' : 'low'}`)
    }
  })
  expect([...heights].sort()).toEqual(['over high', 'under low'])
  expect(played('ping')).toBeGreaterThan(10)
})

it('says what the food coloring is for while it goes in, and is done before the first meter', () => {
  meet('flusher')
  const said = () => events.boss.mock.calls.map(([{ isExplaining }]) => isExplaining).filter(is => is !== undefined)
  playOn(() => said().length === 1)
  expect(said()).toEqual([true])
  expect(scene.fight.lobs).toHaveLength(1)
  const seconds = playOn(() => said().length === 2)
  expect(said()).toEqual([true, false])
  expect(scene.fight.phase).toBe('busy')
  // Seven words, for somebody who has only just learned to read
  expect(seconds).toBeGreaterThan(2.7)
  // It takes half a second to fade
  expect(playOn(() => scene.fight.meters.length > 0)).toBeGreaterThan(0.5)
  playOn(isOver, 'flusher')
  expect(said()).toHaveLength(2)
})

it('washes Big Greasy only from the lane he is in', () => {
  meet('greasy')
  playOn(() => scene.fight.phase === 'waiting', 'greasy')
  step(120)
  expect(scene.fight.soaked).toBe(0)
  expect(scene.fight.isFar).not.toBe(scene.player.isInBackground())
  scene.handleJump()
  const seconds = playOn(() => scene.fight.turns === 1)
  expect(seconds).toBeGreaterThan(1)
  expect(seconds).toBeLessThan(2)
})
