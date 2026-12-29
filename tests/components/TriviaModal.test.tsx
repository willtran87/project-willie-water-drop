import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, cleanup, render, screen, fireEvent } from '@testing-library/react'
import { getTimeLimit } from '../../src/data/trivia'
import { TriviaModal } from '../../src/components/game/TriviaModal'

const question = {
  id: '11-1',
  question: 'What percentage of Earth\'s water is fresh?',
  options: ['Less than 1%', 'About 3%', 'About 10%', 'About 25%'],
  correctIndex: 0,
  fact: 'Most of it is salty or frozen.',
}
const SECONDS = getTimeLimit(question)
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

function ask(isRepeat = false) {
  const onAnswer = vi.fn()
  const onContinue = vi.fn()
  render(<TriviaModal question={question} isRepeat={isRepeat} onAnswer={onAnswer} onContinue={onContinue} />)
  return { onAnswer, onContinue }
}

describe('TriviaModal', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })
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

  it.each([['c', false], ['A', true], ['1', true], ['4', false]])('answers with the %s key', async (key, correct) => {
    const { onAnswer } = ask()
    fireEvent.keyDown(window, { key })
    await wait(1000)
    expect(onAnswer).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: 'x' })
    fireEvent.keyDown(window, { key, ctrlKey: true })
    expect(onAnswer).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key })
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(correct)
  })

  it('moves the answers when a question comes back, but not their letters', async () => {
    const { onAnswer } = ask(true)
    await wait(1000)
    const answers = screen.getAllByRole('button').map(button => button.textContent!).filter(text => /^[A-D]/.test(text))
    expect(answers.map(answer => answer[0]).join('')).toBe('ABCD')
    expect(answers.map(answer => answer.slice(1)).sort()).toEqual([...question.options].sort())
    expect(answers[0]).not.toContain(question.options[0])
    const right = answers.find(answer => answer.includes(question.options[0]))!
    fireEvent.keyDown(window, { key: right[0] })
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true)
    expect(screen.getByText(question.options[0]).previousSibling).toHaveTextContent(right[0])
  })

  it('stops the clock while the player is looking at something else', async () => {
    const { onAnswer } = ask()
    await wait(1000)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    await wait(60000)
    hidden.mockRestore()
    await wait(3000)
    expect(screen.getByRole('timer')).toHaveAccessibleName(`${SECONDS - 3} seconds left`)
    expect(onAnswer).not.toHaveBeenCalled()
  })

  it('counts as wrong when the time runs out', async () => {
    const { onAnswer } = ask()
    await wait(1000)
    await wait(SECONDS * 1000 - 500)
    expect(onAnswer).not.toHaveBeenCalled()
    await wait(1000)
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false)
    expect(screen.getByText(question.fact, { exact: false })).toHaveTextContent("Time's up.")
  })

  it('takes as long as it takes once the timer is off, and next time too', async () => {
    const { onAnswer } = ask()
    await wait(1000)
    fireEvent.click(screen.getByText('Turn the timer off'))
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    await wait(120000)
    expect(onAnswer).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Less than 1%'))
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true)

    cleanup()
    ask()
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(screen.queryByText('Turn the timer off')).not.toBeInTheDocument()
  })
})
