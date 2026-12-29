import Phaser from 'phaser'
import type { Mood } from '../../art/boss'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'

// What all bosses have in common. One comes up through the path, shows what he is up to and how to put a stop to it, and
// then goes on for three rounds. Every round he is busy until he is out of breath, and then Willie can help him. Nobody can
// lose: after a bump he has a laugh, and the round starts again, a little slower and with less to it.

/** Something he does while he is busy. */
export interface Act {
  /** Seconds before he does it. A jump takes 0.64, so there is always time for the next one. */
  after: number
}

export interface Round<A extends Act = Act> {
  /** How fast the path goes by, in units per 60 fps frame. */
  speed: number
  acts: readonly A[]
}

type Phase = 'away' | 'rumbling' | 'rising' | 'teaching' | 'busy' | 'tired' | 'waiting' | 'helped' | 'laughing' | 'diving' | 'fixed'
export type Place = readonly [x: number, y: number]

/** Where Willie is, whether he is on his way down, and whether he is in the far lane. */
export interface Runner { left: number; right: number; feet: number; isFalling: boolean; isFar: boolean }

/** What has just happened. Willie either `landed` on whatever sets things right, or `helped` in some other way. */
export type Outcome = 'bumped' | 'landed' | 'helped' | 'fixed'

export interface Setting {
  scene: Phaser.Scene
  /** Where the path is. */
  ground: number
  speed: number
  /** The colour of the light on the path. */
  tint: number
  /** Throws up some water. */
  splash: (x: number, y: number, drops: number) => void
}

export interface Build<A extends Act> {
  /** What his pictures are called, up to his mood. */
  name: string
  rounds: readonly Round<A>[]
  /** The top of him above the path when he is up, when he is out of breath, and when he is out of sight. */
  heights: { tall: number; low: number; gone: number }
  /** Where the middle of his picture is, from 0 to 1. */
  middle: number
  /** What he comes up through, and where the path runs across its picture, from 0 to 1. */
  hole: { sprite: string; line: number }
  /** What flies up when he does. */
  earth: number
  /** Whether the path carries him along when he is out of breath. */
  isCarried: boolean
}

interface Lob {
  sprite: Phaser.GameObjects.Image
  from: Place
  to: () => Place
  up: number
  ms: number
  /** Milliseconds since it was thrown, or until it will be if there are fewer than none. */
  age: number
  spin: number
  onArrival?: () => void
}

// Every bump makes the round this much slower, down to the least. Any slower than that, and things would take so long to go
// by that they were harder to hop over.
const EASIER = 0.9
const LEAST = 0.75
// How fast the path gets to his pace
const EASE = 9
// Where he stands, from the right edge of the view
export const FROM_EDGE = 150

// How long everything takes, in milliseconds
const RUMBLE = 650
const RISE = 480
export const SINK = 380
const CATCH_BREATH = 550
const WIND_UP = 430
const LAUGH = 1250
const SQUEEZE = 420
const DIVE = 300
const RELIEF = 2100

// Willie can be this far beside something, or below the top of it, and still have landed on it
const BESIDE = 26
const BELOW = 60
// With a second jump he can clear it altogether. This far behind him, there is no landing on it anymore.
const PAST = 130

/** When he stands at his place by the edge of the view, wherever that is. Whoever isn't carried along never leaves it. */
const AT_EDGE: readonly Phase[] = ['rumbling', 'rising', 'teaching', 'busy', 'laughing', 'fixed']

export const DEPTH = { behind: 60, between: 61, body: 62, face: 63, thrown: 64, hole: 66, earth: 67, station: 68, cue: 160 }

export abstract class BossFight<A extends Act = Act> {
  /** How many rounds are over. */
  turns = 0
  /** How fast the path goes by, in units per 60 fps frame. He sets the pace. */
  speed: number
  protected phase: Phase = 'away'
  /** Milliseconds since the phase began. */
  protected age = 0
  /** Bumps since the round before was over. */
  protected bumps = 0
  protected x = 0
  /** How much of the level was in view a step ago. */
  private viewBefore = 0
  protected height: number
  /** How tall he was when the phase began. */
  private heightBefore = 0
  /** How much he is shaking, from 1 down to 0. */
  protected wobble = 0
  /** Which act is next, and how many seconds there are until then. */
  protected next = 0
  protected wait = 0
  /** Whether he has come up through the path, for all to see. */
  hasMet = false
  /** Whether he is already out of breath when he comes up again. */
  private isSpent = false
  private lobs: Lob[] = []
  private readonly parts: Phaser.GameObjects.GameObject[] = []

