// Draws the game's own alphabet and saves it as a web font: node lettering/make.mjs
//
// Every letter is a few strokes of a fat brush, like the hand lettering on a 1930s
// title card. Lower case letters are smaller capitals. To change a letter, edit its
// strokes below and run this again.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const OUT = new URL('../src/assets/lettering.woff', import.meta.url)

/* ---- The alphabet ---- */

// Strokes go through points on a grid where capitals are 100 high: [x, y, radius of the brush].
// With more than two points they curve. Without a radius, upright strokes are fat and level ones thinner.
const STEM = [[16, 4], [16, 96]]
const ring = (cx, cy, rx, ry, r) => [...Array(13)].map((_, i) => {
  const a = (i / 12) * Math.PI * 2 + 0.4
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r + 2.6 * Math.abs(Math.cos(a))]
})
const LETTERS = {
  A: [88, [[11, 4, 12], [43, 93, 10]], [[77, 4, 13], [44, 93, 10]], [[24, 30, 8], [66, 30, 8]]],
  B: [78, STEM, [[16, 92, 9], [42, 93, 9], [57, 75, 12], [42, 56, 9], [18, 55, 8]], [[18, 55, 8], [46, 55, 9], [64, 30, 13], [45, 8, 9], [16, 8, 9]]],
  C: [78, [[65, 74, 12], [46, 92, 9], [22, 78, 12], [14, 48, 13], [25, 16, 12], [46, 7, 9], [66, 22, 10]]],
  D: [84, STEM, [[16, 92, 9], [42, 91, 9], [66, 68, 13], [66, 32, 13], [42, 9, 9], [16, 8, 9]]],
  E: [68, STEM, [[16, 92, 9], [54, 93, 9]], [[16, 53, 8], [46, 54, 8]], [[16, 8, 9], [56, 7, 9]]],
  F: [64, STEM, [[16, 92, 9], [54, 93, 9]], [[16, 50, 8], [45, 51, 8]]],
  G: [84, [[65, 76, 11], [46, 92, 9], [22, 78, 12], [14, 48, 13], [25, 16, 12], [46, 7, 9], [66, 18, 11], [68, 40, 11]], [[46, 42, 8], [70, 43, 8]]],
  H: [86, STEM, [[70, 4], [70, 96]], [[16, 47, 8], [70, 47, 8]]],
  I: [32, STEM],
  J: [60, [[43, 96, 12], [43, 34, 12], [32, 9, 10], [11, 18, 10]]],
  K: [80, STEM, [[63, 94, 11], [20, 42, 9]], [[34, 57, 9], [67, 5, 13]]],
  L: [62, STEM, [[16, 8, 9], [53, 7, 9]]],
  M: [108, [[14, 4, 11], [22, 95, 11]], [[22, 93, 11], [54, 26, 9]], [[54, 26, 9], [86, 93, 11]], [[86, 95, 11], [94, 4, 13]]],
  N: [90, [[16, 4, 11], [16, 95, 11]], [[17, 94, 12], [73, 7, 12]], [[74, 5, 11], [74, 96, 11]]],
  O: [92, ring(46, 50, 32, 42, 9.5)],
  P: [74, STEM, [[16, 92, 9], [43, 92, 9], [59, 71, 13], [43, 47, 9], [17, 46, 8]]],
  Q: [92, ring(46, 50, 32, 42, 9.5), [[54, 28, 8], [80, -3, 11]]],
  R: [80, STEM, [[16, 92, 9], [43, 92, 9], [59, 71, 13], [43, 48, 9], [17, 47, 8]], [[38, 47, 9], [67, 5, 13]]],
  S: [70, [[56, 78, 11], [38, 92, 9], [17, 77, 12], [26, 57, 11], [46, 43, 11], [55, 24, 12], [36, 7, 9], [12, 20, 11]]],
  T: [74, [[37, 4], [37, 92]], [[10, 91, 10], [64, 93, 10]]],
  U: [86, [[16, 96, 12], [16, 38, 12], [28, 10, 10], [57, 10, 10], [70, 38, 12], [70, 96, 12]]],
  V: [84, [[11, 95, 13], [41, 8, 10]], [[73, 95, 12], [42, 8, 10]]],
  W: [120, [[11, 95, 13], [34, 8, 10]], [[34, 8, 10], [60, 76, 9]], [[60, 76, 9], [87, 8, 10]], [[87, 8, 10], [109, 95, 12]]],
  X: [82, [[13, 94, 13], [69, 6, 13]], [[67, 94, 10], [14, 6, 10]]],
  Y: [80, [[11, 95, 13], [40, 49, 11]], [[69, 95, 11], [40, 49, 11]], [[40, 49, 12], [40, 4, 12]]],
  Z: [74, [[13, 92, 9], [60, 92, 9]], [[59, 90, 11], [14, 10, 11]], [[13, 8, 9], [61, 8, 9]]],
  0: [78, ring(39, 50, 25, 42, 9.5)],
  1: [52, [[33, 4], [33, 95]], [[32, 93, 9], [11, 77, 9]]],
  2: [72, [[14, 74, 11], [32, 92, 9], [54, 75, 12], [44, 45, 11], [14, 9, 10]], [[14, 8, 9], [59, 8, 10]]],
  3: [70, [[13, 82, 10], [33, 92, 9], [51, 75, 12], [28, 54, 8]], [[28, 54, 8], [55, 33, 13], [40, 8, 9], [12, 17, 11]]],
  4: [80, [[47, 95, 10], [12, 33, 9]], [[12, 31, 9], [67, 31, 9]], [[51, 62, 12], [51, 4, 12]]],
  5: [70, [[20, 92, 9], [54, 92, 10]], [[20, 92, 10], [17, 55, 9]], [[17, 56, 9], [38, 62, 9], [56, 36, 13], [38, 8, 9], [12, 17, 11]]],
  6: [76, [[56, 90, 10], [30, 76, 11], [15, 40, 13], [36, 8, 10], [59, 31, 12], [40, 55, 9], [18, 40, 9]]],
  7: [66, [[11, 91, 10], [54, 92, 10]], [[55, 90, 10], [27, 5, 13]]],
  8: [76, ring(38, 74, 17, 18, 9), ring(38, 29, 22, 21, 9.5)],
  9: [76, [[20, 10, 10], [46, 24, 11], [61, 60, 13], [40, 92, 10], [17, 69, 12], [36, 45, 9], [58, 60, 9]]],
  '.': [28, [[14, 10, 11], [14, 10.1, 11]]],
  ',': [28, [[14, 10, 11], [14, 10.1, 11]], [[17, 8, 8], [9, -14, 3.5]]],
  ':': [28, [[14, 14, 10], [14, 14.1, 10]], [[14, 54, 10], [14, 54.1, 10]]],
  '!': [32, [[17, 94, 14], [15, 40, 7]], [[15, 10, 11], [15, 10.1, 11]]],
  '?': [66, [[13, 74, 11], [32, 92, 9], [51, 73, 12], [34, 52, 10], [30, 38, 8]], [[30, 10, 11], [30, 10.1, 11]]],
  "'": [26, [[14, 95, 10], [12, 72, 4]]],
  '-': [44, [[12, 43, 9], [32, 44, 9]]],
  '&': [84, [[70, 6, 11], [26, 62, 10], [32, 90, 10], [50, 74, 10], [18, 34, 11], [22, 9, 11], [46, 9, 10], [68, 44, 9]]],
  '%': [96, ring(24, 72, 11, 15, 7), ring(72, 26, 11, 15, 7), [[72, 94, 8], [24, 5, 8]]],
}

