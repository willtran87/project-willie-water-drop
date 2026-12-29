import { useEffect } from 'react'
import { play } from '../../audio/effects'
import { DAY_INFO } from '../../data/days'
import { STATE_INFO } from '../../data/states'
import { BOSS_INFO } from '../../data/bosses'
import { getBossScore, getCheckpoint, getCheckpoints, LEVEL_NAMES } from '../../data/levels'
import { howToJump } from '../../hooks/useMenuKeys'
import type { BossState } from '../../hooks/useScores'
import type { Boss, LevelConfig } from '../../types'
import { Gauge } from '../ui/Gauge'
import { PauseIcon } from '../ui/icons'
import { hasDarkSky } from '../../art/weather'

// How far into a level a new move stays on screen
const HINT_UNTIL = 70
// How far past a checkpoint its name stays up
const CHECKPOINT_SHOWN_FOR = 18
const DUCK_SHOWN_FOR = 24
// Long enough for the tap to get to Willie
const TAP_SHOWN_FOR = 30

interface HudOverlayProps {
  level: LevelConfig
  score: number
  /** The checkpoint this run set off from, or 0. */
  startedFrom?: number
  /** The score at which this run caught the level's rubber duck. */
  duckAt?: number
  /** How far along the player is with the boss, once he has turned up. */
  boss?: BossState
  /** The score at which this run last shut off a leaky tap. */
  tapAt?: number
  /** The score at which a tap came along, if the player has never shut one off. */
  tapAheadAt?: number
  /** The best score before this run, which is what bonus runs try to beat. */
  best: number
  /** Missing when there is nothing to pause. */
  onPause?: () => void
}

/** Lies over the sky while a level is played. */
export function HudOverlay({ level, score, startedFrom = 0, duckAt, tapAt, tapAheadAt, boss, best, onPause }: HudOverlayProps) {
  const { day, levelInDay, objective, isBonus, weather, state } = level
  const tip = state ? STATE_INFO[state].tip : levelInDay === 1 ? DAY_INFO[day].tip ?? howToJump() : undefined
  const lesson = boss && level.boss && BOSS_INFO[level.boss].lesson
  const goal = objective ?? best
  const isRecord = isBonus && best > 0 && score > best
  const checkpoint = getCheckpoint(level, score)
  const news = [
    { at: checkpoint > startedFrom ? checkpoint : undefined, shownFor: CHECKPOINT_SHOWN_FOR, text: 'Checkpoint' },
    { at: tapAheadAt, shownFor: TAP_SHOWN_FOR, text: 'Land on the tap' },
    { at: tapAt, shownFor: DUCK_SHOWN_FOR, text: 'Leaky tap shut off' },
    { at: duckAt, shownFor: DUCK_SHOWN_FOR, text: 'Rubber duck caught' },
  ]
  // Whichever happened last. The score waits for a boss, so anything still up by then would stay there.
  const latest = boss || score === getBossScore(level) ? undefined : news.reduce<typeof news[number] | undefined>((latest, item) =>
    item.at !== undefined && score - item.at < item.shownFor && item.at >= (latest?.at ?? 0) ? item : latest, undefined)
  useEffect(() => { if (isRecord) play('checkpoint') }, [isRecord])
  // What is left to do is all that matters once he is there
  const [name, count, gauge] = boss && level.boss
    ? [<BossName key="name" boss={level.boss} />, `${boss.turns} of ${boss.of}`, { level: boss.turns / boss.of, valves: Array.from({ length: boss.of - 1 }, (_, i) => (i + 1) / boss.of) }]
    : [LEVEL_NAMES[levelInDay], objective, { level: score / goal, valves: getCheckpoints(level).map(valve => valve / goal) }]
  const ink = hasDarkSky(day, weather) ? 'text-white' : 'text-ink'

  return (
    <>
      <div className={`hud pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center gap-3 sm:gap-5 ${ink}`}>
        <button
          onClick={event => {
            // Otherwise the next Space would press this again instead of jumping
            event.currentTarget.blur()
            onPause?.()
          }}
          disabled={!onPause}
          data-back
          aria-label="Pause"
          className="icon-button pointer-events-auto"
        >
          <PauseIcon />
        </button>
        <div className="relative min-w-0 max-w-xl flex-1">
          <div className="hud-words mb-1 flex justify-between gap-3 text-[1.1rem] leading-tight sm:text-[1.4rem]">
            <span className="-m-1 truncate p-1">{name}</span>
            <span className="shrink-0">{count ?? (isRecord ? 'New best' : best > 0 && <><span className="hud-extra">Best </span>{best}</>)}</span>
          </div>
          {/* A first bonus run has nothing to measure up to */}
          {goal > 0 && <Gauge {...gauge} golden={isRecord} />}
          <p aria-live="polite" className="hud-words absolute left-0 top-full mt-3 text-[1.25rem] sm:text-[1.6rem]">
            {latest && <span key={latest.text} className="checkpoint">{latest.text}</span>}
          </p>
        </div>
        <ScoreMeter score={score} />
      </div>
      {tip && <Hint shown={score < HINT_UNTIL} canTurn>{tip}</Hint>}
      {lesson && <Hint shown={!!boss.isExplaining}>{lesson}</Hint>}
    </>
  )
}

function BossName({ boss }: { boss: Boss }) {
  const { name, middle } = BOSS_INFO[boss]
  if (!middle) return name
  const [first, last] = name.split(middle)
  return <>{first}<span className="hud-middle">{middle}</span>{last}</>
}

/** The score on the number wheels of a water meter. */
function ScoreMeter({ score }: { score: number }) {
  const digits = String(score).padStart(4, '0')
  const hundreds = Math.floor(score / 100)
  return (
    <div role="img" aria-label={`Score ${score}`} key={hundreds} className={`score-meter ml-auto ${hundreds > 0 ? 'score-tick' : ''}`}>
      {[...digits].map((digit, i) => (
        <span key={digits.length - i} className={i < digits.length - String(score).length ? 'text-ink/25' : ''}>{digit}</span>
      ))}
    </div>
  )
}

/** `canTurn` also says that the picture is bigger the other way round, to whoever holds a phone upright. */
function Hint({ shown, canTurn, children }: { shown: boolean; canTurn?: boolean; children: string }) {
  return (
    <div className={`hint pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center gap-2 px-4 text-center transition-opacity duration-500 ${shown ? '' : 'opacity-0'}`}>
      <p className="caption px-5 py-1.5 text-lg font-bold text-balance">{children}</p>
      {canTurn && <p className="turn-hint text-sm text-white">Turn your phone sideways for a bigger picture</p>}
    </div>
  )
}
