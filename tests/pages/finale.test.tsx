import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { WaterTransitions } from '../../src/components/ui/Water'
import { levels } from '../../src/data/levels'
import { CUES } from '../../src/ending/script'
import { useMenuKeys } from '../../src/hooks/useMenuKeys'
import { FinalePage } from '../../src/pages/FinalePage'
import { TitlePage } from '../../src/pages/TitlePage'

vi.mock('../../src/game/events', () => ({ GameEvents: {}, gameEventEmitter: { emit: vi.fn() } }))

// jsdom has no canvas to show a film on, and no speakers
const reel = vi.hoisted(() => ({ shown: [] as number[], close: vi.fn(), prepare: vi.fn(), reelFor: vi.fn(() => ({})) }))
vi.mock('../../src/ending/film', () => ({
  reelFor: reel.reelFor,
  Orchestra: class {},
  Projector: class {
    prepare = reel.prepare
    show = (t: number) => { reel.shown.push(t) }
    close = reel.close
  },
}))

function Game() {
  useMenuKeys()
  return (
    <WaterTransitions>
      <Routes>
        <Route path="/" element={<TitlePage />} />
        <Route path="/finale" element={<FinalePage />} />
        <Route path="*" element={<p>Somewhere in the game</p>} />
      </Routes>
    </WaterTransitions>
  )
}
const open = (path = '/finale') => render(<MemoryRouter initialEntries={['/game/55', path]}><Game /></MemoryRouter>)
/** The film is a download of its own, which takes a moment that the made-up clock knows nothing about. */
const download = () => act(async () => { await vi.dynamicImportSettled() })
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const play = () => screen.queryByRole('link', { name: 'Play' })
const leadsToTheTitle = () => {
  expect(play()).toBeInTheDocument()
  expect(screen.queryByText('Somewhere in the game')).not.toBeInTheDocument()
}

describe('the ending', () => {
  beforeEach(() => {
    const done = { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }
    const progress = Object.fromEntries(levels.filter(level => !level.isBonus).map(({ id }) => [id, done]))
    localStorage.clear()
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, totalJumps: 1204, totalDeaths: 0, ducks: [11, 12] }))
    reel.shown.length = 0
    reel.close.mockClear()
    reel.reelFor.mockClear()
    reel.prepare.mockReset().mockResolvedValue(undefined)
    vi.useFakeTimers()
  })
  afterEach(() => { vi.useRealTimers() })

  it('plays from start to end, and then leads to the title screen', async () => {
    open()
    await wait(100)
    expect(reel.reelFor).toHaveBeenCalledWith(expect.objectContaining({ ducks: 2 }))
    await wait(CUES.tally[1] * 1000 + 300)
    expect(screen.getByText('1,204 jumps,')).toBeInTheDocument()
    await wait((CUES.tally[2] - CUES.tally[1]) * 1000)
    expect(screen.getByText('not a single bump,')).toBeInTheDocument()
    await wait((CUES.title - CUES.tally[2]) * 1000)
    expect(screen.getByRole('heading', { name: 'The end' })).toBeInTheDocument()
    expect(screen.getByText(/turn off the tap while you brush your teeth/)).toBeInTheDocument()
    expect(play()).not.toBeInTheDocument()
    await wait((CUES.end - CUES.title) * 1000)
    await wait(3500)
    leadsToTheTitle()
    expect(reel.shown).toEqual([...reel.shown].sort((a, b) => a - b))
    expect(reel.close).toHaveBeenCalled()
  })

  it.each([
    ['the button', () => fireEvent.click(screen.getByText('Skip'))],
    ['Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
  ])('can be skipped with %s', async (_, skip) => {
    open()
    await wait(5000)
    expect(play()).not.toBeInTheDocument()
    skip()
    await wait(3500)
    leadsToTheTitle()
  })

  it('leads to the title screen if the film is missing', async () => {
    reel.prepare.mockRejectedValue(new Error('no connection'))
    open()
    await download()
    await wait(3600)
    leadsToTheTitle()
  })

  it('keeps the screen on, takes the keys, and lets go of both at the end', async () => {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({ release }))
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
    open()
    await download()
    await wait(100)
    expect(request).toHaveBeenCalledExactlyOnceWith('screen')
    expect(screen.getByRole('main')).toHaveFocus()
    // It is lost while the page is out of view
    document.dispatchEvent(new Event('visibilitychange'))
    await wait(100)
    expect(request).toHaveBeenCalledTimes(2)
    expect(release).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await wait(3500)
    leadsToTheTitle()
    expect(release).toHaveBeenCalled()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(request).toHaveBeenCalledTimes(2)
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('can be seen again from the title screen', async () => {
    open('/')
    fireEvent.click(screen.getByRole('link', { name: 'See the ending' }))
    await wait(3500)
    await download()
    await wait(1000)
    expect(play()).not.toBeInTheDocument()
    expect(reel.shown.length).toBeGreaterThan(0)
  })

  it('is kept for those who have cleared every level', async () => {
    localStorage.clear()
    open()
    await wait(100)
    leadsToTheTitle()
    expect(screen.queryByRole('link', { name: 'See the ending' })).not.toBeInTheDocument()
    expect(reel.shown).toEqual([])
  })
})
