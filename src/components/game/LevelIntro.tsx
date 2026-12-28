import { useEffect, useRef, useState } from 'react'
import { gameEventEmitter, GameEvents } from '../../game/events'
import { LEVEL_NAMES } from '../../data/levels'
import type { LevelConfig } from '../../types'
import { hasDarkSky, skyGradient } from '../ui/Scene'

// Long enough to read, and over well before the first obstacle arrives
const SHOWN_FOR_MS = 1000

interface LevelIntroProps {
  level: LevelConfig
  best: number
  started: boolean
}

/** The day's sky with the level's name on it, until the rest of the picture has been drawn. */
export function LevelIntro({ level, best, started }: LevelIntroProps) {
  const [progress, setProgress] = useState(0)
  const [finished, setFinished] = useState(false)
  const openedAt = useRef(0)

  useEffect(() => {
    openedAt.current = performance.now()
    gameEventEmitter.on(GameEvents.LOAD_PROGRESS, setProgress)
    return () => { gameEventEmitter.off(GameEvents.LOAD_PROGRESS, setProgress) }
  }, [])

  useEffect(() => {
    if (!started) return
    const timer = setTimeout(() => setFinished(true), Math.max(0, openedAt.current + SHOWN_FOR_MS - performance.now()))
    return () => clearTimeout(timer)
  }, [started])

  const goal = level.objective
    ? `Reach ${level.objective} to clear it`
    : best > 0 ? `Your best is ${best}` : 'No target. See how far you get.'

  return (
    <div
      aria-hidden={finished}
      className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center transition-opacity duration-500 ${finished ? 'opacity-0' : ''} ${hasDarkSky(level.day) ? 'text-white' : 'text-ink'}`}
      style={{ background: skyGradient(level.day, ['30%', '65%', '100%']) }}
    >
      <h1 className="text-4xl font-semibold sm:text-5xl">{LEVEL_NAMES[level.levelInDay]}</h1>
      <p className="mt-2 text-lg">{goal}</p>
      <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-white/40">
        <div className="h-full origin-left rounded-full bg-white transition-transform duration-150" style={{ transform: `scaleX(${started ? 1 : progress})` }} />
      </div>
    </div>
  )
}
