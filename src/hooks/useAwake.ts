import { useEffect } from 'react'

/** Keeps the screen from going dark while there is something to watch and nothing to press. */
export function useAwake(isOn: boolean) {
  useEffect(() => {
    if (!isOn || !navigator.wakeLock) return
    let lock: WakeLockSentinel | undefined
    let isOver = false
    // It ends whenever the page is out of view, and the device may refuse, such as when its battery is low
    const hold = async () => {
      if (document.hidden) return
      const held = await navigator.wakeLock.request('screen').catch(() => undefined)
      if (isOver) await held?.release()
      else lock = held
    }
    void hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      isOver = true
      document.removeEventListener('visibilitychange', hold)
      void lock?.release()
    }
  }, [isOn])
}
