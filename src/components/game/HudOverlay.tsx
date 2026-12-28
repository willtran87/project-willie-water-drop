interface HudOverlayProps {
  dayNumber: number
  levelInDay: number
  score: number
  target: number | null
  jumps: number
}

export function HudOverlay({ dayNumber, levelInDay, score, target, jumps }: HudOverlayProps) {
  const progress = target ? Math.min(score / target, 1) : 0

  return (
    <div className="pb-3">
      <div className="flex items-end justify-between gap-4">
        <div className="text-lg font-semibold">Day {dayNumber}, level {levelInDay}</div>
        <div className="flex items-baseline gap-5 tabular-nums text-ink/75">
          <span>{jumps} {jumps === 1 ? 'jump' : 'jumps'}</span>
          <span>
            <strong className="text-2xl font-semibold text-ink sm:text-3xl">{score}</strong>
            {target && ` / ${target}`}
          </span>
        </div>
      </div>
      {target && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-pipe">
          <div
            className="h-full origin-left rounded-full bg-water transition-transform duration-100"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      )}
    </div>
  )
}
