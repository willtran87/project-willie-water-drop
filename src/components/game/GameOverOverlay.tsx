import { whoLaughs } from '../../art/obstacles'
import { getCheckpoint, getCheckpoints } from '../../data/levels'
import { gameEventEmitter, GameEvents } from '../../game/events'
import type { LevelConfig } from '../../types'
import { Gauge } from '../ui/Gauge'
import { Sign } from '../ui/Sign'

interface GameOverOverlayProps {
  level: LevelConfig
  score: number
  /** The best score before this run. */
  best: number
  /** The obstacle he ran into. */
  hitBy?: string
  onRestart: () => void
  onExit: () => void
}

export function GameOverOverlay({ level, score, best, hitBy, onRestart, onExit }: GameOverOverlayProps) {
  const target = level.objective
  const checkpoint = getCheckpoint(level, score)
  const handleRestart = () => {
    gameEventEmitter.emit(GameEvents.RESTART)
    onRestart()
  }
  const goal = target ?? best
  const isRecord = !target && best > 0 && score > best

  return (
    <Sign title={isRecord ? 'New best!' : 'Bump!'} perch={isRecord ? 'willie-cool' : whoLaughs(hitBy)} delayMs={550}>
      <p className="mt-2 text-lg">
        You scored <strong>{score}</strong>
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
      <div className="mt-8 flex flex-wrap gap-4">
        <button data-first onClick={handleRestart} className="button button-primary flex-1">{checkpoint ? `Carry on from ${checkpoint}` : 'Try again'}</button>
        <button data-back onClick={onExit} className="button flex-1">Level map</button>
      </div>
    </Sign>
  )
}
