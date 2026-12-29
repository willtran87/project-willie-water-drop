import { useEffect } from 'react'
import { play } from '../../audio/effects'
import { DAY_INFO } from '../../data/days'
import { getNextLevel, LEVEL_NAMES } from '../../data/levels'
import type { GameState, LevelConfig } from '../../types'
import { Prop, Scene } from '../ui/Scene'
import { Sign } from '../ui/Sign'

interface LevelClearedOverlayProps {
  level: LevelConfig
  score: number
  /** Missing when the run carried on from a checkpoint, so they weren't all counted. */
  jumps?: number
  progress: GameState['progress']
  /** Whether this was the very last level still to clear. */
  isLast: boolean
  onNext: (levelId: number) => void
  onEnding: () => void
  onExit: () => void
}

/** What to offer after a level: the button, and a line about it. */
function describeNext(level: LevelConfig, next: LevelConfig): [action: string, about: string] {
  const { title } = DAY_INFO[next.day]
  if (next.isBonus) {
    const which = next.day === level.day ? 'The' : `Day ${next.day}'s`
    return ['Play the bonus run', `${which} bonus run has no target, so go as far as you can.`]
  }
  if (next.day > level.day) return [`Start Day ${next.day}`, `Day ${next.day} is ${title}.`]
  if (next.day < level.day) return [`Go to Day ${next.day}`, `Day ${next.day}, ${title}, still has levels to clear.`]
  return ['Next level', `Next up is ${LEVEL_NAMES[next.levelInDay]}, with a target of ${next.objective}.`]
}

export function LevelClearedOverlay({ level, score, jumps, progress, isLast, onNext, onEnding, onExit }: LevelClearedOverlayProps) {
  const { day, levelInDay } = level
  const next = getNextLevel(level, progress)
  useEffect(() => play('cleared'), [])
  const [action, about] = isLast
    ? ['See the ending', 'That was the last level. Every day is complete.']
    : next ? describeNext(level, next) : []

  const picture = (
    <div className="relative m-3 mb-0 h-52 overflow-hidden rounded-xl [--u:0.035rem] sm:h-56 sm:[--u:0.0375rem] [@media(height<520px)]:h-28">
      <Scene day={day} density={1} sunLeft="74%" landmark="40%">
        {level.playerType === 'jet-willie'
          ? <Prop name="jet-willie-cool" left="8%" scale={0.72} shadow />
          : <Prop name="willie-cool" left="14%" scale={1.35} shadow />}
      </Scene>
    </div>
  )

  return (
    <Sign title={levelInDay === 5 ? `${DAY_INFO[day].title} complete` : 'Level cleared'} picture={picture}>
      <p className="mt-2 text-lg leading-snug">
        You reached {score}{jumps !== undefined && ` in ${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`}. {about}
      </p>
      <div className="mt-7 flex flex-wrap gap-4 [@media(height<520px)]:mt-4">
        {(isLast || next) && (
          <button data-first onClick={() => isLast ? onEnding() : onNext(next!.id)} className="button button-primary flex-1">{action}</button>
        )}
        <button data-back onClick={onExit} className="button flex-1">Level map</button>
      </div>
    </Sign>
  )
}
