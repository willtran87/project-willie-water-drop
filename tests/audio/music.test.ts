import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { beatNow, chordNow, setMusicProgress, useSong } from '../../src/audio/music'
import { chordNotes, pitchOf } from '../../src/audio/notation'
import { DAY_SONGS } from '../../src/audio/songs'

describe('joining in with the band', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('has a chord to offer at any moment, even just before a song starts', () => {
    const { unmount } = renderHook(() => useSong(DAY_SONGS[1]))
    const [first] = DAY_SONGS[1].chords[0].split(' ')
    for (const now of [-150, 0]) {
      vi.spyOn(performance, 'now').mockReturnValue(now)
      expect(chordNow()).toEqual(chordNotes(first, pitchOf('c5')))
    }
    unmount()
  })
})

describe('the beat', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('goes on as it was with every point when the music is off', () => {
    const { unmount } = renderHook(() => useSong(DAY_SONGS[1]))
    vi.spyOn(performance, 'now').mockReturnValue(600_000)
    const before = beatNow()
    setMusicProgress(0.5)
    expect(beatNow()).toBe(before)
    unmount()
  })
})
