import { circle, drop, ellipse, intersect, line, meld, oval, polygon, rect, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rounded, vertical, type Painter, type Raster } from './raster'
import { asIs, BOSS_FRAMES, paintFace, phaseOf, twinkle, type Mood } from './boss'
import { hose, INK, inked, stroke } from './toon'

// The Phantom Flusher: a toilet that runs all night, and has haunted the water bill for years.

const WHITE = ramp('#ffffff')
const PORCELAIN = ramp('#8f9fcb', '#d5dff4', '#ffffff')
const CHROME = ramp('#5b6780', '#a3b0c2', '#f4f8fb')
const DARK = ramp('#2b2f56')
const TONGUE = ramp('#ee6f63')
const WATER = ramp('#a9b6d8', '#dfe7f7', '#ffffff')
const LIDS = ramp('#b9c6e6')

export const FLUSHER = { width: 230, height: 266, middle: 115 }

const TANK = rect(43, 26, 187, 116, 14)
// The water in him stands here, and his mouth is around it
const BOWL: Point = [106, 150]
const MOUTH: Record<Mood, number> = { cheeky: 17, giggling: 25, tired: 20, squeezed: 7, fixed: 0 }

/** Where his feet would be, he has a tail that waves in the wind. */
function tail(phase: number): Shape {
  const sway = 12 * Math.sin(phase)
  const wave = 8 * Math.cos(phase)
  return meld(20,
    hose([112, 176], [118 + wave, 222], [146 + sway, 250], 46, 7),
    hose([98, 190], [88 + wave, 226], [104 + sway * 0.8, 252], 30, 5),
    hose([136, 184], [160 + wave, 206], [184 + sway * 0.7, 236], 26, 4),
  )
}

function paintTank(p: Painter, mood: Mood, phase: number) {
  inked(p, TANK, PORCELAIN, (x, y) => 0.95 - ((x - 43) / 144) * 0.45 - ((y - 26) / 90) * 0.25, 2.8)
  p.paint(line(56, 42, 56, 92, 3.4, 2), WHITE, flat(0), { alpha: 0.85 })
  // Only asleep does he have a mouth up here as well
  paintFace(p, mood, phase, mood === 'fixed' ? { eyes: [106, 58], mouth: [106, 82], lids: LIDS } : { eyes: [106, 78], size: 1.12, lids: LIDS })
  // The lid, which is what Willie lands on
  inked(p, rect(31, 6, 199, 29, 9), PORCELAIN, vertical(4, 30, 1, 0.35), 2.8)
  p.paint(line(46, 13, 132, 13, 2.2), WHITE, flat(0), { alpha: 0.9 })
  // He flushes himself when he laughs
  const down = mood === 'giggling' ? 0.5 + 0.4 * Math.sin(phase) : mood === 'squeezed' ? 0.9 : 0
  const [hx, hy] = [174, 50]
  inked(p, line(hx, hy, hx + 26 * Math.cos(down), hy + 26 * Math.sin(down), 5, 6.4), CHROME, rounded(6), 1.9)
  inked(p, circle(hx, hy, 7.5), CHROME, ball(hx, hy, 9, 9), 1.9)
}

