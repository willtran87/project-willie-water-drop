import { circle, clamp, custom, ellipse, intersect, line, polygon, polyline, rect, union, type Point, type Shape } from './shapes'
import { currentDensity, flat, mix, paintSprite, Raster, rgb, vertical, type Painter, type RGB } from './raster'
import { coarsely, createRandom, noise } from './noise'
import { star } from './toon'
import { DAY_INKS } from './palette'
import { PLACES } from './places'
import { curl } from './scenery'
import { PAPER, onPaper, watercolour } from './watercolour'
import { RAIN_SLANT } from './weather'

// Tiling layers use power-of-two sizes so WebGL repeats them without resampling.
const LAYER_WIDTH = 1024
const GROUND_WIDTH = 2048
// Layers are painted past their edges, where watercolour would dry darker
const PAST = 8

/** Works out a terrain outline once per column instead of once per pixel. */
export function profile(width: number, heightAt: (x: number) => number): (x: number) => number {
  const heights = Float32Array.from({ length: width * 2 + 1 }, (_, i) => heightAt(i / 2))
  return x => {
    const at = clamp(x, 0, width) * 2
    const i = Math.min(Math.floor(at), width * 2 - 1)
    return heights[i] + (heights[i + 1] - heights[i]) * (at - i)
  }
}

const below = (width: number, height: number, edge: (x: number) => number): Shape =>
  custom([-PAST, 0, width + PAST, height + PAST], (x, y) => edge(x) - y)

/** Rounded treetops along a line, as the distance they reach above it. */
function treetops(width: number, seed: number, small: number, large: number): (x: number) => number {
  const random = createRandom(seed)
  const crowns: { x: number; r: number }[] = []
  for (let x = 0; x < width - small; x += random.between(small, large) * 1.15) crowns.push({ x, r: random.between(small, large) })
  return profile(width, x => {
    let top = 0
    for (const crown of crowns) {
      // Wrap around, so the layer repeats without a seam
      const away = Math.min(Math.abs(x - crown.x), width - Math.abs(x - crown.x)) / crown.r
      if (away < 1) top = Math.max(top, Math.sqrt(1 - away * away) * crown.r)
    }
    return top
  })
}

export function renderSky(day: number): Raster {
  const { sky, sun, stars } = DAY_INKS[day]
  const height = 480
  // Days 1 to 4 show the lower part of the picture
  const top = day === 5 ? 0 : 80
  // Wet washes laid over each other, which run into one another unevenly
  const drift = coarsely(1200, height, 5, (x, y) => (noise(x / 260, y / 40, day) - 0.5) * 0.2 + (noise(x / 90, y / 20, day + 9) - 0.5) * 0.08)
  return paintSprite(1200, height, p => {
    p.paint(rect(-PAST, -PAST, 1200 + PAST, height + PAST), sky, (x, y) => (y - top) / (height - 130 - top) + drift(x, y))
    const random = createRandom(11)
    for (let i = 0; i < 9; i++) {
      const [x, y, long] = [random.between(0, 1200), top + random.between(20, 250), random.between(130, 320)]
      const streak = ellipse(x, y, long, random.between(5, 15))
      p.paint(streak, [sky[y > top + 130 ? 2 : 1]], flat(0), { alpha: (_x, _y, d) => 0.3 * clamp(-d / 6) })
    }
    if (stars) paintStars(p, sun.color, random)
  }, { wash: 0.5 })
}

function paintStars(p: Painter, color: RGB, random: ReturnType<typeof createRandom>) {
  for (let i = 0; i < 60; i++) {
    const y = random.between(0, 230)
    p.paint(circle(random.between(0, 1200), y, random.between(0.6, 1.2)), [color], flat(0), { alpha: random.between(0.35, 0.95) * (1 - y / 280), dry: true })
  }
  for (let i = 0; i < 7; i++) p.paint(star(random.between(20, 1180), random.between(20, 190), random.between(3, 5.5), 4, 0.24), [color], flat(0), { alpha: 0.85, dry: true })
}

/** The stars of the last stop on their own, for the menus, where the sky is a gradient. */
export const renderStars = (): Raster => paintSprite(1200, 236, p => paintStars(p, DAY_INKS[5].sun.color, createRandom(11)))

