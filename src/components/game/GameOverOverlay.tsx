import { gameEventEmitter, GameEvents } from '../../game/events'
import { Gauge } from '../ui/Gauge'
import { Sign } from '../ui/Sign'

interface GameOverOverlayProps {
  score: number
  target: number | null
  /** The best score before this run. */
  best: number
  onRestart: () => void
  onExit: () => void
}

export function GameOverOverlay({ score, target, best, onRestart, onExit }: GameOverOverlayProps) {
  const handleRestart = () => {
    gameEventEmitter.emit(GameEvents.RESTART)
    onRestart()
  }
  const goal = target ?? best

  return (
    <Sign title="Game over" delayMs={550}>
      <p className="mt-2 text-lg">
        You scored <strong>{score}</strong>
        {target ? ` of the ${target} you need.` : score > best ? ', your best yet.' : `. Your best is ${best}.`}
      </p>
      {goal > 0 && (
        <div className="mt-5"><Gauge level={score / goal} mark={target ? best / target : 0} golden={!target && score > best} /></div>
      )}
      <div className="mt-8 flex flex-wrap gap-4">
        <button data-first onClick={handleRestart} className="button button-primary flex-1">Try again</button>
        <button data-back onClick={onExit} className="button flex-1">Level map</button>
      </div>
    </Sign>
  )
}
