import { useEffect, useState } from 'react'
import { createSpriteImage, getSpriteImage, type SpriteImage } from '../art/canvas'
import { pixelsPerUnit } from '../game/layout'
import { gameSheet, levelSprites } from '../game/textures'
import type { LevelConfig } from '../types'

let queue: Promise<unknown> = Promise.resolve()
const requests = new Map<string, Promise<SpriteImage | undefined>>()

/** Draws sprites one at a time between frames, so a page full of them stays responsive. */
function loadSpriteImage(name: string, density: number, whole: boolean): Promise<SpriteImage | undefined> {
  const key = `${name}@${density}@${whole}`
  let image = requests.get(key)
  if (!image) {
    image = queue
      .then(() => new Promise(resolve => setTimeout(resolve, 0)))
      .then(() => getSpriteImage(name, density, whole) ?? createSpriteImage(name, density, whole))
    requests.set(key, image)
    queue = image.catch(() => {})
  }
  return image
}

/** `density` is how many pixels to draw per unit of size, and `whole` asks for every frame side by side. */
export function useSpriteImage(name: string, density = 2, whole = false): SpriteImage | undefined {
  const key = `${name}@${density}@${whole}`
  const [loaded, setLoaded] = useState<{ key: string; image?: SpriteImage }>()

  useEffect(() => {
    if (getSpriteImage(name, density, whole)) return
    let current = true
    loadSpriteImage(name, density, whole).then(image => {
      if (current) setLoaded({ key, image })
    })
    return () => { current = false }
  }, [name, density, whole, key])

  return getSpriteImage(name, density, whole) ?? (loaded?.key === key ? loaded.image : undefined)
}

/** Draws the level the player is likely to open next, once everything on this screen is done, so that it starts sooner. */
export function useDrawAhead(level: LevelConfig) {
  useEffect(() => {
    let wanted = true
    const density = pixelsPerUnit(level.canvasSize[0])
    for (const name of levelSprites(level)) {
      queue = queue
        .then(() => wanted && new Promise(resolve => setTimeout(resolve, 0)))
        .then(() => { if (wanted) gameSheet(name, density) })
        .catch(() => {})
    }
    return () => { wanted = false }
  }, [level])
}
