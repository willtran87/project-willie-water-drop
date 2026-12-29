import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HudOverlay } from '../../src/components/game/HudOverlay'
import { STATE_INFO } from '../../src/data/states'
import { BOSS_INFO } from '../../src/data/bosses'
import { getLevelById, levels } from '../../src/data/levels'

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

  it('counts turns of the handle once Drippy is there', () => {
    const { rerender } = render(hud(15, 399))
    expect(screen.getByText('Waterfall')).toBeInTheDocument()
    expect(screen.getByText('500')).toBeInTheDocument()
    rerender(<HudOverlay level={getLevelById(15)!} score={433} best={0} boss={{ turns: 1, of: 3 }} />)
    expect(screen.queryByText('Waterfall')).not.toBeInTheDocument()
    expect(screen.getByText('Drippy')).toBeInTheDocument()
    expect(screen.getByText('1 of 3')).toBeInTheDocument()
    expect(screen.queryByText('Checkpoint')).not.toBeInTheDocument()
  })

  it.each(levels.filter(({ boss }) => boss))('gives the whole name of who is there in level $id, and marks what narrow screens leave out', level => {
    const { container } = render(<HudOverlay level={level} score={400} best={0} boss={{ turns: 0, of: 3 }} />)
    const { name, middle = '' } = BOSS_INFO[level.boss!]
    expect(container).toHaveTextContent(name)
    expect(container.querySelector('.hud-middle')?.textContent ?? '').toBe(middle)
    // Together with the count, more than this doesn't fit beside the score on a phone held upright
    expect(name.replace(middle, '').length).toBeLessThanOrEqual(11)
  })

  it('says what the food coloring is for, only while it goes in', () => {
    const at = (levelId: number, isExplaining?: boolean) => <HudOverlay level={getLevelById(levelId)!} score={400} best={0} boss={{ turns: 0, of: 3, isExplaining }} />
    const { rerender } = render(at(45))
    const hint = screen.getByText('Food coloring shows if a toilet leaks').parentElement!
    expect(hint).toHaveClass('opacity-0')
    rerender(at(45, true))
    expect(hint).not.toHaveClass('opacity-0')
    rerender(at(45, false))
    expect(hint).toHaveClass('opacity-0')
    expect(screen.queryByText(/Turn your phone/)).not.toBeInTheDocument()
    // The others can be understood by looking
    rerender(at(35, true))
    expect(document.querySelector('.hint')).not.toBeInTheDocument()
  })

  it('clears whatever it was saying once a boss is due, as the score waits for him', () => {
    const at = (score: number, boss?: { turns: number; of: number }) => <HudOverlay level={getLevelById(25)!} score={score} best={0} tapAheadAt={398} tapAt={399} duckAt={399} boss={boss} />
    const { rerender } = render(at(399))
    expect(document.querySelector('.checkpoint')).toBeInTheDocument()
    // He may still have to be drawn
    rerender(at(400))
    expect(document.querySelector('.checkpoint')).not.toBeInTheDocument()
    rerender(at(400, { turns: 0, of: 3 }))
    expect(document.querySelector('.checkpoint')).not.toBeInTheDocument()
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
