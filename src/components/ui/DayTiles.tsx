import { DAY_INKS } from '../../art/palette'
import { hasDarkSky } from '../../art/weather'
import { DAY_INFO, DAYS } from '../../data/days'
import { CheckIcon } from './icons'
import { css } from './Scene'

/** Every day is a square of its own sky. */
const look = (day: number) => {
  const { sky } = DAY_INKS[day]
  return {
    className: `day-tile ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`,
    style: { background: `linear-gradient(${css(sky[0])}, ${css(sky[1])} 60%, ${css(sky[2])})` },
  }
}

interface DayNavProps {
  selected: number
  onSelect: (day: number) => void
  isDone: (day: number) => boolean
}

/** Moves between days, with a check on the finished ones. */
export function DayNav({ selected, onSelect, isDone }: DayNavProps) {
  return (
    <nav aria-label="Days" className="flex gap-1.5 sm:gap-2.5">
      {DAYS.map(day => (
        <button
          key={day}
          onClick={() => onSelect(day)}
          aria-label={`Day ${day}, ${DAY_INFO[day].title}${isDone(day) ? ', complete' : ''}`}
          aria-current={selected === day ? 'page' : undefined}
          {...look(day)}
        >
          <span className="day-word">Day</span>{day}
          {isDone(day) && <span className="day-done"><CheckIcon /></span>}
        </button>
      ))}
    </nav>
  )
}

/** How far through the week the player is, with the check for the latest day going on last. */
export function WeekSoFar({ latest, isDone }: { latest: number; isDone: (day: number) => boolean }) {
  return (
    <div role="img" aria-label={`${DAYS.filter(isDone).length} of ${DAYS.length} days complete`} className="week">
      {DAYS.map(day => (
        <span key={day} {...look(day)}>
          {day}
          {isDone(day) && <span className={`day-done ${day === latest ? 'day-done-now' : ''}`}><CheckIcon /></span>}
        </span>
      ))}
    </div>
  )
}
