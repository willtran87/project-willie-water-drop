import Phaser from 'phaser'
import { DRIPPY, HANDLE, HANDLE_FRAMES, HOLE, type DrippyMood } from '../../art/drippy'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'

// Drippy, at the end of the first stop. Every round he drips until he is out of breath. Then he stands still, so the path
// carries him to Willie, who tightens his handle by landing on it. Nobody can lose: after a bump the round starts again, a
// little slower and with a drip less.

interface Round {
  /** How fast the path goes by, in units per 60 fps frame. */
  speed: number
  /** Seconds before each drip. A jump takes 0.64, so there is always time for the next one. */
  gaps: number[]
}

/** One for each time his handle has to be tightened. */
export const ROUNDS: readonly Round[] = [
  { speed: 8.5, gaps: [0.8, 1.7, 1.7] },
  { speed: 9.25, gaps: [0.8, 1.5, 1.2, 1.7] },
  { speed: 10, gaps: [0.8, 1.35, 1.1, 1.35, 1.1] },
]
// Every bump makes the round this much slower, down to the least. Any slower than that, and drips would take so long to go
// by that they were harder to hop over.
const EASIER = 0.9
const LEAST = 0.75
// How fast the path gets to his pace
const EASE = 9

// The top of his handle above the path: with his nose in the air, down where Willie can land on it, and out of sight
const TALL = 262
const LOW = 114
const GONE = -14
// How far his handle is from being tight, and how much of that goes with every turn
const LOOSE = 24
const A_TURN = LOOSE / ROUNDS.length
// Where he stands, from the right edge of the view
const FROM_EDGE = 150

// How long everything takes, in milliseconds
const RUMBLE = 650
const RISE = 480
const SINK = 380
const CATCH_BREATH = 550
const SWELL = 430
const LAUGH = 1250
const SQUEEZE = 420
const DIVE = 300
const RELIEF = 2100
// He gives himself away when they meet: one of his own drips lands on his handle
const LESSON = { drip: 1300, hop: 620, squeezed: 750, over: 3300 }
const DRIP_GRAVITY = 1500

// Willie can be this far beside the handle, or below the top of it, and still have landed on it
const BESIDE = 26
const BELOW = 60
// What counts of a drip on the path, and of Drippy himself, when Willie runs into them
const PLOP = { half: 20, height: 34 }
const BODY_HALF = 46

const DEPTH = { pipe: 60, handle: 61, body: 62, drips: 64, hole: 66, earth: 67, cue: 160 }

type Phase = 'away' | 'rumbling' | 'rising' | 'teaching' | 'dripping' | 'tired' | 'waiting' | 'tightened' | 'laughing' | 'diving' | 'fixed'

/** Where Willie is, and whether he is on his way down. */
export interface Runner { left: number; right: number; feet: number; isFalling: boolean }

/** What has just happened between the two of them. */
export type Outcome = 'bumped' | 'tightened' | 'fixed'

interface Drip {
  sprite: Phaser.GameObjects.Sprite
  /** How fast it is falling, until it is on the path. */
  fall?: number
  /** How far along it is on its way to his handle, from 0 to 1, if that is where it is going. */
  hop?: number
}

export class Drippy {
  /** How many times his handle has been tightened. */
  turns = 0
  /** How fast the path goes by, in units per 60 fps frame. He sets the pace. */
  speed: number
  private phase: Phase = 'away'
  /** Milliseconds since the phase began. */
  private age = 0
  private hasMet = false
  /** Bumps since his handle was last tightened. */
  private bumps = 0
  private x = 0
  private height = GONE
  private loose = LOOSE
  /** Pictures his handle still has to turn, to the left if there are fewer than none. */
  private spin = 0
  private wobble = 0
  /** Seconds until the next drip, and which one of the round it is. */
  private wait = 0
  private dripped = 0
  private drips: Drip[] = []

  private readonly body: Phaser.GameObjects.Sprite
  private readonly handle: Phaser.GameObjects.Sprite
  private readonly pipe: Phaser.GameObjects.Sprite
  private readonly hole: Phaser.GameObjects.Image
  /** What is hanging from his nose. */
  private readonly dribble: Phaser.GameObjects.Image
  private readonly cue: Phaser.GameObjects.Image
  private readonly earth: Phaser.GameObjects.Particles.ParticleEmitter

