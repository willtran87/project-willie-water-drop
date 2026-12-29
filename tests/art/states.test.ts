import { describe, expect, it } from 'vitest'
import { renderState, STATE_FRAMES, type StatePose } from '../../src/art/states'
import { WILLIE_HEIGHT, WILLIE_WIDTH } from '../../src/art/willie'

const poses = Object.keys(STATE_FRAMES) as StatePose[]

describe.each(['ice', 'steam'] as const)('Willie as %s', state => {
  it.each(poses)('fits in his frame, and moves (%s)', pose => {
    const drawn = Array.from({ length: STATE_FRAMES[pose] }, (_, frame) => renderState(state, pose, frame))
    for (const [frame, { data, width, height }] of drawn.entries()) {
      expect([width, height]).toEqual([WILLIE_WIDTH, WILLIE_HEIGHT])
      const isPainted = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 0
      const edge = [...Array.from({ length: width }, (_, x) => [x, 0]), ...Array.from({ length: height }, (_, y) => [[0, y], [width - 1, y]]).flat()]
      expect([frame, edge.filter(([x, y]) => isPainted(x, y))]).toEqual([frame, []])
    }
    expect(new Set(drawn.map(({ data }) => data.join())).size).toBe(drawn.length)
  })
})
