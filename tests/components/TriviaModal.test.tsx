import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import { TriviaModal } from '../../src/components/game/TriviaModal'

const question = {
  id: '11-1',
  question: 'What percentage of Earth\'s water is fresh?',
  options: ['Less than 1%', 'About 3%', 'About 10%', 'About 25%'],
  correctIndex: 0,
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

  it('hands the question to a screen reader, without choosing an answer', async () => {
    ask()
    await wait(300)
    expect(screen.getByRole('dialog', { name: question.question })).toHaveFocus()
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
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('lets the player guess until they are right, without giving it away', async () => {
    const { onAnswer, onContinue } = ask()
    await wait(1000)
    for (const wrong of ['About 25%', 'About 3%', 'About 10%']) {
      fireEvent.click(screen.getByText(wrong))
      expect(onAnswer).toHaveBeenLastCalledWith(false)
      expect(screen.getByText(wrong).closest('button')).toHaveClass('answer-wrong')
      expect(screen.getByText(wrong).closest('button')).toBeDisabled()
      expect(screen.getByText('Not quite.')).toBeInTheDocument()
      expect(screen.queryByText(question.fact, { exact: false })).not.toBeInTheDocument()
      expect(screen.getByText('Less than 1%').closest('button')).not.toHaveClass('answer-right')
    }
    // Neither a click nor a key can repeat a wrong guess
    fireEvent.click(screen.getByText('About 25%'))
    fireEvent.keyDown(window, { key: 'D' })
    expect(onAnswer).toHaveBeenCalledTimes(3)
    expect(onContinue).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Less than 1%'))
    expect(onAnswer).toHaveBeenLastCalledWith(true)
    expect(screen.getByText(question.fact, { exact: false })).toHaveTextContent('Correct!')
    fireEvent.click(screen.getByText('Continue'))
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('crosses off a wrong guess, and moves the keyboard on to what is left', async () => {
    ask()
    await wait(1000)
    const answer = (name: RegExp) => screen.getByRole('button', { name })
    answer(/About 25%/).focus()
    fireEvent.click(answer(/About 25%/), { detail: 0 })
    expect(answer(/About 25%, not the answer/)).toBeDisabled()
    expect(answer(/Less than 1%/)).toHaveFocus()
    // With a mouse or a finger, nothing is highlighted
    answer(/About 3%/).focus()
    fireEvent.click(answer(/About 3%/), { detail: 1 })
    expect(answer(/About 10%/)).not.toHaveFocus()
  })

  it('tells a screen reader about every wrong guess, and keeps its place when an answer is picked by its letter', async () => {
    ask()
    await wait(1000)
    const said = () => document.querySelector('[aria-live]')!.textContent
    screen.getByRole('button', { name: /About 3%/ }).focus()
    fireEvent.keyDown(window, { key: 'b' })
    expect(said()).toContain('About 3%')
    expect(screen.getByRole('button', { name: /About 10%/ })).toHaveFocus()
    fireEvent.keyDown(window, { key: 'd' })
    expect(said()).toContain('About 25%')
    expect(said()).not.toContain('About 3%')
    expect(screen.getByRole('button', { name: /About 10%/ })).toHaveFocus()
  })

  it('takes as long as it takes', async () => {
    const { onAnswer } = ask()
    await wait(600000)
    expect(onAnswer).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Less than 1%'))
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true)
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
})
