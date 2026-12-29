import { describe, expect, it, vi } from 'vitest'
import { BEATS_IN_BAR, readBar } from '../../src/audio/notation'
import { programme } from '../../src/opening/orchestra'
import { reel } from '../../src/opening/film'
import { SCORE } from '../../src/opening/score'
import { CUES } from '../../src/opening/script'
import { rainfall } from '../../src/audio/instruments'
import { CUES as ENDING_CUES } from '../../src/ending/script'
import { reelFor } from '../../src/ending/film'

const rain = vi.hoisted(() => ({ patter: vi.fn(), stop: vi.fn() }))
// Whatever is asked of it, there is more of the same
const out: AudioNode = new Proxy((() => out) as unknown as AudioNode, { get: () => out })
vi.mock('../../src/audio/instruments', async original => ({ ...await original<object>(), tone: vi.fn(), noise: vi.fn(), drop: vi.fn(), rainfall: vi.fn(() => rain) }))

describe('the music of the opening', () => {
  it.each(SCORE.map((passage, i) => [i + 1, passage] as const))('can be played in passage %i', (_, { song, at }) => {
    for (const part of song.parts) {
      expect(part.volume).toBeGreaterThan(0)
      // A bar more or less, and the players would lose each other
      expect(song.chords.length % part.bars.length).toBe(0)
      song.chords.forEach((_, bar) => {
        for (const note of readBar(song, part, bar)) {
          expect(note.at + note.length).toBeLessThanOrEqual(BEATS_IN_BAR + 0.5)
          expect(note.pitches.every(Number.isInteger)).toBe(true)
        }
      })
    }
    expect(at + (song.chords.length * BEATS_IN_BAR * 60) / song.bpm).toBeLessThanOrEqual(CUES.end + 0.5)
  })

  it('is played in order, along with every other sound', () => {
    const times = programme(reel).map(({ at }) => at)
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(times[0]).toBeGreaterThanOrEqual(0)
    expect(times[times.length - 1]).toBeLessThan(CUES.end)
  })

  it.each([
    ['opening', reel, CUES.storm, CUES.valves[0]],
    ['ending', reelFor({ questions: 1, jumps: 1, bumps: 1, ducks: 1 }), ENDING_CUES.turns, ENDING_CUES.pipe],
  ])('rains in the %s for somebody who comes back in the middle of it', (_, film, starts, stops) => {
    for (const from of [starts, (starts + stops) / 2]) {
      vi.clearAllMocks()
      programme(film).filter(({ at, isMusic }) => !isMusic && at >= from && at <= from + 2)
        .forEach(({ at, play }) => play({ music: out, effects: out, side: () => out }, at))
      expect(rainfall).toHaveBeenCalledOnce()
      // Even if the film is left before then
      expect(rain.stop).toHaveBeenCalledExactlyOnceWith(expect.closeTo(stops))
    }
  })

  it('leaves the last drip on its own', () => {
    const inTheDark = programme(reel).filter(({ at }) => at >= CUES.dark && at < CUES.title)
    expect(inTheDark.map(({ at, isMusic }) => [at, isMusic])).toEqual([[CUES.lastDrip, false]])
  })
})
