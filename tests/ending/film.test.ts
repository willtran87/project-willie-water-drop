import { beforeAll, describe, expect, it } from 'vitest'
import { SPRITES } from '../../src/art/sprites'
import { BEATS_IN_BAR, readBar } from '../../src/audio/notation'
import { reelFor } from '../../src/ending/film'
import { SCORE } from '../../src/ending/score'
import { captionsFor, CUES, tripOf, type Trip } from '../../src/ending/script'
import { castFor, filmFor, SECOND_HALF, SHADOWS, shotsFor } from '../../src/ending/shots'
import { programme } from '../../src/opening/orchestra'
import { BEAT } from '../../src/opening/script'
import { Stage } from '../../src/opening/stage'
import { strictBrush, wardrobeOf } from '../screening'

const { first, later } = castFor(880)
const CAST = new Map([...first, ...later])
const TRIP: Trip = { questions: 25, jumps: 1204, bumps: 37, ducks: 25 }

describe('the ending', () => {
  it('is shorter than the opening', () => {
    expect(CUES.end).toBeGreaterThan(60)
    expect(CUES.end).toBeLessThan(80)
  })

  it('only cuts on the beat', () => {
    const cuts = shotsFor(0).map(({ from }) => from)
    for (const from of cuts) expect((from / BEAT) % 1).toBe(0)
    expect(cuts).toEqual([...cuts].sort((a, b) => a - b))
  })

  it.each([['a long trip', TRIP], ['a perfect one', { ...TRIP, bumps: 0 }], ['one from before anything was counted', { questions: 0, jumps: 0, bumps: 0, ducks: 0 }], ['a very long one', { ...TRIP, jumps: 1234567, bumps: 98765 }]])('shows one caption at a time, for long enough to read it, after %s', (_, trip) => {
    const captions = captionsFor(trip)
    captions.forEach(({ from, to, text }, i) => {
      expect(to).toBeLessThanOrEqual(captions[i + 1]?.from ?? CUES.title)
      expect(to - from, text).toBeGreaterThan(text.length / 20)
    })
  })

  it('counts what the player has done', () => {
    const said = (trip: Trip) => captionsFor(trip).map(({ text }) => text)
    expect(said(TRIP)).toEqual(expect.arrayContaining(['25 questions,', '1,204 jumps,', '37 bumps,']))
    expect(said({ ...TRIP, bumps: 1 })).toContain('1 bump,')
    expect(said({ ...TRIP, bumps: 0 })).toContain('not a single bump,')
    expect(tripOf({ facts: ['11-1', '11-2'], totalJumps: 5, totalDeaths: 3, ducks: [11] })).toEqual({ questions: 2, jumps: 5, bumps: 3, ducks: 1 })
  })

  it('has only drawings the game knows in its cast', () => {
    expect([...CAST.keys()].filter(name => !(name in SPRITES))).toEqual([])
  })

  it('starts with only half of its cast', () => {
    const stage = new Stage(strictBrush().brush, wardrobeOf(new Map(first), SHADOWS))
    stage.resize(1600, 900)
    const film = filmFor(25)
    for (let t = 0; t < SECOND_HALF; t += 0.05) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
  })

  it('has nobody waiting in the wings for nothing', () => {
    const seen = new Set<string>()
    const wardrobe = wardrobeOf(CAST, SHADOWS)
    const watched = { get: (name: string) => { seen.add(name); return wardrobe.get(name) }, shade: () => ({}) } as unknown as typeof wardrobe
    const stage = new Stage(strictBrush().brush, watched)
    stage.resize(1600, 900)
    const film = filmFor(25)
    for (let t = 0; t < CUES.end; t += 0.1) film(stage, t)
    expect([...CAST.keys()].filter(name => !seen.has(name))).toEqual([])
  })

  describe.each([['a wide screen', 1600, 900, false, 25], ['an upright phone', 390, 844, false, 3], ['less movement', 1600, 900, true, 0]])('on %s', (_screen, width, height, isSteady, ducks) => {
    let stage: Stage
    let isTidy: () => boolean
    beforeAll(() => {
      const strict = strictBrush()
      isTidy = strict.isTidy
      stage = new Stage(strict.brush, wardrobeOf(CAST, SHADOWS), isSteady)
      stage.resize(width, height)
    })

    it('can be shown at any moment', () => {
      const film = filmFor(ducks)
      for (let t = 0; t < CUES.end + 1; t += 0.0837) expect(() => film(stage, t), `at ${t.toFixed(2)}`).not.toThrow()
      expect(isTidy()).toBe(true)
    })
  })
})

describe('the music of the ending', () => {
  it.each(SCORE.map((passage, i) => [i + 1, passage] as const))('can be played in passage %i', (i, { song, at }) => {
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
    // The next one may only start once this one has said all it has to say
    const last = Math.max(...programme({ score: [SCORE[i - 1]], sounds: () => [] }).map(entry => entry.at))
    expect(last).toBeLessThan(SCORE[i]?.at ?? CUES.end)
    expect(at).toBeGreaterThanOrEqual(0)
  })

  it('is played in order, along with every other sound', () => {
    const times = programme(reelFor(TRIP)).map(({ at }) => at)
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(times[0]).toBeGreaterThanOrEqual(0)
    expect(times[times.length - 1]).toBeLessThan(CUES.end)
  })
})