const EM = 1000
/** Units of the font per unit of the grid. */
const CAPS = 7.2
const SMALL = 0.79
const [ASCENT, DESCENT] = [880, -200]
/** The space that looks right between two letters, at the places where they come closest. */
const GAP = 46

/* ---- Strokes to outlines ---- */

/** A path through the points, in short straight steps. */
function smooth(points) {
  if (points.length === 2) return points
  const at = i => points[Math.min(Math.max(i, 0), points.length - 1)]
  const path = []
  for (let i = 0; i < points.length - 1; i++) {
    for (let step = 0; step < 14; step++) {
      const t = step / 14
      path.push([0, 1, 2].map(c => {
        const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]
        return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t ** 2 + (3 * b - a - 3 * d + e) * t ** 3)
      }))
    }
  }
  return [...path, points.at(-1)]
}

/** How far a point is from a stroke whose brush changes size along the way. */
function distance(x, y, [ax, ay, ar], [bx, by, br]) {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - ax - dx * t, y - ay - dy * t) - (ar + (br - ar) * t)
}

const STEP = 10

/** The outlines of a letter, as closed loops of points. */
function outlines(strokes, width) {
  const segments = strokes.flatMap(stroke => stroke.slice(1).map((to, i) => [stroke[i], to]))
  const [left, bottom, columns, rows] = [-15 * STEP, -36 * STEP, Math.ceil(width / STEP) + 30, 130]
  const field = Float64Array.from({ length: (columns + 1) * (rows + 1) }, (_, i) => {
    const [x, y] = [left + (i % (columns + 1)) * STEP, bottom + Math.floor(i / (columns + 1)) * STEP]
    return segments.reduce((nearest, [a, b]) => Math.min(nearest, distance(x, y, a, b)), Infinity)
  })
  // March around the edge, square by square. The inside is always on the same hand, so holes turn the other way.
  const value = (c, r) => field[r * (columns + 1) + c]
  const next = new Map()
  const crossing = (c, r, d, s) => {
    const [from, to] = [value(c, r), value(d, s)]
    const t = from / (from - to)
    return { key: c === d ? `v${c},${Math.min(r, s)}` : `h${Math.min(c, d)},${r}`, point: [left + (c + (d - c) * t) * STEP, bottom + (r + (s - r) * t) * STEP] }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const corners = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]]
      const inside = corners.map(([x, y]) => value(x, y) < 0)
      const [enters, leaves] = [[], []]
      corners.forEach((corner, i) => {
        const j = (i + 1) % 4
        if (inside[i] === inside[j]) return
        ;(inside[i] ? leaves : enters).push(crossing(...corner, ...corners[j]))
      })
      leaves.forEach((from, i) => next.set(from.key, { point: from.point, to: enters[i].key }))
    }
  }
  const loops = []
  while (next.size) {
    const loop = []
    let key = next.keys().next().value
    while (next.has(key)) {
      const { point, to } = next.get(key)
      loop.push(point)
      next.delete(key)
      key = to
    }
    loops.push(loop)
  }
  return loops.filter(loop => loop.length > 6).map(loop => {
    const half = loop.length >> 1
    return [...simplify(loop.slice(0, half + 1)).slice(0, -1), ...simplify([...loop.slice(half), loop[0]]).slice(0, -1)].map(point => point.map(Math.round))
  })
}

