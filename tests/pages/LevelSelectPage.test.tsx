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

  it('shows the whole town when no day is asked for, or one that is not there', () => {
    for (const address of ['/levels', '/levels?day=99']) {
      const { unmount } = render(<MemoryRouter initialEntries={[address]}><LevelSelectPage /></MemoryRouter>)
      expect(screen.getByRole('heading', { name: 'Bloomington' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Day 1, Drip Training, 0 of 5 levels cleared' })).toHaveAttribute('href', '/levels?day=1')
      expect(screen.getByRole('link', { name: /^Day 5, Jet-Willie/ })).toHaveAttribute('href', '/levels?day=5')
      expect(screen.getByRole('link', { name: 'Title screen' })).toHaveAttribute('href', '/')
      unmount()
    }
  })

  it('goes back from a day to the town', () => {
    render(<MemoryRouter initialEntries={['/levels?day=3']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Town map' })).toHaveAttribute('href', '/levels')
  })

  it('has the weather of whichever level is chosen', () => {
    const progress = Object.fromEntries([11, 12, 13, 14].map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
    const { container } = render(<MemoryRouter initialEntries={['/levels?day=1']}><LevelSelectPage /></MemoryRouter>)
    const light = () => container.querySelector<HTMLElement>('.light')?.style.getPropertyValue('--land')

    // Waterfall is next, and it rains there
    expect(light()).toBe('#b4c0cb')
    fireEvent.focus(screen.getByRole('link', { name: /Drip Start/ }))
    expect(light()).toBe('#ffffff')
  })

  it('fills the pipe as far as the water has got', () => {
    const progress = Object.fromEntries([11, 12].map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
    const { container } = render(<MemoryRouter initialEntries={['/levels?day=1']}><LevelSelectPage /></MemoryRouter>)
    expect(container.querySelectorAll('.pipe-full')).toHaveLength(3)
    expect(container.querySelectorAll('.pipe-dry')).toHaveLength(3)
  })
})
