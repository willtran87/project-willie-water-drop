import { useEffect, useState } from 'react'
import { createSpriteImage, getSpriteImage, type SpriteImage } from '../art/canvas'

let queue: Promise<unknown> = Promise.resolve()

/** Draws sprites one at a time between frames, so a page full of them stays responsive. */
function loadSpriteImage(name: string): Promise<SpriteImage | undefined> {
  const image = queue
    .then(() => new Promise(resolve => setTimeout(resolve, 0)))
    .then(() => getSpriteImage(name) ?? createSpriteImage(name))
  queue = image.catch(() => {})
  return image
}

export function useSpriteImage(name: string): SpriteImage | undefined {
  const [loaded, setLoaded] = useState<{ name: string; image?: SpriteImage }>()

  useEffect(() => {
    if (getSpriteImage(name)) return
    let current = true
    loadSpriteImage(name).then(image => {
      if (current) setLoaded({ name, image })
    })
    return () => { current = false }
  }, [name])

  return getSpriteImage(name) ?? (loaded?.name === name ? loaded.image : undefined)
}