/** Leaves out points that hardly matter. */
function simplify(points, tolerance = 0.9) {
  const [[ax, ay], [bx, by]] = [points[0], points.at(-1)]
  const long = Math.hypot(bx - ax, by - ay) || 1
  let [worst, at] = [0, 0]
  points.forEach(([x, y], i) => {
    const off = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long
    if (off > worst) [worst, at] = [off, i]
  })
  if (worst <= tolerance) return [points[0], points.at(-1)]
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)]
}

/** Lettering done by hand is never quite straight, so each letter leans a little in its own way. */
function draw(character, scale) {
  const [width, ...strokes] = LETTERS[character]
  const roll = (character.charCodeAt(0) * 7919 % 101) / 50 - 1
  const isLetter = /\w/.test(character)
  const [lean, hop] = isLetter ? [roll * 0.026, ((character.charCodeAt(0) * 31) % 5 - 2) * 0.7] : [0, 0]
  const size = CAPS * scale
  const brush = scale < 1 ? 1.07 : 1
  return outlines(strokes.map(stroke => smooth(stroke.map(([x, y, r = 12]) => {
    const [dx, dy] = [x - width / 2, y - 50]
    return [(width / 2 + dx * Math.cos(lean) + dy * Math.sin(lean)) * size, (50 + dy * Math.cos(lean) - dx * Math.sin(lean) + hop) * size, r * size * brush]
  }))), width * size)
}

/* ---- The font ---- */

const glyphs = [{ code: 0, loops: [], advance: 300 }, { code: 32, loops: [], advance: 250 }]
for (const character of Object.keys(LETTERS)) {
  glyphs.push({ code: character.charCodeAt(0), loops: draw(character, 1) })
  if (/[A-Z]/.test(character)) glyphs.push({ code: character.toLowerCase().charCodeAt(0), loops: draw(character, SMALL) })
}
glyphs.push({ code: 0x131, loops: draw('I', SMALL) }, { code: 0x2019, loops: draw("'", 1) })
glyphs.sort((a, b) => a.code - b.code)

/** The furthest a letter reaches to each side, in bands from bottom to top. */
const BANDS = 24
function reach(loops) {
  const [lefts, rights] = [Array(BANDS).fill(Infinity), Array(BANDS).fill(-Infinity)]
  for (const loop of loops) {
    loop.forEach(([x1, y1], i) => {
      const [x2, y2] = loop[(i + 1) % loop.length]
      for (let step = 0; step <= 8; step++) {
        const [x, y] = [x1 + ((x2 - x1) * step) / 8, y1 + ((y2 - y1) * step) / 8]
        // Letters also keep clear of what is just above and below
        for (const near of [-20, 0, 20]) {
          const band = Math.floor(((y + near + 120) / 960) * BANDS)
          if (band < 0 || band >= BANDS) continue
          lefts[band] = Math.min(lefts[band], x)
          rights[band] = Math.max(rights[band], x)
        }
      }
    })
  }
  return { lefts, rights }
}

