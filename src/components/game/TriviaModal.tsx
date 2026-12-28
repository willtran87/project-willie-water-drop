import { useState, useEffect, useCallback } from 'react'
import type { TriviaQuestion } from '../../types'
import { Sign } from '../ui/Sign'

interface TriviaModalProps {
  question: TriviaQuestion
  onAnswer: (correct: boolean) => void
}

export function TriviaModal({ question, onAnswer }: TriviaModalProps) {
  const [timeLeft, setTimeLeft] = useState(question.timeLimit)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [answered, setAnswered] = useState(false)

  useEffect(() => {
    if (answered || timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [answered, timeLeft])

  useEffect(() => {
    if (timeLeft === 0 && !answered) {
      setAnswered(true)
      onAnswer(false)
    }
  }, [timeLeft, answered, onAnswer])

  const handleSelect = useCallback((index: number) => {
    if (answered) return
    setSelectedIndex(index)
    setAnswered(true)
    onAnswer(index === question.correctIndex)
  }, [answered, question.correctIndex, onAnswer])

  const getOptionStyle = (index: number) => {
    if (!answered) return ''
    if (index === question.correctIndex) return 'answer-right'
    return index === selectedIndex ? 'answer-wrong' : 'opacity-55'
  }

  const letters = ['A', 'B', 'C', 'D']
  const isCorrect = selectedIndex === question.correctIndex
  const hurry = timeLeft <= 5 && !answered

  return (
    <Sign
      title={question.question}
      perch="willie-professor"
      wide
      aside={<Countdown timeLeft={timeLeft} timeLimit={question.timeLimit} hurry={hurry} />}
    >
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {question.options.map((option, i) => (
          <button
            key={i}
            onClick={() => handleSelect(i)}
            disabled={answered}
            className={`button answer ${getOptionStyle(i)}`}
          >
            <span className="opacity-60">{letters[i]}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>

      <p aria-live="polite" className="mt-5 -mb-2 min-h-7 text-lg font-semibold">
        {answered && (isCorrect ? 'Correct!' : selectedIndex === null ? "Time's up." : 'Not quite. The right answer is marked in green.')}
      </p>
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
