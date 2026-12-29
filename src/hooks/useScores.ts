import { useState, useEffect } from 'react'
import { gameEventEmitter, GameEvents } from '../game/events'

export interface BossState {
  turns: number
  of: number
  /** Whether he is in the middle of whatever his lesson is about. */
  isExplaining?: boolean
}

interface ScoreState {
  score: number
  jumps: number
  /** The checkpoint this run set off from, or 0. */
  startedFrom: number
  isRunning: boolean
  isDead: boolean
  /** The obstacle that ended the run. */
  hitBy?: string
  objectiveReached: boolean
  /** The score at which this run caught the level's rubber duck. */
  duckAt?: number
  /** How far along the player is with the boss, once he has turned up. */
  boss?: BossState
  /** How many leaky taps this run has shut off, and the score at the last one. */
  taps: number
  tapAt?: number
  /** The score at which a tap came along that the player may not know what to do with. */
  tapAheadAt?: number
}

export function useScores() {
  const [state, setState] = useState<ScoreState>({
    score: 0,
    jumps: 0,
    startedFrom: 0,
    isRunning: false,
    isDead: false,
    objectiveReached: false,
    taps: 0,
  })

  useEffect(() => {
    const onScoreChanged = (data: { score: number; jumps?: number }) => {
      setState(prev => ({
        ...prev,
        score: data.score,
        jumps: data.jumps ?? prev.jumps,
      }))
    }

    const onGameStarted = ({ from }: { from: number }) => {
      setState({
        score: from,
        jumps: 0,
        startedFrom: from,
        isRunning: true,
        isDead: false,
        objectiveReached: false,
        taps: 0,
      })
    }

    const onPlayerDied = (data: { score: number; jumps: number; hitBy?: string }) => {
      setState(prev => ({
        ...prev,
        score: data.score,
        jumps: data.jumps,
        isRunning: false,
        isDead: true,
        hitBy: data.hitBy,
      }))
    }

    const onObjectiveReached = (data: { score: number; jumps: number }) => {
      setState(prev => ({
        ...prev,
        score: data.score,
        jumps: data.jumps,
        isRunning: false,
        objectiveReached: true,
      }))
    }

    const onBossChanged = (boss: BossState) => setState(prev => ({ ...prev, boss }))
    const onDuckCaught = () => setState(prev => ({ ...prev, duckAt: prev.score }))
    const onTapAhead = () => setState(prev => ({ ...prev, tapAheadAt: prev.score }))
    const onTapFixed = () => setState(prev => ({ ...prev, taps: prev.taps + 1, tapAt: prev.score }))

    gameEventEmitter.on(GameEvents.SCORE_CHANGED, onScoreChanged)
    gameEventEmitter.on(GameEvents.GAME_STARTED, onGameStarted)
    gameEventEmitter.on(GameEvents.PLAYER_DIED, onPlayerDied)
    gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)
    gameEventEmitter.on(GameEvents.DUCK_CAUGHT, onDuckCaught)
    gameEventEmitter.on(GameEvents.BOSS_CHANGED, onBossChanged)
    gameEventEmitter.on(GameEvents.TAP_AHEAD, onTapAhead)
    gameEventEmitter.on(GameEvents.TAP_FIXED, onTapFixed)

    return () => {
      gameEventEmitter.off(GameEvents.SCORE_CHANGED, onScoreChanged)
      gameEventEmitter.off(GameEvents.GAME_STARTED, onGameStarted)
      gameEventEmitter.off(GameEvents.PLAYER_DIED, onPlayerDied)
      gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)
      gameEventEmitter.off(GameEvents.DUCK_CAUGHT, onDuckCaught)
      gameEventEmitter.off(GameEvents.BOSS_CHANGED, onBossChanged)
      gameEventEmitter.off(GameEvents.TAP_AHEAD, onTapAhead)
      gameEventEmitter.off(GameEvents.TAP_FIXED, onTapFixed)
    }
  }, [])

  return state
}
