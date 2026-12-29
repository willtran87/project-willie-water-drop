import type { CSSProperties } from 'react'
import { stillOf } from '../../art/sprites'
import { TOWER_FACE_AT } from '../../art/sun'
import type { CastMember } from '../../data/cast'
import { useSpriteImage } from '../../hooks/useSpriteImage'

/** In rems, so that pictures grow with the words. The CSS makes them smaller where there is less room. */
const size = (units: number) => `calc(${units / 16}rem * var(--portrait, 1))`

/** One drawing of a sprite, with the room around it if it is `whole`. */
function Still({ name, scale, frame, whole, className = '', style }: { name: string; scale: number; frame?: number; whole?: boolean; className?: string; style?: CSSProperties }) {
  const sharpness = Math.min(Math.max(Math.ceil(scale * (window.devicePixelRatio || 1)), 2), 4)
  const image = useSpriteImage(stillOf(name, frame), sharpness, whole)
  return image && <img src={image.url} alt="" className={`max-w-none shrink-0 ${className}`} style={{ width: size(image.width * scale), height: size(image.height * scale), ...style }} />
}

/** A character's picture for the cast, standing, floating or flying where it belongs. As a silhouette, it only shows the outline. */
export function Portrait({ picture: { sprite, scale, backdrop, frame, face, isRising }, isSilhouette }: Pick<CastMember, 'picture'> & { isSilhouette?: boolean }) {
  const tower = sprite.replace(/-\d$/, '')
  return (
    <div className={`portrait portrait-${backdrop} ${isRising ? 'portrait-rising' : ''} ${isSilhouette ? 'portrait-silhouette' : ''}`}>
      {face ? (
        <span className="portrait-tower">
          <Still name={sprite} scale={scale} />
          {/* Pictures of towers are 400 units high, less the empty sky above them */}
          <Still name={face} scale={scale} whole className="absolute left-1/2 -translate-x-1/2 translate-y-1/2" style={{ bottom: size((400 - TOWER_FACE_AT[tower]) * scale) }} />
        </span>
      ) : <Still name={sprite} scale={scale} frame={frame} />}
    </div>
  )
}
