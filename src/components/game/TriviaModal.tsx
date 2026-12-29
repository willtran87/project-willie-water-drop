import { useState, useEffect, useCallback, useRef } from 'react'
import { play } from '../../audio/effects'
import type { TriviaQuestion } from '../../types'
import { Sign } from '../ui/Sign'

// The answers wait this long, so that a last jump can't pick one
const OPENS_AFTER_MS = 900

interface TriviaModalProps {
  question: TriviaQuestion
  onAnswer: (correct: boolean) => void
  /** When the player has read the explanation. */
  onContinue: (correct: boolean) => void
}

export function TriviaModal({ question, onAnswer, onContinue }: TriviaModalProps) {
  const { options, correctIndex, timeLimit, fact } = question
  const [timeLeft, setTimeLeft] = useState(timeLimit)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [stage, setStage] = useState<'waiting' | 'asking' | 'answered'>('waiting')
  const continueButton = useRef<HTMLButtonElement>(null)
  const hurry = timeLeft <= 5

  useEffect(() => play('question'), [])
  useEffect(() => { if (hurry && timeLeft > 0 && stage === 'asking') play('tick') }, [hurry, timeLeft, stage])

  useEffect(() => {
    const timer = setTimeout(() => setStage('asking'), OPENS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (stage !== 'asking') return
    const timer = setInterval(() => setTimeLeft(prev => Math.max(0, prev - 1)), 1000)
    return () => clearInterval(timer)
  }, [stage])

  const answer = useCallback((index: number | null) => {
    setSelectedIndex(index)
    setStage('answered')
    onAnswer(index === correctIndex)
  }, [correctIndex, onAnswer])

  useEffect(() => {
    if (timeLeft === 0 && stage === 'asking') answer(null)
  }, [timeLeft, stage, answer])

  const isAnswered = stage === 'answered'
  useEffect(() => {
    if (isAnswered) continueButton.current?.focus({ preventScroll: true })
  }, [isAnswered])

  const isCorrect = selectedIndex === correctIndex
  // Once answered, only the right answer and the player's own matter
  const shown = options.map((_, i) => i).filter(i => !isAnswered || i === correctIndex || i === selectedIndex)
  const getOptionStyle = (index: number) => {
    if (!isAnswered) return ''
    return `${index === correctIndex ? 'answer-right' : 'answer-wrong'} ${shown.length === 1 ? 'sm:col-span-2' : ''}`
  }

  return (
    <Sign
      title={question.question}
      perch="willie-professor"
      wide
      aside={!isAnswered && <Countdown timeLeft={timeLeft} timeLimit={timeLimit} hurry={hurry} />}
    >
      <div className={`mt-6 grid gap-4 transition-opacity duration-300 sm:grid-cols-2 ${stage === 'waiting' ? 'opacity-0' : ''}`}>
        {shown.map(i => (
          <button key={i} onClick={() => answer(i)} disabled={stage !== 'asking'} className={`button answer ${getOptionStyle(i)}`}>
            <span className="opacity-60">{'ABCD'[i]}</span>
            <span>{options[i]}</span>
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {isAnswered && (
          <p className="mt-6 text-lg leading-snug">
            <strong>{isCorrect ? 'Correct!' : selectedIndex === null ? "Time's up." : 'Not quite.'}</strong> {fact}
          </p>
        )}
      </div>
      {isAnswered && (
        <button ref={continueButton} onClick={() => onContinue(isCorrect)} className="button button-primary mt-6 w-full">
          {isCorrect ? 'Continue' : 'Have another go'}
        </button>
      )}
    </Sign>
  )
}

function Countdown({ timeLeft, timeLimit, hurry }: { timeLeft: number; timeLimit: number; hurry: boolean }) {
  return (
    <div
      role="timer"
      aria-label={`${timeLeft} seconds left`}
      className={`relative flex h-14 w-14 shrink-0 items-center justify-center text-lg font-semibold tabular-nums ${hurry ? 'text-brass' : 'text-white'}`}
    >
      <svg viewBox="0 0 56 56" aria-hidden="true" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="4">
        <circle cx="28" cy="28" r="25" className="stroke-white/20" />
        <circle
          cx="28" cy="28" r="25" pathLength="1" stroke="currentColor"
          strokeDasharray={`${timeLeft / timeLimit} 1`}
          className="transition-[stroke-dasharray] duration-1000 ease-linear motion-reduce:transition-none"
        />
      </svg>
      {timeLeft}
    </div>
  )
}
