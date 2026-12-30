import { useState, useEffect, useCallback, useRef } from 'react'
import { play } from '../../audio/effects'
import type { TriviaQuestion } from '../../types'
import { Sign } from '../ui/Sign'

// The answers wait this long, so that a last jump can't pick one
const OPENS_AFTER_MS = 900
const LETTERS = 'ABCD'

interface TriviaModalProps {
  question: TriviaQuestion
  /** Every guess, right or wrong. */
  onAnswer: (correct: boolean) => void
  /** When the player has read the explanation. */
  onContinue: () => void
}

/** Asks a question, with as many guesses and as much time as it takes. */
export function TriviaModal({ question, onAnswer, onContinue }: TriviaModalProps) {
  const { options, correctIndex, fact } = question
  const [stage, setStage] = useState<'waiting' | 'asking' | 'answered'>('waiting')
  const [misses, setMisses] = useState<readonly number[]>([])
  const answers = useRef<HTMLDivElement>(null)
  const continueButton = useRef<HTMLButtonElement>(null)

  useEffect(() => play('question'), [])

  useEffect(() => {
    const timer = setTimeout(() => setStage('asking'), OPENS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  const guess = useCallback((index: number, isFromKeyboard: boolean) => {
    const isCorrect = index === correctIndex
    const button = answers.current?.children[index]
    // An answer that is crossed off can't be chosen anymore, so the next one that is left is
    if (isFromKeyboard && !isCorrect && button === document.activeElement) {
      const left = [...answers.current!.querySelectorAll<HTMLElement>('button:enabled')]
      left[(left.indexOf(button as HTMLElement) + 1) % left.length].focus({ preventScroll: true })
    }
    if (isCorrect) setStage('answered')
    else setMisses(misses => [...misses, index])
    onAnswer(isCorrect)
  }, [correctIndex, onAnswer])

  // The letter beside an answer picks it, and so does its number
  useEffect(() => {
    if (stage !== 'asking') return
    const onKeyDown = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent) => {
      if (altKey || ctrlKey || metaKey || key.length !== 1) return
      const index = Math.max(LETTERS.indexOf(key.toUpperCase()), '1234'.indexOf(key))
      if (index in options && !misses.includes(index)) guess(index, true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stage, options, misses, guess])

  const isAnswered = stage === 'answered'
  useEffect(() => {
    if (isAnswered) continueButton.current?.focus({ preventScroll: true })
  }, [isAnswered])

  return (
    <Sign title={question.question} perch="willie-professor" wide>
      <div ref={answers} className={`mt-6 grid gap-4 [@media(height<22.5em)]:mt-3 [@media(height<22.5em)]:gap-3 transition-opacity duration-300 sm:grid-cols-2 low:grid-cols-2 ${stage === 'waiting' ? 'opacity-0' : ''}`}>
        {options.map((option, i) => {
          // Once answered, only the right answer matters
          if (isAnswered && i !== correctIndex) return null
          const missed = misses.includes(i)
          return (
            <button
              key={i}
              onClick={({ detail }) => guess(i, detail === 0)}
              disabled={stage !== 'asking' || missed}
              className={`button answer ${isAnswered ? 'answer-right col-span-full' : missed ? 'answer-wrong' : ''}`}
            >
              <span className="font-display text-2xl font-normal leading-none">{LETTERS[i]}</span>
              <span>{missed ? <><s>{option}</s><span className="sr-only">, not the answer</span></> : option}</span>
            </button>
          )
        })}
      </div>

      <p aria-live="polite" aria-atomic="true" className="mt-6 text-lg leading-snug [@media(height<22.5em)]:mt-3">
        {isAnswered
          ? <><strong>Correct!</strong> {fact}</>
          // Always there, so that the answers don't move under the player's thumb
          : misses.length > 0 ? <><strong>Not quite.</strong><span className="sr-only"> It isn't: {options[misses[misses.length - 1]]}.</span> Have another guess.</> : 'Take as many guesses as you like.'}
      </p>
      {isAnswered && (
        <button ref={continueButton} onClick={onContinue} className="button button-primary mt-6 w-full [@media(height<22.5em)]:mt-3">Continue</button>
      )}
    </Sign>
  )
}
