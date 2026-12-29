import Phaser from 'phaser'
import { beatNow } from '../../audio/music'
import { prefersStillness } from '../../components/ui/Water'
import { FAR_LANE_TINT } from '../layout'
import { ROAD_LIFT, ROAD_SHADOW_TINT } from './Player'

type Leader = 'willie' | 'jet-willie'

const SIZE = 0.5
// How far along the first one is, how far apart they keep, and how many fit between Willie and the edge of the picture
const LINE: Record<Leader, { from: number; every: number; across: number }> = {
  'willie': { from: 47, every: 19, across: 3 },
  'jet-willie': { from: 126, every: 20, across: 6 },
}
// How much higher a duck sits on the back of another, and the least it can be squeezed to
const STACK = 14.5
const SQUEEZED = 9
// Nobody sits quite straight up there: how far to one side each of them is, and how far it leans
const SEATS = [[0, 0], [2.4, 0.1], [-2.6, -0.13], [1.2, 0.05], [-1.4, 0.12], [3, -0.09], [-0.6, -0.05]]
// Seconds behind Willie that the first in line does whatever he does, and each one after that
const LATE = 0.1
const LATER = 0.07
// Each one up a stack takes a little longer still to notice
const HIGHER = 0.012
const REMEMBERED = 1
// How fast they catch up with a level that has already started, in units per second
const HURRY = 190
// A new one drops in once it is done with its bubble
const FALL = { from: 170, after: 0.7, gravity: 1500 }

interface Moment { at: number; height: number; lift: number }

interface Member {
  duck: Phaser.GameObjects.Image
  column: number
  layer: number
  /** Seconds since it was caught, if that was only just now. */
  since?: number
}

/** The rubber ducks that Willie has caught. They follow him everywhere, and climb on top of each other where the picture ends. */
export class DuckParade {
  private members: Member[] = []
  private shadows: Phaser.GameObjects.Image[] = []
  private line = LINE.willie
  /** Where Willie has been lately, the latest last. */
  private past: Moment[] = []
  private age = 0
  /** How far behind their places they still are. */
  private behind = 0
  private wanted = 0
  private hasTumbled = false

  /** `depth` is Willie's own when he is near, and when he is on the road. */
  constructor(private scene: Phaser.Scene, private depth: { near: number; far: number }) {}

  get size(): number { return this.wanted }

  /** Lines them up behind Willie at the start of a run. */
  gather(count: number, leader: Leader) {
    this.members.forEach(({ duck }) => {
      this.scene.tweens.killTweensOf(duck)
      duck.destroy()
    })
    this.shadows.forEach(shadow => shadow.destroy())
    this.members = []
    this.shadows = []
    this.past = []
    this.age = 0
    this.hasTumbled = false
    this.line = LINE[leader]
    this.wanted = count
    this.behind = this.isDrawn ? 0 : this.line.from + 30
  }

  /** Another one, straight out of its bubble. */
  join() {
    this.fill()
    this.wanted++
    this.fill()
    const last = this.members[this.members.length - 1]
    if (last && !prefersStillness()) last.since = 0
  }

