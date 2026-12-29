import { useEffect, useRef } from 'react'
import { Navigate } from 'react-router'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { HydrantSpray } from '../components/ui/HydrantSpray'
import { Prop, Scene, units } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { getContinueLevel, isComplete } from '../data/levels'
import { GALLONS_A_YEAR } from '../data/taps'
import { LANDSCAPE } from '../game/layout'
import { DUCK_COUNT, useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useScreenName } from '../hooks/useScreenName'

const count = (number: number, thing: string) => `${number.toLocaleString('en-US')} ${thing}${number === 1 ? '' : 's'}`
// The rubber ducks line up in two rows, close enough together for all of them to fit across a phone
const DUCK_EVERY = 21
const DUCK_ROWS = [-27, -52]
const fromMiddle = (distance: number) => `calc(50% + ${units(distance)})`
// Everybody he has helped has come to see, on the grass behind him, clear of him and the hydrants
const HELPED = [['drippy', -202], ['murk', -126], ['al', 40], ['flusher', 95], ['greasy', 141]] as const

/** What the player's trip across town came to, on the morning after: the hydrants Willie has been dodging are opened for him. */
export function EndingPage() {
  const { state: { progress, totalJumps, totalDeaths, facts, ducks, taps } } = useGameProgress()
  useSong(MENU_SONG)
  useScreenName('Your trip')
  const first = useRef<HTMLAnchorElement>(null)
  useEffect(() => { if (highlightsChoices()) first.current?.focus() }, [])
  if (!isComplete(progress)) return <Navigate to="/" replace />

  return (
    <main data-menu className="screen ending text-ink">
      <Scene
        day={1}
        sunLeft="16%"
        cheering
        landmark="calc(50% - var(--u) * 560)"
        distant={<Prop name="water-tower-2" right="var(--tower)" above={-90} className="ending-tower" />}
      >
        <div className="ending-cast">
          {HELPED.map(([boss, left]) => <Prop key={boss} name={`portrait-${boss}-fixed`} left={fromMiddle(left)} above={LANDSCAPE.furniture} scale={0.32} shadow />)}
          <Prop name="hydrant-open" left={fromMiddle(-255)} scale={1.15} shadow />
          <Prop name="hydrant-open" left={fromMiddle(201)} scale={1.15} shadow />
          <Prop name="willie-cool" left={fromMiddle(-36)} scale={1.4} shadow />
          {/* No hard feelings */}
          <Prop name="laughing-meter" left={fromMiddle(-385)} scale={1.1} shadow />
          <Prop name="laughing-roots" left={fromMiddle(290)} shadow />
          <HydrantSpray />
          {ducks.map((id, i) => (
            <Prop key={id} name="rubber-duck" left={fromMiddle((i - (ducks.length - 1) / 2) * DUCK_EVERY - 17)} above={DUCK_ROWS[i % 2]} scale={0.64} shadow />
          ))}
        </div>
      </Scene>
      <div className="ending-words">
        <h1 className="headline">The water is flowing</h1>
        <p>
          You got Willie all the way across Bloomington,
          with {count(facts.length, 'question')} answered, {count(totalJumps, 'jump')} and {count(totalDeaths, 'bump')}.
          {' '}{ducks.length === DUCK_COUNT ? `All ${DUCK_COUNT} runaway rubber ducks came along.` : `Of the ${DUCK_COUNT} runaway rubber ducks, ${ducks.length || 'none'} came along.`}
          {taps > 0 && ` He also shut off ${count(taps, 'leaky tap')}. Left to drip, ${taps === 1 ? 'it' : 'they'} would waste more than ${count(taps * GALLONS_A_YEAR, 'gallon')} a year.`}
        </p>
        <p className="ending-tip">Here is one to try today: turn off the tap while you brush your teeth. It saves up to 8 gallons a day.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-4 [@media(height<520px)]:mt-3">
          <GoLink ref={first} to={`/game/${getContinueLevel(progress).id}`} className="button button-primary">Play a bonus run</GoLink>
          <GoLink data-back to="/" className="button">Title screen</GoLink>
        </div>
      </div>
    </main>
  )
}
