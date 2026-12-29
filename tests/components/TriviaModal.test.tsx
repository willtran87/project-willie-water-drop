import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import { TriviaModal } from '../../src/components/game/TriviaModal'

const question = {
  question: 'What percentage of Earth\'s water is fresh?',
  options: ['Less than 1%', 'About 3%', 'About 10%', 'About 25%'],
  correctIndex: 0,
  timeLimit: 15,
  fact: 'Most of it is salty or frozen.',
}
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

function ask() {
  const onAnswer = vi.fn()
  const onContinue = vi.fn()
  render(<TriviaModal question={question} onAnswer={onAnswer} onContinue={onContinue} />)
  return { onAnswer, onContinue }
}

describe('TriviaModal', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('renders the question and all options', () => {
    ask()
    expect(screen.getByText(question.question)).toBeInTheDocument()
    question.options.forEach(option => expect(screen.getByText(option)).toBeInTheDocument())
  })

  it('ignores a last jump that lands on an answer', async () => {
    const { onAnswer } = ask()
    await wait(600)
    fireEvent.click(screen.getByText('About 25%'))
    expect(onAnswer).not.toHaveBeenCalled()
  })

  it('explains a right answer, and waits for the player to go on', async () => {
    const { onAnswer, onContinue } = ask()
    await wait(1000)
    fireEvent.click(screen.getByText('Less than 1%'))
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true)
    expect(screen.getByText(question.fact, { exact: false })).toHaveTextContent('Correct!')
    expect(screen.queryByText('About 3%')).not.toBeInTheDocument()

    await wait(60000)
    expect(onContinue).not.toHaveBeenCalled()
    expect(screen.getByText('Continue')).toHaveFocus()
    fireEvent.click(screen.getByText('Continue'))
    expect(onContinue).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('shows the right answer beside a wrong one', async () => {
    const { onAnswer, onContinue } = ask()
    await wait(1000)
    fireEvent.click(screen.getByText('About 25%'))
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false)
    expect(screen.getByText(question.fact, { exact: false })).toHaveTextContent('Not quite.')
    expect(screen.getByText('Less than 1%').closest('button')).toHaveClass('answer-right')
    expect(screen.getByText('About 25%').closest('button')).toHaveClass('answer-wrong')
    fireEvent.click(screen.getByText('Have another go'))
    expect(onContinue).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('counts as wrong when the time runs out', async () => {
    const { onAnswer } = ask()
    await wait(1000)
    await wait(14500)
    expect(onAnswer).not.toHaveBeenCalled()
    await wait(1000)
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false)
    expect(screen.getByText(question.fact, { exact: false })).toHaveTextContent("Time's up.")
  })
})
