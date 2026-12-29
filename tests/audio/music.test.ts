import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { chordNow, useSong } from '../../src/audio/music'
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
