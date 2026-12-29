import { useEffect } from 'react'
import { play } from '../../audio/effects'
import { DAY_INFO } from '../../data/days'
import { BOSS_INFO } from '../../data/bosses'
import { NO_BUMPS, RIVALS, scoreline } from '../../data/hydrants'
import { getNextLevel, isComplete, LEVEL_NAMES } from '../../data/levels'
import type { GameState, LevelConfig } from '../../types'
import { HydrantSpray } from '../ui/HydrantSpray'
import { useMapAhead } from '../ui/MapSheet'
import { Prop, Scene, units } from '../ui/Scene'
import { Sign } from '../ui/Sign'
import { StopsSoFar } from '../ui/StopTiles'

interface LevelClearedOverlayProps {
  level: LevelConfig
  score: number
  /** Missing when the run carried on from a checkpoint, so they weren't all counted. */
  jumps?: number
  progress: GameState['progress']
  /** The obstacle that had the last laugh here, until now. */
  beaten?: string
  bumps: GameState['bumps']
  /** Whether this was the last level of its stop still to clear. */
  isStopDone: boolean
  /** Whether this was the very last level still to clear. */
  isLast: boolean
  onNext: (next: LevelConfig) => void
  onEnding: () => void
  onExit: () => void
}

// When the check goes on the finished stop, as in index.css
const CHECK_MS = 900

const fromMiddle = (distance: number) => `calc(50% + ${units(distance)})`

/** Keeps Jet-Willie on one line. */
const unbroken = (title: string) => title.replace('-', '-\u2060')

/** What to offer after a level: the button, and a line about it. */
function describeNext(level: LevelConfig, next: LevelConfig): [action: string, about: string] {
  const { title } = DAY_INFO[next.day]
  if (next.isBonus) {
    const where = next.day === level.day ? '' : ` at ${unbroken(title)}`
    return ['Play the bonus run', `The bonus run${where} has no target, so go as far as you can.`]
  }
  if (next.day > level.day) return [`Go to ${title}`, `Next stop: ${unbroken(title)}.`]
  if (next.day < level.day) return [`Go to ${title}`, `${unbroken(title)} still has levels to clear.`]
  return ['Next level', `Next up is ${LEVEL_NAMES[next.levelInDay]}, with a target of ${next.objective}.`]
}

export function LevelClearedOverlay({ level, score, jumps, progress, beaten, bumps, isStopDone, isLast, onNext, onEnding, onExit }: LevelClearedOverlayProps) {
  const { day } = level
  const next = getNextLevel(level, progress)
  // Whichever map is a button away
  useMapAhead(next?.day ?? day)
  useEffect(() => {
    play('cleared')
    if (!isStopDone) return
    const timer = setTimeout(() => play('checkpoint'), CHECK_MS)
    return () => clearTimeout(timer)
  }, [isStopDone])
  const [action, about] = isLast
    ? ['See the ending', 'Every stop is complete.']
    : next ? describeNext(level, next) : []

  const loser = beaten ? RIVALS[beaten] : undefined
  const inTruck = level.playerType === 'jet-willie'
  const mended = level.boss && <Prop name={`portrait-${level.boss}-fixed`} left={fromMiddle(isStopDone ? 48 : 70)} scale={0.62} shadow />
  const picture = isStopDone ? (
    // The hydrants he has been jumping over are opened for him
    <div className="stop-picture framed">
      <Scene day={day} density={1} sunLeft="20%" landmark="30%" cheering>
        <Prop name="hydrant-open" left={fromMiddle(-255)} scale={1.15} shadow />
        <Prop name="hydrant-open" left={fromMiddle(201)} scale={1.15} shadow />
        {inTruck
          ? <Prop name="jet-willie-cool" left={fromMiddle(-184)} scale={0.7} shadow />
          : <Prop name="willie-cool" left={fromMiddle(-120)} scale={1.35} shadow />}
        {mended}
        <HydrantSpray />
      </Scene>
    </div>
  ) : (
    <div className="stop-picture level-picture framed">
      <Scene day={day} weather={level.weather} density={1} sunLeft="74%" landmark="40%" cheering>
        {inTruck
          ? <Prop name="jet-willie-cool" left="8%" scale={0.72} shadow />
          : <Prop name="willie-cool" left="14%" scale={1.35} shadow />}
        {/* On either side of a boss, wherever there is room */}
        {beaten && <Prop name={`sulking-${beaten}`} left={level.boss ? inTruck ? '86%' : '37%' : inTruck ? '66%' : '56%'} scale={inTruck ? 0.8 : 1.15} shadow />}
        {mended}
      </Scene>
    </div>
  )

  return (
    <Sign title={isStopDone ? `${DAY_INFO[day].title} complete` : 'Level cleared'} picture={picture}>
      {isStopDone && <StopsSoFar latest={day} isDone={day => isComplete(progress, day)} />}
      <p className={`text-lg leading-snug ${isStopDone ? 'mt-4 [@media(height<520px)]:mt-2' : 'mt-2'}`}>
        {isStopDone
          ? "That's all five levels."
          : <>You reached {score}{jumps !== undefined && ` in ${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`}.</>}
        {level.boss && ` ${BOSS_INFO[level.boss].name} ${BOSS_INFO[level.boss].since}.`} {about}
      </p>
      {/* The card for a stop is full already, as is one with a boss on a low screen, and the buttons matter more */}
      {loser && <p className={`tally ${isStopDone ? '[@media(height<840px)]:hidden' : level.boss ? '[@media(height<520px)]:hidden' : ''}`}>{loser.name} {loser.isSeveral ? 'are' : 'is'} sulking. {scoreline(loser, bumps[beaten!] ?? NO_BUMPS)}.</p>}
      <div className="mt-7 flex flex-wrap gap-4 [@media(height<520px)]:mt-4">
        {(isLast || next) && (
          <button data-first onClick={() => isLast ? onEnding() : onNext(next!)} className="button button-primary flex-1">{action}</button>
        )}
        <button data-back onClick={onExit} className="button flex-1">{isStopDone ? 'Town map' : 'Level map'}</button>
      </div>
    </Sign>
  )
}
