import type { Point } from './shapes'

const INK = '#151a2e'
const WATER = '#9cc6f5'
const SHINE = '#ffffff'
/** Seconds before there is nothing left of it but drops. */
const LASTS = 0.95
const STEPS = 24

/**
 * The solid part of the water out of an open hydrant, which widens and breaks up as it goes.
 * `at` says where water is a number of seconds after it came out.
 */
export function drawJet(brush: CanvasRenderingContext2D, at: (age: number) => readonly [x: number, y: number]) {
  /** A line along the jet, from its middle at 0 to its edges at -1 and 1. */
  const along = (side: number) => Array.from({ length: STEPS + 1 }, (_, i): Point => {
    const age = (LASTS * i) / STEPS
    const [[x, y], [nextX, nextY]] = [at(age), at(age + 0.01)]
    const reach = (side * (3.5 + 4.5 * age)) / Math.hypot(nextX - x, nextY - y)
    return [x + (nextY - y) * reach, y - (nextX - x) * reach]
  })
  // It crosses at an even pace, so it fades evenly as well
  const fading = (color: string) => {
    const fade = brush.createLinearGradient(at(0)[0], 0, at(LASTS)[0], 0)
    fade.addColorStop(0, color)
    fade.addColorStop(1, `${color}00`)
    return fade
  }
  const trace = (points: Point[]) => {
    brush.beginPath()
    for (const [x, y] of points) brush.lineTo(x, y)
  }

  brush.save()
  brush.lineCap = brush.lineJoin = 'round'
  brush.fillStyle = fading(WATER)
  trace([...along(-1), ...along(1).reverse()])
  brush.fill()
  for (const [side, color, width] of [[0.35, SHINE, 1.6], [-1, INK, 2.4], [1, INK, 2.4]] as const) {
    brush.strokeStyle = fading(color)
    brush.lineWidth = width
    trace(along(side))
    brush.stroke()
  }
  brush.restore()
}
