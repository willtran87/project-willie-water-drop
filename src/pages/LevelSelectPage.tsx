import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { DayNav } from '../components/ui/DayTiles'
import { BackIcon, CheckIcon } from '../components/ui/icons'
import { LevelStop } from '../components/ui/LevelStop'
import { MapSheet, useMapAhead } from '../components/ui/MapSheet'
import { GoLink } from '../components/ui/Water'
import { DAY_INFO, DAYS } from '../data/days'
import { getContinueLevel, getLevelsByDay, isCleared, isComplete } from '../data/levels'
import { useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useDrawAhead } from '../hooks/useSpriteImage'

/** Starts a menu at the next thing to do, for anyone with a mouse or keyboard. */
function useStartAtCurrent() {
  const stops = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (highlightsChoices()) stops.current?.querySelector<HTMLElement>('[data-current]')?.focus({ preventScroll: true })
  }, [])
  return stops
}

function MapHeader({ title, back, backTo, children }: { title: string; back: string; backTo: string; children?: ReactNode }) {
  return (
    <header className="map-head">
      <GoLink to={backTo} data-back aria-label={back} className="icon-button"><BackIcon /></GoLink>
      <h1>{title}</h1>
      {children}
    </header>
  )
}

/** The whole town, with a place for each day of the week. */
function TownMap() {
  const { state: { progress } } = useGameProgress()
  const current = DAYS.indexOf(getContinueLevel(progress).day)
  const [stop, setStop] = useState(current)
  const stops = useStartAtCurrent()
  useMapAhead(DAYS[current])

  return (
    <>
      <MapHeader title="Bloomington" back="Title screen" backTo="/" />
      <MapSheet
        map={0}
        day={1}
        supplied={DAYS.map((_, i) => i === 0 || isComplete(progress, DAYS[i - 1]))}
        stop={stop}
        current={current}
        legend="Follow the water main through Drinking Water Week, one day at a time."
      >
        {places => (
          <ol ref={stops}>
            {DAYS.map((day, i) => {
              const isDone = isComplete(progress, day)
              // The bonus run is an extra
              const levels = getLevelsByDay(day).filter(level => !level.isBonus)
              const done = levels.filter(level => isCleared(progress[level.id])).length
              return (
                <li key={day} className="stop map-stop map-place" style={places[i]}>
                  <GoLink
                    to={`/levels?day=${day}`}
                    aria-label={`Day ${day}, ${DAY_INFO[day].title}, ${isDone ? 'complete' : `${done} of ${levels.length} levels cleared`}`}
                    data-current={i === current || undefined}
                    onFocus={() => setStop(i)}
                    onMouseEnter={() => setStop(i)}
                    className="stop-label"
                  >
                    <span className={`valve ${isDone ? 'valve-open' : i === current ? 'valve-next' : ''}`}>{day}</span>
                    {isDone && <span className="day-done"><CheckIcon /></span>}
                    <span className="map-tag">
                      <span className="map-name">{DAY_INFO[day].title}</span>
                      <span className="map-note">{isDone ? 'Complete' : `${done} of ${levels.length}`}</span>
                    </span>
                  </GoLink>
                </li>
              )
            })}
          </ol>
        )}
      </MapSheet>
    </>
  )
}

/** One day's part of town, with a valve for every level. */
function DayMap({ day }: { day: number }) {
  const { isLevelUnlocked, getProgress } = useGameProgress()
  const levels = getLevelsByDay(day)
  const cleared = levels.map(level => isCleared(getProgress(level.id)))
  const next = cleared.findIndex((done, i) => !done && isLevelUnlocked(levels[i].id))
  const current = next < 0 ? levels.length - 1 : next
  const [stop, setStop] = useState(current)
  const stops = useStartAtCurrent()
  useDrawAhead(levels[current])

  return (
    <MapSheet
      map={day}
      day={day}
      // The town has the weather of whichever level Willie is standing at
      weather={levels[stop].weather}
      supplied={levels.map((_, i) => i === 0 || cleared[i - 1])}
      stop={stop}
      current={current}
      legend={DAY_INFO[day].flavor}
    >
      {places => (
        <ol ref={stops}>
          {levels.map((level, i) => (
            <LevelStop
              key={level.id}
              level={level}
              place={places[i]}
              progress={getProgress(level.id)}
              unlocked={isLevelUnlocked(level.id)}
              current={i === current}
              onSelect={() => setStop(i)}
            />
          ))}
        </ol>
      )}
    </MapSheet>
  )
}

/** A map of the town, and one of each day's part of it. */
export function LevelSelectPage() {
  const { state } = useGameProgress()
  const [searchParams, setSearchParams] = useSearchParams()
  useSong(MENU_SONG)
  const day = Number(searchParams.get('day'))

  return (
    <main data-menu className="screen map-screen">
      {DAYS.includes(day)
        ? (
          <>
            <MapHeader title={DAY_INFO[day].title} back="Town map" backTo="/levels">
              <DayNav selected={day} onSelect={day => setSearchParams({ day: String(day) })} isDone={day => isComplete(state.progress, day)} />
            </MapHeader>
            <DayMap key={day} day={day} />
          </>
        )
        : <TownMap />}
    </main>
  )
}
