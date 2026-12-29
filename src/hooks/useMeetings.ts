import { useEffect } from 'react'
import { regularsOf } from '../data/cast'
import { gameEventEmitter, GameEvents } from '../game/events'
import type { LevelConfig } from '../types'
import { useGameProgress } from './useGameProgress'

/** Adds everybody who turns up in a level to the cast. */
export function useMeetings(level: LevelConfig, isRunning: boolean) {
  const { meet } = useGameProgress()

  useEffect(() => { if (isRunning) meet(regularsOf(level)) }, [level, isRunning, meet])

  useEffect(() => {
    const onSeen = (sprite: string) => meet([sprite])
    gameEventEmitter.on(GameEvents.CHARACTER_SEEN, onSeen)
    return () => { gameEventEmitter.off(GameEvents.CHARACTER_SEEN, onSeen) }
  }, [meet])
}
