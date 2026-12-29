import { useSyncExternalStore } from 'react'

/** Turning off `sound` silences everything. Turning off `music` leaves the sound effects. Without `timer`, questions can take as long as they like. */
export type Setting = 'sound' | 'music' | 'timer'

const STORAGE_KEYS: Record<Setting, string> = {
  sound: 'willie-water-drop-muted',
  music: 'willie-water-drop-music-off',
  timer: 'willie-water-drop-timer-off',
}
const listeners = new Set<() => void>()

export const isOff = (setting: Setting): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEYS[setting]) === 'yes'
  } catch {
    return false
  }
}

export function onSettingsChange(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Whether something is off, and a way to switch it. The choice is kept for next time. */
export function useSetting(setting: Setting): [off: boolean, toggle: () => void] {
  const off = useSyncExternalStore(onSettingsChange, () => isOff(setting))
  const toggle = () => {
    try {
      localStorage.setItem(STORAGE_KEYS[setting], off ? 'no' : 'yes')
    } catch {
      // Ignore storage quota or restricted context errors
    }
    listeners.forEach(listener => listener())
  }
  return [off, toggle]
}
