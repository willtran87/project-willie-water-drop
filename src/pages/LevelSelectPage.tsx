import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { BackLink } from '../components/ui/BackLink'
import { CheckIcon, LockIcon } from '../components/ui/icons'
import { DuckMark, LevelStop } from '../components/ui/LevelStop'
import { MapSheet, useMapAhead } from '../components/ui/MapSheet'
import { GoLink } from '../components/ui/Water'
import { DAY_INFO, DAYS } from '../data/days'
import { getContinueLevel, getLevelsByDay, howToUnlock, isCleared, isComplete, isUnlocked } from '../data/levels'
import { useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useScreenName } from '../hooks/useScreenName'
import { useDrawAhead } from '../hooks/useSpriteImage'

/** Starts a menu at the next thing to do, for anyone with a mouse or keyboard. */
function useStartAtCurrent() {
  const stops = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (highlightsChoices()) stops.current?.querySelector<HTMLElement>('[data-current]')?.focus({ preventScroll: true })
  }, [])
  return stops
}

function MapHeader({ title, back, backTo }: { title: string; back: string; backTo: string }) {
  useScreenName(title)
  return (
    <header className="map-head">
      <BackLink to={backTo}>{back}</BackLink>
      <h1>{title}</h1>
    </header>
  )
}

/** The whole town, with every stop along the water main. */
function TownMap() {
  const { state: { progress, ducks } } = useGameProgress()
  const current = DAYS.indexOf(getContinueLevel(progress).day)
  const [stop, setStop] = useState(current)
  const stops = useStartAtCurrent()
  const isFinished = isComplete(progress)
  useMapAhead(DAYS[current])

  return (
    <>
      <MapHeader title="Bloomington" back="Title screen" backTo="/" />
      <MapSheet
        map={0}
        day={1}
        supplied={DAYS.map((_, i) => i === 0 || isComplete(progress, DAYS[i - 1]))}
        stop={stop}
        current={isFinished ? undefined : current}
        legend={isFinished ? 'Water runs all the way across town. Go back to any stop you like.' : 'Follow the water main across town. Complete a stop to open the next.'}
      >
        {places => (
          <ol ref={stops}>
            {DAYS.map((day, i) => {
              const [first] = getLevelsByDay(day)
              if (!isUnlocked(first, progress)) return (
                <li key={day} className="stop map-stop map-place" style={places[i]}>
                  <div className="stop-label">
                    <span className="valve valve-shut"><LockIcon /></span>
                    <span className="map-tag">
                      <span className="map-name">{DAY_INFO[day].title}</span>
                      {/* The lock says as much to anyone who can see it */}
                      <span className="sr-only">{howToUnlock(first)}</span>
                    </span>
                  </div>
                </li>
              )
              const isDone = isComplete(progress, day)
              // The bonus run is an extra
              const levels = getLevelsByDay(day).filter(level => !level.isBonus)
              const done = levels.filter(level => isCleared(progress[level.id])).length
              const hasDucks = levels.every(level => ducks.includes(level.id))
              return (
                <li key={day} className="stop map-stop map-place" style={places[i]}>
                  <GoLink
                    to={`/levels?stop=${day}`}
                    aria-label={`${DAY_INFO[day].title}, ${isDone ? 'complete' : `${done} of ${levels.length} levels cleared`}${hasDucks ? ', every rubber duck caught' : ''}`}
                    data-current={i === current || undefined}
                    onFocus={() => setStop(i)}
                    onMouseEnter={() => setStop(i)}
                    className="stop-label"
                  >
                    <span className={`valve ${isDone ? 'valve-open' : i === current ? 'valve-next' : ''}`}>{day}</span>
                    {isDone && <span className="stop-done"><CheckIcon /></span>}
                    {hasDucks && <DuckMark />}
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

/** One stop's part of town, with a valve for every level. */
function DayMap({ day }: { day: number }) {
  const { state: { ducks, progress }, isLevelUnlocked, getProgress } = useGameProgress()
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
      // The next stop opens without the bonus run, so the water doesn't wait for it either
      supplied={[...levels.map((_, i) => i === 0 || cleared[i - 1]), isComplete(progress, day)]}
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
              hasDuck={ducks.includes(level.id)}
              onSelect={() => setStop(i)}
            />
          ))}
        </ol>
      )}
    </MapSheet>
  )
}

/** A map of the town, and one of each stop. */
export function LevelSelectPage() {
  const [searchParams] = useSearchParams()
  useSong(MENU_SONG)
  const { isLevelUnlocked } = useGameProgress()
  const day = Number(searchParams.get('stop'))

  return (
    <main data-menu className="screen map-screen">
      {DAYS.includes(day) && isLevelUnlocked(getLevelsByDay(day)[0].id)
        ? (
          <>
            <MapHeader title={DAY_INFO[day].title} back="Town map" backTo="/levels" />
            <DayMap key={day} day={day} />
          </>
        )
        : <TownMap />}
    </main>
  )
}
