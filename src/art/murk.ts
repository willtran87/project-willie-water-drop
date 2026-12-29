import { circle, clamp, drop, ellipse, intersect, line, meld, oval, polygon, rect, union, type Point, type Shape } from './shapes'
import { ball, cylinder, flat, paintSprite, ramp, rgb, rounded, vertical, type Painter, type Raster } from './raster'
import { BOSS_FRAMES, paintFace, phaseOf, through, twinkle, type Mood } from './boss'
import { createRandom } from './noise'
import { hose, INK, inked } from './toon'

// The Murk: a grumpy lump of cloudy water. The water is painted clean, and the game colours it by how dirty it still is.

const WHITE = ramp('#ffffff')
const WATER = ramp('#7fb8de', '#c4e5f7', '#ffffff')
const LIDS = ramp('#6d6a4c')
const DIRT = ramp('#4b3d25', '#6f5c38')
const STEEL = ramp('#5b6780', '#a3b0c2', '#eef3f6')
const BLUE = ramp('#1d4f9c', '#3f7fd6', '#8fbcf4')
const RED = ramp('#8a1f27', '#d23a35', '#f0705c')
const GLASS = ramp('#a9d4ea', '#e6f7fd', '#ffffff')
const SAND = ramp('#b98a4a', '#e3bd77')
const GRAVEL = ramp('#6d7383', '#a5abb8')

export const MURK = { width: 240, height: 230, middle: 120 }

/** All of it, slopping from side to side. */
function outline(phase: number): Shape {
  const [slop, swell] = [5 * Math.sin(phase), 3 * Math.cos(phase)]
  return union(
    meld(14,
      ellipse(118 + slop * 0.5, 122 - swell, 92 + swell, 84 + swell),
      ellipse(120, 214, 114 - swell, 50),
      // A crest that never quite breaks
      hose([112 + slop, 48], [108 + slop, 2], [152 + slop * 1.6, 12 + swell], 13, 4.5),
    ),
    // And some of it in the air
    drop(184 + slop, 30 - swell, 8, 14 - swell, 4, 0.5),
    circle(202 + slop, 54 + swell, 4.6),
  )
}

function paintWater(p: Painter, frame: number, colors = WATER) {
  const phase = phaseOf(frame)
  const body = outline(phase)
  inked(p, body, colors, ball(112, 118, 130, 150), 2.8)
  // Light along the top, and ripples further down
  p.paint(line(48, 108, 62, 78, 5, 3), WHITE, flat(0), { alpha: 0.75, clip: body })
  p.paint(circle(43, 124, 3.6), WHITE, flat(0), { alpha: 0.75, clip: body })
  for (const [y, x, wide] of [[176, 74, 30], [194, 148, 38], [208, 88, 26]]) {
    const drift = 6 * Math.sin(phase + y)
    p.paint(hose([x - wide + drift, y], [x + drift, y + 9], [x + wide + drift, y], 1.8), colors, flat(0), { alpha: 0.8, clip: body })
  }
}

function paintSpecks(p: Painter, frame: number) {
  const phase = phaseOf(frame)
  const within = outline(phase)
  const random = createRandom(23)
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [random.between(36, 204), random.between(40, 214), random.between(1.4, 4.2)]
    const at = i * 1.7
    p.paint(ellipse(x + 4 * Math.sin(phase + at), y + 3 * Math.cos(phase + at), r * 1.2, r), DIRT, flat(i % 2), { alpha: 0.75, clip: within })
  }
  // And whatever else was lying around
  for (const [x, y, tilt] of [[58, 150, 0.5], [186, 132, -0.6], [160, 186, 0.2]]) {
    p.paint(line(x, y + 3 * Math.sin(phase + x), x + 17 * Math.cos(tilt), y + 17 * Math.sin(tilt) + 3 * Math.sin(phase + x), 1.7, 1), DIRT, flat(0), { alpha: 0.9, clip: within })
  }
}

const FACE = { eyes: [112, 94] as Point, mouth: [110, 148] as Point, size: 1.15, cheeks: 38, lids: LIDS }

