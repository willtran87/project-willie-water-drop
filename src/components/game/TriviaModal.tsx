import { useState, useEffect, useCallback } from 'react'
import type { TriviaQuestion } from '../../types'
import { Sprite } from '../ui/Sprite'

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
    if (!answered) return 'border-ink/20 hover:border-water hover:bg-mist cursor-pointer'
    if (index === question.correctIndex) return 'border-leaf bg-leaf/10'
    if (index === selectedIndex) return 'border-hydrant bg-hydrant/10'
    return 'border-ink/15 opacity-60'
  }

  const letters = ['A', 'B', 'C', 'D']
  const isCorrect = selectedIndex === question.correctIndex
  const hurry = timeLeft <= 5 && !answered

  return (
    <div className="fixed inset-0 z-30 flex overflow-y-auto bg-ink/45 p-4">
      <div role="dialog" aria-labelledby="trivia-question" className="dialog m-auto w-full max-w-2xl rounded-2xl bg-white p-5 sm:p-8">
        <div className="flex items-start gap-5">
          <Sprite name="willie-professor" className="hidden shrink-0 sm:block" />
          <h2 id="trivia-question" className="flex-1 text-xl font-semibold leading-snug sm:text-2xl">
            {question.question}
          </h2>
          <Countdown timeLeft={timeLeft} timeLimit={question.timeLimit} hurry={hurry} />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {question.options.map((option, i) => (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={answered}
              className={`flex min-h-14 items-baseline gap-3 rounded-lg border-[1.5px] px-4 py-3 text-left transition-colors ${getOptionStyle(i)}`}
            >
              <span className="font-display font-semibold text-water">{letters[i]}</span>
              <span>{option}</span>
            </button>
          ))}
        </div>

        <p aria-live="polite" className={`mt-4 min-h-7 text-lg font-semibold ${isCorrect ? 'text-leaf' : 'text-hydrant'}`}>
          {answered && (isCorrect ? 'Correct!' : selectedIndex === null ? "Time's up." : 'Not quite. The right answer is marked in green.')}
        </p>
      </div>
    </div>
  )
}

function Countdown({ timeLeft, timeLimit, hurry }: { timeLeft: number; timeLimit: number; hurry: boolean }) {
  return (
    <div
      role="timer"
      aria-label={`${timeLeft} seconds left`}
      className={`relative flex h-14 w-14 shrink-0 items-center justify-center text-lg font-semibold tabular-nums ${hurry ? 'text-hydrant' : 'text-water'}`}
    >
      <svg viewBox="0 0 56 56" aria-hidden="true" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="4">
        <circle cx="28" cy="28" r="25" className="stroke-mist" />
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
