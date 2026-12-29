import { DAY_INKS } from '../art/palette'
import { hasDarkSky } from '../art/weather'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { BackLink } from '../components/ui/BackLink'
import { Portrait } from '../components/ui/Portrait'
import { css, Prop, Scene } from '../components/ui/Scene'
import { prefersStillness } from '../components/ui/Water'
import { CAST, pictureOf } from '../data/cast'
import { getContinueLevel } from '../data/levels'
import { useGameProgress } from '../hooks/useGameProgress'
import { useScreenName } from '../hooks/useScreenName'

/** Everybody there is to meet on the way, and what each of them has to do with water. Whoever hasn't turned up yet is only a silhouette. */
export function CastPage() {
  const { state: { progress, met } } = useGameProgress()
  useSong(MENU_SONG)
  useScreenName('The cast')
  // Willie introduces himself on the title screen
  const isKnown = (id: string) => id === 'willie' || met.includes(id)
  const cast = CAST.filter(({ id, isRestless }) => isKnown(id) || !(isRestless && prefersStillness()))
  const known = cast.filter(({ id }) => isKnown(id)).length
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
      <section data-scrolls tabIndex={0} aria-label="Characters" className="map-ground facts-ground cast-table" style={{ borderColor: css(DAY_INKS[day].verge[0]) }}>
        <p className="facts-count">
          <strong>{known} of {cast.length} met.</strong> {known < cast.length ? 'The rest turn up as you play.' : "That's everybody."}
        </p>
        <ul className="cast">
          {cast.map(member => (
            <li key={member.id} className="fact cast-member">
              <Portrait picture={pictureOf(member, progress)} isSilhouette={!isKnown(member.id)} />
              <h2 className="cast-name">{member.name}</h2>
              {!isKnown(member.id) && <p className="sr-only">Not met yet.</p>}
              <p className="cast-fact">{member.fact}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className="corner absolute left-0 top-0"><BackLink to="/">Title screen</BackLink></div>
    </main>
  )
}
