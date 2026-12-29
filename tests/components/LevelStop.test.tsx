import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LevelStop } from '../../src/components/ui/LevelStop'
import { BOSS_INFO } from '../../src/data/bosses'
import { levels } from '../../src/data/levels'
import type { LevelProgress } from '../../src/types'

// jsdom can't draw them
vi.mock('../../src/components/ui/Sprite', () => ({ Sprite: ({ name }: { name: string }) => <i data-sprite={name} /> }))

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

  it('shows a boss as he is now once he has been helped, even before his question is answered', () => {
    const picture = (bestScore: number, triviaCorrect = false) => {
      const progress: LevelProgress = { completed: triviaCorrect, bestScore, triviaCorrect, attempts: 1 }
      const { container, unmount } = render(<MemoryRouter><LevelStop level={levels.find(level => level.boss)!} progress={progress} unlocked place={{}} /></MemoryRouter>)
      const html = container.querySelector('.stop-boss')!.innerHTML
      unmount()
      return html
    }
    expect(picture(500)).toBe(picture(500, true))
    expect(picture(467)).not.toBe(picture(500))
  })
})
