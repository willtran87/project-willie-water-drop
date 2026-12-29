import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router'
import { DAY_INKS } from '../art/palette'
import { PLACES } from '../art/places'
import { mix, rgb } from '../art/raster'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { FOREGROUND } from '../game/layout'
import { BackIcon, CheckIcon } from '../components/ui/icons'
import { LevelStop } from '../components/ui/LevelStop'
import { Character, css, hasDarkSky, Prop, Scene, units } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { DAY_INFO, DAYS } from '../data/days'
import { getLevelsByDay, isCleared, isComplete } from '../data/levels'
import { useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useDrawAhead } from '../hooks/useSpriteImage'

const COLUMNS = { narrow: 3, wide: 6 }

/** Willie, or his truck on Day 5, above the chosen stop. He runs there when the choice changes. */
function Walker({ day, stop }: { day: number; stop: number }) {
  const [from, setFrom] = useState(stop)
  const running = from !== stop
  const place = { '--wide': stop % COLUMNS.wide, '--narrow': stop % COLUMNS.narrow, '--half': day === 5 ? 106 : 55 } as CSSProperties
  useEffect(() => {
    const timer = setTimeout(() => setFrom(stop), 450)
    return () => clearTimeout(timer)
  }, [stop])

  return (
    <div className="walker" style={{ ...place, bottom: units(FOREGROUND) }}>
      <div className="ground-shadow absolute inset-x-0 bottom-0" />
      <div className={`relative ${running ? 'running' : ''} ${stop < from ? '-scale-x-100' : ''}`}>
        {day === 5
          ? <Character name="jet-willie" scale={0.5} />
          : running ? <Character name="willie" scale={1.25} /> : <Character name="willie-idle" scale={1.25} />}
      </div>
    </div>
  )
}

function DayScene({ day, stop }: { day: number; stop: number }) {
  const [first, second] = PLACES[day].trees
  return (
    <Scene
      day={day}
      sunLeft="var(--sun)"
      landmark="var(--landmark)"
      distant={<Prop name={day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'} right="var(--tower)" above={-90} />}
      lawn={
        <>
          <Prop name={`tree-${first}`} left="-3%" above={-16} />
          {day === 5
            ? <Prop name="street-lamp" right="22%" above={28} className="hidden sm:block" />
            : <Prop name={`tree-${second}`} right="-2%" above={-14} />}
        </>
      }
    >
      <Walker day={day} stop={stop} />
    </Scene>
  )
}

function DayView({ day }: { day: number }) {
  const { isLevelUnlocked, getProgress } = useGameProgress()
  const levels = getLevelsByDay(day)
  const cleared = levels.map(level => isCleared(getProgress(level.id)))
  const next = cleared.findIndex((done, i) => !done && isLevelUnlocked(levels[i].id))
  const current = next < 0 ? levels.length - 1 : next
  const [stop, setStop] = useState(current)
  useDrawAhead(levels[current])
  const stops = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (highlightsChoices()) stops.current?.querySelector<HTMLElement>('[data-current]')?.focus({ preventScroll: true })
  }, [])

  const { verge } = DAY_INKS[day]
  return (
    <>
      <section className="map-town">
        <DayScene day={day} stop={stop} />
        <div className="map-title">
          <h1 className="text-3xl font-semibold sm:text-5xl">{DAY_INFO[day].title}</h1>
          <p className="mt-3 hidden max-w-md text-lg leading-snug text-pretty sm:[@media(height>=520px)]:block">{DAY_INFO[day].flavor}</p>
        </div>
      </section>
      <section className="map-ground" style={{ background: css(mix(verge[0], rgb('#142030'), 0.35)), borderColor: css(verge[0]) }}>
        <ol ref={stops}>
          {levels.map((level, i) => (
            <LevelStop
              key={level.id}
              level={level}
              progress={getProgress(level.id)}
              unlocked={isLevelUnlocked(level.id)}
              supplied={i === 0 || cleared[i - 1]}
              current={i === current}
              onSelect={() => setStop(i)}
            />
          ))}
        </ol>
      </section>
    </>
  )
}

/** The town above ground, and under the grass the water main with a valve for every level. */
export function LevelSelectPage() {
  const { state } = useGameProgress()
  const [searchParams, setSearchParams] = useSearchParams()
  useSong(MENU_SONG)
  const requestedDay = Number(searchParams.get('day'))
  const selectedDay = DAYS.includes(requestedDay) ? requestedDay : 1

  return (
    <main data-menu className={`screen flex flex-col ${hasDarkSky(selectedDay) ? 'text-white' : 'text-ink'}`}>
      <DayView key={selectedDay} day={selectedDay} />
      <div className="corner absolute inset-x-0 top-0 flex items-center justify-between gap-3">
        <GoLink to="/" data-back aria-label="Title screen" className="icon-button"><BackIcon /></GoLink>
        <nav aria-label="Days" className="flex gap-1.5 sm:gap-2.5">
          {DAYS.map(day => {
            const { sky } = DAY_INKS[day]
            const done = isComplete(state.progress, day)
            return (
              <button
                key={day}
                onClick={() => setSearchParams(day === 1 ? {} : { day: String(day) })}
                aria-label={`Day ${day}, ${DAY_INFO[day].title}${done ? ', complete' : ''}`}
                aria-current={selectedDay === day ? 'page' : undefined}
                className={`day-tile ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`}
                style={{ background: `linear-gradient(${css(sky[0])}, ${css(sky[1])} 60%, ${css(sky[2])})` }}
              >
                <span className="hidden sm:inline">Day</span>{day}
                {done && <span className="day-done"><CheckIcon /></span>}
              </button>
            )
          })}
        </nav>
      </div>
    </main>
  )
}
