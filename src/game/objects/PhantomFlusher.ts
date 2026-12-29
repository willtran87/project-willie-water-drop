import Phaser from 'phaser'
import { FLUSHER, MIST } from '../../art/flusher'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'
import { BossFight, DEPTH, SINK, type Act, type Outcome, type Round, type Runner, type Setting } from './BossFight'

// The Phantom Flusher, at the end of the fourth stop: a toilet that runs all night and sets the meters spinning. With food
// coloring in his tank, the water he loses leaves a trail that shows the way, over some meters and under others. It ends at
// the lid of his tank, and Willie stops the leak by landing on that.

interface Gate extends Act { way: 'over' | 'under' }

export const ROUNDS: readonly Round<Gate>[] = [
  { speed: 8.5, acts: [{ after: 0.7, way: 'over' }, { after: 1.5, way: 'under' }, { after: 1.4, way: 'over' }] },
  { speed: 9.25, acts: [{ after: 0.7, way: 'under' }, { after: 1.4, way: 'over' }, { after: 1.3, way: 'over' }, { after: 1.4, way: 'under' }] },
  { speed: 10, acts: [{ after: 0.7, way: 'over' }, { after: 1.3, way: 'under' }, { after: 1.2, way: 'over' }, { after: 1.2, way: 'over' }, { after: 1.3, way: 'under' }] },
]

// A different color for each leak. None is like plain water, or like the meters.
const DYES = [0xff5470, 0x4fd66b, 0xb45cff]
// The top of his tank above the path, down where Willie can land on it
const LOW = 114
const REACH = 78
// He is hardly there at first
const GHOSTLY = 0.82
// How far apart the drops of the trail are, how far above the path, and how high and how wide a bow it makes over a meter
const TRAIL = { every: 78, above: 30, up: 185, across: 190 }
// Where the trail comes out, and how much further it goes than the last meter
const LEAK = 62
const REST = 330
// How far the meters that Willie runs under are above the path, and what counts of one
const HANGING = [132, 226, 320]
const METER = { half: 28, height: 50, inset: 14 }
const WILLIE = 88
// A drop shows where the coloring goes in. There is a line to read about it, which has faded by the time the first meter comes.
const LESSON = { jump: 700, flight: 640, cheeky: 2700, over: 3500 }

interface Meter { sprite: Phaser.GameObjects.Sprite; way: Gate['way']; age: number }

export class PhantomFlusher extends BossFight<Gate> {
  private meters: Meter[] = []
  private trail: Phaser.GameObjects.Image[] = []
  /** How far the path has gone by since the round began, and how much of that the trail has covered. */
  private travelled = 0
  private laid = 0
  private isDyed = false
  /** Where along the path this round's meters go. */
  private gates: { at: number; way: Gate['way'] }[] = []
  private readonly bowl: Phaser.GameObjects.Sprite

  constructor(setting: Setting) {
    super(setting, {
      name: 'flusher',
      rounds: ROUNDS,
      heights: { tall: 270, low: LOW, gone: -14 },
      middle: FLUSHER.middle / FLUSHER.width,
      hole: { sprite: 'flusher-mist', line: MIST.line / MIST.height },
      earth: 0xcfd8f5,
      isCarried: true,
    })
    this.bowl = this.part('flusher-water', DEPTH.face, FLUSHER.middle / FLUSHER.width, 0)
  }

  get isExplaining(): boolean { return this.phase === 'teaching' && this.age >= LESSON.jump }

  private get dye(): number { return DYES[Math.min(this.turns, this.of - 1)] }

  protected teach(dt: number, _view: number, willie: Runner): boolean {
    if (this.passed(LESSON.jump, dt)) {
      play('jump')
      const from = [Math.max(willie.right, 125) + 30, this.ground - 24] as const
      this.toss('boss-helper', from, () => [this.x, this.top - 10], { up: 120, ms: LESSON.flight, spin: Math.PI * 2, onArrival: () => this.color() })
    }
    if (this.passed(LESSON.cheeky, dt)) this.setMood('cheeky')
    return this.age >= LESSON.over
  }

  private color() {
    if (this.phase !== 'teaching') return
    this.isDyed = true
    this.wobble = 1
    this.setMood('squeezed')
    this.splash(this.x, this.top, 10)
    play('fizz')
  }

  protected startRound() {
    super.startRound()
    const { acts, speed } = this.round
    this.travelled = 0
    this.laid = 0
    let at = 0
    this.gates = acts.slice(this.next).map(({ after, way }) => ({ at: at += after * speed * 60, way }))
  }

