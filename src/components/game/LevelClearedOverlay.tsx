import { DAY_INFO } from '../../data/days'
import { getNextLevel, LEVEL_NAMES } from '../../data/levels'
import type { LevelConfig } from '../../types'
import { Prop, Scene } from '../ui/Scene'
import { Sign } from '../ui/Sign'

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

  const picture = (
    <div className="relative m-3 mb-0 h-52 overflow-hidden rounded-xl [--u:0.035rem] sm:h-56 sm:[--u:0.0375rem] [@media(height<520px)]:h-28">
      <Scene day={day} density={1} sunLeft="74%" landmark="40%">
        {isTruckDay
          ? <Prop name="jet-willie-cool" left="8%" scale={0.72} shadow />
          : <Prop name="willie-cool" left="14%" scale={1.35} shadow />}
      </Scene>
    </div>
  )

  return (
    <Sign title={levelInDay === 5 ? `${DAY_INFO[day].title} complete` : 'Level cleared'} picture={picture}>
      <p className="mt-2 text-lg leading-snug">
        You reached {score} in {jumps} {jumps === 1 ? 'jump' : 'jumps'}. {upNext}
      </p>
      <div className="mt-7 flex flex-wrap gap-4 [@media(height<520px)]:mt-4">
        {next && <button data-first onClick={() => onNext(next.id)} className="button button-primary flex-1">{action}</button>}
        <button data-back onClick={onExit} className="button flex-1">Level map</button>
      </div>
    </Sign>
  )
}
