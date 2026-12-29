import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HOLD_MS, HoldButton } from '../../src/components/ui/HoldButton'

describe('a button that has to be held down', () => {
  const onHeld = vi.fn()
  const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
  const button = () => screen.getByRole('button', { name: 'Hold' })

  beforeEach(() => {
    vi.useFakeTimers()
    onHeld.mockClear()
    render(<HoldButton onHeld={onHeld}>Hold</HoldButton>)
  })
  afterEach(() => { vi.useRealTimers() })

  it('goes off once, after being held for long enough', () => {
    fireEvent.pointerDown(button(), { button: 0 })
    expect(button()).toHaveAttribute('data-down')
    pass(HOLD_MS - 1)
    expect(onHeld).not.toHaveBeenCalled()
    pass(1)
    expect(onHeld).toHaveBeenCalledTimes(1)
    expect(button()).not.toHaveAttribute('data-down')
    pass(HOLD_MS * 3)
    expect(onHeld).toHaveBeenCalledTimes(1)
  })

  it('starts again from nothing after being let go', () => {
    for (let i = 0; i < 3; i++) {
      fireEvent.pointerDown(button(), { button: 0 })
      pass(HOLD_MS * 0.6)
      fireEvent.pointerUp(document.body)
    }
    expect(onHeld).not.toHaveBeenCalled()
  })

  it.each([' ', 'Enter'])('can be held with the keyboard (%j)', key => {
    fireEvent.keyDown(button(), { key })
    pass(HOLD_MS / 2)
    fireEvent.keyDown(button(), { key, repeat: true })
    fireEvent.keyUp(button(), { key })
    pass(HOLD_MS)
    expect(onHeld).not.toHaveBeenCalled()

    fireEvent.keyDown(button(), { key })
    pass(HOLD_MS)
    expect(onHeld).toHaveBeenCalledTimes(1)
  })

  it('takes no notice of a click, another mouse button or another key', () => {
    fireEvent.click(button())
    fireEvent.pointerDown(button(), { button: 2 })
    fireEvent.keyDown(button(), { key: 'a' })
    pass(HOLD_MS)
    expect(onHeld).not.toHaveBeenCalled()
  })

  it.each([
    ['another window comes up', () => fireEvent.blur(window)],
    ['the next choice is picked', () => fireEvent.blur(button())],
    ['the device takes over the touch', () => fireEvent.pointerCancel(button())],
  ])('gives up when %s', (_, interrupt) => {
    fireEvent.pointerDown(button(), { button: 0 })
    pass(HOLD_MS / 2)
    interrupt()
    pass(HOLD_MS)
    expect(onHeld).not.toHaveBeenCalled()
  })
})
