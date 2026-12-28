import { useEffect, useState } from 'react'
import { createSpriteImage, getSpriteImage, type SpriteImage } from '../art/canvas'

let queue: Promise<unknown> = Promise.resolve()
const requests = new Map<string, Promise<SpriteImage | undefined>>()

/** Draws sprites one at a time between frames, so a page full of them stays responsive. */
function loadSpriteImage(name: string, density: number): Promise<SpriteImage | undefined> {
  const key = `${name}@${density}`
  let image = requests.get(key)
  if (!image) {
    image = queue
      .then(() => new Promise(resolve => setTimeout(resolve, 0)))
      .then(() => getSpriteImage(name, density) ?? createSpriteImage(name, density))
    requests.set(key, image)
    queue = image.catch(() => {})
  }
  return image
}

/** `density` is how many pixels to draw per unit of size. */
export function useSpriteImage(name: string, density = 2): SpriteImage | undefined {
  const key = `${name}@${density}`
  const [loaded, setLoaded] = useState<{ key: string; image?: SpriteImage }>()

  useEffect(() => {
    if (getSpriteImage(name, density)) return
    let current = true
    loadSpriteImage(name, density).then(image => {
      if (current) setLoaded({ key, image })
    })
    return () => { current = false }
  }, [name, density, key])

  return getSpriteImage(name, density) ?? (loaded?.key === key ? loaded.image : undefined)
}
