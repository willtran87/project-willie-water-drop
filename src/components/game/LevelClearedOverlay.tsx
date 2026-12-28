import { DAY_INFO } from '../../data/days'
import { getNextLevel, LEVEL_NAMES } from '../../data/levels'
import type { LevelConfig } from '../../types'
import { Prop, Scene } from '../ui/Scene'

interface LevelClearedOverlayProps {
  level: LevelConfig
  score: number
  jumps: number
  onNext: (levelId: number) => void
  onExit: () => void
}

export function LevelClearedOverlay({ level, score, jumps, onNext, onExit }: LevelClearedOverlayProps) {
  const { day, levelInDay } = level
  const next = getNextLevel(level)
  const isTruckDay = level.playerType === 'jet-willie'

  let action = 'Next level'
  let upNext = next && `Next up is ${LEVEL_NAMES[next.levelInDay]}, with a target of ${next.objective}.`
  if (next && next.day !== day) {
    action = `Start Day ${next.day}`
    upNext = `Day ${next.day} is ${DAY_INFO[next.day].title}.`
  } else if (next?.isBonus) {
    action = 'Play the bonus run'
    upNext = 'The bonus run has no target, so go as far as you can.'
  }

  return (
    <div className="fixed inset-0 z-20 flex overflow-y-auto bg-ink/45 p-4">
      <div role="dialog" aria-labelledby="cleared-title" className="dialog m-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white">
        <div className="relative h-52 [--u:0.56px] sm:h-60 sm:[--u:0.65px] [@media(height<520px)]:h-36">
          <Scene day={day} density={1} sunLeft="74%" landmark="40%">
            {isTruckDay
              ? <Prop name="jet-willie-cool" left="8%" scale={0.72} shadow />
              : <Prop name="willie-cool" left="14%" scale={1.35} shadow />}
          </Scene>
        </div>
        <div className="p-6 sm:p-8 [@media(height<520px)]:p-5">
          <h2 id="cleared-title" className="text-3xl font-semibold">{levelInDay === 5 ? `${DAY_INFO[day].title} complete` : 'Level cleared'}</h2>
          <p className="mt-1 text-ink/80">
            You reached {score} in {jumps} {jumps === 1 ? 'jump' : 'jumps'}. {upNext}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {next && <button autoFocus onClick={() => onNext(next.id)} className="button button-primary">{action}</button>}
            <button onClick={onExit} className="button button-secondary">Level select</button>
          </div>
        </div>
      </div>
    </div>
  )
}
