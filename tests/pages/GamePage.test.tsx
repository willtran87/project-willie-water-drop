import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { GamePage } from '../../src/pages/GamePage'

const mocks = vi.hoisted(() => ({
  GameEvents: {
    RESTART: 'restart',
    TRIVIA_ANSWERED: 'trivia-answered',
    CHARACTER_SEEN: 'character-seen',
    LOAD_PROGRESS: 'load-progress',
    PAUSE: 'pause',
    RESUME: 'resume',
    BUMPED: 'bumped',
  },
  emit: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  setPendingLevel: vi.fn(),
  scoreState: {
    isDead: false,
    objectiveReached: false,
    score: 123,
    jumps: 4,
    isRunning: true,
  },
  completeLevel: vi.fn(),
  recordLevelAttempt: vi.fn(),
  addDeath: vi.fn(),
  fixTaps: vi.fn(),
  getProgress: vi.fn(),
  isLevelUnlocked: vi.fn(() => true),
  gameState: { progress: {} as Record<number, object>, facts: [] as string[], bumps: {} as Record<string, object> },
  keepScore: vi.fn(),
  meet: vi.fn(),
}))

vi.mock('../../src/components/game/PhaserGame', () => ({
  PhaserGame: () => <div data-testid="phaser-game" />,
}))

vi.mock('../../src/components/game/TriviaModal', () => ({
  TriviaModal: ({ onAnswer, onContinue }: { onAnswer: (correct: boolean) => void; onContinue: () => void }) => (
    <div>
      <button onClick={() => onAnswer(true)}>Answer Correct</button>
      <button onClick={() => onAnswer(false)}>Answer Incorrect</button>
      <button onClick={onContinue}>Go on</button>
    </div>
  ),
}))

vi.mock('../../src/game/events', () => ({
  GameEvents: mocks.GameEvents,
  gameEventEmitter: {
    emit: mocks.emit,
    on: mocks.on,
    off: mocks.off,
  },
  setPendingLevel: mocks.setPendingLevel,
}))

vi.mock('../../src/hooks/useScores', () => ({
  useScores: () => mocks.scoreState,
}))

vi.mock('../../src/hooks/useGameProgress', () => ({
  useGameProgress: () => ({
    completeLevel: mocks.completeLevel,
    recordLevelAttempt: mocks.recordLevelAttempt,
    keepScore: mocks.keepScore,
    addDeath: mocks.addDeath,
    meet: mocks.meet,
    fixTaps: mocks.fixTaps,
    getProgress: mocks.getProgress,
    isLevelUnlocked: mocks.isLevelUnlocked,
    state: mocks.gameState,
  }),
}))

function LocationView() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}{location.search}</div>
}

const gameAt = (levelId: number) => (
  <MemoryRouter initialEntries={[`/game/${levelId}`]}>
    <Routes>
      <Route path="/game/:levelId" element={<GamePage />} />
      <Route path="/levels" element={<LocationView />} />
      <Route path="/finale" element={<LocationView />} />
    </Routes>
  </MemoryRouter>
)
const renderGame = (levelId = 51) => render(gameAt(levelId))

