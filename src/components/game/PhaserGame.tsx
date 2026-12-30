import { useEffect, useRef } from 'react'
import type Phaser from 'phaser'
import { createGameConfig } from '../../game/config'
import { SteadyGame } from '../../game/SteadyGame'

interface PhaserGameProps {
  className?: string
}

export function PhaserGame({ className }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const containerId = 'phaser-game-container'
    containerRef.current.id = containerId

    // Defer game creation so React StrictMode's immediate unmount/remount
    // cycle completes before Phaser starts initializing WebGL.
    const timer = setTimeout(() => {
      if (!containerRef.current) return
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
      }
      const config = createGameConfig(containerId)
      gameRef.current = new SteadyGame(config)
    }, 0)

    // Turning a phone changes the shape of the picture
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (width && height) gameRef.current?.registry.set('aspect', width / height)
    })
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      clearTimeout(timer)
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return <div ref={containerRef} className={className} />
}
