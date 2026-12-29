import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { BOSS_INFO } from '../src/data/bosses'
import { CAST } from '../src/data/cast'
import { DAY_INFO } from '../src/data/days'
import { LEVEL_NAMES } from '../src/data/levels'
import { captionsFor } from '../src/ending/script'
import { CAPTIONS } from '../src/opening/script'

/** Every character the game's alphabet has a letter for, from the font's own table. */
function charactersIn(path: string): Set<string> {
  const file = readFileSync(path)
  for (let at = 44; at < 44 + file.readUInt16BE(12) * 20; at += 20) {
    if (file.toString('latin1', at, at + 4) !== 'cmap') continue
    const [start, packed, size] = [4, 8, 12].map(offset => file.readUInt32BE(at + offset))
    const stored = file.subarray(start, start + packed)
    const cmap = packed < size ? inflateSync(stored) : stored
    // One segment for each character, after a header of 12 bytes and another of 14
    const segments = cmap.readUInt16BE(12 + 6) / 2
    return new Set(Array.from({ length: segments - 1 }, (_, i) => String.fromCharCode(cmap.readUInt16BE(12 + 14 + i * 2))))
  }
  throw new Error('The font has no characters.')
}

describe('lettering', () => {
  // Anything missing would be shown in another font, in the middle of a word
  it('has every character of the names, numbers and buttons set in it', () => {
    const letters = charactersIn('src/assets/lettering.woff')
    const names = [...CAST.map(({ name }) => name), ...Object.values(LEVEL_NAMES), ...Object.values(DAY_INFO).map(({ title }) => title), ...Object.values(BOSS_INFO).map(({ name }) => name)]
    const signs = ['Bump!', 'New best!', 'The cast', 'Settings', 'Hold to reset progress', 'The night the water stopped', 'The end', 'One to try today: turn off the tap while you brush your teeth.', 'W\u0131ll\u0131e', '0123456789', "Willie's: 100%, 3-2-1.", 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz']
    const trips = [0, 1204].map(count => ({ questions: count, jumps: count, bumps: count, ducks: 0 }))
    const captions = [...CAPTIONS, ...trips.flatMap(captionsFor)].map(({ text }) => text)
    const missing = [...names, ...signs, ...captions].flatMap(text => [...text]).filter(character => !letters.has(character))
    expect(missing).toEqual([])
  })
})
