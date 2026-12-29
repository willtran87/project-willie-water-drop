// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { offline } from '../offline/plugin'

const SCOPE = 'https://example.github.io/project-willie-water-drop/'

/** What the plugin adds to a build made of these files. */
function build(files: Record<string, string>) {
  const plugin = offline() as unknown as { configResolved: (config: object) => void; generateBundle: (this: object, options: object, bundle: object) => void }
  const emitFile = vi.fn()
  plugin.configResolved({ publicDir: 'public' })
  const bundle = Object.fromEntries(Object.entries(files).map(([fileName, source]) => [fileName, { fileName, type: 'asset', source }]))
  plugin.generateBundle.call({ emitFile, error: (message: string) => { throw new Error(message) } }, {}, bundle)
  const { fileName, source } = emitFile.mock.calls[0][0]
  expect(fileName).toBe('sw.js')
  return source as string
}

const FILES = { 'index.html': '<html>', 'assets/index-abc.js': 'play()', 'assets/index-abc.js.map': '{}' }

/** Runs the worker with a pretend network and pretend caches. */
function start(source: string) {
  const stores = new Map<string, Map<string, string>>([['another-project-1', new Map()], ['willie-water-drop-old', new Map()]])
  const network = vi.fn(async (request: { url: string }) => ({ status: 200, body: `new ${request.url}` }))
  const caches = {
    open: async (name: string) => {
      const store = stores.get(name) ?? stores.set(name, new Map()).get(name)!
      return { addAll: async (requests: Request[]) => requests.forEach(({ url }) => store.set(url, `saved ${url}`)) }
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (request: string | { url: string }, { cacheName }: { cacheName: string }) => {
      const body = stores.get(cacheName)?.get(typeof request === 'string' ? request : request.url)
      return body && { status: 200, body }
    },
  }
  const handlers: Record<string, (event: object) => void> = {}
  const self = { registration: { scope: SCOPE }, addEventListener: (type: string, handler: () => void) => { handlers[type] = handler } }
  new Function('self', 'caches', 'fetch', source)(self, caches, network)

  const run = async (type: string) => {
    let done: Promise<unknown> | undefined
    handlers[type]({ waitUntil: (promise: Promise<unknown>) => { done = promise } })
    await done
  }
  const ask = async (path: string, mode = 'no-cors', method = 'GET') => {
    let answer: Promise<{ body: string }> | undefined
    handlers.fetch({ request: { url: new URL(path, SCOPE).href, mode, method }, respondWith: (promise: Promise<{ body: string }>) => { answer = promise } })
    return (await answer)?.body
  }
  return { stores, network, run, ask }
}

describe('playing offline', () => {
  let worker: ReturnType<typeof start>
  beforeEach(async () => {
    worker = start(build(FILES))
    await worker.run('install')
  })

  it('saves everything the game needs', () => {
    const saved = [...[...worker.stores.values()].at(-1)!.keys()].map(url => url.replace(SCOPE, ''))
    expect(saved).toEqual(expect.arrayContaining(['index.html', 'assets/index-abc.js', 'manifest.webmanifest', 'favicon.svg']))
    expect(saved).not.toContain('assets/index-abc.js.map')
    saved.filter(file => !(file in FILES)).forEach(file => expect(existsSync(`public/${file}`)).toBe(true))
  })

  it('opens any page of the game without a connection', async () => {
    expect(await worker.ask('levels?stop=3', 'navigate')).toBe(`new ${SCOPE}levels?stop=3`)
    worker.network.mockRejectedValue(new Error('Offline'))
    expect(await worker.ask('levels?stop=3', 'navigate')).toBe(`saved ${SCOPE}index.html`)
    expect(await worker.ask('assets/index-abc.js')).toBe(`saved ${SCOPE}assets/index-abc.js`)
  })

  it('opens the saved page when the connection is hopeless', async () => {
    worker.network.mockResolvedValueOnce({ status: 503, body: 'Broken' })
    expect(await worker.ask('', 'navigate')).toBe(`saved ${SCOPE}index.html`)

    vi.useFakeTimers()
    worker.network.mockReturnValueOnce(new Promise(() => {}))
    const page = worker.ask('', 'navigate')
    await vi.advanceTimersByTimeAsync(3000)
    expect(await page).toBe(`saved ${SCOPE}index.html`)
    vi.useRealTimers()
  })

  it('leaves everything else to the browser', async () => {
    expect(await worker.ask('assets/index-newer.js')).toBe(`new ${SCOPE}assets/index-newer.js`)
    expect(await worker.ask('https://example.github.io/another-project/')).toBeUndefined()
    expect(await worker.ask('', 'no-cors', 'POST')).toBeUndefined()
  })

  it('clears out its own old files, but not those of other projects', async () => {
    await worker.run('activate')
    const names = [...worker.stores.keys()]
    expect(names).toContain('another-project-1')
    expect(names).not.toContain('willie-water-drop-old')
    expect(names).toHaveLength(2)
  })

  it('is a new version whenever a file changes, and only then', () => {
    expect(build(FILES)).toBe(build(FILES))
    expect(build({ ...FILES, 'index.html': '<html lang="en">' })).not.toBe(build(FILES))
    expect(() => build({ 'assets/index-abc.js': '' })).toThrow()
  })
})
