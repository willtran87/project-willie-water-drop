import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LevelIntro } from '../../src/components/game/LevelIntro'
import { getLevelById } from '../../src/data/levels'

vi.mock('../../src/game/events', () => ({ GameEvents: {}, gameEventEmitter: { on: vi.fn(), off: vi.fn() } }))
vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))
// The characters on the card are never finished, as there is no canvas to draw them on
vi.mock('../../src/art/studio', async original => ({
  ...await original<object>(),
  orderSheet: () => ({ ready: new Promise(() => {}), cancel: () => {} }),
}))

const intro = (started: boolean) => <LevelIntro level={getLevelById(12)!} best={0} started={started} />
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('LevelIntro', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it.each([[25, 'The Murk'], [35, 'Al G. Bloom'], [45, 'The Phantom Flusher'], [55, 'Big Greasy']])('says who is waiting in level %i', (levelId, name) => {
    render(<LevelIntro level={getLevelById(levelId)!} best={0} started={false} />)
    expect(screen.getByText(`${name} is waiting at 400`)).toBeInTheDocument()
  })

  it('says who is waiting at the end, unless only his question is left', () => {
    const boss = (isLeft: boolean) => <LevelIntro level={getLevelById(15)!} best={0} onlyQuestionLeft={isLeft} started={false} />
    const { rerender } = render(boss(false))
    expect(screen.getByText('Drippy is waiting at 400')).toBeInTheDocument()
    rerender(boss(true))
    expect(screen.getByText('One question to go')).toBeInTheDocument()
  })

  it('opens the level once, and stays away when Willie sets off again after a bump', async () => {
    const { rerender } = render(intro(false))
    await wait(3000)
    expect(screen.getByRole('heading', { name: 'Puddle Jump' })).toBeInTheDocument()

    rerender(intro(true))
    await wait(3000)
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()

    rerender(intro(false))
    rerender(intro(true))
    for (let i = 0; i < 20; i++) {
      await wait(100)
      expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    }
  })
})
