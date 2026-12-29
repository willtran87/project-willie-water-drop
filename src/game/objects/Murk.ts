import Phaser from 'phaser'
import { MURK, POOL, STATION } from '../../art/murk'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'
import { BossFight, DEPTH, SINK, type Act, type Outcome, type Round, type Runner, type Setting } from './BossFight'

// The Murk, at the end of the second stop. It sends waves of cloudy water down the path, and some are so long that they take
// a second jump. Once it is out of breath, one of the machines from the treatment plant comes by, and Willie sets it going by
// landing on it. The first lets the dirt settle, the second filters the water and the third disinfects it.

interface Wave extends Act { isLong?: boolean }

/** One for each machine. */
export const ROUNDS: readonly Round<Wave>[] = [
  { speed: 8.5, acts: [{ after: 0.8 }, { after: 1.6 }, { after: 1.7, isLong: true }] },
  { speed: 9.25, acts: [{ after: 0.8 }, { after: 1.6, isLong: true }, { after: 1.8 }, { after: 1.6, isLong: true }] },
  { speed: 10, acts: [{ after: 0.8, isLong: true }, { after: 1.8 }, { after: 1.2 }, { after: 1.6, isLong: true }, { after: 1.8 }] },
]

// What colour it is before every round, and once it is clean. Its picture is clear water, so this is only the dirt.
const DIRT = [0x9fa468, 0xbcc48e, 0xd3e6cf, 0xffffff]
const SPECKS = [1, 0.6, 0.28, 0]
// What each machine puts in: lime to make the dirt clump, sand to catch the rest of it, and chlorine
const TREATMENTS = [0xffffff, 0xf0c878, 0xbdf5ff]
// The top of a machine above the path
export const MACHINE = 114
const RISES = 420
// What counts of a wave when Willie runs into it. A bump makes them shorter as well.
const WAVES = { short: 40, long: 88, height: 30, shorter: 0.16, least: 0.62 }
// A drop shows how it is done: over a wave with a second jump, and down on the machine
const LESSON = { machine: 350, jump: 900, again: 330, land: 480, over: 3700 }

interface Surge { sprite: Phaser.GameObjects.Sprite; half: number; isWaiting: boolean }

export class Murk extends BossFight<Wave> {
  /** The water itself. Its face is a picture of its own, so that dirt doesn't get in its eyes. */
  private readonly water: Phaser.GameObjects.Sprite
  private readonly specks: Phaser.GameObjects.Sprite
  private readonly machine: Phaser.GameObjects.Sprite
  private readonly plunger: Phaser.GameObjects.Sprite
  private machineX = 0
  private machineHeight = 0
  private isMachineOut = false
  /** How far the plunger is down, from 0 to 1. */
  private pressed = 0
  /** How many treatments it has had, on the way from one to the next. */
  private clean = 0
  private cleanSoon = 0
  private surges: Surge[] = []

  constructor(setting: Setting) {
    super(setting, {
      name: 'murk',
      rounds: ROUNDS,
      heights: { tall: 214, low: 122, gone: -14 },
      middle: MURK.middle / MURK.width,
      hole: { sprite: 'murk-pool', line: POOL.line / POOL.height },
      earth: DIRT[0],
      isCarried: false,
    })
    this.water = this.part('murk-water', DEPTH.behind, MURK.middle / MURK.width, 0)
    this.specks = this.part('murk-specks', DEPTH.between, MURK.middle / MURK.width, 0)
    this.plunger = this.part('murk-plunger', DEPTH.station, 0.5, 0)
    this.machine = this.part('murk-machine', DEPTH.station, 0.5, 0)
    this.animate(this.water, 'murk-water')
    this.animate(this.specks, 'murk-specks')
  }

  protected teach(dt: number, view: number, willie: Runner): boolean {
    const { ground } = this
    if (this.passed(LESSON.machine, dt)) {
      this.setMood('cheeky')
      this.sendMachine(view - 350)
      this.surge(view - 500, true, true)
    }
    if (this.passed(LESSON.jump, dt)) {
      play('jump')
      const from = [Math.max(willie.right, 125) + 30, ground - 24] as const
      const between = [view - 540, ground - 130] as const
      this.toss('boss-helper', from, () => between, {
        up: 45, ms: LESSON.again, onArrival: () => {
          play('jumpAgain')
          this.toss('boss-helper', between, () => [this.machineX, ground - MACHINE - 20], { up: 105, ms: LESSON.land, spin: Math.PI * 2, onArrival: () => this.showOff() })
        },
      })
    }
    if (this.passed(LESSON.over - 500, dt)) this.clear()
    return this.age >= LESSON.over
  }

  /** It works, but not for long. */
  private showOff() {
    if (this.phase !== 'teaching') return
    this.wobble = 1
    this.treat(0.8)
    this.scene.time.delayedCall(1000, () => {
      if (this.phase !== 'teaching') return
      this.cleanSoon = 0
      this.setMood('giggling')
      play('giggle')
    })
  }

