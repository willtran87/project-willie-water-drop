import { Link } from 'react-router'
import type { LevelConfig, LevelProgress } from '../../types'
import { Sprite } from './Sprite'

interface LevelCardProps {
  level: LevelConfig
  progress?: LevelProgress
  unlocked: boolean
}

const LEVEL_NAMES: Record<number, string> = {
  1: 'Drip Start', 2: 'Puddle Jump', 3: 'Stream Run',
  4: 'Rapids', 5: 'Waterfall', 6: 'Free Flow',
}

/** One valve on the day's water main. Clearing a level lets the water through to the next. */
export function LevelCard({ level, progress, unlocked }: LevelCardProps) {
  const { levelInDay, isBonus, objective } = level
  const name = LEVEL_NAMES[levelInDay] ?? `Level ${levelInDay}`
  const completed = Boolean(progress?.completed && progress?.triviaCorrect)
  const bestScore = progress?.bestScore ?? 0
  const hasBestScore = (progress?.attempts ?? 0) > 0 || bestScore > 0 || completed

  const valve = !unlocked
    ? 'border-pipe bg-mist text-ink/60'
    : isBonus
      ? 'border-brass bg-white'
      : completed
        ? 'border-water bg-water text-white'
        : 'border-water bg-white text-ink'

  const content = (
    <>
      <span className={`relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 text-2xl font-semibold transition-transform group-hover:scale-105 ${valve}`}>
        {isBonus ? <Sprite name="logo" scale={0.75} /> : levelInDay}
      </span>
      <span className="md:mt-3">
        <span className="block font-display text-lg font-semibold leading-tight">{name}</span>
        <span className="mt-1 block text-sm text-ink/75">
          {!unlocked ? `Clear level ${levelInDay - 1} first` : objective ? `Score ${objective}` : 'Bonus run, no target'}
        </span>
        {unlocked && hasBestScore && (
          <span className={`mt-1 block text-sm font-semibold ${completed ? 'text-leaf' : 'text-water'}`}>Best: {bestScore}</span>
        )}
      </span>
    </>
  )
  const layout = 'group flex items-center gap-4 rounded-xl md:flex-col md:gap-0 md:text-center'

  return (
    <li className="relative pb-6 last:pb-0 md:pb-0">
      {!isBonus && (
        <span
          aria-hidden="true"
          className={`absolute left-[27px] top-8 h-full w-2.5 md:left-1/2 md:top-[27px] md:h-2.5 md:w-full ${completed ? 'bg-water' : 'bg-pipe'}`}
        />
      )}
      {unlocked
        ? <Link to={`/game/${level.id}`} className={layout}>{content}</Link>
        : <div className={layout}>{content}</div>}
    </li>
  )
}
