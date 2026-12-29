import { DAY_INKS } from '../../art/palette'
import { hasDarkSky } from '../../art/weather'
import { DAY_INFO, DAYS } from '../../data/days'
import { CheckIcon } from './icons'
import { css } from './Scene'

/** Every stop on the town map is a square of its own sky. */
const look = (day: number) => {
  const [top, middle, low] = DAY_INKS[day].sky.map(color => css(color))
  // Cream letters need a dark sky all the way down, even at sunset
  return hasDarkSky(day)
    ? { className: 'stop-tile text-white', style: { background: `linear-gradient(${top} 20%, ${middle} 120%)` } }
    : { className: 'stop-tile text-ink', style: { background: `linear-gradient(${top}, ${middle} 60%, ${low})` } }
}

interface StopNavProps {
  selected: number
  onSelect: (day: number) => void
  isDone: (day: number) => boolean
}

/** Moves between stops, with a check on those with every fact found. */
export function StopNav({ selected, onSelect, isDone }: StopNavProps) {
  return (
    <nav aria-label="Stops" className="flex gap-1.5 sm:gap-2.5">
      {DAYS.map(day => (
        <button
          key={day}
          onClick={() => onSelect(day)}
          aria-label={`${DAY_INFO[day].title}${isDone(day) ? ', every fact found' : ''}`}
          aria-current={selected === day ? 'page' : undefined}
          {...look(day)}
        >
          {day}<span className="stop-tile-name">{DAY_INFO[day].title}</span>
          {isDone(day) && <span className="stop-done"><CheckIcon /></span>}
        </button>
      ))}
    </nav>
  )
}

/** How far across town the player is, with the check for the latest stop going on last. */
export function StopsSoFar({ latest, isDone }: { latest: number; isDone: (day: number) => boolean }) {
  return (
    <div role="img" aria-label={`${DAYS.filter(isDone).length} of ${DAYS.length} stops complete`} className="stops-so-far">
      {DAYS.map(day => (
        <span key={day} {...look(day)}>
          {day}
          {isDone(day) && <span className={`stop-done ${day === latest ? 'stop-done-now' : ''}`}><CheckIcon /></span>}
        </span>
      ))}
    </div>
  )
}
