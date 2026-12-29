import { useEffect, useRef, useState, type CSSProperties } from 'react'

/** Long enough that nobody does it by accident. */
export const HOLD_MS = 1800

interface HoldButtonProps {
  onHeld: () => void
  disabled?: boolean
  /** The id of the words that say what is about to happen. */
  describedBy?: string
  className?: string
  children: string
}

const isPress = (key: string) => key === ' ' || key === 'Enter'

/** A button for what can't be undone. It has to be held down, and fills up meanwhile. Letting go early changes nothing. */
export function HoldButton({ onHeld, disabled, describedBy, className = '', children }: HoldButtonProps) {
  const [isDown, setDown] = useState(false)
  const latest = useRef(onHeld)
  useEffect(() => { latest.current = onHeld })

  useEffect(() => {
    if (!isDown) return
    const letGo = () => setDown(false)
    const timer = setTimeout(() => {
      letGo()
      latest.current()
    }, HOLD_MS)
    // The finger may have slid off by the time it is lifted, and another window may take the player away
    const ends = ['pointerup', 'pointercancel', 'blur'] as const
    ends.forEach(end => window.addEventListener(end, letGo))
    return () => {
      clearTimeout(timer)
      ends.forEach(end => window.removeEventListener(end, letGo))
    }
  }, [isDown])

  return (
    <button
      disabled={disabled}
      aria-describedby={describedBy}
      data-down={isDown || undefined}
      onPointerDown={event => { if (event.button === 0) setDown(true) }}
      onKeyDown={event => { if (isPress(event.key) && !event.repeat) setDown(true) }}
      onKeyUp={event => { if (isPress(event.key)) setDown(false) }}
      onBlur={() => setDown(false)}
      // A long press opens a menu on some touch screens
      onContextMenu={event => event.preventDefault()}
      className={`button hold-button ${className}`}
      style={{ '--hold': `${HOLD_MS}ms` } as CSSProperties}
    >
      {children}
    </button>
  )
}
