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
