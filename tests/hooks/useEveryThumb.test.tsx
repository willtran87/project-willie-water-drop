import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useEveryThumb } from '../../src/hooks/useEveryThumb'

const onPress = vi.fn()

function Screen({ disabled = false }) {
  useEveryThumb()
  return <main><button disabled={disabled} onClick={onPress}><span>Pause</span></button><p>Sky</p></main>
}

const touch = { pointerType: 'touch', pointerId: 2, isPrimary: false }
/** Puts a finger down in one place and lifts it in another. */
const tap = (from: string, to = from, how: object = touch) => {
  fireEvent.pointerDown(screen.getByText(from), how)
  document.elementFromPoint = () => screen.getByText(to)
  fireEvent.pointerUp(screen.getByText(from), how)
}

describe('useEveryThumb', () => {
  beforeEach(() => { onPress.mockClear() })

  it('presses a button with a second finger', () => {
    render(<Screen />)
    tap('Pause')
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('leaves whatever the browser sends a click for to the browser', () => {
    render(<Screen />)
    tap('Pause', 'Pause', { ...touch, isPrimary: true })
    tap('Pause', 'Pause', { ...touch, pointerType: 'mouse' })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('takes no notice of a finger that slides on or off, or that the browser takes away', () => {
    render(<Screen />)
    tap('Pause', 'Sky')
    tap('Sky', 'Pause')
    fireEvent.pointerDown(screen.getByText('Pause'), touch)
    fireEvent.pointerCancel(screen.getByText('Pause'), touch)
    fireEvent.pointerUp(screen.getByText('Pause'), touch)
    expect(onPress).not.toHaveBeenCalled()
  })

  it('cannot press a button that is off', () => {
    render(<Screen disabled />)
    tap('Pause')
    expect(onPress).not.toHaveBeenCalled()
  })
})
