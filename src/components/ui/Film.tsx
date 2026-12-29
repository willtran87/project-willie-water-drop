import { useLayoutEffect } from 'react'
import { useSpriteImage } from '../../hooks/useSpriteImage'

/** The grain of old film over every screen. It also hands the marks of watercolour to the stylesheet, for whatever is painted there. */
export function Film() {
  const paper = useSpriteImage('paper')
  const grain = useSpriteImage('grain', 1)
  useLayoutEffect(() => {
    if (paper) document.documentElement.style.setProperty('--paper', `url(${paper.url})`)
  }, [paper])
  return (
    <div aria-hidden="true" className="film">
      {grain && <div className="film-grain" style={{ backgroundImage: `url(${grain.url})` }} />}
    </div>
  )
}
