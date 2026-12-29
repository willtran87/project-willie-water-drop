import { describe, expect, it } from 'vitest'
import { BEATS_IN_BAR, chordNotes, pitchOf, readBar, type Part, type Song } from '../../src/audio/notation'
import { BOSS_SONGS, DAY_SONGS, MENU_SONG } from '../../src/audio/songs'
import { DAYS } from '../../src/data/days'

const song = (chords: string[], swing?: number): Song => ({ key: 'c4', bpm: 100, swing, chords, parts: [] })
const part = (...bars: string[]): Part => ({ instrument: 'marimba', volume: 1, low: 'c4', bars })

describe('notation', () => {
  it('reads notes, sharps and flats', () => {
    expect(['c4', 'a4', 'f#5', 'bb5', 'b5'].map(pitchOf)).toEqual([60, 69, 78, 82, 83])
    expect(() => pitchOf('h4')).toThrow('"h4" is not a note')
  })

  it('holds notes and leaves rests', () => {
    expect(readBar(song(['C']), part('c5 - . - e5 - - .'), 0)).toEqual([
      { at: 0, length: 1, pitches: [72] },
      { at: 2, length: 1.5, pitches: [76] },
    ])
  })

  it('counts up through the chord and keeps whole chords within an octave', () => {
    const pitches = (bar: string, chord: string) => readBar(song([chord]), part(bar), 0).map(note => note.pitches)
    expect(pitches('1 2 3 4', 'C')).toEqual([[60], [64], [67], [72]])
    expect(pitches('1 4 5 x', 'G7')).toEqual([[67], [77], [79], [67, 71, 62, 65]])
    // The second chord takes over half way through the bar
    expect(pitches('1 1 1 1', 'C F')).toEqual([[60], [60], [65], [65]])
  })

  it('swings only the second half of each beat', () => {
    expect(readBar(song(['C'], 0.6), part('x x x x x x x x'), 0).map(note => note.at)).toEqual([0, 0.6, 1, 1.6, 2, 2.6, 3, 3.6])
  })
})

describe.each([['the menus', MENU_SONG], ...Object.entries(BOSS_SONGS), ...DAYS.map(day => [`Day ${day}`, DAY_SONGS[day]] as const)])('the song for %s', (_name, song) => {
  const parts = song.parts.map((part, i) => [`${i + 1}, ${part.instrument}`, part] as const)

  it.each(parts)('can be played by part %s', (_part, part) => {
    part.bars.forEach((_, bar) => {
      for (const { at, length, pitches } of readBar(song, part, bar)) {
        expect(at + length).toBeLessThanOrEqual(BEATS_IN_BAR + 0.5)
        pitches.forEach(pitch => expect(pitch).toSatisfy(Number.isInteger))
      }
    })
  })

  it.each(parts.filter(([, { bars }]) => bars.some(bar => /[a-g]/.test(bar)) && bars.length >= song.chords.length))(
    'fits its chords when played by part %s',
    (_part, part) => {
      expect(part.bars.length % song.chords.length).toBe(0)
      part.bars.forEach((_, bar) => {
        const chord = song.chords[bar % song.chords.length].split(' ')[0]
        const [opening] = readBar(song, part, bar)
        if (!opening) return
        // Each bar of a tune opens on a note of its chord, or one step above
        const above = chordNotes(chord, 60).map(pitch => (opening.pitches[0] - pitch + 120) % 12)
        expect([bar, Math.min(...above)]).toSatisfy(([, step]: number[]) => step <= 2)
      })
    },
  )

  it('is counted in halves, quarters or thirds of a beat', () => {
    for (const { bars } of song.parts) for (const bar of bars) expect([16, 12].some(most => most % bar.split(' ').length === 0), bar).toBe(true)
  })

  it('starts with a tune, and gets fuller as the level goes on', () => {
    expect(song.parts[0].from).toBeUndefined()
    if (song !== MENU_SONG) expect(song.parts.some(part => part.from && part.from > 0)).toBe(true)
  })
})