/** The marks of watercolour on their own, to lay over a flat colour. Repeats in both directions. */
export function renderPaper(): Raster {
  const density = currentDensity()
  const sheet = new Raster(Math.round(PAPER * density), Math.round(PAPER * density))
  const { tone } = watercolour()
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const dried = tone[onPaper((x + 0.5) / density, (y + 0.5) / density)]
      sheet.blend(x, y, dried < 0 ? PIGMENT : PULP, Math.abs(dried) * (dried < 0 ? 1.1 : 0.7))
    }
  }
  return sheet
}

/** The grain of old film: a patch of specks, darker and lighter than the picture. Repeats in both directions. */
export function renderGrain(): Raster {
  const sheet = new Raster(256, 256)
  const random = createRandom(35)
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const speck = random.between(-1, 1)
      sheet.blend(x, y, speck < 0 ? PIGMENT : PULP, speck * speck * 0.1)
    }
  }
  return sheet
}
const PIGMENT = rgb('#33261c')
const PULP = rgb('#fff6df')

/** River bluffs, with mist gathering at the foot of each range. */
export function renderHills(day: number): Raster {
  const { sky, far, hills, town } = DAY_INKS[day]
  const { relief } = PLACES[day]
  const haze = sky[2]
  const swell = (x: number, seed: number) => noise(x / 256, 0, seed + day, 4) * 0.7 + noise(x / 128, 0, seed + day + 40, 8) * 0.3
  return paintSprite(LAYER_WIDTH, 128, p => {
    const farRidge = profile(LAYER_WIDTH, x => 84 - (0.35 + swell(x, 21) * 0.9) * 78 * relief)
    p.paint(below(LAYER_WIDTH, 128, farRidge), [far, mix(far, haze, 0.55)], (x, y) => (y - farRidge(x)) / 70)
    const random = createRandom(60 + day)
    // Loose strokes that follow the slopes
    for (let i = 0; i < 70; i++) {
      const x = random.between(10, LAYER_WIDTH - 30)
      const y = farRidge(x) + random.between(3, 34)
      p.paint(line(x, y, x + random.between(8, 20), y + random.between(2, 7), 0.9, 0.3), [mix(far, hills, 0.45)], flat(0), { alpha: 0.4 })
    }
    const woods = treetops(LAYER_WIDTH, 5 + day, 3, 7)
    const nearRidge = profile(LAYER_WIDTH, x => 108 - swell(x, 33) * 56 * relief - woods(x) * 0.6)
    p.paint(below(LAYER_WIDTH, 128, nearRidge), [hills, mix(hills, haze, 0.4)], (x, y) => (y - nearRidge(x)) / 60)
    for (let i = 0; i < 120; i++) {
      const x = random.between(10, LAYER_WIDTH - 20)
      const y = nearRidge(x) + random.between(4, 40)
      p.paint(curl(x, y, random.between(2.5, 5)), [mix(hills, town, 0.6)], flat(0), { alpha: 0.38 })
    }
  }, { wash: 1 })
}

type Random = ReturnType<typeof createRandom>

