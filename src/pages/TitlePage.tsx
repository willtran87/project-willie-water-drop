import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { DAY_INKS } from '../art/palette'
import { hasDarkSky } from '../art/weather'
import { PLACES } from '../art/places'
import { play } from '../audio/effects'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { FAR_LANE_TINT, FOREGROUND, LANDSCAPE } from '../game/layout'
import { useGameProgress } from '../hooks/useGameProgress'
import { highlightsChoices, howToJump } from '../hooks/useMenuKeys'
import { useScreenName } from '../hooks/useScreenName'
import { useDrawAhead } from '../hooks/useSpriteImage'
import { getContinueLevel, isComplete } from '../data/levels'
import { Logo } from '../components/ui/Logo'
import { HoldButton } from '../components/ui/HoldButton'
import { SettingButton } from '../components/ui/SettingButton'
import { FullScreenIcon, LeaveFullScreenIcon } from '../components/ui/icons'
import { Character, css, Prop, Scene, Strip, units } from '../components/ui/Scene'
import { Poke } from '../components/ui/Poke'
import { Sign } from '../components/ui/Sign'
import { Sprite } from '../components/ui/Sprite'
import { useMapAhead } from '../components/ui/MapSheet'
import { GoLink } from '../components/ui/Water'
import type { LevelConfig } from '../types'

// Colours the truck as the game does in the far lane
const [r, g, b] = [16, 8, 0].map(bits => ((FAR_LANE_TINT >> bits) & 255) / 255)
const FAR_COLOURS = `${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`

// Hydrants come by this often, in units. The hops and lane changes in index.css take the same time and miss each one.
const HYDRANT_SPAN = 1200

