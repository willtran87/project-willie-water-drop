import { readFileSync } from 'node:fs'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { WaterTransitions } from '../../src/components/ui/Water'
import { useMenuKeys } from '../../src/hooks/useMenuKeys'
import { CAPTIONS, CUES } from '../../src/opening/script'
import { Guard } from '../../src/pages/Guard'
import { OpeningPage } from '../../src/pages/OpeningPage'
import { TitlePage } from '../../src/pages/TitlePage'

vi.mock('../../src/game/events', () => ({ GameEvents: {}, gameEventEmitter: { emit: vi.fn() } }))

// jsdom has no canvas to show a film on, and no speakers
const reel = vi.hoisted(() => ({ shown: [] as number[], close: vi.fn(), prepare: vi.fn() }))
vi.mock('../../src/opening/film', () => ({
  reel: {},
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
      <Guard>
        <Routes>
          <Route path="/" element={<TitlePage />} />
          <Route path="/opening" element={<OpeningPage />} />
          <Route path="*" element={<p>Somewhere in the game</p>} />
        </Routes>
      </Guard>
    </WaterTransitions>
  )
}
const open = (path = '/') => render(<MemoryRouter initialEntries={[path]}><Game /></MemoryRouter>)
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const gate = () => screen.queryByRole('heading', { name: 'The night the water stopped' })
const title = () => screen.queryByRole('link', { name: 'Play' })

describe('the opening', () => {
  beforeEach(() => {
    localStorage.clear()
    reel.shown.length = 0
    reel.close.mockClear()
    reel.prepare.mockReset().mockResolvedValue(undefined)
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('asks whether to play or skip it, every time the game is loaded', async () => {
    for (let load = 0; load < 3; load++) {
      open()
      expect(gate()).toBeInTheDocument()
      expect(title()).not.toBeInTheDocument()
      fireEvent.click(screen.getByText('Skip the film'))
      await wait(3500)
      expect(title()).toBeInTheDocument()
      expect(gate()).not.toBeInTheDocument()
      cleanup()
    }
  })

  it('asks those who have played before and those who asked for less movement, too', async () => {
    localStorage.setItem('willie-water-drop', JSON.stringify({ progress: {} }))
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} }))
    open()
    expect(gate()).toBeInTheDocument()
    fireEvent.click(screen.getByText('Skip the film'))
    await wait(100)
    expect(title()).toBeInTheDocument()
  })

  describe.each(['/game/11', '/levels?stop=3'])('when %s was loaded', address => {
    const leadsToTheTitle = () => {
      expect(title()).toBeInTheDocument()
      expect(screen.queryByText(/^Somewhere in the game/)).not.toBeInTheDocument()
    }

    it('ends on the title screen', async () => {
      open(address)
      expect(gate()).toBeInTheDocument()
      await wait(100)
      fireEvent.click(screen.getByText('Play the film'))
      await wait(CUES.end * 1000 + 1000)
      await wait(3500)
      leadsToTheTitle()
    })

    it('leads to the title screen if it is skipped, before or after it has started', async () => {
      open(address)
      fireEvent.click(screen.getByText('Skip the film'))
      await wait(3500)
      leadsToTheTitle()
      cleanup()

      open(address)
      await wait(100)
      fireEvent.click(screen.getByText('Play the film'))
      await wait(5000)
      fireEvent.click(screen.getByText('Skip'))
      await wait(3500)
      leadsToTheTitle()
    })
  })

  it('plays from start to end, and then opens the game', async () => {
    open()
    await wait(100)
    fireEvent.click(screen.getByText('Play the film'))
    await wait(CAPTIONS[0].from * 1000 + 300)
    expect(screen.getByText('Listen.')).toBeInTheDocument()
    await wait((CUES.title - CAPTIONS[0].from) * 1000)
    expect(screen.getByRole('heading', { name: 'Willie Water Drop' })).toBeInTheDocument()
    expect(title()).not.toBeInTheDocument()
    await wait((CUES.end - CUES.title) * 1000)
    await wait(3500)
    expect(title()).toBeInTheDocument()
    // After the picture behind the question
    const film = reel.shown.slice(1)
    expect(film).toEqual([...film].sort((a, b) => a - b))
    expect(reel.close).toHaveBeenCalled()
  })

  it('never hides the question while it fades in, or browsers would refuse to highlight the first button', () => {
    const css = readFileSync('src/styles/index.css', 'utf8')
    const [, fade] = css.match(/\.opening-gate \{[^}]*animation: ([\w-]+)/)!
    expect(css.match(new RegExp(`@keyframes ${fade} \\{[^}]*\\}`))![0]).not.toContain('visibility')
  })

  it('hangs a picture of the sleeping town behind the question, and still starts from the beginning', async () => {
    open()
    const picture = screen.getByRole('img')
    expect(picture).toHaveClass('opacity-0')
    await wait(100)
    expect(picture).toHaveClass('opening-dimmed')
    expect(reel.shown).toHaveLength(1)
    expect(reel.shown[0]).toBeGreaterThan(CUES.town)
    expect(reel.shown[0]).toBeLessThan(CUES.descent)
    fireEvent.click(screen.getByText('Play the film'))
    await wait(200)
    expect(picture).not.toHaveClass('opening-dimmed')
    expect(reel.shown[1]).toBeLessThan(0.2)
  })

  it('can be skipped with Escape', async () => {
    open()
    fireEvent.click(screen.getByText('Play the film'))
    await wait(5000)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    await wait(3500)
    expect(title()).toBeInTheDocument()
  })

  it('opens the game if the film is missing', async () => {
    reel.prepare.mockRejectedValue(new Error('no connection'))
    open()
    await wait(100)
    fireEvent.click(screen.getByText('Play the film'))
    await wait(3500)
    expect(title()).toBeInTheDocument()
  })

  it('can be replayed from the title screen, without being asked again', async () => {
    open()
    fireEvent.click(screen.getByText('Skip the film'))
    await wait(3500)
    fireEvent.click(screen.getByRole('link', { name: 'Replay opening' }))
    await wait(3500)
    expect(gate()).not.toBeInTheDocument()
    await wait(1000)
    expect(reel.shown.length).toBeGreaterThan(0)
    fireEvent.click(screen.getByText('Skip'))
    await wait(3500)
    expect(title()).toBeInTheDocument()
  })
})
