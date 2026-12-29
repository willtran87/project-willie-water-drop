import { circle, drop, ellipse, intersect, line, polygon, rect, union, type Point } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rounded, vertical, type Painter, type Raster } from './raster'
import { createRandom } from './noise'
import { hose, INK, inked, openMouth, pieEye, place, star, stroke, type Pin } from './toon'

// Drippy, the leaky faucet at the end of the first stop. He isn't wicked, only badly in need of a new washer.

const TAU = Math.PI * 2
const WHITE = ramp('#ffffff')
const BRASS = ramp('#8a5516', '#d79a34', '#ffe08a')
const BRASS_SHADE = ramp('#5f3a12')
const RUST = ramp('#a5562b')
const RED = ramp('#8a1f27', '#d23a35', '#f0705c')
const STEEL = ramp('#5b6780', '#a3b0c2', '#eef3f6')
const BLUSH = ramp('#e8674f')
const WATER = ramp('#2f86d8', '#6fbdf3', '#d9f2ff')
const SOIL = ramp('#4a3228', '#7a5540', '#a5795a')
const PAVING = ramp('#7d7f8c', '#b9bac0', '#e4e2dc')

const asIs: Pin = shape => shape

/**
 * Where everything is on his picture. The handle is a picture of its own, so that it can turn. It goes in at `neck`,
 * the water comes out at `mouth`, and below `foot` there is only pipe.
 */
export const DRIPPY = { width: 250, height: 236, middle: 160, neck: 30, mouth: [58, 158] as Point, foot: 206 }
/** Seen from the side. `top` is what Willie lands on, and `reach` is how far it sticks out. */
export const HANDLE = { width: 196, height: 84, top: 6, bar: 20, reach: 88 }

export type DrippyMood = 'cheeky' | 'giggling' | 'tired' | 'squeezed' | 'fixed'
export const DRIPPY_FRAMES = 6
export const HANDLE_FRAMES = 6

const EYES: Point = [150, 80]

function paintEyes(p: Painter, mood: DrippyMood, phase: number) {
  const [x, y] = EYES
  const swing = Math.sin(phase)
  for (const side of [-1, 1]) {
    const ex = x + side * 15.5
    if (mood === 'giggling' || mood === 'fixed') {
      // Screwed up with laughter, or closed because at last he can
      const [up, wide] = mood === 'giggling' ? [10 + 1.5 * swing, 11] : [7, 11]
      stroke(p, asIs, [[ex - wide, y + 5], [ex - wide * 0.55, y + 5 - up * 0.8], [ex, y + 5 - up], [ex + wide * 0.55, y + 5 - up * 0.8], [ex + wide, y + 5]], 2)
      continue
    }
    const eye = {
      cheeky: { rx: 13, ry: 18.5, pupil: 2, lookX: -5, lookY: 3.5 + swing, lid: 0.24 },
      tired: { rx: 13, ry: 18, pupil: 1.9, lookX: -1 + 2 * swing, lookY: -5, lid: 0.12 },
      squeezed: { rx: 15, ry: 21, pupil: 1.05, lookX: 0, lookY: 1.5 * swing, lid: 0 },
    }[mood]
    pieEye(p, asIs, ex, y, { ...eye, lidColors: BRASS })
  }
  for (const side of [-1, 1]) {
    // Cross when he is up to something, and up in the middle once he is in trouble
    const [inner, outer] = { cheeky: [-17, -27], giggling: [-15, -22], tired: [-27, -19], squeezed: [-31, -25], fixed: [-16, -13] }[mood]
    stroke(p, asIs, [[x + side * 5, y + inner - swing], [x + side * 15, y + (inner + outer) / 2 - 1.5 - swing], [x + side * 27, y + outer - swing]], 2.5)
  }
}

