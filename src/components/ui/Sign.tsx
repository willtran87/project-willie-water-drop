import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useUnderwater } from '../../audio/music'
import { WILLIE_BODY } from '../../art/willie'
import { Character } from './Scene'

interface SignProps {
  title: string
  /** Someone who stands on top of the sign, when there is room. */
  perch?: string
  /** A picture across the top. */
  picture?: ReactNode
  /** Wait a moment before appearing, so the player sees what just happened. */
  delayMs?: number
  wide?: boolean
  /** Uses the width of a phone on its side, so that the button stays in view. */
  spread?: boolean
  children: ReactNode
}

/** A card over the game, like the ones between the scenes of a silent film. */
export function Sign({ title, perch, picture, delayMs = 0, wide = false, spread = false, children }: SignProps) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // Until it can be seen, it can't be pressed either
  const [isUp, setUp] = useState(delayMs === 0)
  useUnderwater()

  useEffect(() => {
    const timer = setTimeout(() => setUp(true), delayMs)
    return () => clearTimeout(timer)
  }, [delayMs])

  // Afterwards, carry on from whatever opened the sign
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    return () => opener?.focus({ preventScroll: true })
  }, [])

  // Put the first choice under the player's thumb, but not so soon that a last jump would press it
  useEffect(() => {
    if (!isUp) return
    const timer = setTimeout(() => {
      const sign = ref.current
      // A question has no first choice, but a screen reader still has to find it
      const first = sign?.querySelector<HTMLElement>('[data-first]') ?? sign
      first?.focus({ preventScroll: true })
    }, 250)
    return () => clearTimeout(timer)
  }, [isUp])

  if (!isUp) return null
  return (
    <div className="scrim fixed inset-0 z-20 flex overflow-y-auto p-4 [@media(height<22.5em)]:py-2">
      <div
        ref={ref}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={id}
        className={`sign relative m-auto w-full ${wide ? 'max-w-2xl' : 'max-w-md'} ${spread ? 'low:max-w-2xl' : ''} ${perch ? wide ? 'sm:[@media(height>=40em)]:translate-y-10' : '[@media(height>=40em)]:translate-y-10' : ''}`}
      >
        {perch && (
          <div
            // A question takes up most of an upright phone, but the other signs leave room
            className={`running absolute bottom-full left-10 hidden [--u:0.0625rem] ${wide ? 'sm:[@media(height>=40em)]:block' : '[@media(height>=40em)]:block'}`}
            style={{ margin: perch.startsWith('willie') ? `0 0 calc(var(--u) * ${-WILLIE_BODY.below * 1.15 - 2}) calc(var(--u) * ${-WILLIE_BODY.left * 1.15})` : '0 0 calc(var(--u) * -4)' }}
          >
            <Character name={perch} scale={1.15} />
          </div>
        )}
        {picture}
        <div className="p-6 sm:p-9 low:p-6 [@media(height<22.5em)]:py-4">
          <h2 id={id} className={wide ? 'question' : 'sign-title'}>{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}