/** Draws one building standing on y = 66 and returns its width. */
const BUILDINGS: Record<'houses' | 'barns' | 'flats', (p: Painter, x: number, random: Random, inks: { roof: RGB; wall: RGB; windows: RGB }) => number> = {
  houses(p, x, random, { roof, wall, windows }) {
    const [w, h] = [random.between(30, 46), random.between(15, 20)]
    const [top, peak] = [56 - h, random.between(9, 12)]
    p.paint(rect(x, top, x + w, 66), [wall])
    p.paint(rect(x + w * 0.72, top - peak, x + w * 0.72 + 4, top), [roof])
    p.paint(polygon([[x - 2.5, top + 0.5], [x + w * 0.5, top - peak], [x + w + 2.5, top + 0.5]], 0.6), [roof])
    for (const at of [0.24, 0.64]) p.paint(rect(x + w * at - 2, top + 4.5, x + w * at + 2, top + 9.5, 0.4), [windows])
    return w
  },
  /** Tall gambrel roofs, some with a silo alongside. */
  barns(p, x, random, { roof, wall, windows }) {
    const w = random.between(32, 42)
    const top = random.between(35, 39)
    if (random.next() < 0.5) {
      p.paint(rect(x + w + 3, top - 14, x + w + 13, 66), [wall, roof], flat(0.35))
      p.paint(intersect(circle(x + w + 8, top - 14, 5), rect(x + w, top - 24, x + w + 16, top - 13.5)), [roof])
    }
    p.paint(polygon([[x, 66], [x, top], [x + w * 0.2, top - 11], [x + w * 0.5, top - 17], [x + w * 0.8, top - 11], [x + w, top], [x + w, 66]]), [wall])
    p.paint(polyline([[x - 2, top + 1.5], [x + w * 0.19, top - 11.5], [x + w * 0.5, top - 18], [x + w * 0.81, top - 11.5], [x + w + 2, top + 1.5]], 1.5), [roof])
    p.paint(rect(x + w * 0.5 - 2.4, top - 9, x + w * 0.5 + 2.4, top - 4, 0.4), [windows])
    return w + 14
  },
  flats(p, x, random, { roof, wall, windows }) {
    const w = random.between(36, 62)
    const top = 52 - 9 * Math.ceil(random.between(1, 3.4))
    p.paint(rect(x, top, x + w, 66), [wall])
    p.paint(rect(x - 1.5, top - 2, x + w + 1.5, top + 0.6), [roof])
    p.paint(rect(x + w * 0.62, top - 6, x + w * 0.62 + 8, top - 1.5), [roof])
    for (let y = top + 3.5; y < 50; y += 9) {
      for (let at = x + 5; at < x + w - 6; at += 8) p.paint(rect(at, y, at + 4, y + 4, 0.3), [windows], flat(0), { alpha: random.between(0.5, 1) })
    }
    return w
  },
}

/** The edge of town: rooftops among the trees. */
export function renderTown(day: number, seed: number): Raster {
  const { town, hills, houses: [roof, wall], windows } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 64, p => {
    const random = createRandom(seed)
    const marks = createRandom(seed + 7)
    const scribble = (tops: (x: number) => number, floor: number, color: RGB, count: number) => {
      for (let i = 0; i < count; i++) {
        const x = marks.between(8, LAYER_WIDTH - 8)
        if (tops(x) > 5) p.paint(curl(x, floor - tops(x) + marks.between(3, 9), marks.between(2, 4)), [color], flat(0), { alpha: 0.5 })
      }
    }
    const back = treetops(LAYER_WIDTH, seed + 1, 12, 24)
    p.paint(below(LAYER_WIDTH, 64, x => 40 - back(x)), [mix(town, hills, 0.45)])
    scribble(back, 40, mix(town, hills, 0.1), 90)
    const inked = p.outlined({ color: mix(town, [30, 24, 34], 0.45), weight: 0.35 })
    const build = BUILDINGS[PLACES[day].buildings]
    for (let x = 40; x < LAYER_WIDTH - 90;) x += build(inked, x, random, { roof, wall, windows }) + random.between(64, 164)
    const front = treetops(LAYER_WIDTH, seed + 2, 7, 15)
    p.paint(below(LAYER_WIDTH, 64, x => 61 - front(x)), [town, mix(town, hills, 0.35)], (x, y) => 1 - (y - 61 + front(x)) / 12)
    scribble(front, 61, mix(town, [30, 24, 34], 0.25), 150)
  }, { wash: 1 })
}

/** Slow water between two banks, catching the light of the sky. */
export function renderRiver(day: number): Raster {
  const { sky, town, sun, lawn } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    const random = createRandom(9)
    p.paint(rect(-PAST, -PAST, LAYER_WIDTH + PAST, 40), [mix(sky[0], town, 0.35), mix(sky[0], sky[1], 0.35)], vertical(0, 28, 0, 1))
    for (let i = 0; i < 90; i++) {
      const y = random.between(5, 27)
      const [x, half] = [random.between(20, LAYER_WIDTH - 20), random.between(3, 7) + y * 0.35]
      p.paint(rect(x - half, y, x + half, y + 1.3, 0.65), [i % 3 ? mix(sky[0], sun.color, 0.6) : town], flat(0), { alpha: 0.55 })
    }
    p.paint(rect(-PAST, 28, LAYER_WIDTH + PAST, 40), [lawn[0]])
  }, { wash: 1 })
}

