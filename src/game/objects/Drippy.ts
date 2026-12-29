import Phaser from 'phaser'
import { DRIPPY, HANDLE, HANDLE_FRAMES, HOLE } from '../../art/drippy'
import { play } from '../../audio/effects'
import { BossFight, DEPTH, SINK, type Act, type Round, type Runner, type Setting } from './BossFight'

// Drippy, at the end of the first stop. Every round he drips until he is out of breath. Then he stands still, so the path
// carries him to Willie, who tightens his handle by landing on it.

const drips = (...after: number[]): Act[] => after.map(after => ({ after }))

/** One for each time his handle has to be tightened. */
export const ROUNDS: readonly Round[] = [
  { speed: 8.5, acts: drips(0.8, 1.7, 1.7) },
  { speed: 9.25, acts: drips(0.8, 1.5, 1.2, 1.7) },
  { speed: 10, acts: drips(0.8, 1.35, 1.1, 1.35, 1.1) },
]

// The top of his handle above the path, down where Willie can land on it
const LOW = 114
// How far his handle is from being tight, and how much of that goes with every turn
const LOOSE = 24
const A_TURN = LOOSE / ROUNDS.length
// He gives himself away when they meet: one of his own drips lands on his handle
const LESSON = { swell: 870, drip: 1300, hop: 620, squeezed: 750, over: 3300 }
const DRIP_GRAVITY = 1500
// What counts of a drip on the path when Willie runs into it
const PLOP = { half: 20, height: 34 }

interface Drip {
  sprite: Phaser.GameObjects.Sprite
  /** How fast it is falling, until it is on the path. */
  fall?: number
  /** How far along it is on its way to his handle, from 0 to 1, if that is where it is going. */
  hop?: number
}

export class Drippy extends BossFight {
  private loose = LOOSE
  /** Pictures his handle still has to turn, to the left if there are fewer than none. */
  private spin = 0
  private drips: Drip[] = []
  private readonly handle: Phaser.GameObjects.Sprite
  private readonly pipe: Phaser.GameObjects.Sprite
  /** What is hanging from his nose. */
  private readonly dribble: Phaser.GameObjects.Image

  constructor(setting: Setting) {
    super(setting, {
      name: 'drippy',
      rounds: ROUNDS,
      heights: { tall: 262, low: LOW, gone: -14 },
      middle: DRIPPY.middle / DRIPPY.width,
      hole: { sprite: 'drippy-hole', line: HOLE.line / HOLE.height },
      earth: 0x7a5540,
      isCarried: true,
    })
    this.pipe = this.part('drippy-pipe', DEPTH.behind, 0.5, 0)
    this.handle = this.part('drippy-handle', DEPTH.between, 0.5, 0)
    this.dribble = this.part('drippy-dribble', DEPTH.thrown, 0.5, 0.06)
  }

  /** Where the top of his picture is. His handle stands out of it for as far as it is loose. */
  private get bodyTop(): number { return this.top + HANDLE.bar + this.loose - DRIPPY.neck + 2 }
  private get mouth() {
    const [x, y] = DRIPPY.mouth
    return { x: this.x - DRIPPY.middle + x, y: this.bodyTop + y }
  }

  protected teach(dt: number): boolean {
    const { swell, drip, over } = LESSON
    if (this.passed(swell, dt)) this.setMood('cheeky')
    if (this.age < drip) this.windUp((this.age - swell) / (drip - swell))
    if (this.passed(drip, dt)) this.drip(0)
    return this.age >= over
  }

  protected perform() { this.drip() }

  protected windUp(size: number) {
    this.dribble.setVisible(size > 0.05).setScale(Math.min(size, 1))
  }

  private drip(hop?: number) {
    this.windUp(0)
    const { x, y } = this.mouth
    const sprite = this.scene.add.sprite(x, y + 34, 'drippy-plop').setOrigin(0.5, 1).setDepth(DEPTH.thrown)
    this.drips.push({ sprite: this.animate(sprite, 'drippy-plop'), fall: 60, hop })
    play('drip')
  }

  protected isClear({ left }: Runner): boolean {
    return this.drips.every(({ sprite, fall }) => fall === undefined && sprite.x < left - 60)
  }

  protected move(seconds: number, path: number, { left, right, feet }: Runner): boolean {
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
        this.wobble = 1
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

  protected recover(t: number) {
    // His handle goes down, and the rest of him stays where it is
    const turned = Math.min(1, t * 2.3) * A_TURN
    this.loose = LOOSE - A_TURN * (this.turns - 1) - turned
    this.height = LOW - turned
  }

  /** One more drip gets as far as the end of his nose, and thinks better of it. */
  protected beFixed(age: number) {
    this.windUp(age < 1300 ? 0.75 * Math.sin((Math.PI * age) / 1300) : 0)
  }

  protected squeeze() {
    this.setMood('squeezed')
    this.spin = HANDLE_FRAMES
    play('tighten')
  }

  private shakeOff() {
    if (this.phase !== 'teaching') return
    this.setMood('cheeky')
    this.spin = -HANDLE_FRAMES
    play('unscrew')
  }

  protected clear() {
    for (const { sprite } of this.drips) {
      this.splash(sprite.x, sprite.y - 16, 6)
      sprite.destroy()
    }
    this.drips = []
    this.windUp(0)
  }

  protected draw(seconds: number) {
    const { x, top, bodyTop } = this
    this.show(this.handle, x, top - HANDLE.top)
    this.show(this.body, x, bodyTop)
    this.show(this.pipe, x, bodyTop + DRIPPY.height - 6)
    this.pipe.setScale(1)

    const step = Math.sign(this.spin) * Math.min(Math.abs(this.spin), 24 * seconds)
    this.spin -= step
    this.handle.setFrame(Phaser.Math.Wrap(Math.round(-this.spin), 0, HANDLE_FRAMES))

    const { mouth } = this
    this.dribble.setPosition(mouth.x, mouth.y - 3)

    // Over his handle, for as long as there is something to land on
    if (this.phase === 'waiting' || this.phase === 'tired' && this.age > SINK / 2) this.point(x, top)
  }
}
