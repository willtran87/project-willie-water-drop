import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HudOverlay } from '../../src/components/game/HudOverlay'
import { STATE_INFO } from '../../src/data/states'
import { getLevelById } from '../../src/data/levels'

vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))

const hud = (levelId: number, score: number, duckAt?: number) => <HudOverlay level={getLevelById(levelId)!} score={score} best={0} duckAt={duckAt} />

describe('HudOverlay', () => {
  it('says when a rubber duck has been caught, for a while', () => {
    const { rerender } = render(hud(12, 50))
    expect(screen.queryByText('Rubber duck caught')).not.toBeInTheDocument()
    rerender(hud(12, 50, 50))
    expect(screen.getByText('Rubber duck caught')).toBeInTheDocument()
    rerender(hud(12, 90, 50))
    expect(screen.queryByText('Rubber duck caught')).not.toBeInTheDocument()
    rerender(hud(12, 101, 50))
    expect(screen.getByText('Checkpoint')).toBeInTheDocument()
  })

  it('goes by whichever happened last when a duck and a checkpoint come together', () => {
    const { rerender } = render(hud(12, 98, 95))
    expect(screen.getByText('Rubber duck caught')).toBeInTheDocument()
    rerender(hud(12, 101, 95))
    expect(screen.getByText('Checkpoint')).toBeInTheDocument()
    rerender(hud(12, 119, 95))
    expect(screen.queryByText('Rubber duck caught')).not.toBeInTheDocument()
    rerender(hud(12, 108, 105))
    expect(screen.getByText('Rubber duck caught')).toBeInTheDocument()
  })

  it('says what to do about a leaky tap, and when it has been done', () => {
    const at = (score: number, tapAheadAt?: number, tapAt?: number) =>
      <HudOverlay level={getLevelById(12)!} score={score} best={0} tapAheadAt={tapAheadAt} tapAt={tapAt} />
    const { rerender } = render(at(40, 40))
    expect(screen.getByText('Land on the tap')).toBeInTheDocument()
    rerender(at(66, 40, 66))
    expect(screen.queryByText('Land on the tap')).not.toBeInTheDocument()
    expect(screen.getByText('Leaky tap shut off')).toBeInTheDocument()
    rerender(at(95, 40, 66))
    expect(document.querySelector('.checkpoint')).not.toBeInTheDocument()
  })

  it.each([[16, STATE_INFO.ice.tip], [26, STATE_INFO.steam.tip]])('explains what is different on bonus run %i', (levelId, tip) => {
    render(hud(levelId, 0))
    expect(screen.getByText(tip)).toBeInTheDocument()
  })

  it('has nothing to explain on the other bonus runs', () => {
    render(hud(36, 0))
    expect(document.querySelector('.hint')).not.toBeInTheDocument()
  })
})
