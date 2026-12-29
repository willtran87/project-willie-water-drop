import { useSearchParams } from 'react-router'
import { DAY_INKS } from '../art/palette'
import { mix, rgb } from '../art/raster'
import { hasDarkSky } from '../art/weather'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { DayNav } from '../components/ui/DayTiles'
import { BackIcon } from '../components/ui/icons'
import { css, Prop, Scene } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { DAYS } from '../data/days'
import { getLevelsByDay, LEVEL_NAMES } from '../data/levels'
import { getQuestions, QUESTION_COUNT } from '../data/trivia'
import { useGameProgress } from '../hooks/useGameProgress'
import type { LevelConfig } from '../types'

interface LevelFactsProps {
  level: LevelConfig
  known: readonly string[]
  unlocked: boolean
}

function LevelFacts({ level, known, unlocked }: LevelFactsProps) {
  const questions = getQuestions(level.id)
  const found = questions.filter(({ id }) => known.includes(id))
  return (
    <section>
      <h2 className="text-xl font-semibold">{LEVEL_NAMES[level.levelInDay]}</h2>
      {found.map(({ id, question, options, correctIndex, fact }) => (
        <div key={id} className="fact">
          <p className="text-white/85">{question}</p>
          <p className="my-1 font-display text-xl font-semibold leading-tight">{options[correctIndex]}</p>
          <p>{fact}</p>
        </div>
      ))}
      {found.length < questions.length && (
        <p className="mt-3 text-white/85">
          {unlocked
            ? <GoLink to={`/game/${level.id}`} className="fact-link">{found.length > 0 ? 'Play again for another' : 'Play to find one'}</GoLink>
            : `Clear level ${level.levelInDay - 1} first`}
        </p>
      )}
    </section>
  )
}

/** Everything the player has learned, day by day. Laid out like the level map, with the facts under the grass. */
export function FactsPage() {
  const { state: { facts }, isLevelUnlocked } = useGameProgress()
  const [searchParams, setSearchParams] = useSearchParams()
  useSong(MENU_SONG)
  // Unless asked for a day, open at the latest fact
  const [requested, latest] = [Number(searchParams.get('day')), Number(facts.at(-1)?.[0])]
  const day = [requested, latest].find(day => DAYS.includes(day)) ?? 1
  const levels = getLevelsByDay(day).filter(level => !level.isBonus)
  const { verge } = DAY_INKS[day]

  return (
    <main data-menu className={`screen flex flex-col ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`}>
      <section className="map-town facts-town">
        <Scene key={day} day={day} sunLeft="var(--sun)" landmark="var(--landmark)">
          <Prop name="willie-professor" right="var(--teacher)" scale={1.35} shadow />
        </Scene>
        <div className="map-title">
          <h1 className="text-3xl font-semibold sm:text-5xl">Water facts</h1>
        </div>
      </section>
      <section
        key={day}
        data-scrolls
        tabIndex={0}
        aria-label={`Facts from Day ${day}`}
        className="map-ground facts-ground"
        style={{ background: css(mix(verge[0], rgb('#142030'), 0.35)), borderColor: css(verge[0]) }}
      >
        <p className="facts-count">
          <strong>{facts.length} of {QUESTION_COUNT} found.</strong>{facts.length < QUESTION_COUNT && ' Every level has three, so play it again for another.'}
        </p>
        <div className="facts">
          {levels.map(level => <LevelFacts key={level.id} level={level} known={facts} unlocked={isLevelUnlocked(level.id)} />)}
        </div>
      </section>
      <div className="corner absolute inset-x-0 top-0 flex items-center justify-between gap-3">
        <GoLink to="/" data-back aria-label="Title screen" className="icon-button"><BackIcon /></GoLink>
        <DayNav
          selected={day}
          onSelect={day => setSearchParams({ day: String(day) })}
          isDone={day => getLevelsByDay(day).flatMap(level => getQuestions(level.id)).every(({ id }) => facts.includes(id))}
        />
      </div>
    </main>
  )
}