for (const glyph of glyphs) {
  if (!glyph.loops.length) continue
  const xs = glyph.loops.flat().map(([x]) => x)
  const shift = GAP / 2 - Math.min(...xs)
  glyph.loops = glyph.loops.map(loop => loop.map(([x, y]) => [Math.round(x + shift), y]))
  glyph.advance = Math.round(Math.max(...xs) + shift + GAP / 2)
  Object.assign(glyph, reach(glyph.loops))
}

// Slanted and open letters tuck into each other until they are as close as any others
const pairs = []
glyphs.forEach((a, left) => glyphs.forEach((b, right) => {
  if (!a.loops.length || !b.loops.length) return
  let closest = Infinity
  for (let band = 0; band < BANDS; band++) closest = Math.min(closest, a.advance - a.rights[band] + b.lefts[band])
  const tuck = Math.max(-130, Math.round(GAP * 1.05 - closest))
  if (tuck < -14) pairs.push([left, right, tuck])
}))

const u8 = value => [value & 255]
const u16 = value => [(value >> 8) & 255, value & 255]
const u32 = value => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]
const pad = bytes => { while (bytes.length % 4) bytes.push(0); return bytes }

function outlineBytes({ loops }) {
  if (!loops.length) return []
  const points = loops.flat()
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  const ends = loops.map((_, i) => loops.slice(0, i + 1).flat().length - 1)
  const deltas = list => list.map((v, i) => v - (i ? list[i - 1] : 0))
  const [dx, dy] = [deltas(xs), deltas(ys)]
  const isShort = d => Math.abs(d) < 256
  const flags = points.map((_, i) => 1
    | (isShort(dx[i]) ? 2 | (dx[i] >= 0 ? 16 : 0) : 0)
    | (isShort(dy[i]) ? 4 | (dy[i] >= 0 ? 32 : 0) : 0))
  const coordinates = list => list.flatMap(d => isShort(d) ? u8(Math.abs(d)) : u16(d))
  return pad([
    ...u16(loops.length), ...u16(Math.min(...xs)), ...u16(Math.min(...ys)), ...u16(Math.max(...xs)), ...u16(Math.max(...ys)),
    ...ends.flatMap(u16), ...u16(0), ...flags, ...coordinates(dx), ...coordinates(dy),
  ])
}

const search = (count, size) => {
  const power = 2 ** Math.floor(Math.log2(count))
  return [...u16(power * size), ...u16(Math.log2(power)), ...u16((count - power) * size)]
}

const outlinesOf = glyphs.map(outlineBytes)
const everyPoint = glyphs.flatMap(({ loops }) => loops.flat())
const box = [Math.min(...everyPoint.map(p => p[0])), Math.min(...everyPoint.map(p => p[1])), Math.max(...everyPoint.map(p => p[0])), Math.max(...everyPoint.map(p => p[1]))]
const widest = Math.max(...glyphs.map(({ advance }) => advance))
const NAME = 'Willie Lettering'
const names = [[1, NAME], [2, 'Regular'], [3, NAME], [4, NAME], [5, 'Version 1.0'], [6, 'WillieLettering-Regular']]
const nameBytes = names.map(([, text]) => [...text].flatMap(c => u16(c.charCodeAt(0))))
const mapped = glyphs.map((glyph, i) => ({ code: glyph.code, i })).filter(({ code }) => code > 0)

