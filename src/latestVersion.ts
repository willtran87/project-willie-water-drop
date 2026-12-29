import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { isAllKept } from './storage'

const TITLE = '/'
const UPDATED = 'willie-water-drop-updated'

/** The version that the game has just loaded itself again for, if it has. */
const wanted = takeNote()
/** Whoever is here because of that has already been let in, so they go straight back to the title screen. */
export const isBackFromUpdate = wanted !== null

let newer: string | undefined

function takeNote() {
  try {
    const version = sessionStorage.getItem(UPDATED)
    sessionStorage.removeItem(UPDATED)
    return version
  } catch {
    return null
  }
}

/** Every version has another name for its main script. */
async function findNewer() {
  if (newer || !import.meta.env.PROD) return newer
  try {
    // The browser's own copy may be up to ten minutes old, so have it ask
    const response = await fetch(import.meta.env.BASE_URL, { cache: 'no-cache' })
    const page = new DOMParser().parseFromString(await response.text(), 'text/html')
    const latest = page.querySelector('script[type="module"][src]')?.getAttribute('src')
    // Some networks answer with a page of their own, such as to sign in
    if (!response.ok || !latest?.startsWith(import.meta.env.BASE_URL)) return
    const isRunning = [...document.scripts].some(script => script.getAttribute('src') === latest)
    // On a slow connection, loading again can bring back the old version. Once is enough.
    if (!isRunning && latest !== wanted) newer = latest
  } catch {
    // There is no connection, so this version will do
  }
  return newer
}

function loadAgain(version: string) {
  try {
    sessionStorage.setItem(UPDATED, version)
  } catch {
    // Without the note, the opening would get in the way, and there would be no telling when to stop
    return
  }
  window.location.reload()
}

/** Loads the game again when there is a newer version, but only on the title screen, where it doesn't interrupt anything. */
export function useLatestVersion() {
  const { pathname } = useLocation()

  useEffect(() => {
    // Whoever has pressed something is on their way elsewhere, so it waits until they are back
    let isBusy = pathname !== TITLE
    const holdOff = () => { isBusy = true }
    const look = async () => {
      const version = await findNewer()
      // Loading again would end full screen, close a sign that is being read, and lose whatever the browser won't keep
      const isReading = document.querySelector('[role="dialog"]') !== null
      if (version && !isBusy && !isReading && !document.fullscreenElement && isAllKept()) loadAgain(version)
    }
    const onVisibilityChange = () => {
      if (document.hidden) return
      isBusy = pathname !== TITLE
      look()
    }

    look()
    window.addEventListener('pointerdown', holdOff, true)
    window.addEventListener('keydown', holdOff, true)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      holdOff()
      window.removeEventListener('pointerdown', holdOff, true)
      window.removeEventListener('keydown', holdOff, true)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [pathname])
}
