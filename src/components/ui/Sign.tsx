import { useEffect, useId, useRef, type ReactNode } from 'react'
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
  /** Space to leave at the right of the title. */
  aside?: ReactNode
  wide?: boolean
  children: ReactNode
}

/** A card over the game, like the ones between the scenes of a silent film. */
export function Sign({ title, perch, picture, delayMs = 0, aside, wide = false, children }: SignProps) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useUnderwater()

  // Afterwards, carry on from whatever opened the sign
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    return () => opener?.focus({ preventScroll: true })
  }, [])

  // Put the first choice under the player's thumb, but not so soon that a last jump would press it
  useEffect(() => {
    const timer = setTimeout(() => {
      ref.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true })
    }, delayMs + 250)
    return () => clearTimeout(timer)
  }, [delayMs])

  return (
    <div className="scrim fixed inset-0 z-20 flex overflow-y-auto p-4" style={{ animationDelay: `${delayMs}ms` }}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={`sign relative m-auto w-full ${wide ? 'max-w-2xl' : 'max-w-md'} ${perch ? wide ? 'sm:[@media(height>=640px)]:translate-y-10' : '[@media(height>=640px)]:translate-y-10' : ''}`}
        style={{ animationDelay: `${delayMs}ms` }}
      >
        {perch && (
          <div
            // A question takes up most of an upright phone, but the other signs leave room
            className={`running absolute bottom-full left-10 hidden [--u:0.0625rem] ${wide ? 'sm:[@media(height>=640px)]:block' : '[@media(height>=640px)]:block'}`}
            style={{ margin: perch.startsWith('willie') ? `0 0 calc(var(--u) * ${-WILLIE_BODY.below * 1.15 - 2}) calc(var(--u) * ${-WILLIE_BODY.left * 1.15})` : '0 0 calc(var(--u) * -4)' }}
          >
            <Character name={perch} scale={1.15} />
          </div>
        )}
        {picture}
        <div className="p-6 sm:p-9 [@media(height<520px)]:p-6">
          <div className="flex items-start justify-between gap-5">
            <h2 id={id} className={wide ? 'question' : 'sign-title'}>{title}</h2>
            {aside}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