export function renderRoad(day: number): Raster {
  const { road, path } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    p.paint(rect(-PAST, 0, LAYER_WIDTH + PAST, 40), [mix(road, [40, 50, 70], 0.16), road], vertical(0, 24, 1, 0))
    p.paint(rect(-PAST, 0, LAYER_WIDTH + PAST, 2.2), [mix(road, path[1], 0.7)])
    for (let x = 12; x < LAYER_WIDTH; x += 64) p.paint(rect(x, 8.4, x + 26, 10.4, 0.7), [path[1]], flat(0), { alpha: 0.6 })
  }, { wash: 1 })
}

/** Somewhere for the sky to look at itself. Lies flat on the path, so it is much wider than it is deep. */
export function renderPuddle(day: number): Raster {
  const { sky, path } = DAY_INKS[day]
  return paintSprite(140, 20, p => {
    const pool = union(ellipse(58, 10, 50, 6), ellipse(96, 11.5, 36, 5), ellipse(30, 8.5, 22, 4))
    p.paint(pool, [mix(path[0], sky[0], 0.35)])
    p.paint(intersect(pool, ellipse(66, 12, 64, 7)), [mix(sky[1], sky[0], 0.4), mix(sky[2], sky[1], 0.4)], vertical(4, 17, 0, 1))
    p.paint(ellipse(48, 8.6, 17, 0.9), [rgb('#ffffff')], flat(0), { alpha: 0.6 })
    p.paint(ellipse(92, 12.4, 10, 0.7), [rgb('#ffffff')], flat(0), { alpha: 0.45 })
  })
}

/** Falling rain, slanting because Willie is running into it. Repeats in both directions. */
export function renderRain(): Raster {
  const size = 256
  return paintSprite(size, size, p => {
    const random = createRandom(3)
    for (let i = 0; i < 20; i++) {
      const [x, y, long, alpha] = [random.between(0, size), random.between(0, size), random.between(16, 34), random.between(0.25, 0.6)]
      for (const dx of [0, size]) {
        for (const dy of [0, -size]) p.paint(line(x + dx, y + dy, x + dx - long * RAIN_SLANT, y + dy + long, 0.35, 0.7), [rgb('#e6f1fb')], flat(0), { alpha })
      }
    }
  })
}

const tuft = (x: number, y: number, size: number): Shape => union(...[-0.7, -0.25, 0.2, 0.65].map((lean, i) =>
  line(x + lean * size * 0.4, y, x + lean * size, y - size * [0.7, 1, 0.85, 0.6][i], size * 0.09, size * 0.02)))

/** The strip of grass between the road and the path. */
export function renderLawn(day: number, seed: number): Raster {
  const { lawn } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, 32, p => {
    const random = createRandom(seed)
    const rise = profile(LAYER_WIDTH, x => 9 + noise(x / 64, 0, seed, 16) * 2.5)
    p.paint(below(LAYER_WIDTH, 34, rise), lawn, (x, y) => 1 - (y - rise(x)) / 20)
    for (let i = 0; i < 90; i++) {
      const [x, y] = [random.between(10, LAYER_WIDTH - 20), random.between(15, 27)]
      p.paint(line(x, y, x + random.between(6, 16), y - 0.6, 0.8, 0.3), [lawn[i % 2]], flat(0), { alpha: 0.45 })
    }
    for (let x = 20; x < LAYER_WIDTH - 20; x += random.between(18, 66)) p.paint(tuft(x, rise(x) + 2, random.between(6, 11)), [mix(lawn[1], lawn[0], random.next() * 0.6)])
  }, { wash: 1 })
}

/** Where Willie's feet land, measured from the top of the ground sprite. */
export const PATH_LINE = 68
export const GROUND_HEIGHT = 128

/** As much ground as is ever added below the path. */
export const MEADOW_HEIGHT = 240

