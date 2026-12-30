import { useEffect } from 'react'

/**
 * Lets any finger press a button. Browsers only send a click for the first one on the screen, so while a thumb
 * rests on the picture, the other could not pause the game.
 */
export function useEveryThumb() {
  useEffect(() => {
    const pressed = new Map<number, Element>()
    const buttonAt = (element: Element | null) => element?.closest('button, a[href]')

    const down = ({ pointerType, isPrimary, pointerId, target }: PointerEvent) => {
      const button = buttonAt(target as Element)
      if (pointerType === 'touch' && !isPrimary && button) pressed.set(pointerId, button)
    }
    const up = ({ pointerId, clientX, clientY }: PointerEvent) => {
      const button = pressed.get(pointerId)
      pressed.delete(pointerId)
      // The finger may have slid off
      if (button && buttonAt(document.elementFromPoint(clientX, clientY)) === button) {
        button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }))
      }
    }
    const cancel = ({ pointerId }: PointerEvent) => { pressed.delete(pointerId) }

    document.addEventListener('pointerdown', down)
    document.addEventListener('pointerup', up)
    document.addEventListener('pointercancel', cancel)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerup', up)
      document.removeEventListener('pointercancel', cancel)
    }
  }, [])
}
