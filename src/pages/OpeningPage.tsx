import { useCallback, useEffect, useRef, useState } from 'react'
import { useSong } from '../audio/music'
import { Logo } from '../components/ui/Logo'
import { Showing } from '../components/ui/Showing'
import { useGo } from '../components/ui/Water'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { CAPTIONS, CUES } from '../opening/script'
import { useGuard } from './Guard'

const PLOT = "At night, the valves of the town's water main slam shut, one by one, and every tap runs dry. One last drop is left: Willie. He runs across town, past everybody in his way, and opens the valves again until the water flows."

const load = () => import('../opening/film')
/** The town fast asleep, with nothing the matter yet. */
const ASLEEP = 7.5

/** A short film that opens the game: the night the water stopped. Browsers only let a page be heard once something has been pressed, which is one more reason to ask first. */
export function OpeningPage() {
  useSong(undefined)
  const go = useGo()
  const { hasChosen, letIn } = useGuard()
  const watch = useRef<HTMLButtonElement>(null)
  // Whoever comes back for it from the title screen has asked for it already
  const [isWanted, setWanted] = useState(hasChosen)

  const hasLeft = useRef(false)
  const leave = useCallback(() => {
    if (hasLeft.current) return
    hasLeft.current = true
    letIn()
    // It ends on the title, so never drop anybody straight into a level
    go('/', { replace: true })
  }, [go, letIn])

  useEffect(() => { if (highlightsChoices()) watch.current?.focus() }, [])

  return (
    <Showing load={load} plot={PLOT} captions={CAPTIONS} title={<Logo />} titleAt={CUES.title} end={CUES.end} isWanted={isWanted} stillAt={ASLEEP} onEnd={leave}>
      {!isWanted && (
        <div className="opening-gate">
          <h1 className="headline">The night the water stopped</h1>
          <p className="text-xl leading-snug">A short film to start with. It is best with the sound on.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
            <button ref={watch} onClick={() => { letIn(); setWanted(true) }} className="button button-primary button-large">Play the film</button>
            <button data-back onClick={leave} className="button">Skip the film</button>
          </div>
        </div>
      )}
    </Showing>
  )
}
