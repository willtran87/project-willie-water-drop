import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWash, WaterTransitions } from '../../src/components/ui/Water'

vi.mock('../../src/audio/effects', () => ({ play: vi.fn() }))

const change = vi.fn()
const Button = () => {
  const wash = useWash()
  return <button onClick={() => wash(change)}>Carry on</button>
}
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('useWash', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    change.mockClear()
  })
  afterEach(() => vi.useRealTimers())

  it('changes what is on the screen once water covers it, and then drains', async () => {
    const { container } = render(<MemoryRouter><WaterTransitions><Button /></WaterTransitions></MemoryRouter>)
    fireEvent.click(screen.getByText('Carry on'))
    expect(container.querySelector('.water-rising')).toBeInTheDocument()
    await wait(300)
    // Someone holding Enter down can't hold it up, or do it twice
    fireEvent.click(screen.getByText('Carry on'))
    expect(change).not.toHaveBeenCalled()
    await wait(130)
    expect(change).toHaveBeenCalledOnce()
    await wait(80)
    expect(container.querySelector('.water-draining')).toBeInTheDocument()
    await wait(700)
    expect(container.querySelector('.water')).not.toBeInTheDocument()
    expect(change).toHaveBeenCalledOnce()
  })

  it('waits for the water of the last change to drain before it rises again', async () => {
    const { container } = render(<MemoryRouter><WaterTransitions><Button /></WaterTransitions></MemoryRouter>)
    fireEvent.click(screen.getByText('Carry on'))
    await wait(430)
    await wait(80)
    expect(container.querySelector('.water-draining')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Carry on'))
    expect(container.querySelector('.water-draining')).toBeInTheDocument()
    await wait(650)
    expect(container.querySelector('.water-rising')).toBeInTheDocument()
    expect(change).toHaveBeenCalledOnce()
    await wait(430)
    expect(change).toHaveBeenCalledTimes(2)
  })

  it('changes it right away while water still hides everything', async () => {
    const { container } = render(<MemoryRouter><WaterTransitions><Button /></WaterTransitions></MemoryRouter>)
    fireEvent.click(screen.getByText('Carry on'))
    await wait(425)
    expect(container.querySelector('.water-full')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Carry on'))
    await wait(5)
    expect(change).toHaveBeenCalledTimes(2)
    expect(container.querySelector('.water-rising')).not.toBeInTheDocument()
  })

  it('changes it at once where there is no water', () => {
    render(<Button />)
    fireEvent.click(screen.getByText('Carry on'))
    expect(change).toHaveBeenCalledOnce()
  })
})