  protected perform({ isLong }: Wave) {
    this.wobble = 0.6
    this.surge(this.x - (isLong ? 130 : 95), isLong)
  }

  private surge(x: number, isLong = false, isWaiting = false) {
    const name = isLong ? 'murk-wave-long' : 'murk-wave'
    const size = Math.max(WAVES.least, 1 - WAVES.shorter * this.bumps)
    const sprite = this.animate(this.scene.add.sprite(x, this.ground + 4, name).setOrigin(0.5, 1).setDepth(DEPTH.thrown).setScale(size, 1), name)
    sprite.setTint(DIRT[this.turns])
    this.surges.push({ sprite, half: (isLong ? WAVES.long : WAVES.short) * size, isWaiting })
    play('slosh')
  }

  protected isClear({ left }: Runner): boolean {
    return this.surges.every(({ sprite, half }) => sprite.x + half < left - 50)
  }

  protected move(seconds: number, path: number, { left, right, feet }: Runner): boolean {
    const isPassing = !this.isLaughing && this.phase !== 'teaching' && this.phase !== 'tired'
    if (isPassing) this.machineX -= path
    this.machineHeight = Phaser.Math.Clamp(this.machineHeight + ((this.isMachineOut ? MACHINE : -MACHINE) * seconds * 1000) / RISES, 0, MACHINE)
    this.pressed = Math.max(0, this.pressed - seconds * 2.2)
    this.clean += (this.cleanSoon - this.clean) * Math.min(1, seconds * 5)

    let isHit = false
    this.surges = this.surges.filter(({ sprite, half, isWaiting }) => {
      if (isWaiting) return true
      sprite.x -= path
      isHit ||= sprite.x - half < right && sprite.x + half > left && feet > this.ground - WAVES.height
      if (sprite.x > -sprite.width) return true
      sprite.destroy()
      return false
    })
    return isHit
  }

  protected tire() { this.sendMachine(this.x) }

  private sendMachine(x: number) {
    this.machineX = x
    this.machineHeight = 0
    this.isMachineOut = true
    this.machine.setFrame(Math.min(this.turns, this.of - 1))
  }

  protected giveIn(_seconds: number, _path: number, willie: Runner): Outcome | undefined {
    return this.judge(willie, this.machineX, this.ground - MACHINE, STATION.reach, 46)
  }

  protected get goal(): number { return this.machineX }

  /** There is always another one where that came from. */
  protected tryAgain() {
    this.begin('tired')
    this.tire()
  }

  /** Something flies over from the machine, and makes a difference. */
  private treat(soon: number) {
    this.setMood('squeezed')
    this.pressed = 1
    play('pump')
    const treatment = TREATMENTS[Math.min(this.turns, this.of) - (this.phase === 'teaching' ? 0 : 1)]
    for (let i = 0; i < 7; i++) {
      this.toss('puff', [this.machineX + 40, this.ground - MACHINE + 20], () => [this.x + (i - 3) * 22, this.top + 30], { up: 110 + 14 * (i % 3), ms: 330 + 30 * i, delay: i * 25, size: 0.8, tint: treatment })
    }
    this.scene.time.delayedCall(420, () => {
      if (this.phase === 'away') return
      this.cleanSoon = soon
      play('fizz')
    })
  }

  protected squeeze() { this.treat(this.turns) }

  protected clear() {
    for (const { sprite } of this.surges) {
      this.splash(sprite.x, this.ground - 14, 6)
      sprite.destroy()
    }
    this.surges = []
    this.isMachineOut = false
  }

  protected draw() {
    const { x, top, clean } = this
    const from = Math.min(Math.floor(clean), DIRT.length - 2)
    const { ValueToColor, Interpolate, GetColor } = Phaser.Display.Color
    const { r, g, b } = Interpolate.ColorWithColor(ValueToColor(DIRT[from]), ValueToColor(DIRT[from + 1]), 1, clean - from)
    const dirt = GetColor(r, g, b)
    this.hole.setTint(dirt)
    this.show(this.body, x, top)
    this.show(this.water.setTint(dirt), x, top)
    this.show(this.specks.setAlpha(Phaser.Math.Linear(SPECKS[from], SPECKS[from + 1], clean - from)), x, top)
    if (this.turns >= this.of && this.phase !== 'helped' && this.phase !== 'diving') {
      // By now it is a glass of water
      this.water.setVisible(false)
      this.specks.setVisible(false)
    }

    const shown = this.ground - this.machineHeight
    for (const [part, y] of [[this.plunger, shown + 16 * Math.sin(this.pressed * Math.PI)], [this.machine, shown + STATION.deck]] as const) {
      part.setPosition(this.machineX, y).setVisible(this.machineHeight > 4).setCrop(0, 0, part.width, Phaser.Math.Clamp(this.ground + 4 - y, 0, part.height))
    }
    if (this.isMachineOut && this.machineX > 160 && (this.phase === 'waiting' || this.phase === 'tired' && this.age > SINK)) this.point(this.machineX, shown)
    if (prefersStillness()) this.pressed = 0
  }
}
