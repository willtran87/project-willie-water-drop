import { useState } from 'react'
import { gameEventEmitter, GameEvents } from './events'

const STORAGE_KEY = 'willie-water-drop-muted'

export const isMuted = () => localStorage.getItem(STORAGE_KEY) === 'yes'

/** Whether sound is off, and a way to switch it. The choice is kept for next time. */
export function useMuted(): [muted: boolean, toggle: () => void] {
  const [muted, setMuted] = useState(isMuted)
  const toggle = () => {
    localStorage.setItem(STORAGE_KEY, muted ? 'no' : 'yes')
    setMuted(!muted)
    gameEventEmitter.emit(GameEvents.MUTE, !muted)
  }
  return [muted, toggle]
}
