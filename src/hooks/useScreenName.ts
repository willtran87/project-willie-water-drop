import { useEffect } from 'react'

const GAME = 'Willie Water Drop'

/** Puts the name of the screen on the browser's tab, and in its history. */
export function useScreenName(name?: string) {
  useEffect(() => { document.title = name ? `${name} | ${GAME}` : GAME }, [name])
}
