// Draws the game's own alphabet and saves it as a web font: node lettering/make.mjs
//
// Every letter is a few strokes of a fat brush, like the hand lettering on a 1930s
// title card. Lower case letters are smaller capitals. To change a letter, edit its
// strokes in src/art/alphabet.ts and run this again.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { LETTERS, smooth } from '../src/art/alphabet.ts'

const OUT = new URL('../src/assets/lettering.woff', import.meta.url)

const EM = 1000
/** Units of the font per unit of the grid. */
const CAPS = 7.2
const SMALL = 0.79
const [ASCENT, DESCENT] = [880, -200]
/** The space that looks right between two letters, at the places where they come closest. */
const GAP = 46

/* ---- Strokes to outlines ---- */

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
