import { DAY_INKS } from '../art/palette'
import { hasDarkSky } from '../art/weather'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { BackLink } from '../components/ui/BackLink'
import { Portrait } from '../components/ui/Portrait'
import { css, Prop, Scene } from '../components/ui/Scene'
import { prefersStillness } from '../components/ui/Water'
import { CAST } from '../data/cast'
import { getContinueLevel } from '../data/levels'
import { useGameProgress } from '../hooks/useGameProgress'
import { useScreenName } from '../hooks/useScreenName'

/** Everybody the player has met on the way, and what each of them has to do with water. */
export function CastPage() {
  const { state: { progress, met } } = useGameProgress()
  useSong(MENU_SONG)
  useScreenName('The cast')
  // Willie introduces himself on the title screen
  const isKnown = (id: string) => id === 'willie' || met.includes(id)
  const known = CAST.filter(({ id }) => isKnown(id))
  const strangers = CAST.filter(({ id, isRestless }) => !isKnown(id) && !(isRestless && prefersStillness()))
  const { day } = getContinueLevel(progress)

  return (
    <main data-menu className={`screen flex flex-col ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`}>
      <section className="map-town facts-town">
        <Scene day={day} sunLeft="var(--sun)" landmark="var(--landmark)">
          <Prop name="willie-cool" right="var(--teacher)" scale={1.35} shadow />
        </Scene>
        <div className="map-title">
          <h1 className="text-[2.6rem] leading-none sm:text-[4rem]">The cast</h1>
        </div>
      </section>
      <section data-scrolls tabIndex={0} aria-label="Characters you have met" className="map-ground facts-ground" style={{ borderColor: css(DAY_INKS[day].verge[0]) }}>
        <p className="facts-count">
          <strong>{known.length} of {known.length + strangers.length} met.</strong> {strangers.length > 0 ? 'The rest turn up as you play.' : "That's everybody."}
        </p>
        <ul className="cast">
          {known.map(({ id, name, fact, picture }) => (
            <li key={id} className="fact cast-member">
              <Portrait picture={picture} />
              <h2 className="cast-name">{name}</h2>
              <p className="cast-fact">{fact}</p>
            </li>
          ))}
          {/* Room for the rest, whom the count mentions */}
          {strangers.length > 0 && <li aria-hidden="true" className="cast-strangers">{strangers.map(({ id }) => <span key={id} className="fact-missing">?</span>)}</li>}
        </ul>
      </section>
      <div className="corner absolute left-0 top-0"><BackLink to="/">Title screen</BackLink></div>
    </main>
  )
}
