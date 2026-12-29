import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { WaterTransitions } from '../../src/components/ui/Water'
import { levels } from '../../src/data/levels'
import { EndingPage } from '../../src/pages/EndingPage'
import { FactsPage } from '../../src/pages/FactsPage'
import { LevelSelectPage } from '../../src/pages/LevelSelectPage'
import { TitlePage } from '../../src/pages/TitlePage'

// Phaser can't start in jsdom, and these screens only use it to pass messages along
vi.mock('../../src/game/events', () => ({ GameEvents: {}, gameEventEmitter: { emit: vi.fn() } }))

const open = (path = '/') => render(
  <MemoryRouter initialEntries={[path]}>
    <WaterTransitions>
      <Routes>
        <Route path="/" element={<TitlePage />} />
        <Route path="/levels" element={<LevelSelectPage />} />
        <Route path="/ending" element={<EndingPage />} />
        <Route path="/facts" element={<FactsPage />} />
      </Routes>
    </WaterTransitions>
  </MemoryRouter>,
)
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('title screen and level map', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })
  afterEach(() => { vi.useRealTimers() })

  it('starts a new player on the first level', () => {
    open()
    expect(screen.getByRole('heading', { name: 'Willie Water Drop' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/game/11')
  })

  it('carries on where a returning player left off', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 41: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } } }))
    open()
    expect(screen.getByRole('link', { name: 'Continue Day 4, Puddle Jump' })).toHaveAttribute('href', '/game/42')
    expect(screen.getByRole('link', { name: 'Level map' })).toHaveAttribute('href', '/levels?day=4')
  })

  it('credits Drinking Water Week and Bloomington Public Works', () => {
    open()
    const credit = screen.getByText(/^Made for Drinking Water Week/)
    credit.focus()
    fireEvent.click(credit)
    expect(screen.getByRole('dialog', { name: 'Drinking Water Week' })).toHaveTextContent('Bloomington, Minnesota Public Works')
    expect(screen.getByText('Visit Bloomington Public Works')).toHaveAttribute('href', expect.stringContaining('bloomingtonmn.gov'))
    fireEvent.click(screen.getByText('Close'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(credit).toHaveFocus()
  })

  it.each(['sound', 'music'])('remembers that %s is off', channel => {
    const { unmount } = open()
    fireEvent.click(screen.getByLabelText(`Turn ${channel} off`))
    unmount()
    open()
    expect(screen.getByLabelText(`Turn ${channel} on`)).toBeInTheDocument()
    expect(screen.getAllByLabelText(/^Turn .* off$/)).toHaveLength(1)
  })

  it('fills the screen with water on the way to the map, then drains it', async () => {
    const { container } = open()
    fireEvent.click(screen.getByText('Level map'))
    expect(container.querySelector('.water-rising')).toBeInTheDocument()
    expect(screen.queryByText('Drip Training')).not.toBeInTheDocument()

    await wait(450)
    expect(screen.getByText('Drip Training')).toBeInTheDocument()
    // Nothing can be drawn here, so it gives up waiting for the town
    await wait(2600)
    expect(container.querySelector('.water-draining')).toBeInTheDocument()
    await wait(700)
    expect(container.querySelector('.water')).not.toBeInTheDocument()
  })

  describe('once every level has been cleared', () => {
    beforeEach(() => {
      const done = { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }
      const progress = Object.fromEntries(levels.filter(level => !level.isBonus).map(({ id }) => [id, done]))
      localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 1204, totalDeaths: 1 }))
    })

    it('offers a bonus run and the ending on the title screen', () => {
      open()
      expect(screen.getByRole('link', { name: 'Bonus run Day 1' })).toHaveAttribute('href', '/game/16')
      expect(screen.getByRole('link', { name: 'The ending' })).toHaveAttribute('href', '/ending')
    })

    it('sums up the week', () => {
      open('/ending')
      expect(screen.getByRole('heading', { name: 'The water is flowing' })).toBeInTheDocument()
      expect(screen.getByText(/25 questions answered, 1,204 jumps and 1 bump\./)).toBeInTheDocument()
    })

    it('marks every day on the map as complete', () => {
      open('/levels')
      for (const day of [1, 2, 3, 4, 5]) expect(screen.getByLabelText(new RegExp(`^Day ${day},.*, complete$`))).toBeInTheDocument()
    })
  })

  it('collects the facts, and opens at the latest', () => {
    open()
    expect(screen.queryByText('Water facts')).not.toBeInTheDocument()
    cleanup()

    const done = { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 11: done, 21: done, 22: done }, facts: ['11-1', '21-1', '22-1', '22-2', '22-3'] }))
    open()
    expect(screen.getByRole('link', { name: 'Water facts' })).toHaveAttribute('href', '/facts')
    cleanup()

    open('/facts')
    expect(screen.getByLabelText(/^Day 2,/)).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText(/^5 of 75 found/)).toBeInTheDocument()
    expect(screen.getByText('Evaporation')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Play again for another' })).toHaveAttribute('href', '/game/21')
    expect(screen.getByRole('link', { name: 'Play to find one' })).toHaveAttribute('href', '/game/23')
    expect(screen.getByText('Clear level 4 first')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText(/^Day 1,/))
    expect(screen.getByText('Less than 1%')).toBeInTheDocument()
    expect(screen.queryByText('Evaporation')).not.toBeInTheDocument()
  })

  it('starts again from Day 1, but only after asking', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'How to play' }))
    expect(screen.queryByText('Start again from Day 1')).not.toBeInTheDocument()
    cleanup()

    const saved = JSON.stringify({ progress: { 11: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } }, totalJumps: 9, totalDeaths: 1 })
    localStorage.setItem('willie-water-drop', saved)
    open()
    const ask = () => {
      fireEvent.click(screen.getByRole('button', { name: 'How to play' }))
      fireEvent.click(screen.getByRole('button', { name: 'Start again from Day 1' }))
    }
    ask()
    fireEvent.click(screen.getByRole('button', { name: 'Keep them' }))
    expect(localStorage.getItem('willie-water-drop')).toBe(saved)
    expect(screen.getByRole('link', { name: /^Continue/ })).toBeInTheDocument()

    ask()
    fireEvent.click(screen.getByRole('button', { name: 'Erase' }))
    expect(JSON.parse(localStorage.getItem('willie-water-drop')!).progress).toEqual({})
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/game/11')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the ending for those who have earned it', () => {
    open('/ending')
    expect(screen.getByRole('link', { name: 'Play' })).toBeInTheDocument()
    expect(screen.queryByText('The ending')).not.toBeInTheDocument()
  })

  it('shuts the valves after the first level still to clear', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 21: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } } }))
    open('/levels?day=2')
    expect(screen.getByRole('link', { name: /Puddle Jump/ })).toHaveAttribute('href', '/game/22')
    expect(screen.queryByRole('link', { name: /Stream Run/ })).not.toBeInTheDocument()
    expect(screen.getByText('Clear level 2 first')).toBeInTheDocument()
  })
})
