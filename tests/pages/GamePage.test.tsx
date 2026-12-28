import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { GamePage } from '../../src/pages/GamePage'

const mocks = vi.hoisted(() => ({
  GameEvents: {
    START_LEVEL: 'start-level',
    RESTART: 'restart',
    TRIVIA_ANSWERED: 'trivia-answered',
    LOAD_PROGRESS: 'load-progress',
  },
  emit: vi.fn(),
  setPendingLevel: vi.fn(),
  scoreState: {
    isDead: false,
    objectiveReached: false,
    score: 123,
    jumps: 4,
    target: 400,
    isRunning: true,
  },
  completeLevel: vi.fn(),
  recordLevelAttempt: vi.fn(),
  addDeath: vi.fn(),
  getProgress: vi.fn(),
  saveLevelAttemptSnapshot: vi.fn(),
}))

vi.mock('../../src/components/game/PhaserGame', () => ({
  PhaserGame: () => <div data-testid="phaser-game" />,
}))

vi.mock('../../src/components/game/TriviaModal', () => ({
  TriviaModal: ({ onAnswer }: { onAnswer: (correct: boolean) => void }) => (
    <div>
      <button onClick={() => onAnswer(true)}>Answer Correct</button>
      <button onClick={() => onAnswer(false)}>Answer Incorrect</button>
    </div>
  ),
}))

vi.mock('../../src/game/events', () => ({
  GameEvents: mocks.GameEvents,
  gameEventEmitter: {
    emit: mocks.emit,
    on: vi.fn(),
    off: vi.fn(),
  },
  setPendingLevel: mocks.setPendingLevel,
}))

vi.mock('../../src/hooks/useScores', () => ({
  useScores: () => mocks.scoreState,
}))

vi.mock('../../src/hooks/useGameProgress', () => ({
  saveLevelAttemptSnapshot: mocks.saveLevelAttemptSnapshot,
  useGameProgress: () => ({
    completeLevel: mocks.completeLevel,
    recordLevelAttempt: mocks.recordLevelAttempt,
    addDeath: mocks.addDeath,
    getProgress: mocks.getProgress,
  }),
}))

function LocationView() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}{location.search}</div>
}

function renderGame(levelId = 51) {
  return render(
    <MemoryRouter initialEntries={[`/game/${levelId}`]}>
      <Routes>
        <Route path="/game/:levelId" element={<GamePage />} />
        <Route path="/levels" element={<LocationView />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('GamePage', () => {
  beforeEach(() => {
    vi.useRealTimers()
    mocks.scoreState = {
      isDead: false,
      objectiveReached: false,
      score: 123,
      jumps: 4,
      target: 400,
      isRunning: true,
    }
    mocks.completeLevel.mockClear()
    mocks.recordLevelAttempt.mockClear()
    mocks.addDeath.mockClear()
    mocks.saveLevelAttemptSnapshot.mockClear()
    mocks.emit.mockClear()
    mocks.getProgress.mockReset()
    mocks.setPendingLevel.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('returns to the day the player was playing from the exit button', () => {
    renderGame(51)

    fireEvent.click(screen.getByText('← Level Select'))

    expect(mocks.recordLevelAttempt).toHaveBeenCalledWith(51, 123, 4)
    expect(screen.getByTestId('location')).toHaveTextContent('/levels?day=5')
  })

  it('celebrates after correct trivia, then goes on to the next level or back to the day', async () => {
    vi.useFakeTimers()
    mocks.scoreState = {
      isDead: false,
      objectiveReached: true,
      score: 400,
      jumps: 6,
      target: 400,
      isRunning: false,
    }

    renderGame(51)
    const answer = async () => {
      fireEvent.click(screen.getByText('Answer Correct'))
      await act(async () => { vi.advanceTimersByTime(2000) })
    }
    await answer()

    expect(mocks.completeLevel).toHaveBeenCalledWith(51, 400, true, 6)
    expect(screen.getByRole('dialog', { name: 'Level cleared' })).toHaveTextContent('You reached 400 in 6 jumps.')

    fireEvent.click(screen.getByText('Next level'))
    expect(screen.getByText('Day 5, level 2')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await answer()
    expect(mocks.completeLevel).toHaveBeenLastCalledWith(52, 400, true, 6)
    fireEvent.click(screen.getByText('Level select'))
    expect(screen.getByTestId('location')).toHaveTextContent('/levels?day=5')
  })

  it('shows the best score to beat on a bonus run', () => {
    mocks.getProgress.mockReturnValue({ completed: false, bestScore: 512, triviaCorrect: false, attempts: 3 })
    mocks.scoreState = { ...mocks.scoreState, target: null as never, score: 130 }
    const { rerender, unmount } = renderGame(36)
    expect(screen.getByText('Day 3 bonus run')).toBeInTheDocument()
    expect(screen.getByText('/ best 512')).toBeInTheDocument()
    rerender(<></>)
    unmount()

    mocks.scoreState = { ...mocks.scoreState, score: 513, isDead: true, isRunning: false }
    renderGame(36)
    expect(screen.getByText('new best')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveTextContent('You scored 513, your best yet.')
  })

  it('explains when a level does not exist', () => {
    renderGame(99)
    expect(screen.getByRole('heading', { name: 'There is no level with that number.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See all levels' })).toHaveAttribute('href', '/levels')
  })

  it('clears the delayed trivia callback when unmounted', async () => {
    vi.useFakeTimers()
    mocks.scoreState = {
      isDead: false,
      objectiveReached: true,
      score: 400,
      jumps: 6,
      target: 400,
      isRunning: false,
    }
    const { unmount } = renderGame(51)
    fireEvent.click(screen.getByText('Answer Incorrect'))
    unmount()

    await act(async () => {
      vi.advanceTimersByTime(2000)
    })

    expect(mocks.emit).toHaveBeenCalledWith(mocks.GameEvents.TRIVIA_ANSWERED, false)
    expect(mocks.emit).not.toHaveBeenCalledWith(mocks.GameEvents.RESTART)
  })
})
