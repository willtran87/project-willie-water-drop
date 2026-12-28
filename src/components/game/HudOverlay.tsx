import type { LevelConfig } from '../../types'
import { hasDarkSky } from '../ui/Scene'

interface HudOverlayProps {
  level: LevelConfig
  score: number
  jumps: number
  /** The best score before this run, which is what bonus runs try to beat. */
  best: number
  onExit: () => void
}

/** Sits above the picture, or on its sky when the picture fills the screen. */
export function HudOverlay({ level: { day, levelInDay, objective, isBonus }, score, jumps, best, onExit }: HudOverlayProps) {
  const goal = objective ?? best
  const isRecord = isBonus && best > 0 && score > best

  return (
    <div className={`relative z-10 pb-3 immersive:pointer-events-none immersive:absolute immersive:inset-x-0 immersive:top-0 immersive:px-4 immersive:pt-2.5 ${hasDarkSky(day) ? 'immersive:text-white' : ''}`}>
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col items-start landscape:flex-row landscape:items-baseline landscape:gap-5">
          <button onClick={onExit} className="pointer-events-auto cursor-pointer py-1 font-medium opacity-80 transition-opacity hover:opacity-100">
            &larr; Level Select
          </button>
          <span className="text-lg font-semibold">Day {day}{isBonus ? ' bonus run' : `, level ${levelInDay}`}</span>
        </div>
        <div className="flex items-baseline gap-5 tabular-nums">
          <span className="opacity-80">{jumps} {jumps === 1 ? 'jump' : 'jumps'}</span>
          <span>
            <strong className="text-2xl font-semibold sm:text-3xl">{score}</strong>
            <span className="opacity-80">{objective ? ` / ${objective}` : isRecord ? ' new best' : best > 0 && ` / best ${best}`}</span>
          </span>
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-pipe immersive:bg-white/40">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-100 ${isRecord ? 'bg-brass' : 'bg-water'}`}
          style={{ transform: `scaleX(${goal ? Math.min(score / goal, 1) : 0})` }}
        />
      </div>
    </div>
  )
}
