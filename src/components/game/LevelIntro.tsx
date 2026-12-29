import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { SPRITES } from '../../art/sprites'
import { orderSheet } from '../../art/studio'
import { DAY_INFO } from '../../data/days'
import { STATE_INFO } from '../../data/states'
import { gameEventEmitter, GameEvents } from '../../game/events'
import { BOSS_INFO } from '../../data/bosses'
import { getBossScore, LEVEL_NAMES } from '../../data/levels'
import { levelDensity } from '../../game/layout'
import type { LevelConfig } from '../../types'
import { Gauge } from '../ui/Gauge'
import { Valve } from '../ui/LevelStop'
import { units } from '../ui/Scene'
import { DRAIN_MS, Water } from '../ui/Water'

// Long enough to read, and over well before the first obstacle arrives
const SHOWN_FOR_MS = 1000
// After a long wait, still long enough to see Willie get to the end of the pipe
const ARRIVAL_MS = 700

interface LevelIntroProps {
  level: LevelConfig
  best: number
  onlyQuestionLeft?: boolean
  started: boolean
}

/**
 * A character straight from the drawing board, with no wait for the browser to turn it into an image.
 * It is the same drawing that the level is waiting for, so nothing is drawn twice.
 */
function Actor({ name, density, scale = 1 }: { name: string; density: number; scale?: number }) {
  const [sheet, setSheet] = useState<HTMLCanvasElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const { ready, cancel } = orderSheet(name, density)
    let current = true
    void ready.then(drawn => { if (current) setSheet(drawn) })
    return () => {
      current = false
      cancel()
    }
  }, [name, density])
  useLayoutEffect(() => {
    if (sheet) canvas.current?.getContext('2d')?.drawImage(sheet, 0, 0)
  }, [sheet])
  if (!sheet) return null

  const { frames, fps = 1 } = SPRITES[name]
  const size = scale / density
  return (
    <div className="shrink-0 overflow-hidden" style={{ width: units((sheet.width / frames) * size), height: units(sheet.height * size), clipPath: 'inset(0 1px)' }}>
      <canvas ref={canvas} width={sheet.width} height={sheet.height} className="frames h-full max-w-none" style={{ width: `${frames * 100}%`, '--frames': frames, '--loop': `${frames / fps}s` } as CSSProperties} />
    </div>
  )
}

/** Willie on his way along a pipe as it fills, to whatever is waiting for him at the other end. */
function Approach({ level, progress, onlyQuestionLeft }: { level: LevelConfig; progress: number; onlyQuestionLeft: boolean }) {
  const { day, levelInDay, playerType, obstacleTypes, state, boss } = level
  const isDriving = playerType === 'jet-willie'
  const [density] = useState(() => levelDensity(level))
  return (
    <div className="approach" aria-hidden="true">
      <div className="approach-cast running">
        <div className={`approach-track ${isDriving ? 'approach-truck' : ''}`}>
          <div className="approach-willie" style={{ '--progress': Math.min(progress, 1) } as CSSProperties}>
            <Actor name={isDriving ? 'jet-willie' : state ? `willie-${state}` : 'willie'} density={density} scale={isDriving ? 0.62 : 1} />
          </div>
        </div>
        {boss
          ? <Actor name={`portrait-${boss}${onlyQuestionLeft ? '-fixed' : ''}`} density={density} scale={0.44} />
          : <Actor name={obstacleTypes[(day + levelInDay - 2) % obstacleTypes.length]} density={density} />}
      </div>
      <Gauge level={progress} />
    </div>
  )
}

/** Water with the level's name on it, which drains away once the picture behind it has been drawn. It is only for the way in. */
export function LevelIntro({ level, best, onlyQuestionLeft = false, started }: LevelIntroProps) {
  const [progress, setProgress] = useState(0)
  const [state, setState] = useState<'full' | 'draining' | 'gone'>('full')
  const openedAt = useRef(0)
  // Willie sets off again after every bump, but the level only opens once
  const [isReady, setReady] = useState(started)
  if (started && !isReady) setReady(true)

  useEffect(() => {
    openedAt.current = performance.now()
    gameEventEmitter.on(GameEvents.LOAD_PROGRESS, setProgress)
    return () => { gameEventEmitter.off(GameEvents.LOAD_PROGRESS, setProgress) }
  }, [])

  useEffect(() => {
    if (!isReady) return
    const wait = Math.max(ARRIVAL_MS, openedAt.current + SHOWN_FOR_MS - performance.now())
    const timers = [setTimeout(() => setState('draining'), wait), setTimeout(() => setState('gone'), wait + DRAIN_MS)]
    return () => timers.forEach(clearTimeout)
  }, [isReady])

  if (state === 'gone') return null

  const { day, levelInDay, objective, state: water, boss } = level
  const name = LEVEL_NAMES[levelInDay]
  const opensStop = levelInDay === 1
  const goal = onlyQuestionLeft ? 'One question to go' : boss
    ? `${BOSS_INFO[boss].name} is waiting at ${getBossScore(level)}` : objective
    ? `Reach ${objective} to clear ${opensStop ? name : 'it'}`
    : best > 0 ? `Your best is ${best}` : 'No target. See how far you get.'

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <Water state={state}>
        <div className="rays" />
        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-cream">
          <div className="intro-valve"><Valve level={level} look="valve-next" /></div>
          <h1 className="headline intro-name">{opensStop ? DAY_INFO[day].title : name}</h1>
          {water && <p className="intro-goal">{STATE_INFO[water].news}</p>}
          <p className="intro-goal">{goal}</p>
          <Approach level={level} progress={isReady ? 1 : progress} onlyQuestionLeft={onlyQuestionLeft} />
        </div>
      </Water>
    </div>
  )
}