function paintFlusher(p: Painter, mood: Mood, frame: number) {
  const phase = phaseOf(frame)
  const isFixed = mood === 'fixed'
  const [bx, by] = BOWL
  const bowl = ellipse(bx, by + 14, 74, 42)
  if (isFixed) {
    inked(p, polygon([[74, 176], [152, 176], [146, 238], [168, 264], [58, 264], [80, 238]], 6), PORCELAIN, cylinder(112, 56), 2.8)
  }
  const lower = isFixed ? bowl : meld(24, bowl, tail(phase))
  inked(p, lower, PORCELAIN, (x, y) => 0.98 - ((x - 30) / 170) * 0.4 - Math.max(0, (y - 150) / 110) * 0.45, 2.8)
  paintTank(p, mood, phase)

  if (isFixed) {
    // The seat is down, and he is fast asleep
    inked(p, oval(bx, by, 78, 19), PORCELAIN, vertical(by - 19, by + 19, 1, 0.4), 2.6)
    for (const [i, [x, y, size]] of ([[204, 104, 6], [216, 82, 9]] as const).entries()) {
      const up = 3 * Math.sin(phase + i)
      stroke(p, asIs, [[x - size, y - up - size], [x + size, y - up - size], [x - size, y - up + size], [x + size, y - up + size]], 2.2)
    }
    twinkle(p, phase, [[22, 58, 12], [28, 196, 9], [198, 214, 11]])
    return
  }
  const open = MOUTH[mood] + (mood === 'squeezed' ? 0 : 2 * Math.sin(phase))
  // The seat makes a fine pair of lips
  inked(p, oval(bx, by, 72, open + 14), PORCELAIN, vertical(by - open - 14, by + open + 14, 1, 0.45), 2.6)
  const throat = oval(bx, by, 57, open)
  inked(p, throat, DARK, flat(0), 1.8)
  if (mood === 'giggling' || mood === 'tired') p.paint(ellipse(bx - 4, by + open, 30, open * 0.7), TONGUE, flat(0), { clip: throat })
  if (mood === 'tired') {
    for (const [i, [x, y]] of ([[34, 60], [206, 88]] as const).entries()) {
      const fall = ((frame + i * 3) % BOSS_FRAMES) * 2.4
      inked(p, drop(x, y + fall, 5.4, y + fall - 12), WATER, flat(0.8), 1.2)
    }
  }
}

export const renderFlusher = (mood: Mood, frame: number): Raster =>
  paintSprite(FLUSHER.width, mood === 'fixed' ? 274 : FLUSHER.height, p => paintFlusher(p, mood, frame), { wash: 0.3 })

export const renderFlusherPortrait = (mood: Mood): Raster => renderFlusher(mood, 1)

/** The water he loses, painted white so that it takes on any color. It lies over the rest of him. */
export const renderFlusherWater = (frame: number): Raster => paintSprite(FLUSHER.width, FLUSHER.height, p => {
  const phase = phaseOf(frame)
  const [bx, by] = BOWL
  const wobble = 2 * Math.sin(phase)
  const pool = intersect(oval(bx, by + 5, 53, 11), rect(0, by - 1 + wobble * 0.4, 230, 300))
  const run = hose([bx - 44, by + 7], [bx - 74 + wobble, by + 16], [bx - 60 - wobble, by + 118], 9, 5)
  inked(p, run, WATER, rounded(8), 1.8)
  inked(p, pool, WATER, vertical(by - 6, by + 16, 1, 0.3), 1.6)
  for (let i = 0; i < 3; i++) {
    const down = ((frame / BOSS_FRAMES + i / 3) % 1) * 84
    p.paint(ellipse(bx - 62, by + 28 + down, 1.8, 7), WHITE, flat(0), { alpha: 0.85, clip: run })
  }
})

/** One drop of the trail, white for the same reason. */
export const renderDyeDrop = (): Raster => paintSprite(36, 44, p => {
  inked(p, drop(18, 28, 13, 4, 0, 0.4), WATER, ball(15, 25, 17, 20), 2)
  p.paint(ellipse(13, 26, 2.7, 4.6), WHITE)
})

export const MIST = { width: 250, height: 48, line: 26 }

/** He doesn't need a hole to come up through. */
export const renderMist = (): Raster => paintSprite(MIST.width, MIST.height, p => {
  const puffs = ([[36, 30, 18], [70, 26, 21], [108, 29, 22], [146, 26, 22], [184, 29, 20], [216, 31, 16]] as const).map(([x, y, r]) => ellipse(x, y, r * 1.25, r * 0.72))
  const mist = union(...puffs)
  p.paint(mist, ramp('#b4c2ee', '#f2f6ff'), vertical(10, 46, 1, 0), { alpha: 0.88, outline: { color: INK[0], weight: 1.4 } })
  for (const [x, y] of [[62, 28], [130, 32], [190, 28]]) p.paint(hose([x - 14, y], [x - 2, y - 9], [x + 9, y + 1], 1.4), PORCELAIN, flat(0), { alpha: 0.8 })
})
