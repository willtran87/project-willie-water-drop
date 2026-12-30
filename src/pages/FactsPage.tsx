import { useSearchParams } from 'react-router'
import { DAY_INKS } from '../art/palette'
import { hasDarkSky } from '../art/weather'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { BackLink } from '../components/ui/BackLink'
import { LevelStop } from '../components/ui/LevelStop'
import { css, Prop, Scene } from '../components/ui/Scene'
import { StopNav } from '../components/ui/StopTiles'
import { DAY_INFO, DAYS } from '../data/days'
import { getLevelsByDay, isCleared } from '../data/levels'
import { getQuestions, QUESTION_COUNT } from '../data/trivia'
import { useGameProgress } from '../hooks/useGameProgress'
import { useScreenName } from '../hooks/useScreenName'

/** Everything the player has learned, stop by stop, along the same water main as the maps. */
export function FactsPage() {
  const { state: { facts }, isLevelUnlocked, getProgress } = useGameProgress()
  const [searchParams, setSearchParams] = useSearchParams()
  useSong(MENU_SONG)
  useScreenName('Water facts')
  // Unless asked for a stop, open at the latest fact
  const [requested, latest] = [Number(searchParams.get('stop')), Number(facts.at(-1)?.[0])]
  const day = [requested, latest].find(day => DAYS.includes(day)) ?? 1
  const levels = getLevelsByDay(day).filter(level => !level.isBonus)
  const cleared = levels.map(level => isCleared(getProgress(level.id)))
  const here = levels.flatMap(level => getQuestions(level.id))
  const foundHere = here.filter(({ id }) => facts.includes(id)).length
  const { verge } = DAY_INKS[day]

  return (
    <main data-menu className={`screen flex flex-col ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`}>
      <section className="map-town facts-town">
        <Scene key={day} day={day} sunLeft="var(--sun)" landmark="var(--landmark)">
          <Prop name="willie-professor" right="var(--teacher)" scale={1.35} shadow />
        </Scene>
        <div className="map-title">
          <h1 className="text-[2.6rem] leading-none sm:text-[4rem]">Water facts</h1>
        </div>
      </section>
      <section
        key={day}
        data-scrolls
        tabIndex={0}
        aria-label={`Facts from ${DAY_INFO[day].title}`}
        className="map-ground facts-ground"
        style={{ borderColor: css(verge[0]) }}
      >
        <h2 className="facts-stop">{DAY_INFO[day].title}</h2>
        <p className="facts-count">
          <strong>{foundHere === here.length ? 'All' : `${foundHere} of`} {here.length} found here, {facts.length === QUESTION_COUNT ? 'and all' : `${facts.length} of`} {QUESTION_COUNT} in town.</strong>
          {foundHere < here.length && ' Every level has a few, so play it again for another.'}
        </p>
        <ol className="facts">
          {levels.map((level, i) => {
            const questions = getQuestions(level.id)
            const found = questions.filter(({ id }) => facts.includes(id))
            const unlocked = isLevelUnlocked(level.id)
            return (
              <LevelStop
                key={level.id}
                level={level}
                progress={getProgress(level.id)}
                unlocked={unlocked}
                supplied={i === 0 ? unlocked : cleared[i - 1]}
                current={unlocked && !cleared[i]}
                note={`${found.length} of ${questions.length} found`}
              >
                <div className="facts-of-level">
                  {found.map(({ id, question, options, correctIndex, fact }) => (
                    <div key={id} className="fact">
                      <p>{question}</p>
                      <p className="fact-answer">{options[correctIndex]}</p>
                      <p>{fact}</p>
                    </div>
                  ))}
                  {/* Room for the rest, which the note under the valve counts */}
                  {questions.slice(found.length).map(({ id }) => <div key={id} aria-hidden="true" className="fact-missing">?</div>)}
                </div>
              </LevelStop>
            )
          })}
        </ol>
      </section>
      <div className="corner absolute inset-x-0 top-0 flex items-center justify-between gap-3">
        <BackLink to="/">Title screen</BackLink>
        <StopNav
          selected={day}
          onSelect={day => setSearchParams({ stop: String(day) })}
          isDone={day => getLevelsByDay(day).flatMap(level => getQuestions(level.id)).every(({ id }) => facts.includes(id))}
        />
      </div>
    </main>
  )
}
