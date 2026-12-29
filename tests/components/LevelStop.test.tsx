import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LevelStop } from '../../src/components/ui/LevelStop'
import { BOSS_INFO } from '../../src/data/bosses'
import { levels } from '../../src/data/levels'
import type { LevelProgress } from '../../src/types'

describe('LevelStop', () => {
  it('shows a best score for an incomplete attempt', () => {
    const progress: LevelProgress = {
      completed: false,
      bestScore: 0,
      triviaCorrect: false,
      attempts: 1,
    }

    render(
      <MemoryRouter>
        <LevelStop level={levels[0]} progress={progress} unlocked />
      </MemoryRouter>,
    )

    expect(screen.getByText('Best: 0')).toBeInTheDocument()
  })

  it('shows a best score from older saved progress without attempts', () => {
    const progress = {
      completed: false,
      bestScore: 75,
      triviaCorrect: false,
    } as LevelProgress

    render(
      <MemoryRouter>
        <LevelStop level={levels[0]} progress={progress} unlocked />
      </MemoryRouter>,
    )

    expect(screen.getByText('Best: 75')).toBeInTheDocument()
  })

  it('stops at the target for a score saved when targets were higher', () => {
    const progress: LevelProgress = { completed: true, bestScore: 700, triviaCorrect: true, attempts: 1 }
    render(<MemoryRouter><LevelStop level={levels[1]} progress={progress} unlocked /></MemoryRouter>)
    expect(screen.getByRole('link')).toHaveTextContent('Best: 200')
  })

  it('says what is missing when the target was reached but the question was not answered', () => {
    const progress: LevelProgress = { completed: false, bestScore: 200, triviaCorrect: false, attempts: 1 }
    render(<MemoryRouter><LevelStop level={levels[1]} progress={progress} unlocked /></MemoryRouter>)
    expect(screen.getByRole('link')).toHaveTextContent('Question to answer')
  })

  it('says who is waiting at the end of a stop, until he has been dealt with', () => {
    const bosses = levels.filter(level => level.boss)
    const tasks = bosses.map(level => {
      const { unmount } = render(<MemoryRouter><LevelStop level={level} unlocked place={{}} /></MemoryRouter>)
      const text = screen.getByRole('link').textContent
      unmount()
      return text
    })
    expect(tasks).toEqual(bosses.map(({ boss }) => expect.stringContaining(BOSS_INFO[boss!].task)))
    const [boss] = bosses
    const stop = (unlocked: boolean, progress?: LevelProgress) => render(<MemoryRouter><LevelStop level={boss} progress={progress} unlocked={unlocked} place={{}} /></MemoryRouter>)
    const { unmount } = stop(true)
    expect(screen.getByRole('link')).toHaveTextContent('Fix Drippy')
    unmount()
    stop(true, { completed: true, bestScore: 500, triviaCorrect: true, attempts: 1 })
    expect(screen.getByRole('link')).toHaveTextContent('Best: 500')
    stop(false)
    expect(document.querySelectorAll('.stop-boss')).toHaveLength(1)
  })
})
