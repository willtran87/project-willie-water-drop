import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router'
import { hasDarkSky, inLight, WEATHER } from '../art/weather'
import { DAY_INKS } from '../art/palette'
import { PLACES } from '../art/places'
import { mix, rgb } from '../art/raster'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { FOREGROUND } from '../game/layout'
import { DayNav } from '../components/ui/DayTiles'
import { BackIcon } from '../components/ui/icons'
import { LevelStop } from '../components/ui/LevelStop'
import { Character, css, hex, Prop, Scene, units } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { DAY_INFO, DAYS } from '../data/days'
import { getLevelsByDay, isCleared, isComplete } from '../data/levels'
import type { Weather } from '../types'
import { useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useDrawAhead } from '../hooks/useSpriteImage'

const COLUMNS = { narrow: 3, wide: 6 }

/** Willie, or his truck on Day 5, above the chosen stop. He runs there when the choice changes. */
function Walker({ day, stop }: { day: number; stop: number }) {
  const [from, setFrom] = useState(stop)
  const running = from !== stop
  const place = { '--wide': stop % COLUMNS.wide, '--narrow': stop % COLUMNS.narrow, '--half': day === 5 ? 106 : 75 } as CSSProperties
  useEffect(() => {
    const timer = setTimeout(() => setFrom(stop), 450)
    return () => clearTimeout(timer)
  }, [stop])

  return (
    <div className="walker" style={{ ...place, bottom: units(FOREGROUND) }}>
      <div className="ground-shadow absolute bottom-0" style={{ insetInline: day === 5 ? 0 : units(20) }} />
      <div className={`relative ${running ? 'running' : ''} ${stop < from ? '-scale-x-100' : ''}`}>
        {day === 5
          ? <Character name="jet-willie" scale={0.5} />
          : running ? <Character name="willie" scale={1.25} /> : <Character name="willie-idle" scale={1.25} className="running" />}
      </div>
    </div>
  )
}

function DayScene({ day, stop, weather }: { day: number; stop: number; weather: Weather }) {
  const [first, second] = PLACES[day].trees
  return (
    <Scene
      day={day}
      weather={weather}
      clouds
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
  // The town has the weather of whichever level Willie is standing at
  const { weather } = levels[stop]
  const grass = verge[0].reduce((color, value) => color * 256 + value, 0)
  return (
    <>
      <section className="map-town">
        <DayScene day={day} stop={stop} weather={weather} />
        <div className={`map-title ${hasDarkSky(day, weather) ? 'text-white' : 'text-ink'}`}>
          <h1 className="text-[2.6rem] leading-none sm:text-[4rem]">{DAY_INFO[day].title}</h1>
          <p className="caption mt-4 hidden max-w-md px-4 py-2.5 text-[1.05rem] leading-snug text-pretty sm:[@media(height>=520px)]:block">{DAY_INFO[day].flavor}</p>
        </div>
      </section>
      <section className="map-ground" style={{ backgroundColor: css(mix(verge[0], rgb('#142030'), 0.35)), borderColor: hex(inLight(grass, WEATHER[weather].land)) }}>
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
        <DayNav
          selected={selectedDay}
          onSelect={day => setSearchParams(day === 1 ? {} : { day: String(day) })}
          isDone={day => isComplete(state.progress, day)}
        />
      </div>
    </main>
  )
}