const tables = {
  'OS/2': [
    ...u16(4), ...u16(Math.round(glyphs.reduce((sum, { advance }) => sum + advance, 0) / glyphs.length)), ...u16(400), ...u16(5), ...u16(0),
    ...[650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0].flatMap(u16), ...Array(10).fill(0), ...u32(1), ...u32(0), ...u32(0), ...u32(0),
    ...[...'WLIE'].map(c => c.charCodeAt(0)), ...u16(64), ...u16(mapped[0].code), ...u16(mapped.at(-1).code),
    ...u16(ASCENT), ...u16(DESCENT), ...u16(0), ...u16(ASCENT), ...u16(-DESCENT), ...u32(1), ...u32(0),
    ...u16(Math.round(100 * CAPS * SMALL)), ...u16(100 * CAPS), ...u16(0), ...u16(32), ...u16(2),
  ],
  cmap: (() => {
    // One segment for each character, then the one that ends the list
    const count = mapped.length + 1
    const codes = [...mapped.map(({ code }) => code), 0xffff]
    const shifts = [...mapped.map(({ code, i }) => i - code), 1]
    const body = [...u16(0), ...u16(count * 2), ...search(count, 2), ...codes.flatMap(u16), ...u16(0), ...codes.flatMap(u16), ...shifts.flatMap(u16), ...codes.flatMap(() => u16(0))]
    return [...u16(0), ...u16(1), ...u16(3), ...u16(1), ...u32(12), ...u16(4), ...u16(body.length + 4), ...body]
  })(),
  glyf: outlinesOf.flat(),
  head: [
    ...u32(0x10000), ...u32(0x10000), ...u32(0), ...u32(0x5f0f3cf5), ...u16(3), ...u16(EM), ...Array(16).fill(0),
    ...box.flatMap(u16), ...u16(0), ...u16(8), ...u16(2), ...u16(1), ...u16(0),
  ],
  hhea: [...u32(0x10000), ...u16(ASCENT), ...u16(DESCENT), ...u16(0), ...u16(widest), ...u16(box[0]), ...u16(0), ...u16(box[2]), ...u16(1), ...Array(14).fill(0), ...u16(glyphs.length)],
  hmtx: glyphs.flatMap(({ advance, loops }) => [...u16(advance), ...u16(loops.length ? Math.min(...loops.flat().map(([x]) => x)) : 0)]),
  kern: [...u16(0), ...u16(1), ...u16(0), ...u16(14 + pairs.length * 6), ...u16(1), ...u16(pairs.length), ...search(pairs.length, 6), ...pairs.flatMap(pair => pair.flatMap(u16))],
  loca: outlinesOf.reduce((starts, bytes) => [...starts, starts.at(-1) + bytes.length], [0]).flatMap(u32),
  maxp: [...u32(0x10000), ...u16(glyphs.length), ...u16(Math.max(...glyphs.map(({ loops }) => loops.flat().length))), ...u16(Math.max(...glyphs.map(({ loops }) => loops.length))), ...[0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0].flatMap(u16)],
  name: [
    ...u16(0), ...u16(names.length), ...u16(6 + names.length * 12),
    ...names.flatMap(([id], i) => [3, 1, 0x409, id, nameBytes[i].length, nameBytes.slice(0, i).flat().length].flatMap(u16)), ...nameBytes.flat(),
  ],
  post: [...u32(0x30000), ...Array(28).fill(0)],
}

const checksum = bytes => {
  let sum = 0
  for (let i = 0; i < bytes.length; i += 4) sum = (sum + ((bytes[i] << 24) | ((bytes[i + 1] ?? 0) << 16) | ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0))) >>> 0
  return sum
}

const entries = Object.entries(tables).sort(([a], [b]) => (a < b ? -1 : 1))
const directory = 12 + entries.length * 16
const whole = [...u32(0x10000), ...u16(entries.length), ...search(entries.length, 16)]
let start = directory
for (const [tag, bytes] of entries) {
  whole.push(...[...tag].map(c => c.charCodeAt(0)), ...u32(checksum(bytes)), ...u32(start), ...u32(bytes.length))
  start += Math.ceil(bytes.length / 4) * 4
}
for (const [, bytes] of entries) for (const byte of pad([...bytes])) whole.push(byte)
tables.head.splice(8, 4, ...u32(0xb1b0afba - checksum(whole)))

let at = 44 + entries.length * 20
const packed = entries.map(([tag, bytes]) => {
  const small = deflateSync(Uint8Array.from(bytes), { level: 9 })
  const data = small.length < bytes.length ? [...small] : [...bytes]
  const sum = checksum(tag === 'head' ? [...bytes.slice(0, 8), 0, 0, 0, 0, ...bytes.slice(12)] : bytes)
  const entry = [...[...tag].map(c => c.charCodeAt(0)), ...u32(at), ...u32(data.length), ...u32(bytes.length), ...u32(sum)]
  const padded = pad(data)
  at += padded.length
  return { entry, padded }
})
const woff = Buffer.concat([
  Buffer.from([...'wOFF'].map(c => c.charCodeAt(0))),
  Buffer.from([...u32(0x10000), ...u32(at), ...u16(entries.length), ...u16(0), ...u32(whole.length), ...u16(1), ...u16(0), ...Array(20).fill(0)]),
  ...packed.map(({ entry }) => Buffer.from(entry)),
  ...packed.map(({ padded }) => Buffer.from(padded)),
])
writeFileSync(OUT, woff)
console.log(`${glyphs.length} characters, ${pairs.length} pairs, ${(woff.length / 1024).toFixed(1)} KB`)
