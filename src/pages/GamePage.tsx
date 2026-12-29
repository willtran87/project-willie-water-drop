import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams } from 'react-router'
import { whoLaughs } from '../art/obstacles'
import { useRain, useSong } from '../audio/music'
import { BOSS_SONGS, DAY_SONGS } from '../audio/songs'
import { PhaserGame } from '../components/game/PhaserGame'
import { HudOverlay } from '../components/game/HudOverlay'
import { TriviaModal } from '../components/game/TriviaModal'
import { GameOverOverlay } from '../components/game/GameOverOverlay'
import { LevelClearedOverlay } from '../components/game/LevelClearedOverlay'
import { LevelIntro } from '../components/game/LevelIntro'
import { PauseMenu } from '../components/game/PauseMenu'
import { ResumeCountdown } from '../components/game/ResumeCountdown'
import { useCastAhead } from '../components/ui/Scene'
import { useGo, useWash } from '../components/ui/Water'
import { useMeetings } from '../hooks/useMeetings'
import { useScores } from '../hooks/useScores'
import { useGameProgress } from '../hooks/useGameProgress'
import { useScreenName } from '../hooks/useScreenName'
import { gameEventEmitter, GameEvents, setPendingLevel } from '../game/events'
import { DAY_INFO } from '../data/days'
import { getLevelById, getLevelsByDay, howToUnlock, isComplete, isOnlyQuestionLeft, LEVEL_NAMES } from '../data/levels'
import { pickQuestion } from '../data/trivia'
import type { LevelConfig } from '../types'
import { NotFoundPage } from './NotFoundPage'

export function GamePage() {
  const { levelId } = useParams<{ levelId: string }>()
  const level = getLevelById(Number(levelId))
  if (!level) return <NotFoundPage message="There is no level with that number." />
  // Each level starts afresh, with its own title card while it is drawn
  return <LevelGate key={level.id} level={level} />
}

// Long enough to see Willie run up to the target before his question
const LAST_STRETCH = 20

const mapOf = (day: number) => `/levels?stop=${day}`

/** The maps only lead to open levels, but an address can lead to any of them. */
function LevelGate({ level }: { level: LevelConfig }) {
  const { isLevelUnlocked } = useGameProgress()
  const isOpen = isLevelUnlocked(level.id)
  // Progress can be erased in another tab, but not out from under a level
  const [wasOpen] = useState(isOpen)
  if (isOpen || wasOpen) return <LevelView level={level} />
  const [first] = getLevelsByDay(level.day)
  const isStopOpen = isLevelUnlocked(first.id)
  return (
    <NotFoundPage
      message={`This level is locked. ${howToUnlock(isStopOpen ? level : first)}.`}
      up={isStopOpen ? { to: mapOf(level.day), label: 'Level map' } : { to: '/levels', label: 'Town map' }}
    />
  )
}