  /** They do as Willie does, but later. `shade` is how dark the day's shadows are. */
  follow({ ground, floor, height }: { ground: number; floor: number; height: number }, seconds: number, isMoving: boolean, shade: number) {
    this.age += seconds
    this.past.push({ at: this.age, height, lift: ground - floor })
    while (this.past.length > 1 && this.past[1].at < this.age - REMEMBERED) this.past.shift()
    if (this.hasTumbled || !this.isDrawn) return
    this.fill()
    this.behind = Math.max(0, this.behind - HURRY * seconds)

    const beat = beatNow() * Math.PI
    const waddles = isMoving && !prefersStillness()
    const tops: number[] = []
    for (const [i, member] of this.members.entries()) {
      const { duck, column, layer } = member
      const { height, lift } = this.recall(LATE + column * LATER + layer * HIGHER)
      if (member.since !== undefined) member.since += seconds
      // Whoever is underneath only gives way so far
      const seat = layer === 0 ? height : Math.max(height + layer * STACK, tops[column] + SQUEEZED)
      tops[column] = seat
      const drop = this.dropOf(member)
      const [aside, lean] = layer === 0 ? SEATS[0] : SEATS[(layer * 3 + column) % SEATS.length]
      const isFar = lift > ROAD_LIFT / 2
      const [sway, step] = waddles ? [Math.sin(beat + i * 1.9), Math.abs(Math.sin(beat + i * 1.9))] : [0, 0]
      duck
        .setPosition(this.line.from - column * this.line.every - this.behind + aside + sway * layer * 0.35, ground - lift - seat - drop - step * (height > 1 ? 0 : 1.6))
        .setRotation(lean + sway * 0.13)
        .setDepth((isFar ? this.depth.far : this.depth.near) - 1 - column * 0.1 + layer * 0.01)
        .setVisible(member.since === undefined || member.since > FALL.after)
      if (isFar) duck.setTint(FAR_LANE_TINT)
      else duck.clearTint()

      if (layer > 0) continue
      const size = 1 - Phaser.Math.Clamp((height + drop) / 260, 0, 0.6)
      this.shadows[column]
        .setPosition(duck.x, ground - lift)
        .setDisplaySize(26 * size, 7 * size)
        .setAlpha(duck.visible ? size * shade : 0)
        .setTint(isFar ? ROAD_SHADOW_TINT : 0xffffff)
        .setDepth(duck.depth - 0.5)
    }
  }

  /** Willie stopped rather suddenly, so they all fall over each other. */
  tumble(ground: number) {
    if (this.hasTumbled) return
    this.hasTumbled = true
    if (prefersStillness()) return
    const { lift } = this.recall(0)
    this.shadows.forEach(shadow => shadow.setAlpha(0))
    for (const [i, { duck, layer }] of this.members.entries()) {
      const way = i % 2 ? -1 : 1
      this.scene.tweens.add({ targets: duck, y: ground - lift - Phaser.Math.Between(0, 5), duration: 420 + layer * 45, delay: 60, ease: 'Bounce.easeOut' })
      this.scene.tweens.add({ targets: duck, x: duck.x + way * Phaser.Math.Between(2, 6 + layer * 3), angle: way * Phaser.Math.Between(70, 200), duration: 460 + layer * 45, delay: 60, ease: 'Quad.easeOut' })
    }
  }

  /** Stands still once Willie does. */
  rest() {
    this.members.forEach(({ duck }) => duck.setRotation(0))
  }

  /** Up and down they go, one after another. */
  cheer() {
    if (prefersStillness()) return
    for (const [i, { duck }] of this.members.entries()) {
      this.scene.tweens.add({ targets: duck, y: duck.y - 26, duration: 170, ease: 'Quad.easeOut', yoyo: true, repeat: 4, delay: 70 * i % 500 })
    }
  }

  private get isDrawn(): boolean { return this.scene.textures.exists('rubber-duck') }

  /** Finds a place for everybody who hasn't got one yet, along the ground first. */
  private fill() {
    if (!this.isDrawn) return
    while (this.members.length < this.wanted) {
      const i = this.members.length
      const [column, layer] = [i % this.line.across, Math.floor(i / this.line.across)]
      // Its feet are 38 down a picture 42 high
      const duck = this.scene.add.image(-100, 0, 'rubber-duck').setOrigin(25 / 54, 38 / 42).setScale(SIZE)
      if (layer === 0) this.shadows[column] = this.scene.add.image(-100, 0, 'shadow')
      this.members.push({ duck, column, layer })
    }
  }

  private recall(ago: number): Moment {
    const then = this.age - ago
    for (let i = this.past.length - 1; i > 0; i--) if (this.past[i].at <= then) return this.past[i]
    return this.past[0] ?? { at: 0, height: 0, lift: 0 }
  }

  /** How high above its place a newcomer still is. */
  private dropOf(member: Member): number {
    if (member.since === undefined) return 0
    const drop = FALL.from - (FALL.gravity * Math.max(0, member.since - FALL.after) ** 2) / 2
    if (drop > 0) return drop
    member.since = undefined
    return 0
  }
}
