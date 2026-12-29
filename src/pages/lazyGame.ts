import { createElement, lazy, useState, type ComponentType } from 'react'
import { whenDrawn } from '../components/ui/whenDrawn'
import { NotFoundPage } from './NotFoundPage'

let game: ComponentType | undefined
const load = () => import('./GamePage').then(({ GamePage }) => { game = GamePage })

const RETRIED = 'willie-water-drop-retried'

/** Whether the page has just been fetched again. */
function hasRetried() {
  try {
    const isRecent = Date.now() - Number(sessionStorage.getItem(RETRIED)) < 60_000
    sessionStorage.setItem(RETRIED, String(Date.now()))
    return isRecent
  } catch {
    return performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'reload')
  }
}

/** Says so when the game can't be fetched, until it can. */
function GameMissing() {
  const [, setFound] = useState(false)
  if (game) return createElement(game)
  // Without a connection, reloading would only lose this page as well
  const retry = () => load().then(() => setFound(true), () => { if (navigator.onLine) window.location.reload() })
  return createElement(NotFoundPage, { message: "The game didn't load. Check your connection.", onRetry: retry })
}

/** The game engine is most of the download, and the menus can do without it. */
export const GamePage = lazy(async () => {
  await load().catch(() => {
    // A page left open while a new version came out asks for files that are gone, so fetch the new page. Only once, in case that isn't it.
    if (!navigator.onLine || hasRetried()) return
    window.location.reload()
    return new Promise(() => {})
  })
  return { default: game ?? GameMissing }
})

/** Keeps a copy of everything for playing without a connection. */
function saveForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
}

/** Fetches the game in the background once the first screen is up, so that it is there when Play is pressed. The films come after it. */
export const fetchGameSoon = () => whenDrawn(() => {
  load().then(() => {
    saveForOffline()
    return Promise.all([import('../opening/film'), import('../ending/film')])
  }).catch(() => {})
})
