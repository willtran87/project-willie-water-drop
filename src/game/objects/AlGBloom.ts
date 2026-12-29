import Phaser from 'phaser'
import { AL, POND } from '../../art/al'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'
import { BossFight, DEPTH, type Act, type Outcome, type Round, type Runner, type Setting } from './BossFight'

// Al G. Bloom, at the end of the third stop. He is a lot of algae, and grows on whatever washes down the street: leaves, and
// fertilizer. Willie scoops up the leaves by running or jumping into them, and hops over the bags. Whatever leaves he misses
// go to Al, so there are always more on the way. With every round Al is a size smaller, until he is as small as he should be.

interface Litter extends Act {
  /** Leaves at Willie's feet or up in the air, a bag, or leaves above a bag. */
  what: 'low' | 'high' | 'bag' | 'both'
}

export const ROUNDS: readonly Round<Litter>[] = [
  { speed: 10, acts: [{ after: 0.6, what: 'high' }, { after: 1.3, what: 'bag' }, { after: 1.4, what: 'low' }, { after: 1.2, what: 'both' }] },
  { speed: 10.75, acts: [{ after: 0.6, what: 'both' }, { after: 1.4, what: 'low' }, { after: 1.1, what: 'bag' }, { after: 1.3, what: 'high' }] },
  { speed: 11.5, acts: [{ after: 0.6, what: 'bag' }, { after: 1.2, what: 'both' }, { after: 1.3, what: 'high' }, { after: 1.2, what: 'both' }, { after: 1.2, what: 'low' }] },
]
/** How many heaps of leaves make a round. */
export const WANTED = [4, 6, 7]

const TALL = 236
// What is left of him in the end, which is a different picture
const SMALL = 122
// How much smaller a round makes him, and how much a heap of leaves feeds him, up to a point
const SHRINKS = 0.19
const FEEDS = 0.05
const FATTEST = 0.14
// How far the leaves are above the path, and how far they reach
const HEIGHTS = { low: 42, high: 212 }
const LEAVES = 40
const BAG = { half: 24, height: 52 }
const WILLIE = 88
// He eats a heap of leaves and grows, and then Willie gets one first
const LESSON = { leaves: 450, burp: 1500, next: 2000, atLeast: 2600, after: 700 }

interface Thing { sprite: Phaser.GameObjects.Sprite; isBag: boolean; y: number; age: number }

export class AlGBloom extends BossFight<Litter> {
  private things: Thing[] = []
  /** Heaps of leaves that Willie has got this round, and that Al has. */
  private scooped = 0
  private eaten = 0
  private size = 1
  /** Milliseconds since the last heap of leaves was scooped up. */
  private sinceScoop = Infinity

  constructor(setting: Setting) {
    super(setting, {
      name: 'al',
      rounds: ROUNDS,
      heights: { tall: TALL, low: TALL, gone: -14 },
      middle: AL.middle / AL.width,
      hole: { sprite: 'al-pond', line: POND.line / POND.height },
      earth: 0x7fae45,
      isCarried: false,
    })
  }

  protected get tall(): number { return this.turns >= this.of ? SMALL : TALL * this.size }

  protected teach(dt: number, view: number): boolean {
    if (this.passed(LESSON.leaves, dt)) this.toss('al-leaves', [view + 60, this.ground - 210], () => this.mouth, { up: 40, ms: 700, spin: -4, onArrival: () => this.eat(2) })
    if (this.passed(LESSON.burp, dt)) {
      this.setMood('giggling')
      play('burp')
    }
    if (this.passed(LESSON.next, dt)) {
      this.setMood('cheeky')
      this.send(view + 60, 'low')
    }
    return this.age > LESSON.atLeast && this.things.length === 0 && this.sinceScoop > LESSON.after
  }

  private get mouth() { return [this.x - 6, this.top + AL.mouth * this.size] as const }

  protected startRound() {
    super.startRound()
    this.scooped = Math.min(this.bumps, WANTED[this.turns] - 1)
    this.eaten = 0
  }

  protected keepBusy(seconds: number, _path: number, view: number): Outcome | undefined {
    this.edge = view + 60
    if (this.scooped >= WANTED[this.turns]) return 'helped'
    this.goOn(seconds, true)
  }

