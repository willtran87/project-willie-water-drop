import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PageLayout } from '../components/layout/PageLayout'
import { hasDarkSky, Prop, Scene } from '../components/ui/Scene'
import { PLACES } from '../art/places'
import { DAY_INFO, DAYS } from '../data/days'

function HeroScene() {
  return (
    <Scene
      day={1}
      sunLeft="var(--sun)"
      landmark="var(--landmark)"
      distant={
        <>
          <Prop name="cloud-b" left="46%" above={262} className="hidden lg:block" />
          <Prop name="cloud-a" right="3%" above={205} className="hidden sm:block" />
          <Prop name="water-tower-2" right="6%" above={-90} className="hidden sm:block" />
        </>
      }
      lawn={
        <>
          <Prop name="tree-oak" left="-2%" above={-16} />
          <Prop name="tree-maple" right="33%" above={-18} className="hidden sm:block" />
          <Prop name="tree-pine" right="-2%" above={12} />
          <Prop name="bench" right="22%" above={27} className="hidden sm:block" />
        </>
      }
    >
      <Prop name="willie-idle" right="42%" scale={1.7} shadow />
      <Prop name="obsticle-4" right="14%" scale={1.15} shadow />
    </Scene>
  )
}

// What stands on the path in each day's poster
const POSTERS: Record<number, ReactNode> = {
  1: (
    <>
      <Prop name="willie-idle" left="14%" scale={1.2} shadow />
      <Prop name="obsticle-1" right="16%" scale={1.2} shadow />
    </>
  ),
  2: (
    <>
      <Prop name="willie-jump" left="24%" above={112} scale={1.2} shadow />
      <Prop name="obsticle-4" left="34%" shadow />
    </>
  ),
  3: (
    <>
      <Prop name="willie" left="8%" scale={1.2} shadow />
      <Prop name="obsticle-5" right="8%" shadow />
    </>
  ),
  4: (
    <>
      <Prop name="willie-jump" left="10%" above={34} scale={1.2} shadow />
      <Prop name="water-meter" right="16%" above={118} />
      <Prop name="water-meter" right="8%" above={2} />
    </>
  ),
  5: (
    <>
      <Prop name="jet-willie-idle" left="5%" scale={0.72} shadow />
      <Prop name="headlights" left="calc(5% + var(--u) * 252)" above={-10} scale={0.8} />
    </>
  ),
}

function DayPoster({ day }: { day: number }) {
  return (
    <Link
      to={day === 1 ? '/levels' : `/levels?day=${day}`}
      className="group relative block h-72 overflow-hidden rounded-xl [--u:0.62px] last:col-span-2 sm:h-80 md:col-span-2 md:nth-[n+4]:col-span-3 lg:col-span-1! lg:h-80"
    >
      <Scene
        day={day}
        density={1}
        sunLeft="34%"
        className="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        distant={<Prop name={day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'} right="-22%" above={-110} />}
        landmark="-30%"
        lawn={<Prop name={`tree-${PLACES[day].trees[1]}`} left="-14%" above={-14} />}
      >
        {POSTERS[day]}
      </Scene>
      <span className={`relative block p-4 ${hasDarkSky(day) ? 'text-white' : 'text-ink'}`}>
        <span className="block text-sm">Day {day}</span>
        <span className="block font-display text-xl font-semibold leading-tight">{DAY_INFO[day].title}</span>
      </span>
    </Link>
  )
}

export function HomePage() {
  return (
    <PageLayout>
      <section className="relative h-[650px] overflow-hidden [--landmark:-200%] [--sun:80%] [--u:1px] sm:h-[600px] sm:[--landmark:9%] sm:[--sun:59%] lg:h-[660px] lg:[--sun:62%] lg:[--u:1.3px]">
        <HeroScene />
        <div className="relative mx-auto max-w-6xl px-5 pt-12 sm:px-8 sm:pt-20">
          <h1 className="max-w-xl text-[2.6rem] font-semibold leading-[1.05] sm:text-6xl">
            Meet Willie the Water Drop
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed">
            Run, jump, dodge hydrants, and find out where your water comes from
            along the way.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/levels" className="button button-primary text-lg">Play the game</Link>
            <a href="#how-to-play" className="button button-secondary bg-white/60 text-lg">How to play</a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-16">
        <h2 className="text-3xl font-semibold">Five days on the job</h2>
        <p className="mt-2 max-w-xl text-lg text-ink/85">
          Each day has six levels and a new trick to learn. Start with any of them.
        </p>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-6 lg:grid-cols-5">
          {DAYS.map(day => <DayPoster key={day} day={day} />)}
        </div>
      </section>

      <section id="how-to-play" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-14 sm:px-8 sm:py-16">
        <h2 className="text-3xl font-semibold">How to play</h2>
        <div className="mt-5 grid gap-x-12 gap-y-6 text-lg leading-relaxed md:grid-cols-3">
          <p>
            Press <kbd className="rounded border border-ink/30 bg-white px-2 py-0.5 font-sans text-base">Space</kbd>, click, or
            tap to jump over hydrants and water meters.
          </p>
          <p>Keep running until you reach the level's target score. One bump ends the run.</p>
          <p>Answer Willie's water question correctly to open the next level.</p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className="text-2xl font-semibold">Drinking Water Week</h2>
            <p className="mt-3 leading-relaxed text-ink/85">
              Willie Water Drop celebrates the systems, people, and habits that
              keep safe drinking water flowing. The trivia questions cover water
              conservation, treatment, and the journey from source to tap.
            </p>
            <a
              href="https://www.awwa.org/communications-and-outreach/drinking-water-week/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block font-semibold text-water underline decoration-water/40 underline-offset-4 hover:decoration-water"
            >
              Learn more at AWWA.org
            </a>
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Bloomington Public Works</h2>
            <p className="mt-3 leading-relaxed text-ink/85">
              The City of Bloomington, Minnesota Public Works Department keeps
              essential water, sewer, storm water, streets, and fleet services
              running for the community.
            </p>
            <a
              href="https://www.bloomingtonmn.gov/eng/public-works-department"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block font-semibold text-water underline decoration-water/40 underline-offset-4 hover:decoration-water"
            >
              Visit Bloomington Public Works
            </a>
          </div>
        </div>
      </section>
    </PageLayout>
  )
}