describe('GamePage', () => {
  beforeEach(() => {
    vi.useRealTimers()
    mocks.scoreState = {
      isDead: false,
      objectiveReached: false,
      score: 123,
      jumps: 4,
      isRunning: true,
    }
    mocks.completeLevel.mockClear()
    mocks.recordLevelAttempt.mockClear()
    mocks.addDeath.mockClear()
    mocks.fixTaps.mockClear()
    mocks.keepScore.mockClear()
    mocks.meet.mockClear()
    mocks.on.mockClear()
    mocks.off.mockClear()
    mocks.emit.mockClear()
    mocks.getProgress.mockReset()
    mocks.setPendingLevel.mockClear()
    mocks.gameState = { progress: {}, facts: [], bumps: {} }
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('adds everybody who turns up to the cast, once Willie is running', () => {
    mocks.scoreState = { ...mocks.scoreState, isRunning: false }
    const { rerender, unmount } = renderGame(31)
    expect(mocks.meet).not.toHaveBeenCalled()
    mocks.scoreState = { ...mocks.scoreState, isRunning: true }
    rerender(gameAt(31))
    expect(mocks.meet).toHaveBeenCalledExactlyOnceWith(['willie', 'cloud', 'water-tower', 'sun', 'ducks'])

    const [, onSeen] = mocks.on.mock.calls.find(([event]) => event === 'character-seen')!
    onSeen('goose')
    expect(mocks.meet).toHaveBeenLastCalledWith(['goose'])
    unmount()
    expect(mocks.off).toHaveBeenCalledWith('character-seen', onSeen)
  })

  it('leaves for the map of the stop the player is at from the pause menu', () => {
    renderGame(51)

    fireEvent.click(screen.getByLabelText('Pause'))
    expect(mocks.emit).toHaveBeenCalledWith(mocks.GameEvents.PAUSE)
    fireEvent.click(screen.getByText('Level map'))

    expect(mocks.recordLevelAttempt).toHaveBeenCalledWith(51, 123, 4)
    expect(screen.getByTestId('location')).toHaveTextContent('/levels?stop=5')
  })

  it('counts the player back in after a pause', async () => {
    vi.useFakeTimers()
    const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
    renderGame(51)
    fireEvent.click(screen.getByLabelText('Pause'))
    expect(screen.getByLabelText('Pause')).toBeDisabled()

    fireEvent.click(screen.getByText('Keep running'))
    expect(screen.getByRole('status')).toHaveTextContent('3')
    await wait(1000)
    expect(screen.getByRole('status')).toHaveTextContent('2')
    expect(mocks.emit).not.toHaveBeenCalledWith(mocks.GameEvents.RESUME)

    // Changing their mind halfway through
    fireEvent.click(screen.getByLabelText('Pause'))
    await wait(3000)
    expect(mocks.emit).not.toHaveBeenCalledWith(mocks.GameEvents.RESUME)

    fireEvent.click(screen.getByText('Keep running'))
    for (let i = 0; i < 3; i++) await wait(700)
    expect(mocks.emit).toHaveBeenLastCalledWith(mocks.GameEvents.RESUME)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Pause')).toBeEnabled()
    expect(mocks.recordLevelAttempt).not.toHaveBeenCalled()
  })

  it('makes way for the end of a run that was paused in the same moment', async () => {
    const { rerender } = renderGame(51)
    fireEvent.click(screen.getByLabelText('Pause'))
    mocks.scoreState = { ...mocks.scoreState, isRunning: false, isDead: true }
    rerender(gameAt(51))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Bump!')
  })

  it('counts a run that is started over, and the one after it', () => {
    const { rerender } = renderGame(51)
    fireEvent.click(screen.getByLabelText('Pause'))
    fireEvent.click(screen.getByText('Start over'))
    expect(mocks.emit).toHaveBeenLastCalledWith(mocks.GameEvents.RESTART, true)
    expect(mocks.recordLevelAttempt).toHaveBeenCalledTimes(1)

    mocks.scoreState = { ...mocks.scoreState, score: 30, jumps: 1, isRunning: false, isDead: true }
    rerender(gameAt(51))
    expect(mocks.recordLevelAttempt).toHaveBeenLastCalledWith(51, 30, 1)
    expect(mocks.recordLevelAttempt).toHaveBeenCalledTimes(2)
  })

  it('pauses when the player switches to another tab', () => {
    renderGame(51)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    hidden.mockRestore()
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument()
  })

  it('pauses when the player goes to another window, or leaves full screen', () => {
    renderGame(51)
    fireEvent.blur(window)
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument()
    cleanup()

    renderGame(51)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent(document, new Event('fullscreenchange'))
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument()
  })

  it('shows what happened before anything on the sign can be pressed', async () => {
    vi.useFakeTimers()
    const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
    mocks.scoreState = { ...mocks.scoreState, isRunning: false, isDead: true }
    renderGame(51)
    await wait(400)
    expect(screen.queryByText('Level map')).not.toBeInTheDocument()
    await wait(200)
    expect(screen.getByRole('dialog', { name: 'Bump!' })).toBeInTheDocument()
    await wait(300)
    expect(screen.getByText('Try again')).toHaveFocus()
  })

  it('pauses at once if the player left while the water was hiding Willie', () => {
    mocks.scoreState = { ...mocks.scoreState, isRunning: false }
    const { rerender } = renderGame(51)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    mocks.scoreState = { ...mocks.scoreState, isRunning: true }
    rerender(gameAt(51))
    hidden.mockRestore()
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument()
  })

  it('pauses at once if they are in another window when Willie sets off, but not once they are back', () => {
    const paused = () => screen.queryByRole('dialog', { name: 'Paused' })
    const setOff = () => {
      mocks.scoreState = { ...mocks.scoreState, isRunning: false }
      const { rerender } = renderGame(51)
      return () => {
        mocks.scoreState = { ...mocks.scoreState, isRunning: true }
        rerender(gameAt(51))
      }
    }
    let go = setOff()
    fireEvent.blur(window)
    go()
    expect(paused()).toBeInTheDocument()
    cleanup()

    go = setOff()
    fireEvent.blur(window)
    fireEvent.focus(window)
    go()
    expect(paused()).not.toBeInTheDocument()
  })

  it('stays paused when they go to another window while a level is being started over', () => {
    renderGame(51)
    fireEvent.click(screen.getByLabelText('Pause'))
    // Water covers the screen between the press and the fresh start
    fireEvent.blur(window)
    fireEvent.click(screen.getByText('Start over'))
    expect(mocks.emit.mock.calls.slice(-2)).toEqual([[mocks.GameEvents.RESTART, true], [mocks.GameEvents.PAUSE]])
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument()
  })

  it('keeps the score of a run in case the page is closed, and counts the run once', () => {
    const { unmount } = renderGame(51)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    hidden.mockRestore()
    expect(mocks.keepScore).toHaveBeenCalledWith(51, 123)
    expect(mocks.recordLevelAttempt).not.toHaveBeenCalled()
    unmount()
    expect(mocks.recordLevelAttempt).toHaveBeenCalledExactlyOnceWith(51, 123, 4)
  })

  it('names the level for the next game to start, without disturbing the one before', () => {
    renderGame(51)
    expect(mocks.setPendingLevel).toHaveBeenLastCalledWith(51, 0)
    expect(mocks.emit).not.toHaveBeenCalled()
    expect(document.title).toBe('Jet-Willie: Drip Start | Willie Water Drop')
  })

  it('goes straight to the question for whoever left without answering it', () => {
    mocks.scoreState = { ...mocks.scoreState, isRunning: false }
    mocks.getProgress.mockReturnValue({ completed: false, bestScore: 100, triviaCorrect: false, attempts: 1 })
    renderGame(51)
    expect(mocks.setPendingLevel).toHaveBeenLastCalledWith(51, 80)
    expect(screen.getByText('One question to go')).toBeInTheDocument()
    cleanup()

    mocks.getProgress.mockReturnValue({ completed: true, bestScore: 100, triviaCorrect: true, attempts: 1 })
    renderGame(51)
    expect(mocks.setPendingLevel).toHaveBeenLastCalledWith(51, 0)
  })

  it('counts a bump into a boss, which does not end the run', () => {
    renderGame(15)
    const [, onBumped] = mocks.on.mock.calls.find(([event]) => event === 'bumped')!
    onBumped()
    expect(mocks.addDeath).toHaveBeenCalledExactlyOnceWith(15)
    expect(mocks.recordLevelAttempt).not.toHaveBeenCalled()
  })

  it('says who got him, and keeps the score', async () => {
    mocks.scoreState = { ...mocks.scoreState, score: 57, isRunning: false, isDead: true, hitBy: 'obsticle-4' }
    mocks.gameState = { progress: {}, facts: [], bumps: { 'obsticle-4': { theirs: 7, willies: 0 } } }
    renderGame(12)
    expect(mocks.addDeath).toHaveBeenCalledWith(12, 'obsticle-4')
    const sign = await screen.findByRole('dialog', { name: 'Bump!' })
    expect(sign).toHaveTextContent('Gus got you. You scored 57 of the 200 you need.')
    expect(sign).toHaveTextContent('Gus 7, Willie 0')
  })

  it('has whoever got him last sulk once he clears the level', () => {
    mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 200, isRunning: false }
    mocks.getProgress.mockReturnValue({ rival: 'obsticle-2' })
    mocks.gameState = { progress: {}, facts: [], bumps: { 'obsticle-2': { theirs: 3, willies: 1 } } }
    renderGame(12)
    fireEvent.click(screen.getByText('Answer Correct'))
    fireEvent.click(screen.getByText('Go on'))
    expect(screen.getByRole('dialog', { name: 'Level cleared' })).toHaveTextContent('Pip and Squeak are sulking. Pip and Squeak 3, Willie 1.')
  })

  it('counts each leaky tap once', () => {
    const shut = (taps: number) => { mocks.scoreState = { ...mocks.scoreState, taps } }
    shut(0)
    const { rerender } = renderGame(12)
    for (const taps of [1, 1, 2, 0, 1]) {
      shut(taps)
      rerender(gameAt(12))
    }
    // The last one was in another run
    expect(mocks.fixTaps.mock.calls).toEqual([[1], [1], [1]])
  })

  it('celebrates after correct trivia, then goes on to the next level or back to the map', () => {
    mocks.scoreState = {
      isDead: false,
      objectiveReached: true,
      score: 100,
      jumps: 6,
      isRunning: false,
    }

    renderGame(51)
    const answer = () => {
      fireEvent.click(screen.getByText('Answer Correct'))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      fireEvent.click(screen.getByText('Go on'))
    }
    answer()

    expect(mocks.completeLevel).toHaveBeenCalledWith(51, 100, true, 6, '51-1')
    expect(screen.getByRole('dialog', { name: 'Level cleared' })).toHaveTextContent('You reached 100 in 6 jumps.')

    fireEvent.click(screen.getByText('Next level'))
    expect(document.querySelector('.hud')).toHaveTextContent(/^Puddle Jump/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    answer()
    expect(mocks.completeLevel).toHaveBeenLastCalledWith(52, 100, true, 6, '52-1')
    fireEvent.click(screen.getByText('Level map'))
    expect(screen.getByTestId('location')).toHaveTextContent('/levels?stop=5')
  })

  it('shows the best score to beat on a bonus run', async () => {
    mocks.getProgress.mockReturnValue({ completed: false, bestScore: 512, triviaCorrect: false, attempts: 3 })
    mocks.scoreState = { ...mocks.scoreState, score: 130 }
    const { rerender, unmount } = renderGame(36)
    expect(document.querySelector('.hud')).toHaveTextContent('Free FlowBest 512')
    rerender(<></>)
    unmount()

    mocks.scoreState = { ...mocks.scoreState, score: 513, isDead: true, isRunning: false }
    renderGame(36)
    expect(screen.getByText('New best')).toBeInTheDocument()
    // Everything is drawn on this thread here, which can take longer than the second that is usual
    expect(await screen.findByRole('dialog', {}, { timeout: 4000 })).toHaveTextContent('You scored 513. Your best was 512.')
  })

  it('leaves out the gauge on a first bonus run, when there is nothing to beat', () => {
    mocks.getProgress.mockReturnValue(undefined)
    mocks.scoreState = { ...mocks.scoreState, score: 130 }
    renderGame(36)
    expect(document.querySelector('.hud .gauge')).toBeNull()
    cleanup()
    renderGame(35)
    expect(document.querySelector('.hud .gauge')).not.toBeNull()
  })

  it('explains when a level does not exist', () => {
    renderGame(99)
    expect(screen.getByRole('heading', { name: 'There is no level with that number.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Town map' })).toHaveAttribute('href', '/levels')
  })

  it('keeps asking after a wrong answer, and never sends the player back', () => {
    mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 100, isRunning: false }
    renderGame(51)
    fireEvent.click(screen.getByText('Answer Incorrect'))
    expect(mocks.emit).toHaveBeenLastCalledWith(mocks.GameEvents.TRIVIA_ANSWERED, false)
    expect(mocks.emit).not.toHaveBeenCalledWith(mocks.GameEvents.RESTART)
    expect(mocks.completeLevel).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Answer Correct'))
    expect(mocks.completeLevel).toHaveBeenCalledExactlyOnceWith(51, 100, true, 4, '51-1')
    fireEvent.click(screen.getByText('Go on'))
    expect(screen.getByRole('dialog', { name: 'Level cleared' })).toBeInTheDocument()
  })

  it('keeps a locked level shut, even by its address', () => {
    mocks.isLevelUnlocked.mockReturnValue(false)
    renderGame(31)
    expect(screen.getByRole('heading', { name: 'This level is locked. Clear Double Splash first.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Town map' })).toHaveAttribute('href', '/levels')
    expect(screen.queryByTestId('phaser-game')).not.toBeInTheDocument()
    expect(mocks.setPendingLevel).not.toHaveBeenCalled()

    // Further into the same stop, the stop still comes first
    cleanup()
    renderGame(34)
    expect(screen.getByRole('heading', { name: 'This level is locked. Clear Double Splash first.' })).toBeInTheDocument()

    // One step up is the map of its stop, if that is open
    cleanup()
    mocks.isLevelUnlocked.mockImplementation(((id: number) => id === 31) as never)
    renderGame(33)
    expect(screen.getByRole('heading', { name: 'This level is locked. Clear level 2 first.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Level map' })).toHaveAttribute('href', '/levels?stop=3')
    mocks.isLevelUnlocked.mockImplementation(() => true)
  })

  it('makes something of a new best on a bonus run', async () => {
    mocks.getProgress.mockReturnValue({ completed: false, triviaCorrect: false, bestScore: 520, attempts: 1 })
    mocks.scoreState = { ...mocks.scoreState, score: 530, isDead: true, isRunning: false }
    renderGame(16)
    expect(await screen.findByRole('heading', { name: 'New best!' })).toBeInTheDocument()
    expect(screen.getByText(/Your best was 520/)).toBeInTheDocument()
  })

  it('introduces the stop on its first level, and the level on the others', () => {
    renderGame(21)
    expect(screen.getByRole('heading', { name: 'Double Splash' })).toBeInTheDocument()
    expect(screen.getByText('Reach 100 to clear Drip Start')).toBeInTheDocument()
    cleanup()
    renderGame(22)
    expect(screen.getByRole('heading', { name: 'Puddle Jump' })).toBeInTheDocument()
  })

  it('offers to carry on from a checkpoint after a bump', async () => {
    mocks.scoreState = { ...mocks.scoreState, score: 450, isDead: true, isRunning: false }
    renderGame(55)
    fireEvent.click(await screen.findByText('Carry on from 400'))
    expect(mocks.emit).toHaveBeenLastCalledWith(mocks.GameEvents.RESTART, false)
  })

  it('asks a question the player has not answered yet', () => {
    mocks.gameState = { progress: {}, facts: ['51-1'] }
    mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 100, isRunning: false }
    renderGame(51)
    fireEvent.click(screen.getByText('Answer Correct'))
    expect(mocks.completeLevel).toHaveBeenCalledExactlyOnceWith(51, 100, true, 4, '51-2')
  })

  it.each([
    [25, 'The Murk is crystal clear now.'],
    [35, 'Al G. Bloom is back to a healthy size.'],
    [45, 'The Phantom Flusher sleeps through the night now.'],
    [55, 'Big Greasy is out of the sewer and in a can.'],
  ])('says how whoever was waiting in level %i is getting on', (levelId, news) => {
    mocks.gameState = { progress: {}, facts: [] }
    mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 500, isRunning: false }
    renderGame(levelId)
    fireEvent.click(screen.getByText('Answer Correct'))
    expect(mocks.completeLevel).toHaveBeenLastCalledWith(levelId, 500, true, 4, `${levelId}-4`)
    fireEvent.click(screen.getByText('Go on'))
    expect(screen.getByRole('dialog')).toHaveTextContent(news)
  })

  it('says that Drippy has been mended, each time he is', () => {
    const done = { completed: true, triviaCorrect: true, bestScore: 500, attempts: 1 }
    for (const progress of [{}, { 11: done, 12: done, 13: done, 14: done, 15: done }]) {
      mocks.gameState = { progress, facts: [] }
      mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 500, isRunning: false }
      renderGame(15)
      fireEvent.click(screen.getByText('Answer Correct'))
      expect(mocks.completeLevel).toHaveBeenLastCalledWith(15, 500, true, 4, '15-4')
      fireEvent.click(screen.getByText('Go on'))
      expect(screen.getByRole('dialog')).toHaveTextContent("Drippy doesn't leak anymore.")
      cleanup()
    }
  })

  it('makes something of finishing a stop, but only the first time', () => {
    const done = { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }
    const day2 = { 21: done, 22: done, 23: done, 24: done }
    const clear = () => {
      mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 500, isRunning: false }
      renderGame(25)
      fireEvent.click(screen.getByText('Answer Correct'))
      fireEvent.click(screen.getByText('Go on'))
    }
    mocks.gameState = { progress: day2, facts: [] }
    mocks.completeLevel.mockImplementationOnce(() => { mocks.gameState = { progress: { ...day2, 25: done }, facts: [] } })
    clear()
    expect(screen.getByRole('dialog', { name: 'Double Splash complete' })).toHaveTextContent("That's all five levels. The Murk is crystal clear now. Next stop: Current Affairs.")
    expect(screen.getByRole('img', { name: '1 of 5 stops complete' })).toBeInTheDocument()
    expect(screen.getByText('Town map')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Go to Current Affairs'))
    expect(screen.getByTestId('location')).toHaveTextContent('/levels?stop=3')

    cleanup()
    clear()
    expect(screen.getByRole('dialog', { name: 'Level cleared' })).toBeInTheDocument()
  })

  it('shows the ending after the last level left to clear', () => {
    const done = { completed: true, triviaCorrect: true, bestScore: 400, attempts: 1 }
    const allBut = (missing: number) => Object.fromEntries([1, 2, 3, 4, 5].flatMap(day => [1, 2, 3, 4, 5].map(n => day * 10 + n)).filter(id => id !== missing).map(id => [id, done]))
    mocks.gameState = { progress: allBut(32), facts: [] }
    mocks.completeLevel.mockImplementationOnce(() => { mocks.gameState = { progress: allBut(0), facts: [] } })
    mocks.scoreState = { ...mocks.scoreState, objectiveReached: true, score: 200, isRunning: false }
    renderGame(32)
    fireEvent.click(screen.getByText('Answer Correct'))
    fireEvent.click(screen.getByText('Go on'))
    fireEvent.click(screen.getByText('See the ending'))
    expect(screen.getByTestId('location')).toHaveTextContent('/finale')
  })
})
