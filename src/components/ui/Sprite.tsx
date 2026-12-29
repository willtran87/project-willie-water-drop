import type { CSSProperties } from 'react'
import { useSpriteImage } from '../../hooks/useSpriteImage'

interface SpriteProps {
  name: string
  scale?: number
  alt?: string
  className?: string
  style?: CSSProperties
}

export function Sprite({ name, scale = 1, alt = '', className = '', style }: SpriteProps) {
  const image = useSpriteImage(name)
  return (
    <img
      src={image?.url}
      alt={alt}
      className={className}
      // In rems, so sprites grow with the text and buttons around them
      style={image && { width: `${(image.width * scale) / 16}rem`, height: `${(image.height * scale) / 16}rem`, ...style }}
    />
  )
}
