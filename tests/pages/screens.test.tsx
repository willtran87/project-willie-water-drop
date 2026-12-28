import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { WaterTransitions } from '../../src/components/ui/Water'
import { LevelSelectPage } from '../../src/pages/LevelSelectPage'
import { TitlePage } from '../../src/pages/TitlePage'

// Phaser can't start in jsdom, and these screens only use it to pass messages along
vi.mock('../../src/game/events', () => ({ GameEvents: { MUTE: 'mute' }, gameEventEmitter: { emit: vi.fn() } }))

const open = (path = '/') => render(
  <MemoryRouter initialEntries={[path]}>
    <WaterTransitions>
      <Routes>
        <Route path="/" element={<TitlePage />} />
        <Route path="/levels" element={<LevelSelectPage />} />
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

  it('remembers that sound is off', () => {
    const { unmount } = open()
    fireEvent.click(screen.getByLabelText('Turn sound off'))
    unmount()
    open()
    expect(screen.getByLabelText('Turn sound on')).toBeInTheDocument()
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

  it('shuts the valves after the first level still to clear', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 21: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } } }))
    open('/levels?day=2')
    expect(screen.getByRole('link', { name: /Puddle Jump/ })).toHaveAttribute('href', '/game/22')
    expect(screen.queryByRole('link', { name: /Stream Run/ })).not.toBeInTheDocument()
    expect(screen.getByText('Clear level 2 first')).toBeInTheDocument()
  })
})
