import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSong } from '../audio/music'
import { getMixer } from '../audio/mixer'
import { Logo } from '../components/ui/Logo'
import { SettingButton } from '../components/ui/SettingButton'
import { prefersStillness, useGo } from '../components/ui/Water'
import { highlightsChoices } from '../hooks/useMenuKeys'
import type { Orchestra, Projector } from '../opening/projector'
import { captionAt, CUES } from '../opening/script'
import { isOff } from '../settings'
import { useGuard } from './Guard'

const PLOT = "At night, the valves of the town's water main slam shut, one by one, and every tap runs dry. One last drop is left: Willie. He runs across town, past everybody in his way, and opens the valves again until the water flows."

// A frame never moves the film on by more than this, such as when the player comes back to the page
const LONGEST_FRAME = 0.1
// Pictures and sound that are further apart than this have to be brought together at once
const OUT_OF_STEP = 0.2

/** A short film that opens the game: the night the water stopped. Browsers only let a page be heard once something has been pressed, which is one more reason to ask first. */
export function OpeningPage() {
  useSong(undefined)
  const go = useGo()
  const { hasChosen, letIn } = useGuard()
  const canvas = useRef<HTMLCanvasElement>(null)
  const watch = useRef<HTMLButtonElement>(null)
  // Whoever comes back for it from the title screen has asked for it already
  const [isWanted, setWanted] = useState(hasChosen)
  const [reel, setReel] = useState<{ projector: Projector; Orchestra: typeof Orchestra }>()
  const [progress, setProgress] = useState(0)
  const [isMissing, setMissing] = useState(false)
  const [bars, setBars] = useState(0)
  const [caption, setCaption] = useState<string>()
  const [showsTitle, setShowsTitle] = useState(false)

  const hasLeft = useRef(false)
  const leave = useCallback(() => {
    if (hasLeft.current) return
    hasLeft.current = true
    letIn()
    // It ends on the title, so never drop anybody straight into a level
    go('/', { replace: true })
  }, [go, letIn])

  useEffect(() => {
    let projector: Projector | undefined
    let isGone = false
    import('../opening/projector').then(async ({ Projector, Orchestra }) => {
      if (isGone || !canvas.current) return
      projector = new Projector(canvas.current, prefersStillness(), setBars)
      await projector.prepare(setProgress)
      if (!isGone) setReel({ projector, Orchestra })
    }).catch(() => { if (!isGone) setMissing(true) })
    return () => {
      isGone = true
      projector?.close()
      setReel(undefined)
    }
  }, [])

  // The game does well enough without it
  useEffect(() => { if (isMissing && isWanted) leave() }, [isMissing, isWanted, leave])

  useEffect(() => { if (highlightsChoices()) watch.current?.focus() }, [])

  useEffect(() => {
    if (!isWanted || !reel) return
    const { projector, Orchestra } = reel
    let orchestra: Orchestra | undefined
    let t = 0
    let last = performance.now()
    let frame = requestAnimationFrame(function show(now) {
      const seconds = Math.min(Math.max(0, now - last) / 1000, LONGEST_FRAME)
      last = now
      t += seconds

      // The ear notices more than the eye, so the film follows the music
      const mixer = getMixer()
      if (mixer) {
        orchestra ??= new Orchestra(mixer, t)
        const behind = orchestra.time - t
        t += Math.abs(behind) > OUT_OF_STEP ? behind : behind * 0.1
        orchestra.keepUp(!isOff('music'))
      } else {
        orchestra?.stop()
        orchestra = undefined
      }

      projector.show(t, seconds)
      setCaption(captionAt(t)?.text)
      setShowsTitle(t >= CUES.title)
      if (t >= CUES.end) leave()
      frame = requestAnimationFrame(show)
    })
    return () => {
      cancelAnimationFrame(frame)
      orchestra?.stop()
    }
  }, [isWanted, reel, leave])

  const isPlaying = isWanted && reel !== undefined
  return (
    <main data-menu className="screen opening" style={{ '--bar': `${bars * 100}dvh` } as CSSProperties}>
      <canvas ref={canvas} role="img" aria-label={PLOT} className="opening-picture" />
      <div aria-live="polite" className="opening-captions">{caption && <p key={caption} className="opening-caption">{caption}</p>}</div>
      {showsTitle && <div className="opening-title"><Logo /></div>}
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
      {isWanted && !isPlaying && (
        <div role="progressbar" aria-label="Getting the film ready" aria-valuenow={Math.round(progress * 100)} className="opening-wait">
          <span style={{ scale: `${progress} 1` }} />
        </div>
      )}
      {isWanted && (
        <div className="corner opening-buttons absolute right-0 top-0 flex gap-3">
          <SettingButton setting="sound" className="icon-button" />
          <button data-back onClick={leave} className="button">Skip</button>
        </div>
      )}
    </main>
  )
}
