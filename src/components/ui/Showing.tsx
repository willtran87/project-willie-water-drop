import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { getMixer } from '../../audio/mixer'
import type { Orchestra } from '../../opening/orchestra'
import type { Projector } from '../../opening/projector'
import type { Reel } from '../../opening/reel'
import type { Caption } from '../../opening/script'
import { useAwake } from '../../hooks/useAwake'
import { isOff } from '../../settings'
import { SettingButton } from './SettingButton'
import { prefersStillness } from './Water'

// A frame never moves the film on by more than this, such as when the player comes back to the page
const LONGEST_FRAME = 0.1
// Pictures and sound that are further apart than this have to be brought together at once
const OUT_OF_STEP = 0.2

/** Everything a showing needs. */
export interface Kit {
  Projector: typeof Projector
  Orchestra: typeof Orchestra
  reel: Reel
}

interface ShowingProps {
  /** Has to stay the same function for as long as the film is on. */
  load: () => Promise<Kit>
  /** What happens in it, for those who can't see it. */
  plot: string
  captions: readonly Caption[]
  title: ReactNode
  /** When the title appears and when it is over, in seconds. */
  titleAt: number
  end: number
  /** The film gets ready right away, but waits for this. */
  isWanted: boolean
  /** Until then, this moment of it can be seen with the lights down, in seconds. */
  stillAt?: number
  /** It is over, or whoever is watching has seen enough. */
  onEnd: () => void
  children?: ReactNode
}

/** Shows a film, with its captions, its music and a way out. */
export function Showing({ load, plot, captions, title, titleAt, end, isWanted, stillAt, onEnd, children }: ShowingProps) {
  const screen = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState<{ projector: Projector; kit: Kit }>()
  const [progress, setProgress] = useState(0)
  const [isMissing, setMissing] = useState(false)
  const [bars, setBars] = useState(0)
  const [caption, setCaption] = useState<string>()
  const [showsTitle, setShowsTitle] = useState(false)

  useEffect(() => {
    let projector: Projector | undefined
    let isGone = false
    load().then(async kit => {
      if (isGone || !canvas.current) return
      projector = new kit.Projector(kit.reel, canvas.current, prefersStillness(), setBars)
      await projector.prepare(setProgress)
      if (!isGone) setReady({ projector, kit })
    }).catch(() => { if (!isGone) setMissing(true) })
    return () => {
      isGone = true
      projector?.close()
      setReady(undefined)
    }
  }, [load])

  useEffect(() => {
    if (ready && !isWanted && stillAt !== undefined) ready.projector.show(stillAt, 1 / 60)
  }, [ready, isWanted, stillAt])

  useAwake(isWanted)
  // The button that started it is gone. The keys go to the film, but not to Skip, or a stray Space would end it.
  useEffect(() => { if (isWanted) screen.current?.focus({ preventScroll: true }) }, [isWanted])

  // The game does well enough without it
  useEffect(() => { if (isMissing && isWanted) onEnd() }, [isMissing, isWanted, onEnd])

  useEffect(() => {
    if (!isWanted || !ready) return
    const { projector, kit: { Orchestra, reel } } = ready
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
        orchestra ??= new Orchestra(reel, mixer, t)
        const behind = orchestra.time - t
        t += Math.abs(behind) > OUT_OF_STEP ? behind : behind * 0.1
        orchestra.keepUp(!isOff('music'))
      } else {
        orchestra?.stop()
        orchestra = undefined
      }

      projector.show(t, seconds)
      setCaption(captions.find(({ from, to }) => t >= from && t < to)?.text)
      setShowsTitle(t >= titleAt)
      if (t >= end) onEnd()
      frame = requestAnimationFrame(show)
    })
    return () => {
      cancelAnimationFrame(frame)
      orchestra?.stop()
    }
  }, [isWanted, ready, captions, titleAt, end, onEnd])

  return (
    <main ref={screen} tabIndex={-1} data-menu className="screen opening" style={{ '--bar': `${bars * 100}dvh` } as CSSProperties}>
      <canvas ref={canvas} role="img" aria-label={plot} className={`opening-picture ${isWanted ? '' : ready ? 'opening-dimmed' : 'opacity-0'}`} />
      <div aria-live="polite" className="opening-captions">{caption && <p key={caption} className="opening-caption">{caption}</p>}</div>
      <div aria-live="polite">{showsTitle && <div className="opening-title">{title}</div>}</div>
      {children}
      {isWanted && !ready && (
        <div role="progressbar" aria-label="Getting the film ready" aria-valuenow={Math.round(progress * 100)} className="opening-wait">
          <span style={{ scale: `${progress} 1` }} />
        </div>
      )}
      {isWanted && (
        <div className="corner opening-buttons absolute right-0 top-0 flex gap-3">
          <SettingButton setting="sound" className="icon-button" />
          <button data-back onClick={onEnd} className="button">Skip</button>
        </div>
      )}
    </main>
  )
}
