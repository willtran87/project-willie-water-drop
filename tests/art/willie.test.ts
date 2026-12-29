import { describe, expect, it } from 'vitest'
import { renderWillie, WILLIE_FRAMES, WILLIE_HEIGHT, WILLIE_WIDTH } from '../../src/art/willie'

const poses = Object.keys(WILLIE_FRAMES) as (keyof typeof WILLIE_FRAMES)[]

describe('Willie', () => {
  it.each(poses)('fits in his frame whatever he does (%s)', pose => {
    for (let frame = 0; frame < WILLIE_FRAMES[pose]; frame++) {
      const { data, width, height } = renderWillie(pose, frame)
      expect([width, height]).toEqual([WILLIE_WIDTH, WILLIE_HEIGHT])
      const isPainted = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 0
      const cutOff = [
        ...Array.from({ length: width }, (_, x) => [x, 0]),
        ...Array.from({ length: height }, (_, y) => [[0, y], [width - 1, y]]).flat(),
      ].filter(([x, y]) => isPainted(x, y))
      expect([frame, cutOff]).toEqual([frame, []])
    }
  })

  it.each(poses.filter(pose => WILLIE_FRAMES[pose] > 1))('draws something new in every frame (%s)', pose => {
    const drawn = Array.from({ length: WILLIE_FRAMES[pose] }, (_, frame) => renderWillie(pose, frame).data.join())
    expect(new Set(drawn).size).toBe(WILLIE_FRAMES[pose])
  })
})
