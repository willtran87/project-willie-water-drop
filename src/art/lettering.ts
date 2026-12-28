import { rect, union, type Shape } from './shapes'
import { paintSprite, ramp, rounded, type Raster } from './raster'

const GLYPHS: Record<string, readonly string[]> = {
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
}

/** Block letters that look filled with water. */
export function renderTitle(text: string): Raster {
  const water = ramp('#1a4fa8', '#2f7fdc', '#58aef2', '#97d6fb', '#e4f7ff')
  const block = 6
  const advance = block * 6
  return paintSprite(text.length * advance + 6, block * 7 + 12, (p, raster) => {
    ;[...text].forEach((letter, i) => {
      const rows = GLYPHS[letter]
      if (!rows) return
      const left = 6 + i * advance
      const columns = [...rows[0]].map((_, x) => rows.map(row => row[x]).join(''))
      // Join blocks into strokes both ways, so the shading has no seams
      const strokes = (lines: readonly string[], toShape: (at: number, from: number, to: number) => Shape) =>
        lines.flatMap((cells, at) => [...cells.matchAll(/#+/g)].map(run => toShape(at, run.index, run.index + run[0].length)))
      const shape = union(
        ...strokes(rows, (y, from, to) => rect(left + from * block, 5 + y * block, left + to * block, 5 + (y + 1) * block)),
        ...strokes(columns, (x, from, to) => rect(left + x * block, 5 + from * block, left + (x + 1) * block, 5 + to * block)),
      )
      p.paint(shape, water, (x, y, d, s) => rounded(3)(x, y, d, s) * 0.55 + 0.52 - (y / 48) * 0.45 + Math.sin(x / 7 + y / 4) * 0.06)
    })
    raster.outline(0.2)
    raster.halo()
  })
}