  protected readonly scene: Phaser.Scene
  protected readonly ground: number
  protected splash: Setting['splash']
  protected readonly body: Phaser.GameObjects.Sprite
  protected readonly hole: Phaser.GameObjects.Image
  /** Points at whatever Willie should be after. */
  private readonly cue: Phaser.GameObjects.Image
  private readonly earth: Phaser.GameObjects.Particles.ParticleEmitter

  constructor({ scene, ground, speed, tint, splash }: Setting, protected readonly build: Build<A>) {
    this.scene = scene
    this.ground = ground
    this.speed = speed
    this.splash = splash
    this.height = build.heights.gone
    this.body = this.part(`${build.name}-cheeky`, DEPTH.body, build.middle, 0)
    this.hole = this.part(build.hole.sprite, DEPTH.hole, 0.5, build.hole.line).setTint(tint)
    this.cue = this.part('boss-cue', DEPTH.cue, 0.5, 1)
    this.earth = scene.add.particles(0, 0, 'puff', {
      speedX: { min: -170, max: 90 },
      speedY: { min: -200, max: -70 },
      scale: { start: 0.7, end: 0.2 },
      alpha: { start: 1, end: 0 },
      tint: build.earth,
      gravityY: 520,
      lifespan: 520,
      emitting: false,
    }).setDepth(DEPTH.earth)
    this.parts.push(this.earth)
  }

  /** Whether he is having a laugh at Willie, who has to sit down for a moment. */
  get isLaughing(): boolean { return this.phase === 'laughing' }
  /** Whether to say what his lesson is about, if there is anything to say. */
  get isExplaining(): boolean { return false }
  /** How many rounds there are. */
  get of(): number { return this.build.rounds.length }

  protected get round(): Round<A> { return this.build.rounds[Math.min(this.turns, this.of - 1)] }
  protected get slowness(): number { return Math.max(LEAST, EASIER ** this.bumps) }
  protected get top(): number { return this.ground - this.height }
  /** How tall he is when he is up, which may change as he gives way. */
  protected get tall(): number { return this.build.heights.tall }
  /** The same for when he is out of breath. */
  protected get low(): number { return this.build.heights.low }

  // What sets one boss apart from the next

  /** Shows what he is up to, and what to do about it, before any of it counts. Says when that is done. */
  protected abstract teach(dt: number, view: number, willie: Runner): boolean
  /** Does something that Willie has to deal with. */
  protected abstract perform(act: A): void
  /** Moves on whatever he has let loose. Says whether any of it has run into Willie. */
  protected abstract move(seconds: number, path: number, willie: Runner): boolean
  /** Whether there is nothing left for Willie to get past. */
  protected abstract isClear(willie: Runner): boolean
  /** Gets rid of whatever he has let loose. */
  protected abstract clear(): void
  /** Takes it badly that he has been helped. */
  protected abstract squeeze(): void

  /** `t` goes up to 1 as he gets ready for his next act. It is less than 0 when that is still some way off. */
  protected windUp(_t: number): void {}
  protected keepBusy(seconds: number, _path: number, _view: number, willie: Runner): Outcome | 'spent' | undefined {
    return this.goOn(seconds) && this.isClear(willie) ? 'spent' : undefined
  }
  /** He has just run out of breath. */
  protected tire(_willie: Runner): void {}
  /** Now is Willie's chance. */
  protected giveIn(_seconds: number, path: number, willie: Runner): Outcome | undefined {
    this.carry(path)
    return this.judge(willie, this.x, this.top, 88, 46)
  }
  /** Where the path has whatever Willie should land on. */
  protected get goal(): number { return this.x }
  /** Willie has jumped right over it, which does no harm. */
  protected tryAgain(): void {
    this.isSpent = true
    this.begin('diving')
  }
  /** `t` goes up to 1 while the help sinks in. */
  protected recover(_t: number): void {}
  protected beFixed(_age: number): void {}
  /** Puts every part of him where he is. */
  protected draw(_seconds: number): void {
    this.show(this.body, this.x, this.top)
  }

  // What they share

  /** A picture that belongs to him, and goes when he goes. */
  protected part(name: string, depth: number, x: number, y: number): Phaser.GameObjects.Sprite {
    const sprite = this.scene.add.sprite(0, 0, name).setOrigin(x, y).setDepth(depth).setVisible(false)
    this.parts.push(sprite)
    return sprite
  }

  protected animate<S extends Phaser.GameObjects.Sprite>(sprite: S, name: string): S {
    sprite.play(name, true)
    if (prefersStillness()) sprite.stop()
    return sprite
  }

