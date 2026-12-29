import { createElement, lazy } from 'react'
import { whenDrawn } from '../components/ui/whenDrawn'
import { NotFoundPage } from './NotFoundPage'

const load = () => import('./GamePage')

const GameMissing = () => createElement(NotFoundPage, { message: "The game didn't load. Check your connection, then reload the page." })

/** The game engine is most of the download, and the menus can do without it. */
export const GamePage = lazy(() => load().then(({ GamePage }) => ({ default: GamePage }), () => ({ default: GameMissing })))

/** Keeps a copy of everything for playing without a connection. */
function saveForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
}

/** Fetches the game in the background once the first screen is up, so that it is there when Play is pressed. */
export const fetchGameSoon = () => whenDrawn(() => { load().then(saveForOffline, () => {}) })
