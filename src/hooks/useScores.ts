import { useState, useEffect } from 'react'
import { gameEventEmitter, GameEvents } from '../game/events'

export interface BossState { turns: number; of: number }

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
}

export function useScores() {
  const [state, setState] = useState<ScoreState>({
    score: 0,
    jumps: 0,
    startedFrom: 0,
    isRunning: false,
    isDead: false,
    objectiveReached: false,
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

    gameEventEmitter.on(GameEvents.SCORE_CHANGED, onScoreChanged)
    gameEventEmitter.on(GameEvents.GAME_STARTED, onGameStarted)
    gameEventEmitter.on(GameEvents.PLAYER_DIED, onPlayerDied)
    gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)
    gameEventEmitter.on(GameEvents.DUCK_CAUGHT, onDuckCaught)
    gameEventEmitter.on(GameEvents.BOSS_CHANGED, onBossChanged)

    return () => {
      gameEventEmitter.off(GameEvents.SCORE_CHANGED, onScoreChanged)
      gameEventEmitter.off(GameEvents.GAME_STARTED, onGameStarted)
      gameEventEmitter.off(GameEvents.PLAYER_DIED, onPlayerDied)
      gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)
      gameEventEmitter.off(GameEvents.DUCK_CAUGHT, onDuckCaught)
      gameEventEmitter.off(GameEvents.BOSS_CHANGED, onBossChanged)
    }
  }, [])

  return state
}
