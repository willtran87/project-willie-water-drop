import { useSyncExternalStore } from 'react'
import { load, save } from './storage'

/** Turning off `sound` silences everything. Turning off `music` leaves the sound effects. */
export type Setting = 'sound' | 'music'

const STORAGE_KEYS: Record<Setting, string> = {
  sound: 'willie-water-drop-muted',
  music: 'willie-water-drop-music-off',
}
const listeners = new Set<() => void>()

export const isOff = (setting: Setting): boolean => load(STORAGE_KEYS[setting]) === 'yes'

export function onSettingsChange(listener: () => void) {
  listeners.add(listener)
  // Another tab has switched something
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/** Whether something is off, and a way to switch it. The choice is kept for next time. */
export function useSetting(setting: Setting): [off: boolean, toggle: () => void] {
  const off = useSyncExternalStore(onSettingsChange, () => isOff(setting))
  const toggle = () => {
    save(STORAGE_KEYS[setting], off ? 'no' : 'yes')
    listeners.forEach(listener => listener())
  }
  return [off, toggle]
}
