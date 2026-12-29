import { useSyncExternalStore } from 'react'

/** Turning off `sound` silences everything. Turning off `music` leaves the sound effects. */
export type Channel = 'sound' | 'music'

const STORAGE_KEYS: Record<Channel, string> = {
  sound: 'willie-water-drop-muted',
  music: 'willie-water-drop-music-off',
}
const listeners = new Set<() => void>()

export const isOff = (channel: Channel): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEYS[channel]) === 'yes'
  } catch {
    return false
  }
}

export function onSettingsChange(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Whether a channel is off, and a way to switch it. The choice is kept for next time. */
export function useChannel(channel: Channel): [off: boolean, toggle: () => void] {
  const off = useSyncExternalStore(onSettingsChange, () => isOff(channel))
  const toggle = () => {
    try {
      localStorage.setItem(STORAGE_KEYS[channel], off ? 'no' : 'yes')
    } catch {
      // Ignore storage quota or restricted context errors
    }
    listeners.forEach(listener => listener())
  }
  return [off, toggle]
}