function paintMouth(p: Painter, mood: DrippyMood, phase: number) {
  const [x, y] = [164, 146]
  const swing = Math.sin(phase)
  if (mood === 'cheeky') openMouth(p, asIs, x, y, 23, 13 + 2 * swing, 6)
  else if (mood === 'giggling') openMouth(p, asIs, x, y - 5, 26, 30 + 5 * swing, 4)
  else if (mood === 'tired') openMouth(p, asIs, x, y + 4, 12, 16 + 4 * swing, -3)
  else if (mood === 'squeezed') {
    // Lips pressed together in a wobbly line
    stroke(p, asIs, Array.from({ length: 9 }, (_, i): Point => [x - 24 + i * 6, y + 6 + (i % 2 ? 4 : -4) * (0.8 + 0.2 * swing)]), 2.2)
  } else {
    stroke(p, asIs, [[x - 24, y - 2], [x - 16, y + 7], [x, y + 12], [x + 16, y + 7], [x + 24, y - 2]], 2.4)
    for (const side of [-1, 1]) stroke(p, asIs, [[x + side * 21, y - 5], [x + side * 28, y - 1]], 1.8)
  }
}

/** Everything but his handle and the pipe he stands on. */
function paintDrippy(p: Painter, mood: DrippyMood, frame: number) {
  const { middle: cx, neck, foot } = DRIPPY
  // It goes limp when he has other things on his mind, which also keeps it out of the way when he is deep in his hole
  const isLimp = mood === 'tired' || mood === 'squeezed'
  const [mx, my] = isLimp ? [cx - 68, 176] : DRIPPY.mouth
  const phase = (frame / DRIPPY_FRAMES) * TAU
  // His cheeks fill up when somebody lands on him
  const puffed = mood === 'squeezed' ? 7 : mood === 'giggling' ? 2 + 2 * Math.sin(phase) : 0

  // The pipe below him, and the nut that holds it
  inked(p, rect(cx - 27, foot - 10, cx + 27, DRIPPY.height + 10), STEEL, cylinder(cx, 28), 2.2)
  // Around the back, before the barrel covers where it starts
  const nose = isLimp ? hose([cx - 28, 122], [mx, 108], [mx, my - 18], 20, 17) : hose([cx - 26, 112], [mx + 4, 92], [mx, my - 18], 21, 17)
  const barrel = rect(cx - 45 - puffed, 48, cx + 45 + puffed, foot - 8, 24)
  inked(p, barrel, BRASS, cylinder(cx, 48 + puffed), 2.8)
  p.paint(ellipse(cx + 20, 190, 34, 16), RUST, flat(0), { alpha: 0.5, clip: barrel })
  p.paint(ellipse(cx + 38, 72, 13, 9), RUST, flat(0), { alpha: 0.42, clip: barrel })
  p.paint(line(cx + 35, 92, cx + 35, 160, 3.4, 2), WHITE, flat(0), { alpha: 0.5, clip: barrel })
  inked(p, rect(cx - 53, foot - 16, cx + 53, foot + 4, 6), BRASS, cylinder(cx, 56), 2.4)
  for (const x of [cx - 26, cx, cx + 26]) p.paint(line(x, foot - 13, x, foot + 1, 0.9), BRASS_SHADE, flat(0), { alpha: 0.7 })

  // The nut his handle goes in at
  const dome = intersect(ellipse(cx, 58, 40, 22), rect(cx - 50, 30, cx + 50, 58))
  inked(p, dome, BRASS, ball(cx, 60, 44, 26), 2.4)
  inked(p, polygon([[cx - 26, neck + 2], [cx + 26, neck + 2], [cx + 30, neck + 11], [cx + 26, neck + 20], [cx - 26, neck + 20], [cx - 30, neck + 11]], 2), BRASS, cylinder(cx, 31), 2.2)
  for (const x of [cx - 11, cx + 11]) p.paint(line(x, neck + 4, x, neck + 18, 0.9), BRASS_SHADE, flat(0), { alpha: 0.7 })

  paintMouth(p, mood, phase)
  for (const side of [-1, 1]) p.paint(ellipse(164 + side * 31, 138, 8, 5.4), BLUSH, flat(0), { alpha: mood === 'fixed' ? 0.75 : 0.45, clip: barrel })

  // His nose is the spout, and it runs
  inked(p, nose, BRASS, rounded(19), 2.8)
  p.paint(isLimp ? hose([cx - 44, 110], [mx - 2, 108], [mx - 8, my - 30], 3, 1.4) : hose([cx - 42, 98], [mx + 6, 84], [mx - 7, my - 34], 3.2, 1.4), WHITE, flat(0), { alpha: 0.7 })
  p.paint(ellipse(mx + 13, my - 40, 6, 11), RUST, flat(0), { alpha: 0.4, clip: nose })
  inked(p, rect(mx - 22, my - 20, mx + 22, my, 4), BRASS, cylinder(mx, 23), 2.4)
  p.paint(ellipse(mx, my - 1.5, 15, 3), INK, flat(0), { alpha: 0.8 })
  paintEyes(p, mood, phase)

  if (mood === 'tired') {
    // Working up a sweat
    for (const [i, [x, y]] of ([[104, 58], [216, 62], [212, 104]] as Point[]).entries()) {
      const fall = ((frame + i * 2) % DRIPPY_FRAMES) * 2.4
      inked(p, drop(x, y + fall, 5, y + fall - 11), WATER, flat(0.7), 1.2)
    }
  } else if (mood === 'fixed') {
    // As good as new
    for (const [i, [x, y, r]] of ([[100, 56, 10], [222, 88, 12], [30, 118, 9]] as const).entries()) {
      const size = r * (0.55 + 0.45 * Math.sin(phase + i * 2.1))
      p.paint(star(x, y, size, 4, 0.3), WHITE, flat(0), { outline: { color: INK[0], weight: 1 } })
    }
  }
}