  /** `ground` is where the path is, and `splash` throws up some water. */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly ground: number,
    speed: number,
    tint: number,
    private readonly splash: (x: number, y: number, drops: number) => void,
  ) {
    this.speed = speed
    const part = (name: string, depth: number, x: number, y: number) => scene.add.sprite(0, 0, name).setOrigin(x, y).setDepth(depth).setVisible(false)
    this.pipe = part('drippy-pipe', DEPTH.pipe, 0.5, 0)
    this.handle = part('drippy-handle', DEPTH.handle, 0.5, 0)
    this.body = part('drippy-cheeky', DEPTH.body, DRIPPY.middle / DRIPPY.width, 0)
    this.hole = part('drippy-hole', DEPTH.hole, 0.5, HOLE.line / HOLE.height).setTint(tint)
    this.dribble = part('drippy-dribble', DEPTH.drips, 0.5, 0.06)
    this.cue = part('drippy-cue', DEPTH.cue, 0.5, 1)
    this.earth = scene.add.particles(0, 0, 'puff', {
      speedX: { min: -170, max: 90 },
      speedY: { min: -200, max: -70 },
      scale: { start: 0.7, end: 0.2 },
      alpha: { start: 1, end: 0 },
      tint: 0x7a5540,
      gravityY: 520,
      lifespan: 520,
      emitting: false,
    }).setDepth(DEPTH.earth)
  }

  /** Whether he is having a laugh at Willie, who has to sit down for a moment. */
  get isLaughing(): boolean { return this.phase === 'laughing' }

  private get round(): Round { return ROUNDS[Math.min(this.turns, ROUNDS.length - 1)] }
  private get slowness(): number { return Math.max(LEAST, EASIER ** this.bumps) }
  private get top(): number { return this.ground - this.height }
  /** Where the top of his picture is. His handle stands out of it for as far as it is loose. */
  private get bodyTop(): number { return this.top + HANDLE.bar + this.loose - DRIPPY.neck + 2 }
  private get mouth() {
    const [x, y] = DRIPPY.mouth
    return { x: this.x - DRIPPY.middle + x, y: this.bodyTop + y }
  }

  private setMood(mood: DrippyMood) {
    this.body.play(`drippy-${mood}`, true)
    if (prefersStillness()) this.body.stop()
  }

  private begin(phase: Phase) {
    this.phase = phase
    this.age = 0
  }

  /** Moves everything on by a step. `path` is how far the path goes by in it, and `view` is how much of the level is in view. */
  update(dt: number, path: number, view: number, willie: Runner): Outcome | undefined {
    const seconds = dt / 1000
    this.age += dt
    const change = this.round.speed * this.slowness - this.speed
    this.speed += Phaser.Math.Clamp(change, -EASE * seconds, EASE * seconds)

    const isHit = this.moveDrips(seconds, path, willie)
    const outcome = this.act(dt, path, view, willie) ?? (isHit ? 'bumped' : undefined)
    if (outcome === 'bumped') this.laugh()
    this.draw(seconds)
    return outcome
  }

  private act(dt: number, path: number, view: number, willie: Runner): Outcome | undefined {
    const { age, phase } = this
    const seconds = dt / 1000
    const passed = (at: number) => age >= at && age - dt < at

    if (phase === 'away') {
      // The hole he left has to be out of view before he digs another
      this.hole.x -= path
      if (this.hole.visible && this.hole.x > -HOLE.width / 2) return
      this.x = view - FROM_EDGE
      this.hole.setPosition(this.x, this.ground).setVisible(true)
      play('rumble')
      this.begin('rumbling')
    } else if (phase === 'rumbling') {
      if (Math.random() < dt / 40) this.earth.emitParticleAt(this.x + Phaser.Math.Between(-46, 46), this.ground - 4, 1)
      if (!prefersStillness()) this.hole.x = this.x + Phaser.Math.Between(-2, 2)
      if (age < (this.hasMet ? RUMBLE / 2 : RUMBLE)) return
      this.hole.x = this.x
      this.setMood(this.turns < ROUNDS.length ? 'cheeky' : 'fixed')
      this.begin('rising')
    } else if (phase === 'rising') {
      const t = Math.min(1, age / RISE)
      this.height = Phaser.Math.Linear(GONE, TALL, Phaser.Math.Easing.Back.Out(t, 1.4))
      if (t < 1) return
      if (this.turns >= ROUNDS.length) {
        play('relief')
        this.begin('fixed')
      } else if (this.hasMet) {
        this.startDripping()
      } else {
        this.hasMet = true
        this.setMood('giggling')
        play('giggle')
        this.begin('teaching')
      }
    } else if (phase === 'teaching') {
      if (passed(LESSON.drip - SWELL)) this.setMood('cheeky')
      if (age < LESSON.drip) this.swell(1 - (LESSON.drip - age) / SWELL)
      if (passed(LESSON.drip)) this.drip(0)
      if (age >= LESSON.over) this.startDripping()
    } else if (phase === 'dripping') {
      const { gaps } = this.round
      if (this.dripped < gaps.length) {
        this.wait -= seconds
        this.swell(1 - (this.wait * 1000) / SWELL)
        if (this.wait > 0) return
        this.drip()
        this.dripped++
        this.wait = (gaps[this.dripped] ?? 0) / this.slowness
      } else if (this.drips.every(({ sprite, fall }) => fall === undefined && sprite.x < willie.left - 60)) {
        this.setMood('tired')
        play('pant')
        this.begin('tired')
      }
    } else if (phase === 'tired') {
      this.height = Phaser.Math.Linear(TALL, LOW, Phaser.Math.Easing.Quadratic.InOut(Math.min(1, age / SINK)))
      if (age >= SINK + CATCH_BREATH) this.begin('waiting')
    } else if (phase === 'waiting') {
      this.carry(path)
      return this.meet(willie)
    } else if (phase === 'tightened') {
      this.carry(path)
      // His handle goes down, and the rest of him stays where it is
      const turned = Math.min(1, age / 180) * A_TURN
      this.loose = LOOSE - A_TURN * (this.turns - 1) - turned
      this.height = LOW - turned
      if (age >= SQUEEZE) this.begin('diving')
    } else if (phase === 'laughing') {
      // Back up for a better look
      this.height = Phaser.Math.Linear(this.height, TALL, Math.min(1, seconds * 9))
      if (age < LAUGH) return
      if (this.x < view / 2) this.begin('diving')
      else this.startDripping()
    } else if (phase === 'diving') {
      this.carry(path)
      this.height -= ((TALL - GONE) * seconds * 1000) / DIVE
      if (this.height > GONE) return
      this.height = GONE
      this.begin('away')
    } else {
      // One more drip gets as far as the end of his nose, and thinks better of it
      this.swell(age < 1300 ? 0.75 * Math.sin((Math.PI * age) / 1300) : 0)
      if (passed(RELIEF)) return 'fixed'
    }
  }

  /** The path takes him along when he stands still. */
  private carry(path: number) {
    this.x -= path
    this.hole.x = this.x
  }

  private startDripping() {
    this.setMood('cheeky')
    // There is always one, to show that he means it
    const { gaps } = this.round
    this.dripped = Math.min(this.bumps, gaps.length - 1)
    this.wait = gaps[0]
    this.begin('dripping')
  }

  private swell(size: number) {
    this.dribble.setVisible(size > 0.05).setScale(Math.min(size, 1))
  }

  private drip(hop?: number) {
    this.swell(0)
    const { x, y } = this.mouth
    const sprite = this.scene.add.sprite(x, y + 34, 'drippy-plop').setOrigin(0.5, 1).setDepth(DEPTH.drips).play('drippy-plop')
    if (prefersStillness()) sprite.stop()
    this.drips.push({ sprite, fall: 60, hop })
    play('drip')
  }

  /** Says whether one of them has run into Willie. */
  private moveDrips(seconds: number, path: number, { left, right, feet }: Runner): boolean {
    let isHit = false
    this.drips = this.drips.filter(drip => {
      const { sprite } = drip
      if (drip.fall !== undefined) {
        drip.fall += DRIP_GRAVITY * seconds
        sprite.y += drip.fall * seconds
        if (sprite.y < this.ground) return true
        drip.fall = undefined
        sprite.y = this.ground + 3
        this.splash(sprite.x, this.ground - 4, 5)
        play('plop')
      } else if (drip.hop !== undefined) {
        drip.hop = Math.min(1, drip.hop + (seconds * 1000) / LESSON.hop)
        const { hop } = drip
        sprite.x = Phaser.Math.Linear(this.mouth.x, this.x, hop)
        sprite.y = Phaser.Math.Linear(this.ground, this.top, hop) - 260 * hop * (1 - hop)
        if (hop < 1) return true
        this.splash(sprite.x, sprite.y, 8)
        this.squeeze()
        // Not that he would admit to anything
        this.scene.time.delayedCall(LESSON.squeezed, () => this.shakeOff())
        sprite.destroy()
        return false
      } else {
        sprite.x -= path
        isHit ||= sprite.x - PLOP.half < right && sprite.x + PLOP.half > left && feet > this.ground - PLOP.height
      }
      if (sprite.x > -sprite.width) return true
      sprite.destroy()
      return false
    })
    return isHit
  }

  /** Once he is close enough, Willie either lands on his handle or runs into him. */
  private meet({ left, right, feet, isFalling }: Runner): Outcome | undefined {
    const sunk = feet - this.top
    const isWithin = (reach: number) => right > this.x - reach && left < this.x + reach
    if (isFalling && sunk >= 0 && sunk < BELOW && isWithin(HANDLE.reach + BESIDE)) {
      this.turns++
      this.bumps = 0
      this.squeeze()
      this.begin('tightened')
      return 'tightened'
    }
    return sunk >= BELOW && isWithin(BODY_HALF) ? 'bumped' : undefined
  }

  private squeeze() {
    this.setMood('squeezed')
    this.spin = HANDLE_FRAMES
    this.wobble = 1
    play('tighten')
  }

  private shakeOff() {
    if (this.phase !== 'teaching') return
    this.setMood('cheeky')
    this.spin = -HANDLE_FRAMES
    play('unscrew')
  }

  private laugh() {
    this.bumps++
    for (const { sprite } of this.drips) {
      this.splash(sprite.x, sprite.y - 16, 6)
      sprite.destroy()
    }
    this.drips = []
    this.swell(0)
    this.setMood('giggling')
    play('giggle')
    this.begin('laughing')
  }

  /** Puts every part of him where he is. */
  private draw(seconds: number) {
    const { x, top, bodyTop, ground } = this
    // Whatever is below the path can't be seen
    const show = (part: Phaser.GameObjects.Sprite, y: number) => {
      const visible = Phaser.Math.Clamp(ground + 4 - y, 0, part.height)
      part.setPosition(x, y).setVisible(this.height > GONE && visible > 0).setCrop(0, 0, part.width, visible)
    }
    show(this.handle, top - HANDLE.top)
    show(this.body, bodyTop)
    show(this.pipe, bodyTop + DRIPPY.height - 6)

    this.wobble = Math.max(0, this.wobble - seconds * 2)
    const sway = prefersStillness() ? 0 : 0.06 * this.wobble * Math.sin(this.wobble * 26)
    for (const part of [this.handle, this.body]) part.setScale(1 + sway, 1)

    const step = Math.sign(this.spin) * Math.min(Math.abs(this.spin), 24 * seconds)
    this.spin -= step
    this.handle.setFrame(Phaser.Math.Wrap(Math.round(-this.spin), 0, HANDLE_FRAMES))

    const { mouth } = this
    this.dribble.setPosition(mouth.x, mouth.y - 3)

    // An arrow over his handle, for as long as there is something to land on
    const bounce = prefersStillness() ? 0 : 12 * Math.abs(Math.sin(this.age / 130))
    this.cue.setVisible(this.phase === 'waiting' || this.phase === 'tired' && this.age > SINK / 2).setPosition(x, top - 14 - bounce)
  }

  destroy() {
    this.drips.forEach(({ sprite }) => sprite.destroy())
    this.drips = []
    this.phase = 'away'
    for (const part of [this.body, this.handle, this.pipe, this.hole, this.dribble, this.cue, this.earth]) part.destroy()
  }
}
