import Phaser from 'phaser'
import { GREASY, JET, SLICK } from '../../art/greasy'
import { play } from '../../audio/effects'
import { prefersStillness } from '../../components/ui/Water'
import { FAR_LANE_TINT } from '../layout'
import { BossFight, DEPTH, type Act, type Outcome, type Round, type Runner, type Setting } from './BossFight'
import { ROAD_LIFT } from './Player'

// Big Greasy, at the end of the last stop: all the grease and wet wipes that people sent down the drain. He rolls lumps of it
// down whichever lane the truck is in, so Willie keeps changing lanes. Once he is out of breath it is the other way round:
// in the same lane, the truck's jet washes a layer off him.

const lumps = (...after: number[]): Act[] => after.map(after => ({ after }))

/** One for each of his layers. */
export const ROUNDS: readonly Round[] = [
  { speed: 9, acts: lumps(1, 1.7, 1.7) },
  { speed: 9.75, acts: lumps(0.9, 1.5, 1.5, 1.5) },
  { speed: 10.5, acts: lumps(0.9, 1.4, 1.35, 1.35, 1.35) },
]
/** Seconds in the jet that it takes to get a layer off. */
export const SOAK = 1.1

const TALL = 232
// How much of that is left when he is out of breath
const SLUMPED = 0.76
// The can he ends up in
const CANNED = 158
const LAYER = 0.15
// How fast he changes lanes, in lanes a second, and how high he hops to do it
const CHANGES = 3.6
const HOP = 46
// What counts of a lump: this much to either side, and only the front of the truck can run into it
const LUMP = { half: 26, front: 130 }
// The jet comes out from behind the nose of the truck, this far above the path, and hits him this far from his middle
const NOZZLE = { x: 14, above: 74 }
const HITS = 92
const SPRAY_EVERY = 0.17
// The jet gives him a wash when they meet, until he gets out of its way
const LESSON = { join: 500, spray: 1000, layer: 1750, dodge: 2200, stop: 3000, over: 3400 }
// The truck is at 100 in the near lane, and at 5 in the far one
const LANE = { near: { body: DEPTH.body, jet: 98, thrown: 101 }, far: { body: 4.5, jet: 4.8, thrown: 5.4 } }

interface Lump { sprite: Phaser.GameObjects.Sprite; isFar: boolean }

export class BigGreasy extends BossFight {
  private rolling: Lump[] = []
  private isFar = false
  /** Where he is between the lanes, from 0 for the near one to 1 for the far one, and the same for the truck. */
  private lane = 0
  private truckLane = 0
  private isTruckFar = false
  private hasAimed = false
  /** Seconds he has spent in the jet since it was turned on. */
  private soaked = 0
  private isSpraying = false
  private sprayWait = 0
  private front = 0
  private view = 0
  private size = 1
  private readonly jet: Phaser.GameObjects.Sprite
  private readonly splat: Phaser.GameObjects.Sprite
  private readonly wipes: Phaser.GameObjects.Sprite

  constructor(setting: Setting) {
    super(setting, {
      name: 'greasy',
      rounds: ROUNDS,
      heights: { tall: TALL, low: TALL * SLUMPED, gone: -14 },
      middle: GREASY.middle / GREASY.width,
      hole: { sprite: 'greasy-slick', line: SLICK.line / SLICK.height },
      earth: 0xe9d9a0,
      isCarried: false,
    })
    this.wipes = this.part('greasy-wipes', DEPTH.face, GREASY.middle / GREASY.width, 0)
    this.jet = this.part('greasy-jet', DEPTH.thrown, 0, 0.5)
    this.splat = this.part('greasy-splat', DEPTH.thrown, 0.5, 0.5)
    this.animate(this.jet, 'greasy-jet')
    this.animate(this.splat, 'greasy-splat')
  }

  protected get tall(): number { return this.turns >= this.of ? CANNED : TALL * this.size }
  protected get low(): number { return this.tall * SLUMPED }
  private get floor(): number { return this.ground - ROAD_LIFT * this.lane }
  private get isInJet(): boolean { return this.isSpraying && this.isFar === this.isTruckFar }

  protected teach(dt: number): boolean {
    if (this.passed(LESSON.join, dt)) this.changeTo(this.isTruckFar)
    if (this.passed(LESSON.spray, dt)) this.setMood('cheeky')
    this.isSpraying = this.age > LESSON.spray && this.age < LESSON.stop
    if (this.passed(LESSON.layer, dt) && this.soaked > 0.3) {
      this.setMood('squeezed')
      this.wobble = 1
      play('squelch')
    }
    if (this.passed(LESSON.dodge, dt)) this.changeTo(!this.isTruckFar)
    if (this.passed(LESSON.dodge + 350, dt)) {
      this.setMood('giggling')
      play('giggle')
    }
    return this.age >= LESSON.over
  }

  private changeTo(isFar: boolean) {
    if (this.isFar === isFar) return
    this.isFar = isFar
    play('hop')
  }

  /** He lines up with the truck before he lets go. */
  protected windUp(t: number) {
    if (t <= 0 || this.hasAimed) return
    this.hasAimed = true
    this.changeTo(this.isTruckFar)
  }

