import { useEffect, useState } from 'react'
import { createSpriteImage, getSpriteImage, type SpriteImage } from '../art/canvas'
import { pixelsPerUnit } from '../game/layout'
import { gameSheet, levelSprites } from '../game/textures'
import type { LevelConfig } from '../types'

let queue: Promise<unknown> = Promise.resolve()

interface SpriteRequest {
  image?: Promise<SpriteImage | undefined>
  /** How many components are waiting for it. */
  waiting: number
}
const requests = new Map<string, SpriteRequest>()

/**
 * Draws sprites one at a time between frames, so a page full of them stays responsive.
 * Skips those that nothing is waiting for by the time their turn comes, such as after leaving the page.
 */
function requestSpriteImage(name: string, density: number, whole: boolean): SpriteRequest {
  const key = `${name}@${density}@${whole}`
  let request = requests.get(key)
  if (!request) {
    const added: SpriteRequest = { waiting: 0 }
    added.image = queue
      .then(() => added.waiting > 0 && new Promise(resolve => setTimeout(resolve, 0)))
      .then(() => {
        requests.delete(key)
        if (added.waiting > 0) return getSpriteImage(name, density, whole) ?? createSpriteImage(name, density, whole)
      })
    requests.set(key, added)
    queue = added.image.catch(() => {})
    request = added
  }
  return request
}

/** `density` is how many pixels to draw per unit of size, and `whole` asks for every frame side by side. */
export function useSpriteImage(name: string, density = 2, whole = false): SpriteImage | undefined {
  const key = `${name}@${density}@${whole}`
  const [loaded, setLoaded] = useState<{ key: string; image?: SpriteImage }>()

  useEffect(() => {
    if (getSpriteImage(name, density, whole)) return
    let current = true
    const request = requestSpriteImage(name, density, whole)
    request.waiting++
    request.image?.then(image => {
      if (current) setLoaded({ key, image })
    })
    return () => {
      current = false
      request.waiting--
    }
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
