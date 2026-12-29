// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import viteConfig from '../vite.config'

const ORIGIN = 'https://example.github.io'
const base = viteConfig.base!

function inlineScript(file: string): string {
  const script = readFileSync(file, 'utf8').match(/<script>([\s\S]*?)<\/script>/)![1]
  return script.replaceAll('%BASE_URL%', base) // Vite does this substitution at build time
}

function run(script: string, url: URL) {
  let next = url.href
  const window = {
    location: {
      origin: url.origin,
      pathname: url.pathname,
      search: url.search,
      replace: (target: string) => { next = target },
    },
    history: { replaceState: (_state: unknown, _title: string, target: string) => { next = target } },
  }
  new Function('window', script)(window)
  return new URL(next, url)
}

describe('GitHub Pages deep links', () => {
  it.each(['levels', 'levels?stop=3', 'game/51'])('restores %s after the 404 redirect', path => {
    const requested = new URL(base + path, ORIGIN)
    const home = run(inlineScript('public/404.html'), requested)
    expect(home.pathname).toBe(base)

    expect(run(inlineScript('index.html'), home).href).toBe(requested.href)
  })

  it('leaves the home page URL alone', () => {
    const home = new URL(base, ORIGIN)
    expect(run(inlineScript('index.html'), home).href).toBe(home.href)
  })
})
