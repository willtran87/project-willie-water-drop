import { useSpriteImage } from '../../hooks/useSpriteImage'

interface SpriteProps {
  name: string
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
      className={className}
    />
  )
}
