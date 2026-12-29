import { useState, useEffect, useCallback } from 'react'
import { gameEventEmitter, GameEvents } from '../game/events'

interface ScoreState {
  score: number
  target: number | null
  jumps: number
  levelId: number | null
  /** The checkpoint this run set off from, or 0. */
  startedFrom: number
  isRunning: boolean
  isDead: boolean
  /** The obstacle that ended the run. */
  hitBy?: string
  objectiveReached: boolean
}

export function useScores() {
  const [state, setState] = useState<ScoreState>({
    score: 0,
    target: null,
    jumps: 0,
    levelId: null,
    startedFrom: 0,
    isRunning: false,
    isDead: false,
    objectiveReached: false,
  })

  useEffect(() => {
    const onScoreChanged = (data: { score: number; target: number | null; jumps?: number }) => {
      setState(prev => ({
        ...prev,
        score: data.score,
        target: data.target,
        jumps: data.jumps ?? prev.jumps,
      }))
    }

    const onGameStarted = ({ levelId, from }: { levelId: number; from: number }) => {
      setState({
        score: from,
        target: null,
        jumps: 0,
        levelId,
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

    gameEventEmitter.on(GameEvents.SCORE_CHANGED, onScoreChanged)
    gameEventEmitter.on(GameEvents.GAME_STARTED, onGameStarted)
    gameEventEmitter.on(GameEvents.PLAYER_DIED, onPlayerDied)
    gameEventEmitter.on(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)

    return () => {
      gameEventEmitter.off(GameEvents.SCORE_CHANGED, onScoreChanged)
      gameEventEmitter.off(GameEvents.GAME_STARTED, onGameStarted)
      gameEventEmitter.off(GameEvents.PLAYER_DIED, onPlayerDied)
      gameEventEmitter.off(GameEvents.OBJECTIVE_REACHED, onObjectiveReached)
    }
  }, [])

  const reset = useCallback(() => {
    setState({
      score: 0, target: null, jumps: 0, levelId: null, startedFrom: 0,
      isRunning: false, isDead: false, objectiveReached: false,
    })
  }, [])

  return { ...state, reset }
}
