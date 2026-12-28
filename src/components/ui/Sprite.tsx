import { useSpriteImage } from '../../hooks/useSpriteImage'

interface SpriteProps {
  name: string
  /** Size relative to the pixel art. Whole numbers keep every pixel square. */
  scale?: number
  alt?: string
  className?: string
}

export function Sprite({ name, scale = 1, alt = '', className = '' }: SpriteProps) {
  const image = useSpriteImage(name)
  return (
    <img
      src={image?.url}
      width={image && image.width * scale}
      height={image && image.height * scale}
      alt={alt}
      className={`${scale >= 1 ? 'pixel-art' : ''} ${className}`}
    />
  )
}
