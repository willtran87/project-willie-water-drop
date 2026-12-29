import { useCallback, useRef, useState } from 'react'
import { Navigate } from 'react-router'
import { useSong } from '../audio/music'
import { Showing } from '../components/ui/Showing'
import { useGo } from '../components/ui/Water'
import { isComplete } from '../data/levels'
import { captionsFor, CUES, tripOf } from '../ending/script'
import { useGameProgress } from '../hooks/useGameProgress'
import { useScreenName } from '../hooks/useScreenName'

const PLOT = "The water comes back. The valves open again, one by one, the lamps come on, and the sun rises. Everybody Willie has helped is feeling better, and there is a party with the hydrants open. Then the sun turns Willie to steam. A cloud lets him go, the city makes him clean, and he drips from a tap into somebody's glass."

/** A short film for whoever has cleared every level: the morning the water came back. It has been asked for by the time it is on, so it starts right away. */
export function FinalePage() {
  useSong(undefined)
  useScreenName('The ending')
  const { state } = useGameProgress()
  const go = useGo()
  const [{ captions, load }] = useState(() => {
    const trip = tripOf(state)
    return { captions: captionsFor(trip), load: () => import('../ending/film').then(({ reelFor, ...kit }) => ({ ...kit, reel: reelFor(trip) })) }
  })

  const hasLeft = useRef(false)
  const leave = useCallback(() => {
    if (hasLeft.current) return
    hasLeft.current = true
    // Like the opening, it leads to the title screen and never into a level
    go('/', { replace: true })
  }, [go])

  if (!isComplete(state.progress)) return <Navigate to="/" replace />
  return (
    <Showing
      load={load}
      plot={PLOT}
      captions={captions}
      title={<><h1 className="logo the-end"><span>The end</span></h1><p className="opening-caption the-tip">One to try today: turn off the tap while you brush your teeth.</p></>}
      titleAt={CUES.title}
      end={CUES.end}
      isWanted
      onEnd={leave}
    />
  )
}
