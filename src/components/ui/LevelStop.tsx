import type { CSSProperties, ReactNode } from 'react'
import { BOSS_INFO } from '../../data/bosses'
import { howToUnlock, isBossHelped, isCleared, isOnlyQuestionLeft, LEVEL_NAMES } from '../../data/levels'
import type { LevelConfig, LevelProgress } from '../../types'
import { LockIcon } from './icons'
import { Sprite } from './Sprite'
import { GoLink } from './Water'

/** What has been caught, swimming beside a valve. */
export function DuckMark({ children }: { children?: string }) {
  return <span className="stop-duck"><Sprite name="rubber-duck" scale={0.62} />{children && <span className="sr-only">{children}</span>}</span>
}

/** A level's own valve: its number, or a drop for the bonus run. */
export function Valve({ level: { isBonus, levelInDay }, look = '', locked = false }: { level: LevelConfig; look?: string; locked?: boolean }) {
  return <span className={`valve ${look}`}>{locked ? <LockIcon /> : isBonus ? <Sprite name="logo" scale={0.8} /> : levelInDay}</span>
}

interface LevelStopProps {
  level: LevelConfig
  progress?: LevelProgress
  unlocked: boolean
  /** Whether water has reached this stop from the one before. */
  supplied?: boolean
  /** Whether this is the next one to clear. */
  current?: boolean
  onSelect?: () => void
  /** Whether its runaway rubber duck has been caught. */
  hasDuck?: boolean
  /** Said under the name of an open level, instead of its best score. */
  note?: string
  /** Where it is on a map, instead of in a row along the pipe. */
  place?: CSSProperties
  /** Goes below the valve. */
  children?: ReactNode
}

/** One valve on the day's water main. Clearing a level lets the water through to the next. */
export function LevelStop({ level, progress, unlocked, supplied = false, current = false, hasDuck = false, onSelect, note, place, children }: LevelStopProps) {
  const { levelInDay, objective, boss, playerType } = level
  const cleared = isCleared(progress)
  // Targets used to be higher, so a score saved back then can be past what the level now asks for
  const bestScore = Math.min(progress?.bestScore ?? 0, objective ?? Infinity)
  const hasBestScore = (progress?.attempts ?? 0) > 0 || bestScore > 0 || cleared

  const look = !unlocked ? 'valve-shut' : cleared ? 'valve-open' : current ? 'valve-next' : ''
  const standing = !unlocked
    ? howToUnlock(level)
    : note ?? (isOnlyQuestionLeft(level, progress) ? 'Question to answer' : hasBestScore
      ? <><span>Best: {bestScore}</span>{!cleared && objective && <span> of {objective}</span>}</>
      : boss ? BOSS_INFO[boss].task : objective ? `Reach ${objective}` : 'Bonus run')
  const valve = <Valve level={level} look={look} locked={!unlocked} />
  const content = place ? (
    <>
      {valve}
      <span className="map-tag">
        <span className="map-name">{LEVEL_NAMES[levelInDay]}</span>
        {/* The lock says as much to anyone who can see it */}
        <span className={unlocked ? 'map-note' : 'sr-only'}>{standing}</span>
      </span>
      {/* The truck needs all the room beside the name */}
      {boss && unlocked && <span className={`stop-boss ${playerType === 'jet-willie' ? 'stop-boss-ahead' : ''}`}><Sprite name={isBossHelped(level, progress) ? `portrait-${boss}-fixed` : `portrait-${boss}`} scale={0.24} /></span>}
      {hasDuck && <DuckMark>Rubber duck caught</DuckMark>}
    </>
  ) : (
    <>
      {valve}
      <span className="mt-3 block font-display text-[1.35rem] leading-none sm:text-[min(1.6rem,2.7vw)]">{LEVEL_NAMES[levelInDay]}</span>
      <span className="mt-1 block text-sm leading-tight opacity-90 sm:text-base">{standing}</span>
    </>
  )

  return (
    <li className={place ? 'stop map-stop' : 'stop'} style={place}>
      {!place && <span aria-hidden="true" className={`main-in ${supplied ? 'main-full' : ''}`} />}
      {!place && <span aria-hidden="true" className={`main-out ${cleared ? 'main-full' : ''}`} />}
      {unlocked
        ? <GoLink to={`/game/${level.id}`} data-current={current || undefined} onFocus={onSelect} onMouseEnter={onSelect} className="stop-label">{content}</GoLink>
        : <div className="stop-label">{content}</div>}
      {children}
    </li>
  )
}
