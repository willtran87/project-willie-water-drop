// Shapes are signed distance functions: negative inside, positive outside.
// They can be combined, lit and drawn at any size, which is what lets the art
// be generated instead of stored as image files.

type Box = readonly [left: number, top: number, right: number, bottom: number]

export interface Shape {
  d(x: number, y: number): number
  box: Box
}

export type Point = readonly [x: number, y: number]

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v)

// Runs for every pixel of every shape, where Math.hypot is several times slower
export const length = (x: number, y: number) => Math.sqrt(x * x + y * y)

export function circle(cx: number, cy: number, r: number): Shape {
  return {
    d: (x, y) => length(x - cx, y - cy) - r,
    box: [cx - r, cy - r, cx + r, cy + r],
  }
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): Shape {
  const r = Math.min(rx, ry)
  return {
    d: (x, y) => (length((x - cx) / rx, (y - cy) / ry) - 1) * r,
    box: [cx - rx, cy - ry, cx + rx, cy + ry],
  }
}

export function rect(left: number, top: number, right: number, bottom: number, radius = 0): Shape {
  const cx = (left + right) / 2
  const cy = (top + bottom) / 2
  const hw = (right - left) / 2 - radius
  const hh = (bottom - top) / 2 - radius
  return {
    d: (x, y) => {
      const dx = Math.abs(x - cx) - hw
      const dy = Math.abs(y - cy) - hh
      return (dx > 0 && dy > 0 ? length(dx, dy) : Math.max(dx, dy)) - radius
    },
    box: [left, top, right, bottom],
  }
}

/** A thick line with round ends. `r2` lets it taper. */
export function line(x1: number, y1: number, x2: number, y2: number, r: number, r2 = r): Shape {
  const dx = x2 - x1
  const dy = y2 - y1
  const lengthSq = dx * dx + dy * dy || 1
  const m = Math.max(r, r2)
  return {
    d: (x, y) => {
      const t = clamp(((x - x1) * dx + (y - y1) * dy) / lengthSq)
      return length(x - x1 - t * dx, y - y1 - t * dy) - (r + (r2 - r) * t)
    },
    box: [Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m],
  }
}

export function polyline(points: readonly Point[], r: number, r2 = r): Shape {
  const last = points.length - 1
  const at = (i: number) => r + ((r2 - r) * i) / last
  return union(...points.slice(1).map((p, i) => line(points[i][0], points[i][1], p[0], p[1], at(i), at(i + 1))))
}

export function polygon(points: readonly Point[], radius = 0): Shape {
  const xs = points.map(p => p[0])
  const ys = points.map(p => p[1])
  const corners = points.length
  return {
    d: (x, y) => {
      let best = Infinity
      let inside = false
      for (let i = 0, j = corners - 1; i < corners; j = i++) {
        const ax = xs[i]
        const ay = ys[i]
        const by = ys[j]
        const ex = xs[j] - ax
        const ey = by - ay
        const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))
        const dx = x - ax - ex * t
        const dy = y - ay - ey * t
        best = Math.min(best, dx * dx + dy * dy)
        if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside
      }
      return (inside ? -Math.sqrt(best) : Math.sqrt(best)) - radius
    },
    box: [Math.min(...xs) - radius, Math.min(...ys) - radius, Math.max(...xs) + radius, Math.max(...ys) + radius],
  }
}

/** A water drop: a round base narrowing to a tip, which `lean` bends sideways. */
export function drop(cx: number, cy: number, r: number, tipY: number, lean = 0, pinch = 0.3): Shape {
  const tipR = r * 0.07
  const h = cy - tipY - tipR
  const b = (r - tipR) / h
  const a = Math.sqrt(1 - b * b)
  const reach = r + Math.abs(lean)
  return {
    d: (x, y) => {
      const up = cy - y
      const k = clamp(up / h, 0, 1.15)
      const px = Math.abs(x - cx - lean * k * k) * (1 + pinch * k * k)
      const along = -b * px + a * up
      if (along < 0) return length(px, up) - r
      if (along > a * h) return length(px, up - h) - tipR
      return a * px + b * up - r
    },
    box: [cx - reach, tipY - 1, cx + reach, cy + r],
  }
}

export function union(...shapes: Shape[]): Shape {
  return {
    d: (x, y) => {
      let best = Infinity
      for (let i = 0; i < shapes.length; i++) {
        const { box, d } = shapes[i]
        // Inside one shape already, so those that don't reach this far make no difference
        if (best <= 0 && (x < box[0] || x > box[2] || y < box[1] || y > box[3])) continue
        best = Math.min(best, d(x, y))
      }
      return best
    },
    box: [
      Math.min(...shapes.map(s => s.box[0])), Math.min(...shapes.map(s => s.box[1])),
      Math.max(...shapes.map(s => s.box[2])), Math.max(...shapes.map(s => s.box[3])),
    ],
  }
}

/** Joins shapes with soft inner corners, as if they had melted together by `k`. */
export function meld(k: number, ...shapes: Shape[]): Shape {
  const whole = union(...shapes)
  return {
    d: (x, y) => {
      let a = shapes[0].d(x, y)
      for (let i = 1; i < shapes.length; i++) {
        const b = shapes[i].d(x, y)
        const h = Math.max(k - Math.abs(a - b), 0) / k
        a = Math.min(a, b) - h * h * k * 0.25
      }
      return a
    },
    box: [whole.box[0] - k / 4, whole.box[1] - k / 4, whole.box[2] + k / 4, whole.box[3] + k / 4],
  }
}

export function intersect(a: Shape, b: Shape): Shape {
  return {
    d: (x, y) => Math.max(a.d(x, y), b.d(x, y)),
    box: [
      Math.max(a.box[0], b.box[0]), Math.max(a.box[1], b.box[1]),
      Math.min(a.box[2], b.box[2]), Math.min(a.box[3], b.box[3]),
    ],
  }
}

export function subtract(a: Shape, b: Shape): Shape {
  return { d: (x, y) => Math.max(a.d(x, y), -b.d(x, y)), box: a.box }
}

export function grow(s: Shape, by: number): Shape {
  return { d: (x, y) => s.d(x, y) - by, box: [s.box[0] - by, s.box[1] - by, s.box[2] + by, s.box[3] + by] }
}

export function rotate(s: Shape, angle: number, cx: number, cy: number): Shape {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const corners = [[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => {
    const x = s.box[i] - cx
    const y = s.box[j] - cy
    return [cx + x * cos - y * sin, cy + x * sin + y * cos]
  })
  return {
    d: (x, y) => s.d(cx + (x - cx) * cos + (y - cy) * sin, cy - (x - cx) * sin + (y - cy) * cos),
    box: [
      Math.min(...corners.map(c => c[0])), Math.min(...corners.map(c => c[1])),
      Math.max(...corners.map(c => c[0])), Math.max(...corners.map(c => c[1])),
    ],
  }
}

/** Any shape given by its own distance function, e.g. a wavy edge. */
export function custom(box: Box, d: (x: number, y: number) => number): Shape {
  return { d: (x, y) => Math.max(d(x, y), box[0] - x, x - box[2], box[1] - y, y - box[3]), box }
}