/** Willie out for a run, or a drive on Day 5, dodging hydrants in the place and weather the player has reached. */
function RunningScene({ level: { day, weather, playerType } }: { level: LevelConfig }) {
  const [first, second] = PLACES[day].trees
  const isDriving = playerType === 'jet-willie'
  return (
    <Scene
      day={day}
      weather={weather}
      clouds
      moving
      pokeable
      // Just clear of the menu, whatever the size of the window
      sunLeft={`max(11%, ${units(60)})`}
      landmark={units(420)}
      distant={
        <Prop name={day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'} right="var(--tower)" above={-90} className="title-tower" pokeable />
      }
      roadside={isDriving && (
        <Strip span={2250}>
          {[-130, 620, 1370].map(left => <Prop key={left} name="street-lamp" left={units(left)} above={28} />)}
          <Prop name="bench" left={units(1120)} above={LANDSCAPE.roadside} />
          <Prop name="signpost" left={units(1820)} above={LANDSCAPE.roadside} />
        </Strip>
      )}
      lawn={!isDriving && (
        <Strip span={2100} pace={0.45}>
          <Prop name={`tree-${first}`} left={units(-40)} above={18} shadow={0.5} />
          <Prop name="bench" left={units(420)} above={LANDSCAPE.furniture} shadow />
          <Prop name={`tree-${second}`} left={units(780)} above={16} shadow={0.5} />
          <Prop name="signpost" left={units(1140)} above={LANDSCAPE.furniture} shadow />
          <Prop name={`tree-${first}`} left={units(1500)} above={20} shadow={0.5} />
        </Strip>
      )}
    >
      {isDriving ? (
        <div className="lane absolute" style={{ left: units(30), bottom: units(FOREGROUND) }}>
          <div className="lane-shadow ground-shadow absolute inset-x-0 bottom-0" />
          <svg width="0" height="0" className="absolute"><filter id="far-lane" colorInterpolationFilters="sRGB"><feColorMatrix values={FAR_COLOURS} /></filter></svg>
          {/* There is some room under the wheels in the picture */}
          <div className="running relative" style={{ marginBottom: units(-18 * 0.6) }}>
            <Poke trick="toot">
              {() => (
                <>
                  <Character name="jet-willie" scale={0.6} />
                  <div className="lane-far absolute inset-0" style={{ filter: 'url(#far-lane)' }}><Character name="jet-willie" scale={0.6} /></div>
                </>
              )}
            </Poke>
          </div>
        </div>
      ) : (
        <div className="absolute" style={{ left: units(86), bottom: units(FOREGROUND) }}>
          <div className="ground-shadow hop-shadow absolute bottom-0" style={{ insetInline: units(26) }} />
          <div className="hop relative">
            <Poke trick="jiggle">
              {() => (
                <>
                  <Character name="willie" scale={1.5} className="hop-run running" />
                  <Character name="willie-jump" scale={1.5} className="hop-up absolute inset-0" />
                  <Character name="willie-fall" scale={1.5} className="hop-down absolute inset-0" />
                  <Character name="willie-land" scale={1.5} className="hop-land absolute inset-0" />
                </>
              )}
            </Poke>
          </div>
        </div>
      )}
      <Strip span={HYDRANT_SPAN}>
        <Prop name="obsticle-1" left={units(735)} scale={1.15} shadow pokeable />
      </Strip>
    </Scene>
  )
}

/** Opened from the home screen, the game already has the whole screen. */
const isInstalled = () =>
  !document.fullscreenElement && (window.matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)').matches ?? false)

function onFullScreenChange(listener: () => void) {
  document.addEventListener('fullscreenchange', listener)
  return () => document.removeEventListener('fullscreenchange', listener)
}

function CornerButtons({ onAddToHomeScreen }: { onAddToHomeScreen: () => void }) {
  // iPhones only give the whole screen to games on the home screen
  const needsHomeScreen = !document.fullscreenEnabled && navigator.maxTouchPoints > 0
  const isFull = useSyncExternalStore(onFullScreenChange, () => Boolean(document.fullscreenElement))
  const toggleFullScreen = () => {
    // The browser may refuse, and then nothing changes
    const change = isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    change.catch(() => {})
  }
  return (
    <div className="corner absolute right-0 top-0 flex gap-3">
      <SettingButton setting="sound" className="icon-button" />
      <SettingButton setting="music" className="icon-button" />
      {!isInstalled() && (document.fullscreenEnabled || needsHomeScreen) && (
        <button onClick={needsHomeScreen ? onAddToHomeScreen : toggleFullScreen} aria-label={isFull ? 'Leave full screen' : 'Full screen'} className="icon-button">{isFull ? <LeaveFullScreenIcon /> : <FullScreenIcon />}</button>
      )}
    </div>
  )
}

function HowToPlay({ onClose }: { onClose: () => void }) {
  const steps = [
    { sprite: 'willie-jump', text: `${howToJump()} over hydrants, water meters and tree roots.` },
    { sprite: 'willie-hurt', text: 'Fill the gauge to reach the target. After a bump, carry on from the last valve you passed.' },
    { sprite: 'willie-professor', text: "Answer Willie's water question to open the next level." },
  ]
  return (
    <Sign title="How to play" spread>
      <ol className="mt-5 grid gap-3 [@media(height<520px)]:mt-3 [@media(height<520px)]:sm:grid-cols-3 [@media(height<520px)]:sm:gap-5">
        {steps.map(({ sprite, text }) => (
          <li key={sprite} className="flex items-center gap-4 text-lg leading-snug [@media(height<520px)]:sm:flex-col [@media(height<520px)]:sm:gap-2 [@media(height<520px)]:sm:text-center [@media(height<520px)]:sm:text-base">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-[0.16rem] border-ink bg-[#a9d3d4]"><Sprite name={sprite} scale={0.72} /></span>
            {text}
          </li>
        ))}
      </ol>
      <button data-first data-back onClick={onClose} className="button button-primary mt-7 w-full [@media(height<520px)]:mt-4">Got it</button>
    </Sign>
  )
}

function Settings({ onClose, onReset, hasStarted, hasDucks }: { onClose: () => void; onReset: () => void; hasStarted: boolean; hasDucks: boolean }) {
  const words = useId()
  const done = useRef<HTMLButtonElement>(null)
  const [isReset, setReset] = useState(false)
  const reset = () => {
    onReset()
    setReset(true)
    play('drain')
    // There is nothing left to hold down
    done.current?.focus({ preventScroll: true })
  }
  return (
    <Sign title="Settings" spread>
      <div className="setting-buttons mt-5 [@media(height<520px)]:mt-3">
        <SettingButton setting="sound" className="button button-with-icon">Sound</SettingButton>
        <SettingButton setting="music" className="button button-with-icon">Music</SettingButton>
      </div>
      <p id={words} role="status" className="mt-7 text-lg leading-snug [@media(height<520px)]:mt-4 [@media(height<520px)]:text-base">
        {hasStarted
          ? <>Resetting erases every level cleared, best score{hasDucks ? ', water fact and rubber duck' : ' and water fact'} on this device, and turns the cast back into silhouettes. This can't be undone.</>
          : isReset ? 'Your progress has been reset.' : 'There is no progress to reset yet.'}
      </p>
      <div className="mt-3 grid gap-7 [@media(height<520px)]:grid-cols-[3fr_2fr] [@media(height<520px)]:gap-4">
        <HoldButton onHeld={reset} disabled={!hasStarted} describedBy={words}>Hold to reset progress</HoldButton>
        <button ref={done} data-first data-back onClick={onClose} className="button button-primary">Done</button>
      </div>
    </Sign>
  )
}

function AddToHomeScreen({ onClose, hasStarted }: { onClose: () => void; hasStarted: boolean }) {
  return (
    <Sign title="Play full screen">
      <ol className="mt-4 list-decimal space-y-2 pl-6 text-lg leading-snug">
        <li>Open your browser's Share menu.</li>
        <li>Choose Add to Home Screen.</li>
        <li>Open Willie from your home screen.</li>
      </ol>
      {hasStarted && <p className="mt-4 leading-snug">Levels you cleared here may not show up there.</p>}
      <button data-first data-back onClick={onClose} className="button button-primary mt-7 w-full">Got it</button>
    </Sign>
  )
}

function About({ onClose }: { onClose: () => void }) {
  return (
    <Sign title="Drinking Water Week" spread>
      <p className="mt-3 leading-relaxed [@media(height<520px)]:mt-2 [@media(height<520px)]:leading-snug">
        Willie Water Drop celebrates the systems, people, and habits that keep safe
        drinking water flowing. The questions cover water conservation, treatment,
        and the journey from source to tap.
      </p>
      <p className="mt-3 leading-relaxed [@media(height<520px)]:mt-2 [@media(height<520px)]:leading-snug">
        The City of Bloomington, Minnesota Public Works Department keeps essential
        water, sewer, storm water, streets, and fleet services running for the
        community.
      </p>
      <p className="mt-2 flex flex-wrap gap-x-6 font-bold [@media(height<520px)]:mt-0.5 underline decoration-ink/40 underline-offset-4">
        <a className="py-2.5" href="https://www.awwa.org/communications-and-outreach/drinking-water-week/" target="_blank" rel="noopener noreferrer">Learn more at AWWA.org</a>
        <a className="py-2.5" href="https://www.bloomingtonmn.gov/eng/public-works-department" target="_blank" rel="noopener noreferrer">Visit Bloomington Public Works</a>
      </p>
      <button data-first data-back onClick={onClose} className="button button-primary mt-4 w-full [@media(height<520px)]:mt-1.5">Got it</button>
    </Sign>
  )
}

export function TitlePage() {
  useMapAhead(0)
  useSong(MENU_SONG)
  useScreenName()
  const { state, eraseProgress } = useGameProgress()
  const [sign, setSign] = useState<'how' | 'settings' | 'about' | 'home-screen' | null>(null)
  const level = getContinueLevel(state.progress)
  useDrawAhead(level)
  const hasDucks = state.ducks.length > 0
  const hasStarted = Object.keys(state.progress).length > 0 || state.met.length > 0
  const hasFacts = state.facts.length > 0
  const hasFinished = isComplete(state.progress)
  const close = () => setSign(null)

  const first = useRef<HTMLAnchorElement>(null)
  useEffect(() => { if (highlightsChoices()) first.current?.focus() }, [])

  return (
    <main data-menu className={`screen title-screen ${hasDarkSky(level.day, level.weather) ? 'text-white' : 'text-ink'}`}>
      <RunningScene level={level} />
      {/* Whatever isn't covered by a button can be poked */}
      <div className="pointer-events-none relative flex h-full flex-col items-center px-5 text-center *:pointer-events-auto">
        <Logo />
        <div className="title-menu">
          <GoLink to="/levels" ref={first} className="button button-primary button-large">Play</GoLink>
          <div className={`title-row ${hasFinished ? 'title-row-full' : ''}`}>
            <button onClick={() => setSign('how')} className="button">How to play</button>
            <GoLink to="/opening" className="button">Replay opening</GoLink>
            {hasFinished && <GoLink to="/finale" className="button">See the ending</GoLink>}
          </div>
          <div className="title-row">
            <GoLink to="/cast" className="button">The cast</GoLink>
            {hasFacts && <GoLink to="/facts" className="button">Water facts</GoLink>}
            <button onClick={() => setSign('settings')} className="button">Settings</button>
          </div>
        </div>
        <button onClick={() => setSign('about')} className="credit" style={{ background: css(DAY_INKS[level.day].verge[0]) }}>
          Made for Drinking Water Week in Bloomington, Minnesota
        </button>
      </div>
      {hasFinished && <div className="corner absolute left-0 top-0"><GoLink to="/ending" className="button">Your trip</GoLink></div>}
      <CornerButtons onAddToHomeScreen={() => setSign('home-screen')} />
      {sign === 'how' && <HowToPlay onClose={close} />}
      {sign === 'settings' && <Settings onClose={close} onReset={eraseProgress} hasStarted={hasStarted} hasDucks={hasDucks} />}
      {sign === 'about' && <About onClose={close} />}
      {sign === 'home-screen' && <AddToHomeScreen onClose={close} hasStarted={hasStarted} />}
    </main>
  )
}