export const renderDrippy = (mood: DrippyMood, frame: number): Raster =>
  paintSprite(DRIPPY.width, DRIPPY.height, p => paintDrippy(p, mood, frame), { wash: 0.4 })

/** His handle, a sixth of a quarter turn at a time, after which it looks the same again. */
function paintHandle(p: Painter, frame: number) {
  const cx = HANDLE.width / 2
  const y = HANDLE.top + HANDLE.bar / 2
  const turn = (frame / HANDLE_FRAMES) * (Math.PI / 2)
  inked(p, rect(cx - 9, y, cx + 9, HANDLE.height + 8), BRASS, cylinder(cx, 10), 2.2)
  // The thread it is screwed down by
  for (let i = 0; i < 6; i++) p.paint(line(cx - 8, y + 24 + i * 8, cx + 8, y + 21 + i * 8, 1.1), BRASS_SHADE, flat(0), { alpha: 0.75 })
  const arms = [0, 1, 2, 3].map(i => turn + (i * Math.PI) / 2)
  // Whatever points away from us goes first
  for (const angle of arms.sort((a, b) => Math.sin(a) - Math.sin(b))) {
    const [x, near] = [Math.cos(angle), Math.sin(angle)]
    const end: Point = [cx + x * 76, y + near * 5]
    const isFar = near < -0.2
    inked(p, line(cx, y, end[0], end[1], 6.4, 7.4), RED, isFar ? flat(0.1) : rounded(7), 2)
    inked(p, circle(end[0], end[1], 10.4 + near), RED, isFar ? flat(0.2) : ball(end[0], end[1], 12, 12), 2)
    if (!isFar) p.paint(ellipse(end[0] - 3, end[1] - 4, 3, 2), WHITE, flat(0), { alpha: 0.75 })
  }
  inked(p, circle(cx, y, 11), BRASS, ball(cx, y, 13, 13), 2)
  p.paint(star(cx, y, 5.4), BRASS_SHADE, flat(0), { alpha: 0.8 })
}

export const renderHandle = (frame: number): Raster => paintSprite(HANDLE.width, HANDLE.height, p => paintHandle(p, frame), { wash: 0.3 })

/** All of him at once, for the maps and the signs. His handle is loose until he is fixed. */
export const renderPortrait = (mood: DrippyMood): Raster => paintSprite(264, 272, p => {
  const loose = mood === 'fixed' ? 2 : 22
  const top = 272 - DRIPPY.height
  paintHandle(p.at(DRIPPY.middle - HANDLE.width / 2, top + DRIPPY.neck - HANDLE.bar - HANDLE.top - loose), 0)
  paintDrippy(p.at(0, top), mood, 1)
}, { wash: 0.4 })

export const STANDPIPE = { width: 64, height: 270 }

/** The pipe he comes up on. */
export const renderStandpipe = (): Raster => paintSprite(STANDPIPE.width, STANDPIPE.height, p => {
  inked(p, rect(5, -10, 59, STANDPIPE.height + 10), STEEL, cylinder(32, 28), 2.2)
  for (let y = 58; y < STANDPIPE.height; y += 96) inked(p, rect(1.5, y, 62.5, y + 15, 4), STEEL, cylinder(32, 31), 2)
}, { wash: 0.3 })

