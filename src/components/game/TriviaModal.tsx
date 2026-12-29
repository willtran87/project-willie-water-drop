import { useState, useEffect, useCallback, useRef } from 'react'
import { play } from '../../audio/effects'
import { getTimeLimit } from '../../data/trivia'
import { useSetting } from '../../settings'
import type { TriviaQuestion } from '../../types'
import { Sign } from '../ui/Sign'

// The answers wait this long, so that a last jump can't pick one
const OPENS_AFTER_MS = 900
const LETTERS = 'ABCD'

interface TriviaModalProps {
  question: TriviaQuestion
  /** Asked before, so the answers trade places: knowing the answer is what counts, not where it was. */
  isRepeat?: boolean
  onAnswer: (correct: boolean) => void
  /** When the player has read the explanation. */
  onContinue: (correct: boolean) => void
}

export function TriviaModal({ question, isRepeat = false, onAnswer, onContinue }: TriviaModalProps) {
  const { options, correctIndex, fact } = question
  const timeLimit = getTimeLimit(question)
  const [untimed, toggleTimer] = useSetting('timer')
  const [timeLeft, setTimeLeft] = useState(timeLimit)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [stage, setStage] = useState<'waiting' | 'asking' | 'answered'>('waiting')
  const [order] = useState(() => inOrder(options.length, isRepeat))
  const continueButton = useRef<HTMLButtonElement>(null)
  const hurry = timeLeft <= 5 && !untimed

  useEffect(() => play('question'), [])
  useEffect(() => { if (hurry && timeLeft > 0 && stage === 'asking') play('tick') }, [hurry, timeLeft, stage])

  useEffect(() => {
    const timer = setTimeout(() => setStage('asking'), OPENS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (stage !== 'asking' || untimed) return
    // The clock stops while the player is looking at something else
    const timer = setInterval(() => { if (!document.hidden) setTimeLeft(prev => Math.max(0, prev - 1)) }, 1000)
    return () => clearInterval(timer)
  }, [stage, untimed])

  const answer = useCallback((index: number | null) => {
    setSelectedIndex(index)
    setStage('answered')
    onAnswer(index === correctIndex)
  }, [correctIndex, onAnswer])

  useEffect(() => {
    if (timeLeft === 0 && stage === 'asking') answer(null)
  }, [timeLeft, stage, answer])

  // The letter beside an answer picks it, and so does its number
  useEffect(() => {
    if (stage !== 'asking') return
    const onKeyDown = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent) => {
      if (altKey || ctrlKey || metaKey || key.length !== 1) return
      const place = Math.max(LETTERS.indexOf(key.toUpperCase()), '1234'.indexOf(key))
      if (place in order) answer(order[place])
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stage, order, answer])

  const isAnswered = stage === 'answered'
  useEffect(() => {
    if (isAnswered) continueButton.current?.focus({ preventScroll: true })
  }, [isAnswered])

  const isCorrect = selectedIndex === correctIndex
  // Once answered, only the right answer and the player's own matter
  const shown = order.filter(i => !isAnswered || i === correctIndex || i === selectedIndex)
  const getOptionStyle = (index: number) => {
    if (!isAnswered) return ''
    return `${index === correctIndex ? 'answer-right' : 'answer-wrong'} ${shown.length === 1 ? 'sm:col-span-2' : ''}`
  }

  return (
    <Sign
      title={question.question}
      perch="willie-professor"
      wide
      aside={!isAnswered && !untimed && <Countdown timeLeft={timeLeft} timeLimit={timeLimit} hurry={hurry} />}
    >
      <div className={`mt-6 grid gap-4 transition-opacity duration-300 sm:grid-cols-2 [@media(height<520px)]:grid-cols-2 ${stage === 'waiting' ? 'opacity-0' : ''}`}>
        {shown.map(i => (
          <button key={i} onClick={() => answer(i)} disabled={stage !== 'asking'} className={`button answer ${getOptionStyle(i)}`}>
            <span className="font-display text-2xl font-normal leading-none">{LETTERS[order.indexOf(i)]}</span>
            <span>{options[i]}</span>
          </button>
        ))}
      </div>

      {!isAnswered && !untimed && (
        <p className="mt-4 -mb-3 text-center">
          <button onClick={toggleTimer} disabled={stage !== 'asking'} className="text-button">Turn the timer off</button>
        </p>
      )}

      <div aria-live="polite">
        {isAnswered && (
          <p className="mt-6 text-lg leading-snug">
            <strong>{isCorrect ? 'Correct!' : selectedIndex === null ? "Time's up." : 'Not quite.'}</strong> {fact}
          </p>
        )}
      </div>
      {isAnswered && (
        <button ref={continueButton} onClick={() => onContinue(isCorrect)} className="button button-primary mt-6 w-full">
          {isCorrect ? 'Continue' : 'Try again'}
        </button>
      )}
    </Sign>
  )
}

/** Which answer goes in each place: as written, or moved round by one to three places. */
function inOrder(count: number, mixed: boolean): number[] {
  const order = Array.from({ length: count }, (_, i) => i)
  if (!mixed) return order
  const by = 1 + Math.floor(Math.random() * (count - 1))
  return order.map(i => (i + by) % count)
}

function Countdown({ timeLeft, timeLimit, hurry }: { timeLeft: number; timeLimit: number; hurry: boolean }) {
  return (
    <div
      role="timer"
      aria-label={`${timeLeft} seconds left`}
      className={`relative flex h-14 w-14 shrink-0 items-center justify-center font-display text-2xl leading-none ${hurry ? 'text-hydrant' : ''}`}
    >
      <svg viewBox="0 0 56 56" aria-hidden="true" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="5">
        <circle cx="28" cy="28" r="25" className="stroke-ink/15" />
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
