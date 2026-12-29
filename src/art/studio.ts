import { getSheet, getSpriteImage, keepSheet, makeSpriteImage, spriteSheet, type SpriteImage } from './canvas'
import type { Sheet } from './sheet'
import { arrangement } from './sprites'
import type { DrawRequest } from './worker'

// Drawing is slow work, so other threads do it while the page and the game carry on.

/** Something on its way. Cancel it if it is no longer needed, so that others don't wait behind it. */
export interface Order<T> {
  /** Nothing if the order was cancelled before its turn came. */
  ready: Promise<T | undefined>
  cancel(): void
}

interface Job {
  name: string
  density: number
  /** How many orders are waiting for it. */
  waiting: number
  urgent: boolean
  isBeingDrawn: boolean
  ready: Promise<HTMLCanvasElement | undefined>
  finish(canvas?: HTMLCanvasElement): void
}

interface Helper {
  worker: Worker
  job?: Job
}

// More would hardly help, and leaves something for the page itself
const MOST_HELPERS = Math.min(4, Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1))

/** Everything ordered and not finished yet, in order. */
const jobs = new Map<string, Job>()
let helpers: Helper[] = []
let canHaveHelp = typeof Worker !== 'undefined'
let isDrawingHere = false

/** Has a sprite drawn. Anything that isn't `urgent` waits until everything that is has been drawn. */
export function orderSheet(name: string, density: number, urgent = true): Order<HTMLCanvasElement> {
  const drawn = getSheet(name, density)
  if (drawn) return { ready: Promise.resolve(drawn), cancel: () => {} }

  const key = `${name}@${density}`
  let job = jobs.get(key)
  if (!job) {
    let finish: Job['finish'] = () => {}
    const ready = new Promise<HTMLCanvasElement | undefined>(resolve => { finish = resolve })
    job = { name, density, waiting: 0, urgent, isBeingDrawn: false, ready, finish }
    jobs.set(key, job)
  }
  job.waiting++
  job.urgent ||= urgent
  handOut()

  const { ready } = job
  let isCancelled = false
  return {
    ready,
    cancel: () => {
      if (!isCancelled) job.waiting--
      isCancelled = true
    },
  }
}

/** Has a sprite drawn for use in HTML. */
export function orderSpriteImage(name: string, density: number, whole = false, urgent = true): Order<SpriteImage> {
  const { ready, cancel } = orderSheet(name, density, urgent)
  return {
    ready: ready.then(sheet => sheet && (getSpriteImage(name, density, whole) ?? makeSpriteImage(name, density, whole))),
    cancel,
  }
}

function nextJob(): Job | undefined {
  let later: Job | undefined
  for (const [key, job] of jobs) {
    if (job.isBeingDrawn) continue
    if (job.waiting === 0) {
      jobs.delete(key)
      job.finish()
      continue
    }
    if (job.urgent) return job
    later ??= job
  }
  return later
}

function complete(job: Job, canvas?: HTMLCanvasElement) {
  jobs.delete(`${job.name}@${job.density}`)
  job.finish(canvas)
}

function handOut() {
  while (canHaveHelp) {
    const helper = helpers.find(({ job }) => !job) ?? (helpers.length < MOST_HELPERS ? hire() : undefined)
    const job = helper && nextJob()
    if (!job) break
    helper.job = job
    job.isBeingDrawn = true
    helper.worker.postMessage({ name: job.name, density: job.density, arrangement: arrangement() } satisfies DrawRequest)
  }
  if (!canHaveHelp) drawHere()
}

function hire(): Helper | undefined {
  try {
    const helper: Helper = { worker: new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) }
    helper.worker.onmessage = ({ data }: MessageEvent<Sheet>) => {
      const { job } = helper
      helper.job = undefined
      if (job) complete(job, keepSheet(job.name, job.density, data))
      handOut()
    }
    helper.worker.onerror = event => {
      event.preventDefault()
      doWithout()
    }
    helpers.push(helper)
    return helper
  } catch {
    doWithout()
  }
}

/** Some browsers can't start these threads, and one that fails would never finish its job. */
function doWithout() {
  canHaveHelp = false
  for (const { worker, job } of helpers) {
    worker.terminate()
    if (job) job.isBeingDrawn = false
  }
  helpers = []
  drawHere()
}

/** Draws on this thread, one sprite between frames, so the page stays responsive. */
function drawHere() {
  if (isDrawingHere || jobs.size === 0) return
  isDrawingHere = true
  setTimeout(() => {
    isDrawingHere = false
    const job = nextJob()
    if (!job) return
    try {
      complete(job, spriteSheet(job.name, job.density))
    } finally {
      jobs.delete(`${job.name}@${job.density}`)
      drawHere()
    }
  }, 0)
}
