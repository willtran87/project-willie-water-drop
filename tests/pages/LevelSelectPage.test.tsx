import { describe, it, expect, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LevelSelectPage } from '../../src/pages/LevelSelectPage'

describe('LevelSelectPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('selects the day from the URL query string', () => {
    render(
      <MemoryRouter initialEntries={['/levels?day=5']}>
        <LevelSelectPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Jet-Willie')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Day 5,/)).toHaveAttribute('aria-current', 'page')
  })

  it('falls back to day 1 when the query string day is invalid', () => {
    render(
      <MemoryRouter initialEntries={['/levels?day=99']}>
        <LevelSelectPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Drip Training')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Day 1,/)).toHaveAttribute('aria-current', 'page')
  })

  it('has the weather of whichever level is chosen', () => {
    const progress = Object.fromEntries([11, 12, 13, 14].map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
    const { container } = render(<MemoryRouter initialEntries={['/levels']}><LevelSelectPage /></MemoryRouter>)
    const light = () => container.querySelector<HTMLElement>('.light')!.style.getPropertyValue('--land')
    const title = container.querySelector('.map-title')!
    const ground = container.querySelector('.map-ground')!

    // Waterfall is next, and it rains there
    expect(light()).toBe('#b4c0cb')
    expect(title).toHaveClass('text-white')
    expect(ground).toHaveStyle({ borderColor: 'rgb(44, 92, 82)' })
    fireEvent.focus(screen.getByRole('link', { name: /Drip Start/ }))
    expect(light()).toBe('#ffffff')
    expect(title).toHaveClass('text-ink')
    expect(ground).toHaveStyle({ borderColor: 'rgb(63, 122, 103)' })
  })
})