  // Everything is laid out in advance, so that the trail knows what is coming
  protected perform() {}

  protected keepBusy(_seconds: number, path: number, _view: number, willie: Runner): Outcome | 'spent' | undefined {
    const before = this.travelled
    const end = this.gates[this.gates.length - 1].at + REST
    this.travelled += path
    for (const { at, way } of this.gates) if (at > before && at <= this.travelled) this.spin(way)
    if (this.travelled < end) this.lay(at => Math.max(0, ...this.gates.map(gate => gate.way === 'over' ? 1 - ((at - gate.at) / TRAIL.across) ** 2 : 0)))
    else if (this.isClear(willie)) return 'spent'
  }

  /** Goes on with the trail up to where he is. `bow` says how high it goes there, from 0 to 1. */
  private lay(bow: (at: number) => number) {
    for (; this.laid <= this.travelled; this.laid += TRAIL.every) {
      const x = this.x - LEAK - (this.travelled - this.laid)
      this.trail.push(this.scene.add.image(x, this.ground - TRAIL.above - TRAIL.up * bow(this.laid), 'flusher-drop').setDepth(DEPTH.thrown - 1).setTint(this.dye))
    }
  }

  private spin(way: Gate['way']) {
    for (const above of way === 'over' ? [0] : HANGING) {
      const sprite = this.scene.add.sprite(this.x - LEAK, this.ground - above, 'water-meter').setOrigin(0.5, 1).setDepth(DEPTH.thrown).setScale(0.2)
      this.meters.push({ sprite: this.animate(sprite, 'floating-water-meter'), way, age: 0 })
    }
    this.wobble = 0.5
    play('whirl')
  }

  protected isClear({ left }: Runner): boolean {
    return this.meters.every(({ sprite }) => sprite.x < left - 60)
  }

  protected move(seconds: number, path: number, { left, right, feet }: Runner): boolean {
    let isHit = false
    this.meters = this.meters.filter(meter => {
      const { sprite, way } = meter
      sprite.x -= path
      meter.age += seconds
      sprite.setScale(Math.min(1, 0.2 + meter.age * 5))
      const isWithin = sprite.x - METER.half < right && sprite.x + METER.half > left
      isHit ||= isWithin && (way === 'over' ? feet > this.ground - METER.height : feet - WILLIE < this.ground - HANGING[0] - METER.inset)
      if (sprite.x > -sprite.width) return true
      sprite.destroy()
      return false
    })
    this.trail = this.trail.filter(drop => {
      drop.x -= path
      const isCaught = drop.x < right && drop.x > left - 20 && drop.y < feet + 6 && drop.y > feet - WILLIE - 16
      if (isCaught) {
        this.splash(drop.x, drop.y, 2)
        play('ping')
      } else if (drop.x > -30) return true
      drop.destroy()
      return false
    })
    return isHit
  }

  protected giveIn(_seconds: number, path: number, willie: Runner): Outcome | undefined {
    this.carry(path)
    return this.judge(willie, this.x, this.top, REACH, 46)
  }

  protected squeeze() {
    this.setMood('squeezed')
    play('flush')
    this.splash(this.x, this.top, 8)
    this.trail.forEach(drop => drop.destroy())
    this.trail = []
  }

  protected clear() {
    for (const { sprite } of this.meters) {
      this.splash(sprite.x, sprite.y - 40, 4)
      sprite.destroy()
    }
    this.trail.forEach(drop => drop.destroy())
    this.meters = []
    this.trail = []
  }

  protected draw() {
    const isFixed = this.turns >= this.of && this.phase !== 'helped' && this.phase !== 'diving'
    // He floats, until he has both feet on the ground again
    const isUp = this.phase === 'busy' || this.phase === 'teaching' || this.phase === 'laughing'
    const float = isUp && !prefersStillness() ? 7 * Math.sin(this.scene.time.now / 260) : 0
    const alpha = isFixed ? 1 : GHOSTLY + (1 - GHOSTLY) * (this.turns / this.of)
    this.show(this.body.setAlpha(alpha), this.x, this.top + float)
    this.show(this.bowl.setTint(this.dye).setAlpha(0.95), this.x, this.top + float)
    // Not while the leak is being stopped
    if (!this.isDyed || isFixed || this.phase === 'helped' || this.phase === 'diving') this.bowl.setVisible(false)
    if (this.phase === 'waiting' || this.phase === 'tired' && this.age > SINK / 2) this.point(this.x, this.top)
  }
}