function LevelView({ level }: { level: LevelConfig }) {
  const go = useGo()
  const wash = useWash()
  useScreenName(`${DAY_INFO[level.day].title}: ${LEVEL_NAMES[level.levelInDay]}`)
  useRain(level.weather === 'rain')
  const { isDead, hitBy, objectiveReached, score, jumps, startedFrom, isRunning, duckAt, taps, tapAt, tapAheadAt, boss } = useScores()
  useSong(level.boss && boss && boss.turns < boss.of ? BOSS_SONGS[level.boss] : DAY_SONGS[level.day])
  const { completeLevel, recordLevelAttempt, keepScore, catchDuck, fixTaps, addDeath, getProgress, state } = useGameProgress()

  useMeetings(level, isRunning)

  // Whoever may turn up on a sign during the level
  useCastAhead([...new Set([level.state ? `willie-${level.state}` : 'willie-idle', ...level.obstacleTypes.map(whoLaughs)])], isRunning)

  const [showTrivia, setShowTrivia] = useState(false)
  const [cleared, setCleared] = useState(false)
  const [pause, setPause] = useState<'none' | 'paused' | 'counting-in'>('none')
  // Kept from before the run, so a new best can be told apart
  const [best, setBest] = useState(() => getProgress(level.id)?.bestScore ?? 0)
  const [onlyQuestionLeft] = useState(() => isOnlyQuestionLeft(level, getProgress(level.id)))
  const [wasComplete] = useState(() => ({ stop: isComplete(state.progress, level.day), game: isComplete(state.progress) }))
  const isStopDone = !wasComplete.stop && isComplete(state.progress, level.day)
  // Whoever had the last laugh, once Willie has got the better of them
  const [beaten, setBeaten] = useState<string>()
  const attemptRecordedRef = useRef(false)
  const latestAttemptRef = useRef({
    score: 0,
    jumps: 0,
    shouldRecord: false,
  })

  const [triviaQuestion] = useState(() => pickQuestion(level.id, state.facts, getProgress(level.id)?.attempts ?? 0))
  const levelMap = mapOf(level.day)

  useEffect(() => {
    setPendingLevel(level.id, onlyQuestionLeft ? level.objective! - LAST_STRETCH : 0)
    return () => {
      setPendingLevel(null)
    }
  }, [level, onlyQuestionLeft])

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
      score,
      jumps,
      shouldRecord: canRecordCurrentAttempt && !attemptRecordedRef.current,
    }
  }, [score, jumps, canRecordCurrentAttempt])

  useEffect(() => {
    // A page that nobody is looking at may be closed without another word
    const onVisibilityChange = () => {
      const { score, shouldRecord } = latestAttemptRef.current
      if (document.hidden && shouldRecord) keepScore(level.id, score)
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      const { score, jumps, shouldRecord } = latestAttemptRef.current
      if (shouldRecord) recordLevelAttempt(level.id, score, jumps)
    }
  }, [level, keepScore, recordLevelAttempt])

  useEffect(() => {
    if (objectiveReached) setShowTrivia(true)
  }, [objectiveReached])

  useEffect(() => {
    if (isDead && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true
      latestAttemptRef.current.shouldRecord = false
      recordLevelAttempt(level.id, score, jumps)
      addDeath(level.id, hitBy)
    }
  }, [isDead, hitBy, level, score, jumps, recordLevelAttempt, addDeath])

  // Bumping into a boss doesn't end the run
  useEffect(() => {
    const onBumped = () => addDeath(level.id)
    gameEventEmitter.on(GameEvents.BUMPED, onBumped)
    return () => { gameEventEmitter.off(GameEvents.BUMPED, onBumped) }
  }, [level, addDeath])

  const hasDuck = duckAt !== undefined
  useEffect(() => { if (hasDuck) catchDuck(level.id) }, [hasDuck, level, catchDuck])

  const savedTapsRef = useRef(0)
  useEffect(() => {
    const more = taps - savedTapsRef.current
    savedTapsRef.current = taps
    if (more > 0) fixTaps(more)
  }, [taps, fixTaps])

  const handleTriviaAnswer = useCallback((correct: boolean) => {
    gameEventEmitter.emit(GameEvents.TRIVIA_ANSWERED, correct)
    // There is no limit to the guesses, and only the right one counts
    if (!correct) return
    attemptRecordedRef.current = true
    latestAttemptRef.current.shouldRecord = false
    setBeaten(getProgress(level.id)?.rival)
    completeLevel(level.id, score, true, jumps, triviaQuestion?.id)
  }, [level, score, jumps, triviaQuestion, completeLevel, getProgress])

  const handleTriviaContinue = useCallback(() => {
    setShowTrivia(false)
    setCleared(true)
  }, [])

  const handlePause = useCallback(() => {
    gameEventEmitter.emit(GameEvents.PAUSE)
    setPause('paused')
  }, [])

  // They may go to another window while water hides Willie, and he would set off without them
  const isAwayRef = useRef(false)
  useEffect(() => {
    const onLeave = () => { isAwayRef.current = true }
    const onReturn = () => { isAwayRef.current = false }
    window.addEventListener('blur', onLeave)
    const returns = ['focus', 'keydown', 'pointerdown'] as const
    returns.forEach(event => window.addEventListener(event, onReturn))
    return () => {
      window.removeEventListener('blur', onLeave)
      returns.forEach(event => window.removeEventListener(event, onReturn))
    }
  }, [])

  const pauseIfAway = useCallback(() => {
    if (document.hidden || isAwayRef.current) handlePause()
  }, [handlePause])

  const handleResume = useCallback(() => {
    gameEventEmitter.emit(GameEvents.RESUME)
    setPause('none')
  }, [])

  /** Puts Willie back at the last checkpoint, or at the start, while water hides him. He sets off once it has drained. */
  const restart = useCallback((fromStart: boolean) => wash(() => {
    setBest(best => Math.max(best, score))
    setPause('none')
    gameEventEmitter.emit(GameEvents.RESTART, fromStart)
    // The new run counts as an attempt of its own
    attemptRecordedRef.current = false
    pauseIfAway()
  }), [score, wash, pauseIfAway])

  const handleCarryOn = useCallback(() => restart(false), [restart])

  const handleStartOver = useCallback(() => {
    recordCurrentAttempt()
    restart(true)
  }, [recordCurrentAttempt, restart])

  // Don't let Willie run on into a hydrant while nobody is looking
  useEffect(() => {
    if (!isRunning) return
    const onVisibilityChange = () => { if (document.hidden) handlePause() }
    // He may have set off after they left
    pauseIfAway()
    // Escape only leaves full screen, and the browser keeps it to itself
    const onFullScreenChange = () => { if (!document.fullscreenElement) handlePause() }
    document.addEventListener('visibilitychange', onVisibilityChange)
    document.addEventListener('fullscreenchange', onFullScreenChange)
    window.addEventListener('blur', handlePause)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('fullscreenchange', onFullScreenChange)
      window.removeEventListener('blur', handlePause)
    }
  }, [isRunning, handlePause, pauseIfAway])

  const handleExit = useCallback(() => {
    recordCurrentAttempt()
    go(levelMap)
  }, [recordCurrentAttempt, levelMap, go])

  return (
    <main className="screen">
      <PhaserGame className="h-full w-full" />
      <HudOverlay level={level} score={score} startedFrom={startedFrom} duckAt={duckAt} tapAt={tapAt} tapAheadAt={tapAheadAt} boss={boss} best={best} onPause={isRunning && pause !== 'paused' ? handlePause : undefined} />
      <LevelIntro level={level} best={best} onlyQuestionLeft={onlyQuestionLeft} started={isRunning} />
      {pause === 'counting-in' && <ResumeCountdown onDone={handleResume} />}
      {/* A run can end in the same moment as it is paused */}
      {pause === 'paused' && isRunning && (
        <PauseMenu state={level.state} onResume={() => setPause('counting-in')} onRestart={handleStartOver} onExit={handleExit} />
      )}
      {showTrivia && triviaQuestion && (
        <TriviaModal question={triviaQuestion} onAnswer={handleTriviaAnswer} onContinue={handleTriviaContinue} />
      )}
      {cleared && (
        <LevelClearedOverlay
          level={level}
          score={score}
          jumps={startedFrom ? undefined : jumps}
          progress={state.progress}
          beaten={beaten}
          bumps={state.bumps}
          isStopDone={isStopDone}
          isLast={!wasComplete.game && isComplete(state.progress)}
          // Another stop opens on its map, to see where Willie has got to
          onNext={next => go(next.day === level.day || next.isBonus ? `/game/${next.id}` : mapOf(next.day))}
          onEnding={() => go('/finale')}
          onExit={() => go(isStopDone ? '/levels' : levelMap)}
        />
      )}
      {isDead && (
        <GameOverOverlay hitBy={hitBy} bumps={state.bumps} level={level} score={score} best={best} onRestart={handleCarryOn} onExit={handleExit} />
      )}
    </main>
  )
}
