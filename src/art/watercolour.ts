import { createRandom } from './noise'

// The backgrounds of old cartoons were painted in watercolour on rough paper, and the characters
// were laid over them in ink. These are the marks that paper and water leave on a painting.

/** How many units the marks go on for before they repeat, in both directions. Every tiling layer is a multiple of it. */
export const PAPER = 256
const PER_UNIT = 2
export const PAPER_PIXELS = PAPER * PER_UNIT

export interface Watercolour {
  /** How far a brush strays from the line, in units. */
  strayX: Float32Array
  strayY: Float32Array
  /** How much lighter or darker the paint has dried, around 0. */
  tone: Float32Array
}

/** Smooth noise around 0 that repeats after `cells` steps in both directions. Adds itself to `sheet`. */
function mottle(sheet: Float32Array, cells: number, strength: number, seed: number) {
  const random = createRandom(seed)
  const lattice = Float32Array.from({ length: cells * cells }, () => (random.next() - 0.5) * 2 * strength)
  // Where each pixel falls between two points of the lattice, which is the same for rows and columns
  const from = new Int32Array(PAPER_PIXELS)
  const to = new Int32Array(PAPER_PIXELS)
  const part = new Float32Array(PAPER_PIXELS)
  for (let i = 0; i < PAPER_PIXELS; i++) {
    const at = (i / PAPER_PIXELS) * cells
    const t = at - Math.floor(at)
    from[i] = Math.floor(at)
    to[i] = (from[i] + 1) % cells
    part[i] = t * t * (3 - 2 * t)
  }
  for (let y = 0; y < PAPER_PIXELS; y++) {
    const [above, below, down] = [from[y] * cells, to[y] * cells, part[y]]
    for (let x = 0; x < PAPER_PIXELS; x++) {
      const across = part[x]
      const top = lattice[above + from[x]] * (1 - across) + lattice[above + to[x]] * across
      const bottom = lattice[below + from[x]] * (1 - across) + lattice[below + to[x]] * across
      sheet[y * PAPER_PIXELS + x] += top * (1 - down) + bottom * down
    }
  }
}

let marks: Watercolour | undefined

/** The same for every painting, and worked out once by each thread. */
export function watercolour(): Watercolour {
  if (marks) return marks
  const sheet = () => new Float32Array(PAPER_PIXELS * PAPER_PIXELS)
  marks = { strayX: sheet(), strayY: sheet(), tone: sheet() }
  mottle(marks.strayX, 18, 1.1, 1)
  mottle(marks.strayY, 18, 1.1, 2)
  mottle(marks.strayY, 64, 0.35, 3)
  // Broad washes, smaller blooms, then the grain of the paper
  mottle(marks.tone, 5, 0.07, 4)
  mottle(marks.tone, 14, 0.07, 5)
  mottle(marks.tone, 150, 0.045, 6)
  mottle(marks.tone, PAPER_PIXELS, 0.04, 7)
  return marks
}

/** Where the marks for a point are kept. */
export const onPaper = (x: number, y: number) =>
  ((y * PER_UNIT) & (PAPER_PIXELS - 1)) * PAPER_PIXELS + ((x * PER_UNIT) & (PAPER_PIXELS - 1))
