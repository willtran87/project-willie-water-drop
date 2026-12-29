import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useMenuKeys } from '../../src/hooks/useMenuKeys'

const press = (key: string, shiftKey = false) => fireEvent.keyDown(document.activeElement ?? document.body, { key, shiftKey })

function Screen({ sign = false, scrolls = false, onBack = vi.fn(), onSignBack = vi.fn(), onLink = vi.fn() }) {
  useMenuKeys()
  return (
    <main data-menu>
      <a href="#play" onClick={onLink}>Play</a>
      <button disabled>Locked</button>
      <button data-back onClick={onBack}>Back</button>
      {scrolls && <section data-scrolls tabIndex={0}>Long</section>}
      {sign && (
        <div role="dialog">
          <button>First</button>
          <button data-back onClick={onSignBack}>Close</button>
        </div>
      )}
    </main>
  )
}

describe('useMenuKeys', () => {
  it('moves between the choices with the arrows, and picks links with Space', () => {
    const onLink = vi.fn()
    render(<Screen onLink={onLink} />)
    press('ArrowDown')
    expect(screen.getByText('Play')).toHaveFocus()
    press(' ')
    expect(onLink).toHaveBeenCalledOnce()
    press('ArrowRight')
    expect(screen.getByText('Back')).toHaveFocus()
    press('ArrowDown')
    expect(screen.getByText('Play')).toHaveFocus()
  })

  it('takes a key that is held down as one press', () => {
    const onLink = vi.fn()
    render(<Screen onLink={onLink} scrolls />)
    const hold = (key: string) => fireEvent.keyDown(document.activeElement!, { key, repeat: true })
    screen.getByText('Play').focus()
    expect(hold(' ')).toBe(false)
    expect(hold('Enter')).toBe(false)
    expect(onLink).not.toHaveBeenCalled()
    const onBack = vi.fn((event: Event) => event.preventDefault())
    screen.getByText('Back').addEventListener('click', onBack)
    hold('Escape')
    expect(onBack).not.toHaveBeenCalled()
    expect(hold('ArrowRight')).toBe(false)
    expect(screen.getByText('Back')).toHaveFocus()
    screen.getByText('Long').focus()
    expect(hold(' ')).toBe(true) // the browser scrolls
  })

  it('leaves up and down to whatever scrolls', () => {
    render(<Screen scrolls />)
    screen.getByText('Back').focus()
    press('ArrowDown')
    expect(screen.getByText('Long')).toHaveFocus()
    expect(press('ArrowDown')).toBe(true) // not prevented, so the browser scrolls
    expect(screen.getByText('Long')).toHaveFocus()
    press('ArrowRight')
    expect(screen.getByText('Play')).toHaveFocus()
  })

  it('keeps to an open sign', () => {
    const onBack = vi.fn()
    const onSignBack = vi.fn()
    const { rerender } = render(<Screen sign onBack={onBack} onSignBack={onSignBack} />)
    press('ArrowDown')
    expect(screen.getByText('First')).toHaveFocus()
    press('Tab', true)
    expect(screen.getByText('Close')).toHaveFocus()
    press('Escape')
    expect(onSignBack).toHaveBeenCalledOnce()
    expect(onBack).not.toHaveBeenCalled()

    rerender(<Screen onBack={onBack} />)
    press('Escape')
    expect(onBack).toHaveBeenCalledOnce()
  })
})
