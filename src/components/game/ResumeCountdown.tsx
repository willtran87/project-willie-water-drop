import { useEffect, useState } from 'react'
import { play } from '../../audio/effects'
import { useUnderwater } from '../../audio/music'

const COUNT_FROM = 3
const COUNT_MS = 650

/** Counts the player back in after a pause. */
export function ResumeCountdown({ onDone }: { onDone: () => void }) {
  const [count, setCount] = useState(COUNT_FROM)

  // The music clears as Willie sets off
  useUnderwater()
  useEffect(() => {
    if (count === 0) {
      onDone()
      return
    }
    play('tick')
    const timer = setTimeout(() => setCount(count - 1), COUNT_MS)
    return () => clearTimeout(timer)
  }, [count, onDone])

  if (count === 0) return null
  return (
    <div role="status" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <span key={count} className="count-in">{count}</span>
    </div>
  )
}
