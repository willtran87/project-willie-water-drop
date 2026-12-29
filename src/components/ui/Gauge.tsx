import { Sprite } from './Sprite'

interface GaugeProps {
  /** From 0 to 1. */
  level: number
  /** An earlier best, from 0 to 1, to mark on the pipe. */
  mark?: number
  /** Checkpoints, from 0 to 1. Each valve opens as the water reaches it. */
  valves?: number[]
  golden?: boolean
}

/** A length of water main that fills up. */
export function Gauge({ level, mark = 0, valves = [], golden = false }: GaugeProps) {
  const filled = Math.min(Math.max(level, 0), 1)
  return (
    <div className="gauge" aria-hidden="true">
      <div className="h-full overflow-hidden rounded-full">
        <div className={`gauge-water ${golden ? 'gauge-golden' : ''}`} style={{ transform: `translateX(${(filled - 1) * 100}%)` }} />
      </div>
      {mark > 0 && mark < 1 && <span className="absolute inset-y-0 w-1 -translate-x-1/2 bg-ink/45" style={{ left: `${mark * 100}%` }} />}
      {valves.map(valve => (
        <span key={valve} className={`gauge-valve ${filled >= valve ? 'gauge-valve-open' : ''}`} style={{ left: `${valve * 100}%` }} />
      ))}
      <Sprite name="logo" scale={0.62} className="absolute top-1/2 -translate-x-1/2 -translate-y-[58%]" style={{ left: `${filled * 100}%` }} />
    </div>
  )
}
