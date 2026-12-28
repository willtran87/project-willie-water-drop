import { useEffect, useState, useCallback, useRef, type CSSProperties } from 'react'
import { useParams, useNavigate } from 'react-router'
import { PhaserGame } from '../components/game/PhaserGame'
import { HudOverlay } from '../components/game/HudOverlay'
import { TriviaModal } from '../components/game/TriviaModal'
import { GameOverOverlay } from '../components/game/GameOverOverlay'
import { LevelClearedOverlay } from '../components/game/LevelClearedOverlay'
import { LevelIntro } from '../components/game/LevelIntro'
import { useScores } from '../hooks/useScores'
import { saveLevelAttemptSnapshot, useGameProgress } from '../hooks/useGameProgress'
import { gameEventEmitter, GameEvents, setPendingLevel } from '../game/events'
import { getLevelById } from '../data/levels'
import { trivia } from '../data/trivia'
import type { LevelConfig } from '../types'
import { NotFoundPage } from './NotFoundPage'

// How long the answer stays up before the game moves on
const RIGHT_ANSWER_MS = 1300
const WRONG_ANSWER_MS = 2000

export function GamePage() {
  const { levelId } = useParams<{ levelId: string }>()
  const level = getLevelById(Number(levelId))
  if (!level) return <NotFoundPage message="There is no level with that number." />
  // Each level starts afresh, with its own title card while it is drawn
  return <LevelView key={level.id} level={level} />
}

function LevelView({ level }: { level: LevelConfig }) {
  const navigate = useNavigate()
  const { isDead, objectiveReached, score, jumps, isRunning } = useScores()
  const { completeLevel, recordLevelAttempt, addDeath, getProgress } = useGameProgress()

  const [showTrivia, setShowTrivia] = useState(false)
  const [cleared, setCleared] = useState(false)
  // Kept from before the run, so a new best can be told apart
  const [best, setBest] = useState(() => getProgress(level.id)?.bestScore ?? 0)
  const attemptRecordedRef = useRef(false)
  const triviaTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestAttemptRef = useRef({
    levelId: null as number | null,
    score: 0,
    jumps: 0,
    shouldRecord: false,
  })

  const triviaQuestion = trivia[level.id]
  const levelSelectUrl = `/levels?day=${level.day}`

  useEffect(() => {
    setPendingLevel(level.id)
    gameEventEmitter.emit(GameEvents.START_LEVEL, level.id)
    return () => {
      setPendingLevel(null)
    }
  }, [level])

  useEffect(() => {
    if (isRunning) {
      attemptRecordedRef.current = false
    }
  }, [isRunning])

  const canRecordCurrentAttempt = isRunning || objectiveReached

  const recordCurrentAttempt = useCallback(() => {
    if (attemptRecordedRef.current || !canRecordCurrentAttempt) return
    attemptRecordedRef.current = true
    latestAttemptRef.current.shouldRecord = false
    recordLevelAttempt(level.id, score, jumps)
  }, [level, canRecordCurrentAttempt, score, jumps, recordLevelAttempt])

  useEffect(() => {
    latestAttemptRef.current = {
      levelId: level.id,
      score,
      jumps,
      shouldRecord: canRecordCurrentAttempt && !attemptRecordedRef.current,
    }
  }, [level, score, jumps, canRecordCurrentAttempt])

  useEffect(() => {
    return () => {
      if (triviaTimeoutRef.current) {
        clearTimeout(triviaTimeoutRef.current)
      }

      const { levelId, score: latestScore, jumps: latestJumps, shouldRecord } = latestAttemptRef.current
      if (levelId && shouldRecord) {
        saveLevelAttemptSnapshot(levelId, latestScore, latestJumps)
      }
    }
  }, [])

  useEffect(() => {
    if (objectiveReached && triviaQuestion) {
      setShowTrivia(true)
    } else if (objectiveReached && !triviaQuestion) {
      attemptRecordedRef.current = true
      latestAttemptRef.current.shouldRecord = false
      completeLevel(level.id, score, true, jumps)
    }
  }, [objectiveReached, triviaQuestion, level, score, jumps, completeLevel])

  useEffect(() => {
    if (isDead && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true
      latestAttemptRef.current.shouldRecord = false
      recordLevelAttempt(level.id, score, jumps)
      addDeath()
    }
  }, [isDead, level, score, jumps, recordLevelAttempt, addDeath])

  const handleTriviaAnswer = useCallback((correct: boolean) => {
    gameEventEmitter.emit(GameEvents.TRIVIA_ANSWERED, correct)
    attemptRecordedRef.current = true
    latestAttemptRef.current.shouldRecord = false
    completeLevel(level.id, score, correct, jumps)

    if (triviaTimeoutRef.current) {
      clearTimeout(triviaTimeoutRef.current)
    }

    triviaTimeoutRef.current = setTimeout(() => {
      triviaTimeoutRef.current = null
      setShowTrivia(false)
      if (correct) {
        setCleared(true)
      } else {
        gameEventEmitter.emit(GameEvents.RESTART)
      }
    }, correct ? RIGHT_ANSWER_MS : WRONG_ANSWER_MS)
  }, [level, score, jumps, completeLevel])

  const handleRestart = useCallback(() => {
    setShowTrivia(false)
    setBest(getProgress(level.id)?.bestScore ?? 0)
  }, [getProgress, level.id])

  const handleExitToLevels = useCallback(() => {
    recordCurrentAttempt()
    navigate(levelSelectUrl)
  }, [recordCurrentAttempt, levelSelectUrl, navigate])

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-mist px-4 py-6 text-ink immersive:p-0">
      <div
        className="relative mx-auto w-full max-w-(--column) immersive:max-w-none"
        style={{ '--column': `min(${level.canvasSize[0]}px, (100dvh - 10rem) * 2.5)` } as CSSProperties}
      >
        <HudOverlay level={level} score={score} jumps={jumps} best={best} onExit={handleExitToLevels} />
        <div className="relative aspect-5/2 overflow-hidden rounded-[14px] immersive:aspect-auto immersive:h-dvh immersive:rounded-none">
          <PhaserGame className="h-full w-full" />
          <p className="pointer-events-none absolute inset-x-0 bottom-0 hidden px-4 pb-3 text-center text-sm text-balance text-white/85 immersive:portrait:block">
            Tap anywhere to jump. Turn your phone sideways for a bigger picture.
          </p>
          <LevelIntro level={level} best={best} started={isRunning} />
        </div>
        <p className="mt-3 text-ink/75 immersive:hidden">Press Space or click the picture to jump</p>
      </div>
      {showTrivia && triviaQuestion && (
        <TriviaModal question={triviaQuestion} onAnswer={handleTriviaAnswer} />
      )}
      {cleared && (
        <LevelClearedOverlay level={level} score={score} jumps={jumps} onNext={id => navigate(`/game/${id}`)} onExit={handleExitToLevels} />
      )}
      {isDead && (
        <GameOverOverlay score={score} target={level.objective} best={best} onRestart={handleRestart} onExit={handleExitToLevels} />
      )}
    </div>
  )
}