/** The grass at the bottom of a tall picture, where a thumb would rest. It lies on the plain colour that the ground ends in, and is larger the nearer it is. */
export function renderMeadow(day: number, seed: number): Raster {
  const { verge } = DAY_INKS[day]
  return paintSprite(LAYER_WIDTH, MEADOW_HEIGHT, p => {
    const random = createRandom(seed + 37)
    for (let i = 0; i < 150; i++) {
      const y = random.between(8, MEADOW_HEIGHT - 8)
      const size = 1 + y / MEADOW_HEIGHT
      const x = random.between(10, LAYER_WIDTH - 60)
      p.paint(line(x, y, x + random.between(8, 22) * size, y - random.between(0.4, 2.4), 1.2 * size, 0.4), [verge[1]], flat(0), { alpha: 0.3 })
    }
    for (const y of [20, 50, 88, 134, 190]) {
      const size = 1 + y / MEADOW_HEIGHT
      for (let x = random.between(24, 90); x < LAYER_WIDTH - 40; x += random.between(56, 190) * size) {
        const foot = y + random.between(-9, 9)
        p.paint(tuft(x, foot, random.between(8, 14) * size), [mix(verge[1], verge[0], 0.25 + random.next() * 0.45)])
        if (random.next() > 0.24) continue
        const side = random.next() < 0.5 ? -1 : 1
        for (let i = 0; i < 3; i++) {
          p.paint(star(x + side * (20 + i * 7) * size, foot - (i % 2) * 4 * size, 2.5 * size, 5, 0.55, i), [rgb('#fff6e3')], flat(0), { alpha: day === 5 ? 0.25 : 0.6 })
        }
      }
    }
  }, { wash: 0.8 })
}

export const FRINGE_HEIGHT = 46

/** What grows nearest to the camera, and goes by fastest. It stays below the path, out of the way of whatever is on it. */
export function renderFringe(day: number, seed: number): Raster {
  const { verge } = DAY_INKS[day]
  const shade = mix(verge[0], rgb('#10182c'), 0.42)
  const leaf = [shade, mix(verge[0], rgb('#10182c'), 0.16)]
  const petals = [mix(rgb('#f2c14e'), shade, 0.22), mix(rgb('#ea7f6c'), shade, 0.2), mix(rgb('#f6ead2'), shade, 0.2)]
  const base = FRINGE_HEIGHT + 4
  return paintSprite(LAYER_WIDTH, FRINGE_HEIGHT, p => {
    const random = createRandom(seed + 71)
    const blade = (x: number, lean: number, height: number, r: number) => {
      const middle: Point = [x + lean * 0.3, base - height * 0.6]
      p.paint(polyline([[x, base], middle, [x + lean, base - height]], r, 0.5), leaf, vertical(base - height, base, 1, 0))
    }
    const plants: Record<string, (x: number) => void> = {
      flower: x => {
        const [lean, height] = [random.between(-7, 7), random.between(30, 38)]
        blade(x, lean, height, 1.5)
        for (const side of [-1, 1]) p.paint(ellipse(x + lean * 0.4 + side * 5, base - height * 0.45 - side, 5, 2.3), leaf, flat(0.6))
        p.paint(star(x + lean, base - height, 7, 7, 0.62, random.next()), [petals[random.next() < 0.5 ? 0 : 1]])
        p.paint(circle(x + lean, base - height, 2.6), [petals[2]])
      },
      reed: x => {
        const [lean, height] = [random.between(-5, 5), random.between(34, 41)]
        blade(x, lean, height, 1.2)
        p.paint(line(x + lean * 0.82, base - height * 0.86, x + lean * 0.62, base - height * 0.62, 2.7), [mix(rgb('#7a4a2c'), shade, 0.35)])
      },
      // Fronds arching out from the middle, with leaflets that get shorter towards the tip
      fern: x => {
        for (const reach of [-30, 27, -15, 13]) {
          const height = 40 - Math.abs(reach) * 0.42
          const at = (t: number): Point => [x + reach * t, base - height * (2.1 * t - 1.1 * t * t)]
          for (let i = 2; i < 10; i++) {
            const [t, size] = [i / 10, 8.6 * (1 - i / 11)]
            const [px, py] = at(t)
            for (const side of [-1, 1]) p.paint(line(px, py, px + Math.sign(reach) * size * 0.35 + side * size * 0.3, py + side * size, 1.25, 0.5), leaf, flat(1 - t * 0.6))
          }
          p.paint(polyline(Array.from({ length: 9 }, (_, i) => at(i / 8)), 1.2, 0.5), leaf, flat(0.1))
        }
      },
    }
    const kinds = { 1: ['flower', 'flower', 'fern'], 2: ['fern', 'flower'], 3: ['reed', 'reed', 'flower'], 4: ['fern', 'reed'], 5: ['fern'] }[day] ?? ['fern']
    // Clumps with long gaps between them, so it never becomes a hedge
    for (let x = 90; x < LAYER_WIDTH - 90; x += random.between(190, 330)) {
      for (let i = 0; i < 9; i++) blade(x + random.between(-30, 30), random.between(-11, 11), random.between(13, 27), random.between(1.3, 2.2))
      const count = 1 + Math.floor(random.next() * 2.4)
      for (let i = 0; i < count; i++) plants[kinds[Math.floor(random.next() * kinds.length)]](x + (i - (count - 1) / 2) * 24 + random.between(-4, 4))
    }
  }, { wash: 0.7, contour: { color: shade, weight: 0.9 } })
}