  /** Just out of view, where everything comes from. */
  private edge = 0

  protected perform({ what }: Litter) {
    if (what === 'low' || what === 'high') this.send(this.edge, what)
    else this.send(this.edge, 'bag')
    if (what === 'both') this.send(this.edge, 'high')
  }

  private send(x: number, what: 'low' | 'high' | 'bag') {
    const isBag = what === 'bag'
    const y = this.ground - (isBag ? -3 : HEIGHTS[what])
    const name = isBag ? 'al-bag' : 'al-leaves'
    const sprite = this.scene.add.sprite(x, y, name).setOrigin(0.5, isBag ? 1 : 0.5).setDepth(DEPTH.thrown)
    this.things.push({ sprite: this.animate(sprite, name), isBag, y, age: 0 })
    if (!isBag) play('rustle')
  }

  protected isClear(): boolean { return true }

  protected move(seconds: number, path: number, { left, right, feet }: Runner): boolean {
    this.sinceScoop += seconds * 1000
    const grown = Math.min(FATTEST, FEEDS * this.eaten)
    const wanted = WANTED[Math.min(this.turns, this.of - 1)]
    const size = 1 - SHRINKS * (this.turns + (this.phase === 'busy' ? 0.7 * this.scooped / wanted : 0)) + grown
    this.size += (size - this.size) * Math.min(1, seconds * 7)
    if (this.phase === 'busy' || this.phase === 'teaching') this.height = this.tall

    let isHit = false
    this.things = this.things.filter(thing => {
      const { sprite, isBag } = thing
      sprite.x -= path
      thing.age += seconds
      const isWithin = (half: number) => sprite.x - half < right && sprite.x + half > left
      if (isBag) {
        isHit ||= isWithin(BAG.half) && feet > this.ground - BAG.height
        if (sprite.x > -sprite.width) return true
        sprite.destroy()
        return false
      }
      if (!prefersStillness()) sprite.y = thing.y + 7 * Math.sin(thing.age * 5)
      if (isWithin(LEAVES) && feet - WILLIE < thing.y + LEAVES && feet > thing.y - LEAVES) {
        this.scoop(sprite)
        return false
      }
      if (sprite.x > left - 60) return true
      // Down the drain, and up again where Al is
      this.toss('al-leaves', [sprite.x, sprite.y], () => this.mouth, { up: 150, ms: 750, spin: 5, onArrival: () => this.eat() })
      sprite.destroy()
      return false
    })
    return isHit
  }

  private scoop(sprite: Phaser.GameObjects.Sprite) {
    this.scooped++
    this.sinceScoop = 0
    play('scoop')
    for (let i = 0; i < 4; i++) {
      this.toss('al-leaf', [sprite.x, sprite.y], () => [sprite.x - 70 + 45 * i, sprite.y - 90 - 20 * (i % 2)], { up: 20, ms: 380 + 40 * i, spin: 4 - 2 * i })
    }
    sprite.destroy()
    this.wobble = 0.7
    // That was his
    if (this.phase === 'teaching') this.setMood('squeezed')
    this.eaten = Math.max(0, this.eaten - 1)
  }

  private eat(helpings = 1) {
    if (this.phase !== 'busy' && this.phase !== 'teaching') return
    this.eaten += helpings
    this.wobble = 0.8
    play('gulp')
  }

  protected squeeze() {
    this.eaten = 0
    this.setMood('squeezed')
    play('shrink')
    this.clear()
  }

  protected recover() { this.height = this.tall }

  protected clear() {
    for (const { sprite, isBag } of this.things) {
      if (isBag) this.splash(sprite.x, this.ground - 24, 5)
      sprite.destroy()
    }
    this.things = []
  }

  protected draw() {
    this.show(this.body, this.x, this.top, this.turns >= this.of && this.phase !== 'helped' && this.phase !== 'diving' ? 1 : this.size)
    this.hole.setScale(0.55 + 0.45 * this.size, 1)
    // Until he has got the idea
    const leaves = this.things.find(({ sprite, isBag }) => !isBag && sprite.x > 140)
    if (leaves && this.turns === 0 && this.phase !== 'laughing') this.point(leaves.sprite.x, leaves.sprite.y - 34)
  }
}
