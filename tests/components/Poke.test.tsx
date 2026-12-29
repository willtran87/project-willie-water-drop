import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { play } from '../../src/audio/effects'
import { Poke, type Trick } from '../../src/components/ui/Poke'

vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))

describe('Poke', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(play).mockClear()
  })
  afterEach(() => vi.useRealTimers())

  const show = (trick: Trick) => render(<Poke trick={trick}>{isBusy => <p>{isBusy ? 'busy' : 'calm'}</p>}</Poke>).container.querySelector('.poke')!

  it.each([['jiggle', 'boing'], ['toot', 'toot'], ['sneeze', 'sneeze'], ['burp', 'burp'], ['squirt', 'squirt']] as const)('does its trick (%s) once at a time', async (trick, sound) => {
    const poked = show(trick)
    expect(poked).toHaveTextContent('calm')
    fireEvent.pointerDown(poked)
    fireEvent.pointerDown(poked)
    expect(poked).toHaveTextContent('busy')
    expect(vi.mocked(play).mock.calls).toEqual([[sound]])

    await act(() => vi.advanceTimersByTimeAsync(2000))
    expect(poked).toHaveTextContent('calm')
    fireEvent.pointerDown(poked)
    expect(play).toHaveBeenCalledTimes(2)
  })

  it.each([['jiggle', 60], ['toot', 0], ['sneeze', 720], ['burp', 420], ['squirt', 40]] as const)('lets whatever comes flying out (%s) land', async (trick, bang) => {
    const poked = show(trick)
    fireEvent.pointerDown(poked)
    await act(() => vi.advanceTimersByTimeAsync(bang + 1000))
    expect(poked.querySelector('.poke-bits')).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(20))
    expect(poked.querySelector('.poke-bits')).not.toBeInTheDocument()
  })

  it('leaves the highlight in the menu where it was', () => {
    expect(fireEvent.mouseDown(show('jiggle'))).toBe(false)
  })
})
