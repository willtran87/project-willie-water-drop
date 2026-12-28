import type { ReactNode } from 'react'
import { useSpriteImage } from '../../hooks/useSpriteImage'

interface LayerProps {
  name: string
  scale: number
  bottom?: number
  className?: string
}

function Layer({ name, scale, bottom = 0, className = '' }: LayerProps) {
  const image = useSpriteImage(name)
  if (!image) return null
  return (
    <div
      aria-hidden="true"
      className={`pixel-art absolute inset-x-0 bg-repeat-x ${className}`}
      style={{
        bottom: bottom * scale,
        height: image.height * scale,
        backgroundImage: `url(${image.url})`,
        backgroundSize: `${image.width * scale}px ${image.height * scale}px`,
      }}
    />
  )
}

interface BackdropProps {
  day: number
  scale?: number
  /** Anything that stands between the hills and the town, such as a water tower. */
  children?: ReactNode
}

/** The same sky, hills and town that the given day has in the game. */
export function Backdrop({ day, scale = 1, children }: BackdropProps) {
  const sky = useSpriteImage(`sky-${day}`)
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-cover bg-bottom"
      style={sky && { backgroundImage: `url(${sky.url})` }}
    >
      <Layer name={`hills-${day}`} scale={scale} bottom={56} />
      {children}
      <Layer name={`town-${day}`} scale={scale} bottom={42} />
      <Layer name="road" scale={scale} bottom={12} />
    </div>
  )
}

export function Ground({ scale = 1, className = '' }: { scale?: number; className?: string }) {
  return <Layer name="ground" scale={scale} className={className} />
}
