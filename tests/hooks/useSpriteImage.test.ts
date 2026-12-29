import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSpriteImage } from '../../src/art/canvas'
import { useSpriteImage } from '../../src/hooks/useSpriteImage'

vi.mock('../../src/art/canvas', () => ({
  getSpriteImage: () => undefined,
  createSpriteImage: vi.fn((name: string) => ({ url: name, width: 1, height: 1 })),
}))
const drawn = () => vi.mocked(createSpriteImage).mock.calls.map(([name]) => name)
const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 50)))

describe('useSpriteImage', () => {
  beforeEach(() => { vi.mocked(createSpriteImage).mockClear() })

  it('draws a sprite once for everything that shows it', async () => {
    const [first, second] = [renderHook(() => useSpriteImage('bench')), renderHook(() => useSpriteImage('bench'))]
    await settle()
    expect(drawn()).toEqual(['bench'])
    expect([first, second].map(({ result }) => result.current?.url)).toEqual(['bench', 'bench'])
  })

  it('skips sprites for a page that has been left, and still draws the next one', async () => {
    const left = renderHook(() => useSpriteImage('truck'))
    left.unmount()
    renderHook(() => useSpriteImage('hydrant'))
    await settle()
    expect(drawn()).toEqual(['hydrant'])

    // Coming back asks for it again
    const { result } = renderHook(() => useSpriteImage('truck'))
    await settle()
    expect(result.current?.url).toBe('truck')
  })
})
