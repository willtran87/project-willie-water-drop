import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { countTaps, isDuckFound, completeLevel, eraseProgress, keepScore, recordLevelAttempt, rivalAt, useGameProgress } from '../../src/hooks/useGameProgress'

describe('useGameProgress', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('initializes with empty progress', () => {
    const { result } = renderHook(() => useGameProgress())
    expect(result.current.getProgress(11)).toBeUndefined()
  })

  it('starts with only the very first level unlocked', () => {
    const { result } = renderHook(() => useGameProgress())
    expect([11, 16, 21, 31, 41, 51, 56, 99].filter(result.current.isLevelUnlocked)).toEqual([11])
  })

  it('level 21 and the bonus run are locked until 15 is completed', () => {
    const { result } = renderHook(() => useGameProgress())
    for (const id of [11, 12, 13, 14]) act(() => { result.current.completeLevel(id, 500, true) })
    expect([15, 16, 21].map(result.current.isLevelUnlocked)).toEqual([true, false, false])
    act(() => { result.current.completeLevel(15, 500, true) })
    expect([16, 21, 22].map(result.current.isLevelUnlocked)).toEqual([true, true, false])
  })

  it('level X2 is locked until X1 is completed with correct trivia', () => {
    const { result } = renderHook(() => useGameProgress())
    expect(result.current.isLevelUnlocked(12)).toBe(false)
    act(() => { result.current.completeLevel(11, 500, true) })
    expect(result.current.isLevelUnlocked(12)).toBe(true)
  })

  it('level X2 stays locked if X1 completed without correct trivia', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.completeLevel(11, 500, false) })
    expect(result.current.isLevelUnlocked(12)).toBe(false)
    expect(result.current.getProgress(11)?.completed).toBe(false)
  })

  it('tracks best score', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.completeLevel(11, 500, true) })
    expect(result.current.getProgress(11)?.bestScore).toBe(500)
    act(() => { result.current.completeLevel(11, 400, true) })
    expect(result.current.getProgress(11)?.bestScore).toBe(500)
    act(() => { result.current.completeLevel(11, 600, true) })
    expect(result.current.getProgress(11)?.bestScore).toBe(600)
  })

  it('tracks best score for incomplete attempts', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.recordLevelAttempt(11, 300, 4) })
    expect(result.current.getProgress(11)).toMatchObject({
      completed: false,
      bestScore: 300,
      triviaCorrect: false,
      attempts: 1,
    })
    expect(result.current.state.totalJumps).toBe(4)

    act(() => { result.current.recordLevelAttempt(11, 200, 2) })
    expect(result.current.getProgress(11)?.bestScore).toBe(300)
    expect(result.current.getProgress(11)?.attempts).toBe(2)
    expect(result.current.state.totalJumps).toBe(6)
    expect(result.current.isLevelUnlocked(12)).toBe(false)
  })

  it('saves an incomplete attempt without a mounted hook', () => {
    recordLevelAttempt(11, 250, 3)
    const stored = JSON.parse(localStorage.getItem('willie-water-drop')!)

    expect(stored.progress[11]).toMatchObject({
      completed: false,
      bestScore: 250,
      triviaCorrect: false,
      attempts: 1,
    })
    expect(stored.totalJumps).toBe(3)
  })

  it('normalizes malformed saved state', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({
      progress: {
        11: { completed: true, bestScore: 'nope', triviaCorrect: false },
      },
    }))

    const { result } = renderHook(() => useGameProgress())

    expect(result.current.getProgress(11)).toMatchObject({
      completed: true,
      bestScore: 0,
      triviaCorrect: false,
      attempts: 0,
    })
    act(() => { result.current.recordLevelAttempt(11, 100, 2) })
    expect(result.current.state.totalJumps).toBe(2)
    expect(result.current.state.totalDeaths).toBe(0)
  })

  it('keeps each fact once it is answered correctly', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.completeLevel(11, 400, false, 0, '11-1') })
    expect(result.current.state.facts).toEqual([])
    act(() => { result.current.completeLevel(11, 400, true, 0, '11-1') })
    act(() => { result.current.completeLevel(11, 400, true, 0, '11-1') })
    act(() => { result.current.completeLevel(11, 400, true, 0, '11-2') })
    expect(result.current.state.facts).toEqual(['11-1', '11-2'])
    expect(renderHook(() => useGameProgress()).result.current.state.facts).toEqual(['11-1', '11-2'])
    act(() => { result.current.eraseProgress() })
    expect(result.current.state.facts).toEqual([])
  })

  it('keeps each rubber duck once, whatever becomes of the run', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: {}, ducks: [12, 12, '13', 16, 99, null] }))
    const { result } = renderHook(() => useGameProgress())
    // There are none on bonus runs, or on levels that don't exist
    expect(result.current.state.ducks).toEqual([12])
    act(() => { result.current.catchDuck(34) })
    act(() => { result.current.catchDuck(34) })
    act(() => { result.current.recordLevelAttempt(34, 40) })
    expect(result.current.state.ducks).toEqual([12, 34])
    expect([isDuckFound(34), isDuckFound(35)]).toEqual([true, false])
    act(() => { result.current.eraseProgress() })
    expect(result.current.state.ducks).toEqual([])
  })

  it('remembers each character once, and forgets them all with the rest', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => {
      result.current.meet(['obsticle-6'])
      result.current.meet(['obsticle-4', 'meter-van'])
      result.current.meet(['bench'])
    })
    expect(result.current.state.met).toEqual(['spout-quartet', 'gus', 'meter-van'])
    act(() => result.current.eraseProgress())
    expect(result.current.state.met).toEqual([])
  })

  it('saves nothing for a character who has been met before', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => result.current.meet(['goose']))
    const { state } = result.current
    act(() => result.current.meet(['goose']))
    expect(result.current.state).toBe(state)
  })

  it('introduces players to whoever they must have met before anybody kept count', () => {
    const played = { completed: false, triviaCorrect: false, bestScore: 12, attempts: 1 }
    const cleared = { completed: true, triviaCorrect: true, bestScore: 100, attempts: 1 }
    const metAfter = (saved: object) => {
      localStorage.setItem('willie-water-drop', JSON.stringify(saved))
      return renderHook(() => useGameProgress()).result.current.state.met
    }
    // One look at a level is not enough to have seen everything in the way
    expect(metAfter({ progress: { 11: played } }).sort()).toEqual(['clouds', 'sun', 'water-tower', 'willie'])
    expect(metAfter({ progress: { 11: cleared } }).sort()).toEqual(['clouds', 'dot', 'gus', 'pip-and-squeak', 'sun', 'water-meter', 'water-tower', 'willie'])
    expect(metAfter({ progress: { 16: played, 26: played } })).toEqual(expect.arrayContaining(['frozen-willie', 'steamy-willie']))
    expect(metAfter({ progress: { 51: played } }).sort()).toEqual(['clouds', 'jet-willie', 'moon', 'water-tower'])
    expect(metAfter({ ducks: [11], met: ['goose', 'nobody', 7] })).toEqual(['goose', 'rubber-duck'])
    // He must have seen what he ran into, and any tap he shut off
    expect(metAfter({ bumps: { 'obsticle-5': { theirs: 1, willies: 0 } }, taps: 1, met: [] })).toEqual(['gush-brothers', 'leaky-tap'])
  })

  it('leaves out whoever a player has cleared a level without seeing, now that somebody keeps count', () => {
    const cleared = { completed: true, triviaCorrect: true, bestScore: 100, attempts: 1 }
    const metAfter = (met: string[]) => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 11: cleared }, met }))
      return renderHook(() => useGameProgress()).result.current.state.met
    }
    expect(metAfter(['dot']).sort()).toEqual(['clouds', 'dot', 'sun', 'water-tower', 'willie'])
    // From when there were only two kinds of hydrant, which don't say who it was
    expect(metAfter(['little-hydrant'])).toEqual(expect.arrayContaining(['dot', 'pip-and-squeak', 'gus']))
    expect(metAfter(['little-hydrant'])).not.toContain('little-hydrant')
  })

  it('keeps the score with whoever Willie runs into, until he gets the better of them', () => {
    const { result } = renderHook(() => useGameProgress())
    const bump = (level: number, kind?: string) => act(() => { result.current.addDeath(level, kind) })
    bump(12, 'obsticle-4')
    bump(12, 'obsticle-4')
    bump(13, 'water-meter')
    bump(13)
    bump(13, 'lamp post')
    expect(result.current.state.bumps).toEqual({ 'obsticle-4': { theirs: 2, willies: 0 }, 'water-meter': { theirs: 1, willies: 0 } })
    expect([rivalAt(11), rivalAt(12), rivalAt(13)]).toEqual([undefined, 'obsticle-4', 'water-meter'])
    expect(result.current.state.totalDeaths).toBe(5)

    // A wrong answer settles nothing, and clearing it again finds nobody to beat
    act(() => { result.current.completeLevel(12, 200, false) })
    expect(rivalAt(12)).toBe('obsticle-4')
    act(() => { result.current.completeLevel(12, 200, true) })
    act(() => { result.current.completeLevel(12, 200, true) })
    expect(rivalAt(12)).toBeUndefined()
    expect(result.current.state.bumps['obsticle-4']).toEqual({ theirs: 2, willies: 1 })
    expect(rivalAt(13)).toBe('water-meter')
    act(() => { result.current.eraseProgress() })
    expect(result.current.state.bumps).toEqual({})
  })

  it('makes sense of whatever is saved about bumps and taps', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({
      progress: { 11: { rival: 'obsticle-1' }, 12: { rival: 'nobody' }, 13: { rival: 4 } },
      bumps: { 'obsticle-1': { theirs: 3 }, 'obsticle-2': null, nobody: { theirs: 9, willies: 9 } },
      taps: 'many',
    }))
    const { state } = renderHook(() => useGameProgress()).result.current
    expect(state.bumps).toEqual({ 'obsticle-1': { theirs: 3, willies: 0 }, 'obsticle-2': { theirs: 0, willies: 0 } })
    expect([rivalAt(11), rivalAt(12), rivalAt(13)]).toEqual(['obsticle-1', undefined, undefined])
    expect(state.taps).toBe(0)
  })

  it('counts leaky taps', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.fixTaps(2) })
    act(() => { result.current.fixTaps(1) })
    expect([result.current.state.taps, countTaps()]).toEqual([3, 3])
  })

  it('gives players from before there were facts the ones they have earned', () => {
    const done = { completed: true, bestScore: 400, triviaCorrect: true, attempts: 1 }
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 11: done, 16: done, 21: { ...done, triviaCorrect: false } }, facts: ['11-1', 7, '12-3'] }))
    expect(renderHook(() => useGameProgress()).result.current.state.facts).toEqual(['11-1', '12-3'])
  })

  it('counts only the questions that have been answered', () => {
    const { result } = renderHook(() => useGameProgress())
    // A boss is asked about before anything else
    act(() => { result.current.completeLevel(15, 500, true, 3, '15-4') })
    act(() => { result.current.completeLevel(21, 100, true, 3, '21-1') })
    expect(result.current.state.facts).toEqual(['15-4', '21-1'])
    act(() => { result.current.completeLevel(15, 500, true, 3, '15-1') })
    expect(result.current.state.facts.toSorted()).toEqual(['15-1', '15-4', '21-1'])
  })

  it('leaves out questions that do not exist', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: {}, facts: ['11-9', 'nonsense', '11-2'] }))
    expect(renderHook(() => useGameProgress()).result.current.state.facts).toEqual(['11-2'])
  })

  it('persists to localStorage', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { result.current.completeLevel(11, 500, true) })
    const stored = JSON.parse(localStorage.getItem('willie-water-drop')!)
    expect(stored.progress[11].completed).toBe(true)
  })

  it('ignores non-integer progress keys in stored state', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({
      progress: {
        bad: { completed: true, bestScore: 999, triviaCorrect: true, attempts: 1 },
        11: { completed: true, bestScore: 420, triviaCorrect: true, attempts: 2 },
      },
    }))

    const { result } = renderHook(() => useGameProgress())
    expect(Object.keys(result.current.state.progress)).toEqual(['11'])
    expect(result.current.getProgress(11)?.bestScore).toBe(420)
  })

  it('survives localStorage SecurityError and QuotaExceededError without crashing', () => {
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })

    try {
      const { result } = renderHook(() => useGameProgress())
      expect(result.current.getProgress(11)).toBeUndefined()
      expect(() => {
        act(() => {
          result.current.completeLevel(11, 500, true, 5)
          result.current.recordLevelAttempt(12, 120, 2)
          result.current.addDeath(11, 'obsticle-4')
        })
      }).not.toThrow()
      expect(() => act(() => recordLevelAttempt(11, 300, 1))).not.toThrow()
      // The rest of the visit goes by it, on every screen
      const next = renderHook(() => useGameProgress()).result.current
      expect(next.isLevelUnlocked(12)).toBe(true)
      expect(next.state.totalJumps).toBe(8)
      expect(result.current.getProgress(11)?.completed).toBe(true)
      expect(result.current.state.totalDeaths).toBe(1)
    } finally {
      getSpy.mockRestore()
      setSpy.mockRestore()
      act(eraseProgress)
    }
  })

  it('shares progress between screens, whichever of them saves it', () => {
    const map = renderHook(() => useGameProgress())
    act(() => { recordLevelAttempt(11, 60, 2) })
    expect(map.result.current.getProgress(11)?.bestScore).toBe(60)
  })

  it('adds to what another tab has saved in the meantime', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { completeLevel(11, 100, true, 5, '11-1') })
    // As another tab would
    const saved = JSON.parse(localStorage.getItem('willie-water-drop')!)
    saved.progress[12] = { completed: true, bestScore: 200, triviaCorrect: true, attempts: 1 }
    localStorage.setItem('willie-water-drop', JSON.stringify(saved))
    act(() => { window.dispatchEvent(new StorageEvent('storage')) })
    expect(result.current.isLevelUnlocked(13)).toBe(true)

    localStorage.setItem('willie-water-drop', JSON.stringify({ ...saved, totalJumps: 50 }))
    act(() => { result.current.recordLevelAttempt(13, 40, 3) })
    expect(result.current.state).toMatchObject({ totalJumps: 53, progress: { 12: { bestScore: 200 }, 13: { bestScore: 40 } } })
  })

  it('keeps the score of an unfinished run without counting it', () => {
    const { result } = renderHook(() => useGameProgress())
    act(() => { keepScore(16, 340) })
    act(() => { keepScore(16, 120) })
    expect(result.current.getProgress(16)).toEqual({ completed: false, bestScore: 340, triviaCorrect: false, attempts: 0 })
  })

  it('remembers which fact came last', () => {
    act(() => {
      completeLevel(11, 100, true, 0, '11-1')
      completeLevel(12, 200, true, 0, '12-1')
      completeLevel(11, 100, true, 0, '11-2')
    })
    expect(renderHook(() => useGameProgress()).result.current.state.facts).toEqual(['11-1', '12-1', '11-2'])
  })
})
