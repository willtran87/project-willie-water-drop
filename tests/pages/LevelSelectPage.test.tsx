import { describe, it, expect, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LevelSelectPage } from '../../src/pages/LevelSelectPage'

const clear = (...ids: number[]) => {
  const progress = Object.fromEntries(ids.map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
  localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
}
const upTo = (day: number) => Array.from({ length: day }, (_, i) => [1, 2, 3, 4, 5].map(level => (i + 1) * 10 + level)).flat()

describe('LevelSelectPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('opens the stop in the address', () => {
    clear(...upTo(4))
    render(
      <MemoryRouter initialEntries={['/levels?stop=5']}>
        <LevelSelectPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Jet-Willie' })).toBeInTheDocument()
  })

  it('shows the whole town when no stop is asked for, or one that is not there or still locked', () => {
    for (const address of ['/levels', '/levels?stop=99', '/levels?stop=2']) {
      const { unmount } = render(<MemoryRouter initialEntries={[address]}><LevelSelectPage /></MemoryRouter>)
      expect(screen.getByRole('heading', { name: 'Bloomington' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Drip Training, 0 of 5 levels cleared' })).toHaveAttribute('href', '/levels?stop=1')
      expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(['/', '/levels?stop=1'])
      expect(screen.getByText('Jet-Willie')).toBeInTheDocument()
      expect(screen.getByText('Clear Meter Madness first')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Title screen' })).toHaveAttribute('href', '/')
      unmount()
    }
  })

  it('opens a stop once the one before it is complete', () => {
    const stops = () => screen.getAllByRole('link').map(link => link.getAttribute('href')).filter(href => href?.includes('stop='))
    clear(11, 12, 13, 14)
    const { unmount } = render(<MemoryRouter initialEntries={['/levels']}><LevelSelectPage /></MemoryRouter>)
    expect(stops()).toEqual(['/levels?stop=1'])
    unmount()
    clear(...upTo(1))
    render(<MemoryRouter initialEntries={['/levels']}><LevelSelectPage /></MemoryRouter>)
    expect(stops()).toEqual(['/levels?stop=1', '/levels?stop=2'])
  })

  it('opens the bonus run after the last level of a stop', () => {
    clear(11, 12, 13, 14)
    const { unmount } = render(<MemoryRouter initialEntries={['/levels?stop=1']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.queryByRole('link', { name: /Free Flow/ })).not.toBeInTheDocument()
    expect(screen.getByText('Clear level 5 first')).toBeInTheDocument()
    unmount()
    clear(...upTo(1))
    render(<MemoryRouter initialEntries={['/levels?stop=1']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Free Flow/ })).toHaveAttribute('href', '/game/16')
  })

  it('shows which ducks have been caught, and which stops have none left', () => {
    clear(...upTo(2))
    const saved = JSON.parse(localStorage.getItem('willie-water-drop')!)
    localStorage.setItem('willie-water-drop', JSON.stringify({ ...saved, ducks: [11, 12, 13, 14, 15, 22] }))
    const { unmount } = render(<MemoryRouter initialEntries={['/levels']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Drip Training, complete, every rubber duck caught' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Double Splash, complete' })).toBeInTheDocument()
    unmount()
    render(<MemoryRouter initialEntries={['/levels?stop=2']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.getAllByRole('link').filter(link => link.textContent?.includes('Rubber duck caught')).map(link => link.getAttribute('href'))).toEqual(['/game/22'])
  })

  it('goes back from a stop to the town', () => {
    clear(...upTo(2))
    render(<MemoryRouter initialEntries={['/levels?stop=3']}><LevelSelectPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Town map' })).toHaveAttribute('href', '/levels')
  })

  it('has the weather of whichever level is chosen', () => {
    const progress = Object.fromEntries([11, 12, 13, 14].map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
    const { container } = render(<MemoryRouter initialEntries={['/levels?stop=1']}><LevelSelectPage /></MemoryRouter>)
    const light = () => container.querySelector<HTMLElement>('.light')?.style.getPropertyValue('--land')

    // Waterfall is next, and it rains there
    expect(light()).toBe('#b4c0cb')
    fireEvent.focus(screen.getByRole('link', { name: /Drip Start/ }))
    expect(light()).toBe('#ffffff')
  })

  it('fills the pipe as far as the water has got', () => {
    const progress = Object.fromEntries([11, 12].map(id => [id, { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 0, totalDeaths: 0, facts: [] }))
    const { container } = render(<MemoryRouter initialEntries={['/levels?stop=1']}><LevelSelectPage /></MemoryRouter>)
    expect(container.querySelectorAll('.pipe-full')).toHaveLength(3)
    // Three more levels, and then the way to the next stop
    expect(container.querySelectorAll('.pipe-dry')).toHaveLength(4)
  })

  it('lets the water through to the next stop once that is open, with or without the bonus run', () => {
    clear(...upTo(1))
    const { container } = render(<MemoryRouter initialEntries={['/levels?stop=1']}><LevelSelectPage /></MemoryRouter>)
    expect(container.querySelectorAll('.pipe-full')).toHaveLength(7)
    expect(container.querySelectorAll('.pipe-dry')).toHaveLength(0)
  })

  it('has nowhere further to go from the last stop', () => {
    clear(...upTo(5))
    const { container } = render(<MemoryRouter initialEntries={['/levels?stop=5']}><LevelSelectPage /></MemoryRouter>)
    expect(container.querySelectorAll('.pipe-full')).toHaveLength(6)
  })
})