/** The path Willie runs on, then a dark verge that frames the bottom of the picture. */
export function renderGround(day: number, seed: number): Raster {
  const { path, verge, trunk } = DAY_INKS[day]
  const width = GROUND_WIDTH
  const crack = mix(path[0], trunk, 0.4)
  const [pathTop, pathBottom] = [57, 91]
  return paintSprite(width, GROUND_HEIGHT, p => {
    const random = createRandom(seed)
    p.paint(rect(-PAST, pathTop, width + PAST, pathBottom + 8), path, vertical(pathTop, pathBottom, 0.7, 1))
    p.paint(rect(-PAST, pathTop, width + PAST, pathTop + 1.6), [crack], flat(0), { alpha: 0.8 })
    for (let x = 64; x < width; x += 128) p.paint(line(x + 7, pathTop + 1, x - 7, pathBottom, 0.9, 0.7), [crack], flat(0), { alpha: 0.75 })
    // Years of weather: hairline cracks, and grit
    for (let x = 30; x < width - 40; x += random.between(70, 240)) {
      const y = random.between(pathTop + 5, pathBottom - 12)
      const from: Point = [x, y]
      const bend: Point = [x + random.between(5, 11), y + random.between(2, 7)]
      p.paint(polyline([from, bend, [bend[0] + random.between(-3, 9), bend[1] + random.between(3, 7)]], 0.6, 0.25), [crack], flat(0), { alpha: 0.6 })
    }
    for (let i = 0; i < 90; i++) p.paint(ellipse(random.between(8, width - 8), random.between(pathTop + 4, pathBottom - 2), random.between(0.8, 2), 0.7), [crack], flat(0), { alpha: 0.4 })
    p.paint(rect(-PAST, pathBottom, width + PAST, pathBottom + 8), [crack, path[0]], vertical(pathBottom, pathBottom + 3, 1, 0))

    p.paint(rect(-PAST, pathBottom + 3.4, width + PAST, GROUND_HEIGHT + PAST), verge, vertical(pathBottom, GROUND_HEIGHT - 6, 1, 0))
    for (let i = 0; i < 170; i++) {
      const [x, y] = [random.between(10, width - 30), random.between(pathBottom + 8, GROUND_HEIGHT - 12)]
      p.paint(line(x, y, x + random.between(8, 22), y - random.between(0.4, 2.4), 1.2, 0.4), [verge[i % 2]], flat(0), { alpha: 0.5 })
    }
    // Below the picture this colour carries on without the marks of a brush
    p.paint(rect(-PAST, GROUND_HEIGHT - 14, width + PAST, GROUND_HEIGHT + PAST), [verge[0]], flat(0), { alpha: vertical(GROUND_HEIGHT - 14, GROUND_HEIGHT - 1.5, 0, 1), dry: true })
    for (let x = 24; x < width - 24; x += random.between(16, 74)) {
      const size = random.between(7, 16)
      p.paint(tuft(x, pathBottom + 6.5, size), [mix(verge[1], verge[0], random.next() * 0.7)])
      if (random.next() < 0.3) {
        const [fx, fy] = [x + random.between(-14, 14), pathBottom + random.between(9, 20)]
        for (let i = 0; i < 3; i++) p.paint(star(fx + i * 7 - 7, fy + (i % 2) * 4, 2.5, 5, 0.55, i), [rgb('#fff6e3')], flat(0), { alpha: day === 5 ? 0.35 : 0.85 })
      }
    }
  }, { wash: 1 })
}
