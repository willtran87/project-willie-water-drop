import type Phaser from 'phaser'
import { rhymeOf, RHYMES, signName } from '../../data/rhymes'
import { toReferenceFrames } from '../timing'
import type { LevelConfig } from '../../types'

// Seconds before the first sign, from one sign to the next, and from the end of the rhyme until it comes round again
const FIRST = 0.8
const NEXT = 1.5
const AGAIN = 22
// Signs start out just past the edge of the picture
const PAST_EDGE = 90

interface Place {
  /** How high above the bottom of the level the lawn or the roadside is, and what is behind and in front of it. */
  above: number
  depth: number
  tint: number
}

/** A rhyme beside the road, one sign at a time. */
export class RoadSigns {
  private signs: Phaser.GameObjects.Image[] = []
  private next = 0
  private wait = FIRST
  private readonly names: string[]

  constructor(private scene: Phaser.Scene, private config: LevelConfig, private place: Place) {
    const rhyme = rhymeOf(config)
    this.names = RHYMES[config.day][rhyme].map((_, sign) => signName(config.day, rhyme, sign))
  }

  /** `edge` is how much of the level is in view, and `isTaken` says whether something else already stands at a place. */
  update(speed: number, dt: number, edge: number, isTaken: (x: number) => boolean) {
    for (const sign of this.signs) sign.x -= speed * toReferenceFrames(dt)
    this.signs = this.signs.filter(sign => {
      if (sign.x > -sign.width) return true
      sign.destroy()
      return false
    })

    // Nothing to put up until all of them are painted
    if (speed <= 0 || !this.names.every(name => this.scene.textures.exists(name))) return
    this.wait -= dt / 1000
    if (this.wait > 0 || isTaken(edge + PAST_EDGE)) return
    const { above, depth, tint } = this.place
    this.signs.push(this.scene.add.image(edge + PAST_EDGE, this.config.canvasSize[1] - above, this.names[this.next]).setOrigin(0.5, 1).setDepth(depth).setTint(tint))
    this.next = (this.next + 1) % this.names.length
    this.wait = this.next === 0 ? AGAIN : NEXT
  }

  destroy() {
    this.signs.forEach(sign => sign.destroy())
    this.signs = []
  }
}