  protected perform() {
    this.hasAimed = false
    this.wobble = 0.6
    const { isFar } = this
    const sprite = this.scene.add.sprite(this.x - 70, this.ground + 4 - (isFar ? ROAD_LIFT : 0), 'greasy-lump').setOrigin(0.5, 1).setDepth(LANE[isFar ? 'far' : 'near'].thrown)
    if (isFar) sprite.setTint(FAR_LANE_TINT)
    this.rolling.push({ sprite: this.animate(sprite, 'greasy-lump'), isFar })
    play('squelch')
  }

  protected isClear({ right }: Runner): boolean {
    return this.rolling.every(({ sprite }) => sprite.x < right - LUMP.front)
  }

  update(dt: number, path: number, view: number, willie: Runner): Outcome | undefined {
    this.view = view
    this.front = willie.right
    this.isTruckFar = willie.isFar
    return super.update(dt, path, view, willie)
  }

  protected move(seconds: number, path: number, { right, isFar }: Runner): boolean {
    const step = CHANGES * seconds
    this.lane += Phaser.Math.Clamp((this.isFar ? 1 : 0) - this.lane, -step, step)
    // The truck takes as long as its picture does
    this.truckLane += Phaser.Math.Clamp((isFar ? 1 : 0) - this.truckLane, -step * 1.4, step * 1.4)
    this.size += (1 - LAYER * this.turns - this.size) * Math.min(1, seconds * 6)
    if (this.phase === 'busy' || this.phase === 'teaching') this.height = this.tall
    this.isSpraying = this.phase === 'waiting' || this.phase === 'teaching' && this.isSpraying
    if (this.isSpraying) this.spray(seconds)

    let isHit = false
    this.rolling = this.rolling.filter(({ sprite, isFar: isLumpFar }) => {
      sprite.x -= path
      isHit ||= isLumpFar === isFar && sprite.x - LUMP.half < right && sprite.x + LUMP.half > right - LUMP.front
      if (sprite.x > -sprite.width) return true
      sprite.destroy()
      return false
    })
    return isHit
  }

  private spray(seconds: number) {
    this.sprayWait -= seconds
    const { isInJet } = this
    if (this.phase === 'waiting') this.setMood(isInJet ? 'squeezed' : 'tired')
    if (isInJet) {
      this.soaked += seconds
      this.wobble = Math.max(this.wobble, 0.4)
    }
    if (this.sprayWait > 0) return
    this.sprayWait = SPRAY_EVERY
    play('spray')
    if (isInJet) this.splash(this.x - HITS * this.size, this.floor - NOZZLE.above, 3)
  }

  /** He needs a rest, and picks the lane that the truck isn't in for it. */
  protected tire(willie: Runner) {
    this.soaked = 0
    this.changeTo(!willie.isFar)
  }

  protected giveIn(): Outcome | undefined {
    return this.soaked >= SOAK ? 'helped' : undefined
  }

  // He stays where he is, so there is no missing him
  protected get goal(): number { return Infinity }

  protected squeeze() {
    this.setMood('squeezed')
    play('squelch')
    play('scrub')
    // There goes a layer
    for (let i = 0; i < 4; i++) {
      this.toss(i % 2 ? 'greasy-wipe' : 'greasy-lump', [this.x + (i - 2) * 24, this.top + 70], () => [this.x - 170 + 110 * i, this.ground + 40], { up: 170 + 30 * (i % 2), ms: 520 + 40 * i, spin: 5 - 3 * i, size: 0.8 })
    }
  }

  protected clear() {
    for (const { sprite } of this.rolling) {
      this.splash(sprite.x, sprite.y - 24, 5)
      sprite.destroy()
    }
    this.rolling = []
    this.hasAimed = false
    this.isSpraying = false
  }

  protected draw() {
    const { x, lane, floor } = this
    const isCanned = this.turns >= this.of && this.phase !== 'helped' && this.phase !== 'diving'
    const depth = LANE[lane > 0.5 ? 'far' : 'near'].body
    const { ValueToColor, Interpolate, GetColor } = Phaser.Display.Color
    const { r, g, b } = Interpolate.ColorWithColor(ValueToColor(0xffffff), ValueToColor(FAR_LANE_TINT), 1, lane)
    const light = GetColor(r, g, b)
    // In a bow from one lane to the other
    const hop = prefersStillness() ? 0 : HOP * Math.sin(lane * Math.PI)
    const top = floor - this.height - hop
    const size = isCanned ? 1 : this.size
    this.show(this.body.setDepth(depth).setTint(light), x, top, size, floor)
    this.show(this.wipes.setDepth(depth + 0.1).setTint(light).setFrame(Math.min(this.turns, 1)), x, top, size, floor)
    if (this.turns >= 2) this.wipes.setVisible(false)
    this.hole.setPosition(x, floor).setDepth(depth - 0.1).setScale(0.5 + 0.5 * this.size, 1)

    // Up to him, or past him if he is in the other lane
    const start = this.front + NOZZLE.x
    const end = this.isInJet ? x - HITS * size : this.view + 40
    const jet = { depth: LANE[this.truckLane > 0.5 ? 'far' : 'near'].jet, y: this.ground - ROAD_LIFT * this.truckLane - NOZZLE.above }
    this.jet
      .setVisible(this.isSpraying)
      .setPosition(start, jet.y)
      .setDisplaySize(Math.max(60, end - start), JET.height)
      .setDepth(jet.depth)
    this.splat.setVisible(this.isInJet).setPosition(end, jet.y).setDepth(jet.depth + 0.1)
    if (this.phase === 'waiting' && !this.isInJet) this.point(x, top)
  }
}
