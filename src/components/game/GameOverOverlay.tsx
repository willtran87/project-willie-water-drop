import { gameEventEmitter, GameEvents } from '../../game/events'
import { Sprite } from '../ui/Sprite'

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

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto bg-ink/45 p-4">
      <div role="dialog" aria-labelledby="game-over-title" className="dialog flex w-full max-w-md items-center gap-6 rounded-2xl bg-white p-6 sm:p-8">
        <Sprite name="willie-hurt" scale={1.1} className="hidden shrink-0 sm:block" />
        <div>
          <h2 id="game-over-title" className="text-3xl font-semibold">Game over</h2>
          <p className="mt-1 text-ink/80">
            You scored <strong className="font-semibold text-ink">{score}</strong>
            {target ? ` of the ${target} you need.` : score > best ? ', your best yet.' : `. Your best is ${best}.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={handleRestart} className="button button-primary">Try again</button>
            <button onClick={onExit} className="button button-secondary">Level select</button>
          </div>
        </div>
      </div>
    </div>
  )
}
