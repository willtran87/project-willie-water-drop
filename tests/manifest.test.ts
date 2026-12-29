import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** The size of a PNG, from its header. */
function pngSize(path: string) {
  const file = readFileSync(path)
  return `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`
}

describe('home screen', () => {
  it('has icons of the sizes it promises', () => {
    const { icons } = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as { icons: { src: string; sizes: string }[] }
    expect(icons.map(({ sizes }) => sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    icons.forEach(({ src, sizes }) => expect(pngSize(`public/${src}`)).toBe(sizes))
  })
})
