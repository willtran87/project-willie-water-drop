import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Sheet } from '../../src/art/sheet'
import type { DrawRequest } from '../../src/art/worker'
import { getSprite, SPRITES, stillOf } from '../../src/art/sprites'

const drawSheet = vi.hoisted(() => vi.fn((): Sheet => ({ pixels: new Uint8ClampedArray(4), width: 1, height: 1, trim: [0, 0, 1, 1] })))
vi.mock('../../src/art/sheet', () => ({ drawSheet }))

/** A thread that draws when told to. */
class FakeWorker {
  static all: FakeWorker[] = []
  asked: string[] = []
  onmessage?: (event: { data: Sheet }) => void
  onerror?: (event: { preventDefault(): void }) => void
  terminate = vi.fn()
  constructor() { FakeWorker.all.push(this) }
  postMessage({ name }: DrawRequest) { this.asked.push(name) }
  finish() { this.onmessage?.({ data: { pixels: new Uint8ClampedArray(4), width: 1, height: 1, trim: [0, 0, 1, 1] } }) }
}
const asked = () => FakeWorker.all.flatMap(worker => worker.asked)
const drawnHere = () => drawSheet.mock.calls.map(([name]: unknown[]) => name)

/** A studio of its own for each test, with or without threads to help. */
async function openStudio({ threads, withHelp = true }: { threads: number; withHelp?: boolean }) {
  vi.resetModules()
  vi.stubGlobal('Worker', withHelp ? FakeWorker : undefined)
  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(threads + 1)
  return (await import('../../src/art/studio')).orderSheet
}

describe('a single drawing', () => {
  it('is the one asked for, out of all that make something move', () => {
    const render = vi.spyOn(SPRITES['periscope'], 'render').mockImplementation(() => ({}) as never)
    const still = getSprite(stillOf('periscope', 13))
    expect(still.frames).toBe(1)
    still.render(0)
    expect(render).toHaveBeenCalledExactlyOnceWith(13)
    expect(getSprite('periscope')).toBe(SPRITES['periscope'])
    render.mockRestore()
  })
})

describe('studio', () => {
  beforeEach(() => {
    FakeWorker.all = []
    drawSheet.mockClear()
  })
  afterEach(() => {
    vi.stubGlobal('Worker', undefined)
    vi.restoreAllMocks()
  })

  it('shares the work between threads, and draws nothing twice', async () => {
    const order = await openStudio({ threads: 2 })
    const orders = ['willie', 'bench', 'willie', 'logo'].map(name => order(name, 1))
    expect(FakeWorker.all.map(worker => worker.asked)).toEqual([['willie'], ['bench']])

    FakeWorker.all[0].finish()
    expect(await orders[0].ready).toBeInstanceOf(HTMLCanvasElement)
    expect(await orders[2].ready).toBe(await orders[0].ready)
    expect(FakeWorker.all[0].asked).toEqual(['willie', 'logo'])

    order('willie', 1)
    expect(asked()).toEqual(['willie', 'logo', 'bench'])
    expect(drawSheet).not.toHaveBeenCalled()
  })

  it('leaves drawing ahead until last, unless it turns out to be needed now', async () => {
    const order = await openStudio({ threads: 1 })
    order('willie', 1)
    order('bench', 1, false)
    order('logo', 1, false)
    order('signpost', 1)
    order('logo', 1)
    for (let i = 0; i < 4; i++) FakeWorker.all[0].finish()
    expect(asked()).toEqual(['willie', 'logo', 'signpost', 'bench'])
  })

  it.each([true, false])('skips what nobody is waiting for any more (threads: %s)', async withHelp => {
    const order = await openStudio({ threads: 1, withHelp })
    const first = order('willie', 1)
    const left = order('bench', 1)
    order('logo', 1)
    left.cancel()
    left.cancel()
    if (withHelp) for (let i = 0; i < 2; i++) FakeWorker.all[0].finish()
    expect(await first.ready).toBeInstanceOf(HTMLCanvasElement)
    expect(await left.ready).toBeUndefined()
    await vi.waitFor(() => expect(withHelp ? asked() : drawnHere()).toEqual(['willie', 'logo']))

    // Coming back asks for it again
    order('bench', 1)
    await vi.waitFor(() => expect(withHelp ? asked() : drawnHere()).toEqual(['willie', 'logo', 'bench']))
  })

  it('draws everything itself when a thread fails', async () => {
    const order = await openStudio({ threads: 2 })
    const orders = ['willie', 'bench', 'logo'].map(name => order(name, 1))
    FakeWorker.all[1].onerror?.({ preventDefault: () => {} })
    for (const { ready } of orders) expect(await ready).toBeInstanceOf(HTMLCanvasElement)
    expect(drawnHere()).toEqual(['willie', 'bench', 'logo'])
    expect(FakeWorker.all.every(({ terminate }) => terminate.mock.calls.length === 1)).toBe(true)
  })
})