/** Clean at last: a tall glass of water. */
function paintGlass(p: Painter, frame: number) {
  const phase = phaseOf(frame)
  const glass = polygon([[56, 14], [184, 14], [170, 208], [70, 208]], 5)
  inked(p, glass, GLASS, cylinder(120, 70), 2.8)
  const level = 44 + 1.5 * Math.sin(phase)
  const water = intersect(polygon([[60, 14], [180, 14], [167, 200], [73, 200]], 2), rect(40, level, 200, 214))
  p.paint(water, ramp('#4f9fe0', '#8fcdf5', '#d6f1ff'), vertical(level, 206, 0.95, 0.15))
  p.paint(intersect(oval(120, level, 61, 6), glass), ramp('#d6f1ff'), flat(0))
  for (let i = 0; i < 7; i++) {
    const rise = ((frame / BOSS_FRAMES + i * 0.37) % 1)
    p.paint(circle(82 + ((i * 29) % 78), 196 - rise * 140, 2 + (i % 3)), WHITE, flat(0), { alpha: 0.7 * (1 - rise), clip: water })
  }
  p.paint(line(72, 34, 82, 182, 4, 2.6), WHITE, flat(0), { alpha: 0.8 })
  paintFace(p, 'fixed', phase, { eyes: [120, 104], mouth: [120, 142], lids: LIDS })
  twinkle(p, phase, [[42, 48, 13], [202, 78, 15], [196, 26, 9]])
}

export const renderMurkWater = (frame: number): Raster => paintSprite(MURK.width, MURK.height, p => paintWater(p, frame), { wash: 0.35 })
export const renderMurkSpecks = (frame: number): Raster => paintSprite(MURK.width, MURK.height, p => paintSpecks(p, frame))
/** Only its face, until it is clean. */
export const renderMurk = (mood: Mood, frame: number): Raster => paintSprite(MURK.width, MURK.height, p => {
  if (mood === 'fixed') paintGlass(p, frame)
  else paintFace(p, mood, phaseOf(frame), FACE)
})

export const renderMurkPortrait = (mood: Mood): Raster => paintSprite(MURK.width, 222, p => {
  if (mood === 'fixed') {
    paintGlass(p, 1)
    return
  }
  const within = rect(-10, -10, 250, 219)
  const clipped = p.at(0, 0, 1, within)
  paintWater(clipped, 1, through(WATER, rgb('#9fa468')))
  paintSpecks(clipped, 1)
  paintFace(p, mood, 1, FACE)
}, { wash: 0.35 })

export const POOL = { width: 250, height: 46, line: 22 }

/** The puddle it stands in. Its near edge hides where the rest of it is. */
export const renderPool = (): Raster => paintSprite(POOL.width, POOL.height, p => {
  const puddle = union(oval(125, 26, 116, 14), oval(82, 31, 52, 11), oval(176, 30, 50, 10))
  const near = intersect(puddle, rect(0, 20, 250, 46))
  inked(p, near, WATER, vertical(18, 44, 0.75, 0.2), 2)
  for (const [x, y, wide] of [[70, 32, 22], [140, 36, 26], [196, 30, 16]]) p.paint(ellipse(x, y, wide, 1.8), WHITE, flat(0), { alpha: 0.6 })
}, { wash: 0.35 })

const WAVE_FRAMES = 6
export const WAVE = { short: 124, long: 226, height: 58, frames: WAVE_FRAMES }

/** A wave on its way down the path, with a crest for every so much of its length. */
export const renderWave = (width: number, frame: number): Raster => paintSprite(width, WAVE.height, p => {
  const phase = phaseOf(frame, WAVE_FRAMES)
  const crests = Math.round(width / 76)
  const curls = Array.from({ length: crests }, (_, i) => {
    const x = width * ((i + 0.46) / crests)
    const up = 3.5 * Math.sin(phase + i * 1.9)
    return { x, up, curl: hose([x + 14, 46], [x + 4, -6 - up], [x - 22, 24 - up], 14, 4) }
  })
  const base = intersect(ellipse(width / 2, 56, width / 2 - 5, 24), rect(0, 20, width, 55))
  const wave = intersect(meld(12, base, ...curls.map(({ curl }) => curl)), rect(0, 0, width, 55))
  inked(p, wave, WATER, vertical(4, 56, 1, 0.1), 2.4)
  for (const { x, up } of curls) {
    // Foam where it curls over
    for (const [dx, dy, r] of [[-23, 25, 5], [-15, 17, 4.4], [-28, 33, 3]]) inked(p, circle(x + dx, dy - up, r), WHITE, flat(0), 1.1)
    p.paint(hose([x + 12, 48], [x + 6, 18 - up], [x - 6, 20 - up], 1.8, 0.8), WHITE, flat(0), { alpha: 0.65, clip: wave })
  }
  for (let i = 0; i < width / 18; i++) p.paint(circle(16 + ((i * 37) % (width - 32)), 40 + ((i * 7) % 11), 1.9), DIRT, flat(0), { alpha: 0.55, clip: wave })
}, { wash: 0.35 })

