import { useEffect, useState } from 'react'
import { getSpriteImage, type SpriteImage } from '../art/canvas'
import { orderSpriteImage } from '../art/studio'
import { whenDrawn } from '../components/ui/whenDrawn'
import { levelDensity } from '../game/layout'
import { bossSprites, extraSprites, finaleSprites, levelSprites, orderGameSheet, trafficSprites } from '../game/textures'
import type { LevelConfig } from '../types'

/** `density` is how many pixels to draw per unit of size, and `whole` asks for every frame side by side. */
export function useSpriteImage(name: string, density = 2, whole = false): SpriteImage | undefined {
  const key = `${name}@${density}@${whole}`
  const [loaded, setLoaded] = useState<{ key: string; image?: SpriteImage }>()

  useEffect(() => {
    if (getSpriteImage(name, density, whole)) return
    const { ready, cancel } = orderSpriteImage(name, density, whole)
    let current = true
    ready.then(image => {
      if (current && image) setLoaded({ key, image })
    })
    return () => {
      current = false
      cancel()
    }
  }, [name, density, whole, key])

  return getSpriteImage(name, density, whole) ?? (loaded?.key === key ? loaded.image : undefined)
}

/** Draws the level the player is likely to open next, once everything on this screen is done, so that it starts sooner. */
export function useDrawAhead(level: LevelConfig) {
  useEffect(() => {
    let orders: ReturnType<typeof orderGameSheet>[] = []
    const callOff = whenDrawn(() => {
      const aspect = window.innerWidth / window.innerHeight
      const density = levelDensity(level, aspect)
      orders = [...levelSprites(level, aspect), ...bossSprites(level), ...trafficSprites(level), ...finaleSprites(level), ...extraSprites(level).flat()].map(name => orderGameSheet(name, density, false))
    })
    return () => {
      callOff()
      orders.forEach(({ cancel }) => cancel())
    }
  }, [level])
}
