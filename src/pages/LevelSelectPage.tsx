import { useSearchParams } from 'react-router'
import { PageLayout } from '../components/layout/PageLayout'
import { LevelCard } from '../components/ui/LevelCard'
import { hasDarkSky, Prop, Scene } from '../components/ui/Scene'
import { useGameProgress } from '../hooks/useGameProgress'
import { PLACES } from '../art/places'
import { DAY_INFO, DAYS } from '../data/days'
import { getLevelsByDay } from '../data/levels'

function DayBanner({ day }: { day: number }) {
  const [first, second] = PLACES[day].trees
  return (
    <Scene
      day={day}
      sunLeft="var(--sun)"
      landmark="var(--landmark)"
      distant={<Prop name={day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'} right="var(--tower)" above={-90} />}
      lawn={
        <>
          <Prop name={`tree-${first}`} left="-3%" above={-16} />
          {day === 5
            ? <Prop name="street-lamp" right="24%" above={28} className="hidden sm:block" />
            : <Prop name={`tree-${second}`} right="-2%" above={-14} className="hidden sm:block" />}
        </>
      }
    >
      {day === 5 ? (
        <>
          <Prop name="jet-willie-idle" left="12%" scale={0.8} shadow />
          <Prop name="headlights" left="calc(12% + var(--u) * 280)" above={-16} scale={0.9} />
          <Prop name="obsticle-4" right="16%" shadow className="hidden sm:block" />
        </>
      ) : (
        <>
          <Prop name={day === 1 ? 'willie-idle' : 'willie-jump'} left="22%" above={day === 1 ? 0 : 70} scale={1.2} shadow />
          {day === 4 ? (
            <>
              <Prop name="water-meter" right="42%" above={95} />
              <Prop name="water-meter" right="24%" above={10} />
            </>
          ) : (
            <Prop name={['obsticle-1', 'obsticle-5', 'obsticle-6'][day - 1]} right="34%" shadow />
          )}
        </>
      )}
    </Scene>
  )
}

export function LevelSelectPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { isLevelUnlocked, getProgress } = useGameProgress()
  const requestedDay = Number(searchParams.get('day'))
  const selectedDay = DAYS.includes(requestedDay) ? requestedDay : 1
  const info = DAY_INFO[selectedDay]

  return (
    <PageLayout>
      <nav aria-label="Days" className="border-t border-mist bg-white">
        <div className="mx-auto flex max-w-6xl justify-between px-5 sm:justify-start sm:gap-8 sm:px-8">
          {DAYS.map(day => (
            <button
              key={day}
              onClick={() => setSearchParams(day === 1 ? {} : { day: String(day) })}
              aria-current={selectedDay === day ? 'page' : undefined}
              className={`cursor-pointer border-b-[3px] py-3 font-medium transition-colors ${
                selectedDay === day ? 'border-water text-ink' : 'border-transparent text-ink/70 hover:text-ink'
              }`}
            >
              Day {day}
            </button>
          ))}
        </div>
      </nav>

      <section className="relative h-[330px] overflow-hidden [--landmark:32%] [--sun:62%] [--tower:-24%] [--u:0.8px] sm:h-[380px] sm:[--landmark:42%] sm:[--sun:50%] sm:[--tower:4%] sm:[--u:1px]">
        <DayBanner key={selectedDay} day={selectedDay} />
        <div className="relative mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-10">
          <h1 className={`text-4xl font-semibold sm:text-5xl ${hasDarkSky(selectedDay) ? 'text-white' : 'text-ink'}`}>
            {info.title}
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <p className="max-w-2xl text-lg leading-relaxed">{info.flavor}</p>

        <ol className="mt-10 md:grid md:grid-cols-6">
          {getLevelsByDay(selectedDay).map(level => (
            <LevelCard
              key={level.id}
              level={level}
              progress={getProgress(level.id)}
              unlocked={isLevelUnlocked(level.id)}
            />
          ))}
        </ol>

        <div className="mt-12 grid gap-8 border-t border-pipe pt-8 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold">What to expect</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink/85 marker:text-water">
              {info.mechanics.map(mechanic => <li key={mechanic}>{mechanic}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-semibold">Willie's tip</h2>
            <p className="mt-3 text-ink/85">{info.tip}</p>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