  protected setMood(mood: Mood) {
    this.animate(this.body, `${this.build.name}-${mood}`)
  }

  protected begin(phase: Phase) {
    this.phase = phase
    this.age = 0
    this.heightBefore = this.height
  }

  /** Whether a phase has got this many milliseconds in with this step. */
  protected passed(at: number, dt: number): boolean { return this.age >= at && this.age - dt < at }

  /** Moves everything on by a step. `path` is how far the path goes by in it, and `view` is how much of the level is in view. */
  update(dt: number, path: number, view: number, willie: Runner): Outcome | undefined {
    const seconds = dt / 1000
    this.age += dt
    const change = this.round.speed * this.slowness - this.speed
    this.speed += Phaser.Math.Clamp(change, -EASE * seconds, EASE * seconds)
    this.wobble = Math.max(0, this.wobble - seconds * 2)
    this.point()
    // A phone can be turned in the middle of it all
    if (AT_EDGE.includes(this.phase) || (!this.build.isCarried && this.phase !== 'away')) this.hole.x = this.x += view - this.viewBefore
    this.viewBefore = view

    this.moveLobs(dt)
    const isHit = this.move(seconds, path, willie)
    const outcome = this.act(dt, path, view, willie) ?? (isHit ? 'bumped' : undefined)
    if (outcome === 'bumped') this.laugh()
    this.draw(seconds)
    return outcome
  }

  private act(dt: number, path: number, view: number, willie: Runner): Outcome | undefined {
    const { age, phase, hole, build: { heights, isCarried } } = this
    const seconds = dt / 1000

    if (phase === 'away') {
      // The hole he left has to be out of view before he digs another
      if (isCarried) {
        hole.x -= path
        if (hole.visible && hole.x > -hole.width / 2) return
      }
      this.x = view - FROM_EDGE
      hole.setPosition(this.x, this.ground).setVisible(true)
      play('rumble')
      this.begin('rumbling')
    } else if (phase === 'rumbling') {
      if (Math.random() < dt / 40) this.earth.emitParticleAt(this.x + Phaser.Math.Between(-46, 46), this.ground - 4, 1)
      if (!prefersStillness()) hole.x = this.x + Phaser.Math.Between(-2, 2)
      if (age < (this.hasMet ? RUMBLE / 2 : RUMBLE)) return
      hole.x = this.x
      this.setMood(this.turns < this.of ? 'cheeky' : 'fixed')
      this.begin('rising')
    } else if (phase === 'rising') {
      const t = Math.min(1, age / RISE)
      this.height = Phaser.Math.Linear(heights.gone, this.tall, Phaser.Math.Easing.Back.Out(t, 1.4))
      if (t < 1) return
      if (this.turns >= this.of) {
        play('relief')
        this.begin('fixed')
      } else if (this.isSpent) {
        this.isSpent = false
        this.rest(willie)
      } else if (this.hasMet) {
        this.startRound()
      } else {
        this.hasMet = true
        this.setMood('giggling')
        play('giggle')
        this.begin('teaching')
      }
    } else if (phase === 'teaching') {
      if (this.teach(dt, view, willie)) this.startRound()
    } else if (phase === 'busy') {
      const outcome = this.keepBusy(seconds, path, view, willie)
      if (outcome !== 'spent') return outcome === 'helped' ? this.accept(outcome) : outcome
      this.rest(willie)
    } else if (phase === 'tired') {
      this.height = Phaser.Math.Linear(this.heightBefore, this.low, Phaser.Math.Easing.Quadratic.InOut(Math.min(1, age / SINK)))
      if (age >= SINK + CATCH_BREATH) this.begin('waiting')
    } else if (phase === 'waiting') {
      if (this.goal < willie.left - PAST) return this.tryAgain() as undefined
      const outcome = this.giveIn(seconds, path, willie)
      return outcome === 'landed' || outcome === 'helped' ? this.accept(outcome) : outcome
    } else if (phase === 'helped') {
      this.carry(path)
      this.recover(Math.min(1, age / SQUEEZE))
      if (age >= SQUEEZE) this.begin('diving')
    } else if (phase === 'laughing') {
      // Back up for a better look
      this.height = Phaser.Math.Linear(this.height, this.tall, Math.min(1, seconds * 9))
      if (age < LAUGH) return
      if (this.x < view / 2) this.begin('diving')
      else this.startRound()
    } else if (phase === 'diving') {
      this.carry(path)
      this.height -= ((this.tall - heights.gone) * seconds * 1000) / DIVE
      if (this.height > heights.gone) return
      this.height = heights.gone
      this.begin('away')
    } else {
      this.beFixed(age)
      if (this.passed(RELIEF, dt)) return 'fixed'
    }
  }

