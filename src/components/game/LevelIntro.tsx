import { useEffect, useRef, useState } from 'react'
import { DAY_INFO } from '../../data/days'
import { gameEventEmitter, GameEvents } from '../../game/events'
import { LEVEL_NAMES } from '../../data/levels'
import type { LevelConfig } from '../../types'
import { Gauge } from '../ui/Gauge'
import { Valve } from '../ui/LevelStop'
import { DRAIN_MS, Water } from '../ui/Water'

// Long enough to read, and over well before the first obstacle arrives
const SHOWN_FOR_MS = 1000

interface LevelIntroProps {
  level: LevelConfig
  best: number
  started: boolean
}

/** Water with the level's name on it, which drains away once the picture behind it has been drawn. */
export function LevelIntro({ level, best, started }: LevelIntroProps) {
  const [progress, setProgress] = useState(0)
  const [state, setState] = useState<'full' | 'draining' | 'gone'>('full')
  const openedAt = useRef(0)

  useEffect(() => {
    openedAt.current = performance.now()
    gameEventEmitter.on(GameEvents.LOAD_PROGRESS, setProgress)
    return () => { gameEventEmitter.off(GameEvents.LOAD_PROGRESS, setProgress) }
  }, [])

  useEffect(() => {
    if (!started) return
    const wait = Math.max(0, openedAt.current + SHOWN_FOR_MS - performance.now())
    const timers = [setTimeout(() => setState('draining'), wait), setTimeout(() => setState('gone'), wait + DRAIN_MS)]
    return () => timers.forEach(clearTimeout)
  }, [started])

  if (state === 'gone') return null

  const { day, levelInDay, objective } = level
  const name = LEVEL_NAMES[levelInDay]
  const opensDay = levelInDay === 1
  const goal = objective
    ? opensDay ? `Day ${day}. Reach ${objective} to clear ${name}` : `Reach ${objective} to clear it`
    : best > 0 ? `Your best is ${best}` : 'No target. See how far you get.'

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <Water state={state}>
        <div className="rings" />
        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-cream">
          <div className="intro-valve"><Valve level={level} look="valve-next" /></div>
          <h1 className="headline">{opensDay ? DAY_INFO[day].title : name}</h1>
          <p className="mt-4 text-xl font-bold text-balance">{goal}</p>
          <div className="mt-9 w-64"><Gauge level={started ? 1 : progress} /></div>
        </div>
      </Water>
    </div>
  )
}
