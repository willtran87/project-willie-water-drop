import { whoLaughs } from '../../art/obstacles'
import { NO_BUMPS, RIVALS, scoreline } from '../../data/hydrants'
import { getCheckpoint, getCheckpoints } from '../../data/levels'
import type { GameState, LevelConfig } from '../../types'
import { Gauge } from '../ui/Gauge'
import { Sign } from '../ui/Sign'

interface GameOverOverlayProps {
  level: LevelConfig
  score: number
  /** The best score before this run. */
  best: number
  /** The obstacle he ran into. */
  hitBy?: string
  bumps: GameState['bumps']
  onRestart: () => void
  onExit: () => void
}

export function GameOverOverlay({ level, score, best, hitBy, bumps, onRestart, onExit }: GameOverOverlayProps) {
  const target = level.objective
  const checkpoint = getCheckpoint(level, score)
  const goal = target ?? best
  const isRecord = !target && best > 0 && score > best
  const rival = hitBy ? RIVALS[hitBy] : undefined

  return (
    <Sign title={isRecord ? 'New best!' : 'Bump!'} perch={isRecord ? 'willie-cool' : whoLaughs(hitBy)} delayMs={550}>
      <p className="mt-2 text-lg">
        {rival && `${rival.name} got you. `}You scored <strong>{score}</strong>
        {target ? ` of the ${target} you need.` : best === 0 ? '.' : isRecord ? `. Your best was ${best}.` : `. Your best is ${best}.`}
      </p>
      {goal > 0 && (
        <div className="mt-5">
          <Gauge
            level={score / goal}
            mark={target ? best / target : 0}
            valves={getCheckpoints(level).map(valve => valve / goal)}
            golden={isRecord}
          />
        </div>
      )}
      {rival && <p className="tally">{scoreline(rival, bumps[hitBy!] ?? NO_BUMPS)}</p>}
      <div className="mt-8 flex flex-wrap gap-4">
        <button data-first onClick={onRestart} className="button button-primary flex-1">{checkpoint ? `Carry on from ${checkpoint}` : 'Try again'}</button>
        <button data-back onClick={onExit} className="button flex-1">Level map</button>
      </div>
    </Sign>
  )
}