export const HOLE = { width: 170, height: 50, line: 26 }

/** Where he has come up through the path. It lies in front of him, so its near edge hides his pipe. */
export const renderHole = (): Raster => paintSprite(HOLE.width, HOLE.height, p => {
  const random = createRandom(5)
  const cx = HOLE.width / 2
  // Earth thrown up all around, higher at the ends
  const heap = Array.from({ length: 13 }, (_, i) => {
    const u = i / 6 - 1
    return circle(cx + u * 62, HOLE.line + 6 - 4 * u * u + random.between(-2, 2), 9 + 4 * Math.abs(u) + random.between(-1.5, 1.5))
  })
  inked(p, union(...heap), SOIL, vertical(12, 44, 0.95, 0.1), 2)
  for (let i = 0; i < 16; i++) p.paint(circle(random.between(26, HOLE.width - 26), random.between(24, 40), random.between(0.9, 2)), SOIL, flat(i % 2))
  // And bits of the path itself
  for (const [x, y, size, angle] of [[22, 30, 12, -0.4], [46, 38, 8, 0.5], [118, 37, 9, -0.3], [147, 29, 13, 0.6], [84, 41, 6, 0.1]]) {
    inked(p, place(polygon([[-size, -size * 0.5], [size * 0.7, -size * 0.65], [size, size * 0.3], [-size * 0.6, size * 0.6]], 1.4), x, y, angle), PAVING, vertical(y - size, y + size, 1, 0.2), 1.6)
  }
}, { wash: 0.4 })

export const PLOP = { width: 72, height: 60 }
export const PLOP_FRAMES = 6

/** What he loses, on its way to being wasted. It lands with a bounce and rolls off down the path. */
export const renderPlop = (frame: number): Raster => paintSprite(PLOP.width, PLOP.height, p => {
  const phase = (frame / PLOP_FRAMES) * TAU
  const squash = 1 + 0.1 * Math.sin(phase)
  const [rx, ry] = [23 * squash, 19 / squash]
  const [cx, cy] = [37, PLOP.height - 4 - ry]
  const body = union(ellipse(cx, cy, rx, ry), drop(cx + 6, cy - 2, 13, cy - ry - 10, 8, 0.4))
  inked(p, body, WATER, (x, y) => 0.55 - ((x - cx) / rx) * 0.22 - ((y - cy) / ry) * 0.3, 2.2)
  p.paint(ellipse(cx - 10, cy - ry * 0.5, 5.4, 3), WHITE, flat(0), { alpha: 0.9 })
  for (const side of [-1, 1]) pieEye(p, asIs, cx - 4 + side * 6, cy - 1, { rx: 4.8, ry: 6.6, pupil: 0.85, lookX: -1.6, lookY: 0.4, lidColors: WATER })
  openMouth(p, asIs, cx - 4, cy + 8, 6, 4.4 + Math.sin(phase), 1.4)
  // Ripples where it touches the path
  for (const side of [-1, 1]) p.paint(line(cx + side * (rx + 2), PLOP.height - 4, cx + side * (rx + 8 + 2 * Math.sin(phase)), PLOP.height - 5, 1.6), WATER, flat(1))
})

export const DRIBBLE = { width: 34, height: 44 }

/** The same, while it is still hanging from his nose. */
export const renderDribble = (): Raster => paintSprite(DRIBBLE.width, DRIBBLE.height, p => {
  inked(p, drop(17, 28, 12.5, 3, 0, 0.42), WATER, (x, y) => 0.6 - ((x - 17) / 13) * 0.25 - ((y - 28) / 13) * 0.25, 2)
  p.paint(ellipse(12, 26, 2.6, 4.4), WHITE, flat(0), { alpha: 0.9 })
})

export const CUE = { width: 60, height: 64 }

/** Land here. */
export const renderCue = (): Raster => paintSprite(CUE.width, CUE.height, p => {
  inked(p, polygon([[20, 6], [40, 6], [40, 30], [54, 30], [30, 57], [6, 30], [20, 30]], 2.4), ramp('#e59a1d', '#ffd23f', '#fff1a8'), vertical(6, 57, 1, 0.3), 2.4)
})
