import { useEffect } from 'react'
import { play } from '../audio/effects'

/** Every button and link makes a sound when it is picked. */
export function useMenuSounds() {
  useEffect(() => {
    // This hears a click after the button itself does, so turning sound on can be heard
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest('a[href], button')) play('press')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}