/** One of the machines. `deck` is how far it is below the top of its plunger, which is `reach` wide to each side. */
export const STATION = { width: 180, height: 100, deck: 24, reach: 62 }

/** Lime that makes the dirt sink, sand to filter the water, or chlorine. */
export const renderMachine = (kind: number): Raster => paintSprite(STATION.width, STATION.height, p => {
  const cx = STATION.width / 2
  // Where it comes out, on the side The Murk is on
  inked(p, hose([132, 40], [156, 38], [160, 14], 10, 9), STEEL, rounded(9), 2.2)
  inked(p, rect(145, 4, 175, 15, 4), STEEL, cylinder(160, 16), 2)
  inked(p, rect(cx - 52, 4, cx + 52, 110, 16), BLUE, cylinder(cx, 58), 2.6)
  inked(p, rect(cx - 58, 3, cx + 58, 16, 5), STEEL, cylinder(cx, 62), 2.2)
  for (const x of [-44, -22, 0, 22, 44]) p.paint(circle(cx + x, 9.5, 2), STEEL, flat(0))

  const pane = circle(cx, 56, 31)
  inked(p, circle(cx, 56, 36), STEEL, ball(cx, 56, 42, 42), 2.2)
  inked(p, pane, WATER, vertical(26, 88, 0.9, 0.4), 1.8)
  if (kind === 0) {
    for (const [x, y, r] of [[-15, 40, 4], [2, 34, 3], [15, 45, 4.6], [-5, 53, 5]]) {
      inked(p, union(circle(cx + x, y, r), circle(cx + x + r, y + 1, r * 0.8)), DIRT, flat(1), 1.1)
      p.paint(line(cx + x, y - r - 9, cx + x, y - r - 3, 1), INK, flat(0), { alpha: 0.5, clip: pane })
    }
    p.paint(union(ellipse(cx, 86, 34, 14), ellipse(cx - 12, 78, 14, 8), ellipse(cx + 14, 79, 13, 7)), DIRT, vertical(70, 90, 1, 0), { clip: pane })
  } else if (kind === 1) {
    for (const [top, colors] of [[42, SAND], [58, GRAVEL], [73, STEEL]] as const) p.paint(rect(cx - 40, top, cx + 40, 100), colors, flat(0.55), { clip: pane })
    const random = createRandom(9)
    for (let i = 0; i < 40; i++) {
      const y = random.between(44, 86)
      p.paint(circle(cx + random.between(-30, 30), y, y < 58 ? 1.1 : y < 73 ? 2.4 : 3.6), y < 58 ? SAND : y < 73 ? GRAVEL : STEEL, flat(y < 73 ? 0 : 1), { clip: pane })
    }
    for (const y of [42, 58, 73]) p.paint(line(cx - 34, y, cx + 34, y, 1), INK, flat(0), { clip: pane })
  } else {
    inked(p, drop(cx, 64, 15, 32), BLUE, ball(cx, 62, 20, 24), 1.8)
    p.paint(ellipse(cx - 6, 60, 2.6, 5), WHITE, flat(0), { alpha: 0.9 })
    twinkle(p, 1.2, [[cx - 18, 44, 7], [cx + 19, 50, 8], [cx + 13, 76, 6]])
  }
  p.paint(line(cx - 19, 42, cx - 8, 32, 2.4, 1.6), WHITE, flat(0), { alpha: 0.8, clip: pane })
}, { wash: 0.35 })

export const PLUNGER = { width: 136, height: 46 }

/** What Willie lands on. */
export const renderPlunger = (): Raster => paintSprite(PLUNGER.width, PLUNGER.height, p => {
  inked(p, rect(56, 14, 80, 54), STEEL, cylinder(68, 13), 2.2)
  inked(p, rect(6, 3, 130, 21, 8.5), RED, (x, y) => clamp(0.85 - (y - 3) / 30 - Math.abs(x - 58) / 190), 2.4)
  p.paint(line(18, 8, 74, 8, 1.8), WHITE, flat(0), { alpha: 0.7 })
}, { wash: 0.3 })
