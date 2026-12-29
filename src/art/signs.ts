import { LETTERS, smooth } from './alphabet'
import { line, rect, union, type Shape } from './shapes'
import { cylinder, flat, paintSprite, ramp, vertical, type Raster } from './raster'
import { FURNITURE } from './scenery'
import { place } from './toon'

const BOARD = ramp('#e8d9b0', '#fff6dd')
const POST = ramp('#8a6a4a', '#b08c64')
const PAINT = ramp('#26427c')
const NAIL = ramp('#7d8a92')

/** How high the letters are, and how far from one line to the next. */
const [CAPITAL, SPACING] = [16, 20.5]
const [BETWEEN_LETTERS, BETWEEN_WORDS] = [0.6, 6]
const MARGIN = { across: 9, down: 8.5 }
// High enough for the words to be seen over whatever stands on the path
const POST_HEIGHT = 86
/** Room for the outline. */
const EDGE = 3

/** One letter of the game's own alphabet, standing on the line at (x, y). */
function letter(character: string, x: number, y: number): Shape {
  const size = CAPITAL / 100
  const [, ...strokes] = LETTERS[character]
  return union(...strokes.flatMap(stroke => {
    const points = smooth(stroke.map(([px, py, r = 12]) => [x + px * size, y - py * size, r * size] as const))
    return points.slice(1).map(([px, py, r], i) => line(points[i][0], points[i][1], px, py, points[i][2], r))
  }))
}

const widthOf = (words: string) =>
  [...words].reduce((width, character) => width + (character === ' ' ? BETWEEN_WORDS : LETTERS[character][0] * (CAPITAL / 100) + BETWEEN_LETTERS), -BETWEEN_LETTERS)

/** A wooden board on a post, with one or two lines painted on it by hand. */
export function renderRoadSign(text: string): Raster {
  const lines = text.toUpperCase().split('\n')
  const across = Math.max(...lines.map(widthOf)) + 2 * MARGIN.across
  const down = CAPITAL + (lines.length - 1) * SPACING + 2 * MARGIN.down
  const [width, height] = [Math.ceil(across + 2 * EDGE + 2), Math.ceil(down + POST_HEIGHT + EDGE)]
  const middle = width / 2
  // Nobody ever put one up quite straight
  const tilt = ((text.length % 3) - 1) * 0.018
  return paintSprite(width, height, p => {
    p.paint(rect(middle - 2.6, EDGE + down / 2, middle + 2.6, height + 4), POST, cylinder(middle, 3.4))
    p.paint(place(rect(-across / 2, -down / 2, across / 2, down / 2, 3), middle, EDGE + down / 2, tilt), BOARD, vertical(EDGE, EDGE + down, 1, 0.35))
    for (const [i, words] of lines.entries()) {
      let x = middle - widthOf(words) / 2
      const y = EDGE + MARGIN.down + CAPITAL + i * SPACING
      for (const character of words) {
        if (character === ' ') {
          x += BETWEEN_WORDS
          continue
        }
        p.paint(letter(character, x, y + (x - middle) * tilt), PAINT, flat(0), { outline: false })
        x += LETTERS[character][0] * (CAPITAL / 100) + BETWEEN_LETTERS
      }
    }
    for (const side of [-1, 1]) p.paint(rect(middle + side * (across / 2 - 4) - 0.9, EDGE + down / 2 - 0.9, middle + side * (across / 2 - 4) + 0.9, EDGE + down / 2 + 0.9, 0.9), NAIL, flat(0), { outline: false })
  }, FURNITURE)
}
