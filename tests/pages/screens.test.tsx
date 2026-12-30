import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { HOLD_MS } from '../../src/components/ui/HoldButton'
import { GoLink, WaterTransitions } from '../../src/components/ui/Water'
import { levels } from '../../src/data/levels'
import { CAST } from '../../src/data/cast'
import { getQuestions } from '../../src/data/trivia'
import { CastPage } from '../../src/pages/CastPage'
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
        <Route path="/cast" element={<CastPage />} />
      </Routes>
    </WaterTransitions>
  </MemoryRouter>,
)
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('title screen and maps', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })
  afterEach(() => { vi.useRealTimers() })

  it('leads a new player to the town map', () => {
    open()
    expect(screen.getByRole('heading', { name: 'Willie Water Drop' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/levels')
  })

  it('leads a returning player there too, and shows them where they left off', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 41: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } } }))
    open()
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/levels')
    cleanup()
    open('/levels')
    expect(screen.getByRole('link', { name: /^Meter Madness/ })).toHaveAttribute('data-current')
    cleanup()
    open('/levels?stop=4')
    expect(screen.getByRole('link', { name: /Puddle Jump/ })).toHaveAttribute('data-current')
  })

  it('credits Drinking Water Week and Bloomington Public Works', () => {
    open()
    const credit = screen.getByText(/^Made for Drinking Water Week/)
    credit.focus()
    fireEvent.click(credit)
    expect(screen.getByRole('dialog', { name: 'Drinking Water Week' })).toHaveTextContent('Bloomington, Minnesota Public Works')
    expect(screen.getByText('Visit Bloomington Public Works')).toHaveAttribute('href', expect.stringContaining('bloomingtonmn.gov'))
    fireEvent.click(screen.getByText('Got it'))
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
    fireEvent.click(screen.getByText('Play'))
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

    it('offers the ending and the trip on the title screen', () => {
      open()
      expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/levels')
      expect(screen.getByRole('link', { name: 'See the ending' })).toHaveAttribute('href', '/finale')
      expect(screen.getByRole('link', { name: 'Your trip' })).toHaveAttribute('href', '/ending')
    })

    it('sums up the trip', () => {
      open('/ending')
      expect(screen.getByRole('heading', { name: 'The water is flowing' })).toBeInTheDocument()
      expect(screen.getByText(/25 questions answered, 1,204 jumps and 1 bump\./)).toBeInTheDocument()
      expect(screen.getByText(/Of the 25 runaway rubber ducks, none came along\./)).toBeInTheDocument()
      expect(screen.queryByText(/leaky tap/)).not.toBeInTheDocument()
      cleanup()

      localStorage.setItem('willie-water-drop', JSON.stringify({ ...JSON.parse(localStorage.getItem('willie-water-drop')!), taps: 12, ducks: [11, 23] }))
      open('/ending')
      expect(screen.getByText(/Of the 25 runaway rubber ducks, 2 came along\./)).toBeInTheDocument()
      expect(screen.getByText(/He also shut off 12 leaky taps\. Left to drip, they would waste more than 36,000 gallons a year\./)).toBeInTheDocument()
    })

    it('marks every stop on the map as complete', () => {
      open('/levels')
      expect(screen.getAllByLabelText(/, complete$/)).toHaveLength(5)
      expect(screen.queryByText(/Complete a stop to open the next/)).not.toBeInTheDocument()
      expect(screen.getByText(/Go back to any stop you like/)).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: /^Double Splash/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { name: 'Double Splash' })).toBeInTheDocument()
    expect(screen.getByText('4 of 16 found here, 5 of 80 in town.')).toBeInTheDocument()
    expect(screen.getByText('Evaporation')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Drip Start.*1 of 3 found/ })).toHaveAttribute('href', '/game/21')
    expect(screen.getByRole('link', { name: /Stream Run.*0 of 3 found/ })).toHaveAttribute('href', '/game/23')
    expect(screen.getByText('Clear level 4 first')).toBeInTheDocument()

    // Nothing flows to a stop that is still locked
    fireEvent.click(screen.getByRole('button', { name: /^Current Affairs/ }))
    expect(screen.getByText('Clear Double Splash first')).toBeInTheDocument()
    expect(document.querySelector('.main-full')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Drip Training/ }))
    expect(screen.getByText('Less than 1%')).toBeInTheDocument()
    expect(screen.queryByText('Evaporation')).not.toBeInTheDocument()
  })

  it('only sends players back for facts to a stop that still has some', () => {
    const facts = levels.filter(({ day }) => day === 1).flatMap(({ id }) => getQuestions(id)).map(({ id }) => id)
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: {}, facts }))
    open('/facts?stop=1')
    expect(screen.getByText('All 16 found here, 16 of 80 in town.')).toBeInTheDocument()
    expect(screen.queryByText(/play it again/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Double Splash/ }))
    expect(screen.getByText('0 of 16 found here, 16 of 80 in town.')).toBeInTheDocument()
    expect(screen.getByText(/play it again/)).toBeInTheDocument()
  })

  describe('the cast', () => {
    const members = () => screen.getAllByRole('listitem').map(member => within(member).getByRole('heading').textContent)

    const silhouettes = () => screen.getAllByRole('listitem').filter(member => member.querySelector('.portrait-silhouette')).map(member => within(member).getByRole('heading').textContent)

    it('can be read about from the start, but only Willie shows his face', () => {
      open()
      expect(screen.getByRole('link', { name: 'The cast' })).toHaveAttribute('href', '/cast')
      cleanup()

      open('/cast')
      expect(members()).toEqual(CAST.map(({ name }) => name))
      for (const { fact } of CAST) expect(screen.getByText(fact)).toBeInTheDocument()
      expect(screen.getByText(`1 of ${CAST.length} met.`)).toBeInTheDocument()
      expect(silhouettes()).toEqual(CAST.slice(1).map(({ name }) => name))
      // Whoever can't see the silhouettes is told
      expect(screen.getAllByText('Not met yet.')).toHaveLength(CAST.length - 1)
    })

    it('shows what somebody looks like once they have been met', () => {
      localStorage.setItem('willie-water-drop', JSON.stringify({ met: ['goose', 'moon'] }))
      open('/cast')
      expect(screen.getByText(`3 of ${CAST.length} met.`)).toBeInTheDocument()
      expect(silhouettes()).toEqual(CAST.map(({ name }) => name).filter(name => !['Willie', 'Goose', 'The moon'].includes(name)))
      cleanup()

      localStorage.setItem('willie-water-drop', JSON.stringify({ met: CAST.map(({ id }) => id) }))
      open('/cast')
      expect(members()).toEqual(CAST.map(({ name }) => name))
      expect(screen.getByText(/That's everybody/)).toBeInTheDocument()
      expect(silhouettes()).toEqual([])
    })

    it('expects nobody who stays away because the player has asked for less motion', () => {
      const stillness = vi.spyOn(window, 'matchMedia').mockImplementation(query => Object.assign(new EventTarget(), { matches: query.includes('reduced-motion') }) as MediaQueryList)
      const still = CAST.filter(({ isRestless }) => !isRestless).length
      open('/cast')
      expect(screen.getByText(`1 of ${still} met.`)).toBeInTheDocument()
      expect(members()).not.toContain('Goose')
      cleanup()
      // Whoever was met before that is still there
      localStorage.setItem('willie-water-drop', JSON.stringify({ met: ['goose'] }))
      open('/cast')
      expect(screen.getByText(`2 of ${still + 1} met.`)).toBeInTheDocument()
      stillness.mockRestore()
    })
  })

  describe('settings', () => {
    const saved = { progress: { 11: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } }, totalJumps: 9, totalDeaths: 1 }
    const openSettings = () => {
      open()
      fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    }
    const resetButton = () => screen.getByRole('button', { name: 'Hold to reset progress' })
    const stored = () => JSON.parse(localStorage.getItem('willie-water-drop')!)

    it('switches sound and music', () => {
      openSettings()
      const sign = within(screen.getByRole('dialog', { name: 'Settings' }))
      fireEvent.click(sign.getByRole('button', { name: 'Turn music off' }))
      // The button in the corner knows about it
      expect(screen.getAllByLabelText('Turn music on')).toHaveLength(2)
      fireEvent.click(sign.getByRole('button', { name: 'Done' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('has nothing to reset for a new player', () => {
      openSettings()
      expect(resetButton()).toBeDisabled()
      expect(resetButton()).toHaveAccessibleDescription('There is no progress to reset yet.')
    })

    it('says what a reset erases', () => {
      localStorage.setItem('willie-water-drop', JSON.stringify(saved))
      openSettings()
      expect(resetButton()).toHaveAccessibleDescription(/best score and water fact on this device, and turns the cast back into silhouettes\. This can't be undone\. Keep the button or the Enter key held down for two seconds\.$/)
      cleanup()

      // Nobody has to give up a duck without being told
      localStorage.setItem('willie-water-drop', JSON.stringify({ ...saved, ducks: [11] }))
      openSettings()
      expect(resetButton()).toHaveAccessibleDescription(/best score, water fact and rubber duck on this device/)
    })

    it('resets progress, but only once the button has been held down', async () => {
      localStorage.setItem('willie-water-drop', JSON.stringify(saved))
      openSettings()
      fireEvent.click(resetButton())
      fireEvent.pointerDown(resetButton(), { button: 0 })
      await wait(HOLD_MS - 100)
      fireEvent.pointerUp(resetButton())
      await wait(HOLD_MS)
      expect(stored()).toEqual(saved)

      fireEvent.pointerDown(resetButton(), { button: 0 })
      await wait(HOLD_MS + 50)
      expect(stored()).toEqual({ progress: {}, totalJumps: 0, totalDeaths: 0, facts: [], ducks: [], met: [], bumps: {}, taps: 0 })
      expect(screen.getByText('Your progress has been reset.')).toBeInTheDocument()
      expect(resetButton()).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
      fireEvent.click(screen.getByRole('button', { name: 'Done' }))
      expect(screen.queryByText('Water facts')).not.toBeInTheDocument()
    })
  })

  it('names each screen for the tab, and starts a screen reader at its heading where nothing is highlighted', () => {
    const touchScreen = vi.spyOn(window, 'matchMedia').mockReturnValue(Object.assign(new EventTarget(), { matches: false }) as MediaQueryList)
    open()
    expect(document.title).toBe('Willie Water Drop')
    expect(document.body).toHaveFocus()
    cleanup()

    render(<MemoryRouter initialEntries={['/']}><WaterTransitions><Routes>
      <Route path="/" element={<GoLink to="/levels">On</GoLink>} />
      <Route path="/levels" element={<LevelSelectPage />} />
    </Routes></WaterTransitions></MemoryRouter>)
    vi.useFakeTimers()
    fireEvent.click(screen.getByText('On'))
    act(() => { vi.advanceTimersByTime(500) })
    vi.useRealTimers()
    expect(document.title).toBe('Bloomington | Willie Water Drop')
    expect(screen.getByRole('heading', { name: 'Bloomington' })).toHaveFocus()
    touchScreen.mockRestore()
  })

  it('goes along with a switch made in another tab', () => {
    open()
    expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument()
    localStorage.setItem('willie-water-drop-muted', 'yes')
    fireEvent(window, new Event('storage'))
    expect(screen.getByRole('button', { name: 'Turn sound on' })).toBeInTheDocument()
    localStorage.removeItem('willie-water-drop-muted')
  })

  it('keeps the ending for those who have earned it', () => {
    open('/ending')
    expect(screen.getByRole('link', { name: 'Play' })).toBeInTheDocument()
    expect(screen.queryByText('Your trip')).not.toBeInTheDocument()
    expect(screen.queryByText('See the ending')).not.toBeInTheDocument()
  })

  it('never mentions a day of the week to the player', () => {
    const done = { completed: true, triviaCorrect: true, bestScore: 200, attempts: 1 }
    const progress = Object.fromEntries(levels.filter(level => !level.isBonus).map(({ id }) => [id, done]))
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress, facts: [] }))
    for (const path of ['/', '/levels', ...[1, 2, 3, 4, 5].map(stop => `/levels?stop=${stop}`), '/facts', '/cast', '/ending']) {
      const { container } = open(path)
      const said = [container.textContent, ...[...container.querySelectorAll('[aria-label]')].map(one => one.getAttribute('aria-label'))].join(' ')
      expect(said).not.toMatch(/\bDay ?\d|\bdays\b/i)
      cleanup()
    }
  })

  it('shuts the valves after the first level still to clear', () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: { 21: { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 } } }))
    open('/levels?stop=2')
    expect(screen.getByRole('link', { name: /Puddle Jump/ })).toHaveAttribute('href', '/game/22')
    expect(screen.queryByRole('link', { name: /Stream Run/ })).not.toBeInTheDocument()
    expect(screen.getByText('Clear level 2 first')).toBeInTheDocument()
  })
})
