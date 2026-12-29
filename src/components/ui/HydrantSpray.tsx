import { useEffect, useRef } from 'react'
import { INK } from '../../art/toon'
import { css, units } from './Scene'
import { prefersStillness } from './Water'

// All in scene units, measured from the middle of the path
const WIDTH = 760
const HEIGHT = 330
const NOZZLE = { across: 208, up: 66 }
const GRAVITY = 900
const LAUNCH = { across: 350, up: 480 }
const DROPS_PER_SECOND = 340
const PIXELS_PER_UNIT = 1.5

interface Drop { x: number; y: number; vx: number; vy: number; size: number; tone: string }

const TONES = ['#ffffff', '#cfe4fb', '#9cc6f5', '#6fa6ec']
const vary = (amount: number) => (Math.random() - 0.5) * 2 * amount

/** Water from a hydrant on either side, meeting in an arch over the middle. */
export function HydrantSpray() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const brush = ref.current?.getContext('2d')
    if (!brush) return
    const drops: Drop[] = []
    let owed = 0

    const move = (seconds: number) => {
      owed += seconds * DROPS_PER_SECOND
      for (; owed >= 1; owed--) {
        for (const side of [-1, 1]) {
          // Most of the water keeps together, and a little of it strays
          const stray = Math.random() < 0.25 ? 1 : 0.3
          drops.push({
            x: side * NOZZLE.across, y: NOZZLE.up + vary(3),
            vx: -side * (LAUNCH.across + vary(60 * stray)), vy: LAUNCH.up + vary(60 * stray),
            size: 1.2 + Math.random() ** 2 * 3.2, tone: TONES[Math.floor(Math.random() * TONES.length)],
          })
        }
      }
      for (const drop of drops) {
        drop.vy -= GRAVITY * seconds
        drop.x += drop.vx * seconds
        drop.y += drop.vy * seconds
        // Each one splashes once on the path
        if (drop.y < 0 && drop.vy < -200) Object.assign(drop, { y: 0, vx: vary(90), vy: 60 + Math.random() * 110, size: drop.size * 0.6 })
      }
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].y < 0) drops.splice(i, 1)
    }

    const draw = () => {
      brush.setTransform(PIXELS_PER_UNIT, 0, 0, -PIXELS_PER_UNIT, (WIDTH / 2) * PIXELS_PER_UNIT, HEIGHT * PIXELS_PER_UNIT)
      brush.clearRect(-WIDTH / 2, 0, WIDTH, HEIGHT)
      brush.lineCap = 'round'
      // The solid part of each jet, breaking up as it goes
      for (const [side, isInk] of [[-1, true], [1, true], [-1, false], [1, false]] as const) {
        brush.strokeStyle = isInk ? css(INK[0]) : TONES[2]
        for (let t = 0; t < 0.95; t += 0.05) {
          const at = (time: number) => [side * (NOZZLE.across - LAUNCH.across * time), NOZZLE.up + LAUNCH.up * time - (GRAVITY / 2) * time ** 2] as const
          brush.globalAlpha = 0.8 * (1 - t)
          brush.lineWidth = 7 + t * 9 + (isInk ? 5 : 0)
          brush.beginPath()
          brush.moveTo(...at(t))
          brush.lineTo(...at(t + 0.05))
          brush.stroke()
        }
      }
      brush.globalAlpha = 0.85
      for (const { x, y, vx, vy, size, tone } of drops) {
        brush.strokeStyle = tone
        brush.lineWidth = size
        brush.beginPath()
        brush.moveTo(x, y)
        brush.lineTo(x - vx * 0.005, y - vy * 0.005)
        brush.stroke()
      }
    }

    if (prefersStillness()) {
      for (let i = 0; i < 120; i++) move(1 / 60)
      draw()
      return
    }

    let last = performance.now()
    let frame = requestAnimationFrame(function next(now) {
      move(Math.min((now - last) / 1000, 0.05))
      last = now
      draw()
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={ref}
      width={WIDTH * PIXELS_PER_UNIT}
      height={HEIGHT * PIXELS_PER_UNIT}
      className="absolute left-1/2 max-w-none -translate-x-1/2"
      style={{ width: units(WIDTH), height: units(HEIGHT), bottom: units(60) }}
    />
  )
}
