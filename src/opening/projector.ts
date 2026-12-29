import type { Reel } from './reel'
import { Stage, Wardrobe } from './stage'

// More than this can't be told apart in a picture that moves, and a phone has better things to do
const MOST_PIXELS = 2_100_000
const MOST_PIXELS_ON_A_PHONE = 1_000_000
/** Frames that take longer than this on average are too much for this device. Some only show 30 a second to save power, however few pixels there are. */
const SLOW_SECONDS = 1 / 26
const LOWEST_QUALITY = 0.5
/** The second half of the cast takes about this many times as long to draw as the first. */
const MORE_WORK = 1.5

/** Shows the film on a canvas, as sharp as the device can manage. */
export class Projector {
  private readonly wardrobe = new Wardrobe()
  private readonly stage: Stage | undefined
  private readonly watcher: ResizeObserver | undefined
  private quality = 1
  private pace = 1 / 60
  /** The moment that is on the screen. */
  private shown: number | undefined

  /** `onBars` hears how much of the screen is black above and below the picture. */
  constructor(private readonly reel: Reel, private readonly canvas: HTMLCanvasElement, isSteady: boolean, private readonly onBars: (part: number) => void) {
    const brush = canvas.getContext('2d', { alpha: false })
    if (!brush) return
    this.stage = new Stage(brush, this.wardrobe, isSteady)
    this.fit()
    if (typeof ResizeObserver === 'undefined') return
    this.watcher = new ResizeObserver(() => {
      this.fit()
      // A canvas that changes size is wiped, and a picture that stands still has no next frame
      if (this.stage && this.shown !== undefined) this.reel.film(this.stage, this.shown)
    })
    this.watcher.observe(canvas)
  }

  /** Has everything drawn that the film needs to start. The rest follows while it is shown. */
  async prepare(onProgress: (done: number) => void) {
    const { wardrobe, reel: { castFor, secondHalf, shadows } } = this
    const { first, later } = castFor(this.canvas.height * (1 - 2 * this.bars))
    const start = performance.now()
    const isStarted = wardrobe.fill(first, onProgress)
    const isComplete = wardrobe.fill(later).then(() => shadows.forEach(([name, color]) => wardrobe.shade(name, color)))
    await isStarted
    // A slow device needs a head start, or the second half would begin without its players
    const ahead = ((performance.now() - start) * MORE_WORK) / 1000 - secondHalf * 0.7
    if (ahead > 0) await Promise.race([isComplete, new Promise(resolve => setTimeout(resolve, ahead * 1000))])
    // Whatever is there already may as well be sent to the graphics card while everybody is waiting
    while (this.stage && wardrobe.unseen.length > 0) this.stage.rehearse()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }

  /** Shows the film as it is at a time, `seconds` after the last frame. */
  show(t: number, seconds: number) {
    this.pace += (seconds - this.pace) * 0.03
    if (this.pace > SLOW_SECONDS && this.quality > LOWEST_QUALITY) {
      this.quality = Math.max(LOWEST_QUALITY, this.quality * 0.8)
      this.pace = 1 / 60
      this.fit()
    }
    if (!this.stage) return
    this.shown = t
    this.reel.film(this.stage, t)
    this.stage.rehearse()
  }

  close() {
    this.watcher?.disconnect()
    this.wardrobe.close()
  }

  private get bars() { return Stage.bars(this.canvas.clientWidth || 1, this.canvas.clientHeight || 1) }

  private fit() {
    const { canvas } = this
    const [width, height] = [canvas.clientWidth || 1, canvas.clientHeight || 1]
    const most = window.matchMedia?.('(pointer: coarse)').matches ? MOST_PIXELS_ON_A_PHONE : MOST_PIXELS
    const density = Math.min(window.devicePixelRatio || 1, Math.sqrt(most / (width * height))) * this.quality
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    this.stage?.resize(canvas.width, canvas.height)
    this.onBars(this.bars)
  }
}