  private rest(willie: Runner) {
    this.setMood('tired')
    play('pant')
    this.begin('tired')
    this.tire(willie)
  }

  /** The path takes him along when he stands still. */
  protected carry(path: number) {
    if (!this.build.isCarried) return
    this.x -= path
    this.hole.x = this.x
  }

  protected startRound() {
    this.setMood('cheeky')
    const { acts } = this.round
    // There is always one, to show that he means it
    this.next = Math.min(this.bumps, acts.length - 1)
    this.wait = acts[0].after
    this.begin('busy')
  }

  /** Gets on with the round, over and over if it `loops`. Says whether he is done. */
  protected goOn(seconds: number, loops = false): boolean {
    const { acts } = this.round
    if (this.next >= acts.length && !loops) return true
    this.wait -= seconds
    this.windUp(1 - (this.wait * 1000) / WIND_UP)
    if (this.wait > 0) return false
    this.perform(acts[this.next % acts.length])
    this.next++
    this.wait = acts[this.next % acts.length].after / this.slowness
    return false
  }

  /** Willie either lands on what is at `x`, whose `top` reaches this far to both sides, or runs into the rest of it. */
  protected judge({ left, right, feet, isFalling }: Runner, x: number, top: number, reach: number, width: number): Outcome | undefined {
    const sunk = feet - top
    const isWithin = (distance: number) => right > x - distance && left < x + distance
    if (isFalling && sunk >= 0 && sunk < BELOW && isWithin(reach + BESIDE)) return 'landed'
    return sunk >= BELOW && isWithin(width) ? 'bumped' : undefined
  }

  private accept(outcome: Outcome): Outcome {
    this.turns++
    this.bumps = 0
    this.wobble = 1
    this.squeeze()
    this.begin('helped')
    return outcome
  }

  private laugh() {
    this.bumps++
    this.clear()
    this.setMood('giggling')
    play('giggle')
    this.begin('laughing')
  }

  /** Puts an arrow over something, for as long as it is asked for in every step. */
  protected point(x?: number, y = 0) {
    this.cue.setVisible(x !== undefined)
    if (x === undefined) return
    const bounce = prefersStillness() ? 0 : 12 * Math.abs(Math.sin(this.age / 130))
    this.cue.setPosition(x, y - 14 - bounce)
  }

  /** Shows a part of him at its place, down to the path. Whatever is below that can't be seen. */
  protected show(part: Phaser.GameObjects.Sprite, x: number, y: number, size = 1, floor = this.ground) {
    const sway = prefersStillness() ? 0 : 0.06 * this.wobble * Math.sin(this.wobble * 26)
    const visible = Phaser.Math.Clamp((floor + 4 - y) / size, 0, part.height)
    part.setPosition(x, y).setScale(size * (1 + sway), size).setVisible(this.height > this.build.heights.gone && visible > 0).setCrop(0, 0, part.width, visible)
  }

  /** Throws something in a bow, `up` this much higher than a straight line. */
  protected toss(name: string, from: Place, to: () => Place, { up = 120, ms = 450, delay = 0, size = 1, spin = 0, tint = 0xffffff, onArrival }:
    { up?: number; ms?: number; delay?: number; size?: number; spin?: number; tint?: number; onArrival?: () => void } = {}) {
    const sprite = this.scene.add.image(...from, name).setDepth(DEPTH.station + 1).setScale(size).setTint(tint).setVisible(delay <= 0)
    this.lobs.push({ sprite, from, to, up, ms, age: -delay, spin, onArrival })
  }

  private moveLobs(dt: number) {
    const lobs = this.lobs
    // Whatever arrives may throw something else
    this.lobs = []
    const underway = lobs.filter(lob => {
      const { sprite, from, up, ms, spin } = lob
      lob.age += dt
      if (lob.age < 0) return true
      const t = Math.min(1, lob.age / ms)
      const [x, y] = lob.to()
      sprite
        .setPosition(Phaser.Math.Linear(from[0], x, t), Phaser.Math.Linear(from[1], y, t) - 4 * up * t * (1 - t))
        .setRotation(prefersStillness() ? 0 : spin * t)
        .setVisible(true)
      if (t < 1) return true
      sprite.destroy()
      lob.onArrival?.()
      return false
    })
    this.lobs.unshift(...underway)
  }

  destroy() {
    this.splash = () => {}
    this.clear()
    this.lobs.forEach(({ sprite }) => sprite.destroy())
    this.lobs = []
    this.phase = 'away'
    this.parts.forEach(part => part.destroy())
  }
}
