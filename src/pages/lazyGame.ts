import { lazy } from 'react'
import { whenDrawn } from '../components/ui/whenDrawn'

const load = () => import('./GamePage')

/** The game engine is most of the download, and the menus can do without it. */
export const GamePage = lazy(async () => ({ default: (await load()).GamePage }))

/** Fetches the game in the background once the first screen is up, so that it is there when Play is pressed. */
export const fetchGameSoon = () => whenDrawn(() => { load().catch(() => {}) })
