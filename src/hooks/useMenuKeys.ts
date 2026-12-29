import { useEffect } from 'react'
import { play } from '../audio/effects'

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
const CHOICES = 'a[href], button:not(:disabled), [data-scrolls]'

/**
 * Lets every menu be played from the keyboard: arrows move between choices, Space picks one,
 * and Escape presses whatever is marked `data-back`. Inside something marked `data-scrolls`, up and down scroll it.
 * An open sign takes over from the screen behind it.
 */
export function useMenuKeys() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Alt and an arrow is the browser's own way back
      if (event.altKey || event.ctrlKey || event.metaKey) return
      // One press is one choice, even if whatever it opened has a button under the same finger
      const isChoice = event.key === 'Escape' || ((event.key === 'Enter' || event.key === ' ') && !document.activeElement?.matches('[data-scrolls]'))
      if (event.repeat && isChoice) {
        event.preventDefault()
        return
      }
      const sign = [...document.querySelectorAll<HTMLElement>('[role=dialog]')].pop()
      const focused = document.activeElement as HTMLElement | null

      if (event.key === 'Escape') {
        (sign ?? document).querySelector<HTMLElement>('[data-back]')?.click()
        return
      }

      const menu = sign ?? document.querySelector<HTMLElement>('[data-menu]')
      if (!menu) return
      if (focused?.matches('[data-scrolls]') && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) return
      const choices = [...menu.querySelectorAll<HTMLElement>(CHOICES)]
      const current = choices.indexOf(focused!)
      let next: number | undefined
      if (event.key in STEPS) next = current < 0 ? 0 : current + STEPS[event.key]
      // Keep Tab inside an open sign
      else if (event.key === 'Tab' && sign) next = current + (event.shiftKey ? -1 : 1)

      if (next !== undefined && choices.length > 0) {
        event.preventDefault()
        choices[(next + choices.length) % choices.length].focus()
        play('move')
      } else if (event.key === ' ' && current >= 0 && focused?.tagName === 'A') {
        event.preventDefault()
        focused.click()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

/** Highlight the first choice for anyone with a mouse or keyboard, but not on a touch screen. */
export const highlightsChoices = () => window.matchMedia?.('(hover: hover)').matches ?? false

/** How to jump on this device. */
export const howToJump = () => window.matchMedia?.('(pointer: coarse)').matches ? 'Tap to jump' : 'Press Space or click to jump'
