import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import { DAY_INKS } from '../../art/palette'
import { daySprite, isDaySprite } from '../../art/sprites'
import type { RGB } from '../../art/raster'
import { FOREGROUND } from '../../game/layout'
import { useSpriteImage } from '../../hooks/useSpriteImage'

// Scenes are laid out in the game's own units, measured up from the bottom edge.
// The --u custom property says how large a unit is, so CSS can resize a whole scene.
const units = (count: number) => `calc(var(--u) * ${count})`
const css = ([r, g, b]: RGB, alpha = 1) => `rgb(${r} ${g} ${b} / ${alpha})`

const SceneContext = createContext({ day: 1, density: 2 })

/** Whether text on this day's sky should be white. */
export const hasDarkSky = (day: number) => day >= 4

function Layer({ name, bottom }: { name: string; bottom: number }) {
  const { day, density } = useContext(SceneContext)
  const image = useSpriteImage(daySprite(name, day), density)
  if (!image) return null
  return (
    <div
      className="appear absolute inset-x-0 bg-repeat-x"
      style={{
        bottom: units(bottom),
        height: units(image.height),
        backgroundImage: `url(${image.url})`,
        backgroundSize: `${units(image.width)} 100%`,
      }}
    />
  )
}

interface PropProps {
  name: string
  /** Distance from the left edge, as a CSS length. */
  left?: string
  right?: string
  /** Height above the path. */
  above?: number
  scale?: number
  shadow?: boolean
  className?: string
}

/** Something standing in a scene. Day-coloured sprites pick up the scene's own day. */
export function Prop({ name, left, right, above = 0, scale = 1, shadow = false, className = '' }: PropProps) {
  const { day, density } = useContext(SceneContext)
  const colored = daySprite(name, day)
  const image = useSpriteImage(isDaySprite(colored) ? colored : name, density)
  if (!image) return null
  const width = image.width * scale
  const place: CSSProperties = { left, right, width: units(width) }
  return (
    <>
      {shadow && (
        <div
          className={`appear absolute ${className}`}
          style={{
            ...place,
            bottom: units(FOREGROUND - 7),
            height: units(14),
            background: 'radial-gradient(closest-side, rgb(31 44 68 / 0.38), transparent)',
            transform: `scaleX(${above > 0 ? 0.8 : 1.25})`,
          }}
        />
      )}
      <img
        src={image.url}
        alt=""
        className={`appear absolute max-w-none ${className}`}
        style={{ ...place, bottom: units(FOREGROUND + above) }}
      />
    </>
  )
}

function Sky({ day, sunLeft }: { day: number; sunLeft: string }) {
  const { sky, sun } = DAY_INKS[day]
  return (
    <div
      className="absolute inset-0"
      style={{ background: `linear-gradient(to top, ${css(sky[2])} ${units(130)}, ${css(sky[1])} ${units(265)}, ${css(sky[0])} ${units(420)})` }}
    >
      <div
        className="absolute aspect-square -translate-x-1/2 translate-y-1/2"
        style={{
          left: sunLeft,
          bottom: units(400 - sun.y),
          width: units(sun.r * 12),
          background: `radial-gradient(closest-side, ${css(sun.color)} 16.4%, ${css(sun.color, 0.32)} 17%, ${css(sun.color, 0.1)} 50%, transparent)`,
        }}
      />
    </div>
  )
}

interface SceneProps {
  day: number
  sunLeft?: string
  /** Pixels drawn per unit; small scenes need fewer. */
  density?: number
  className?: string
  /** Stands behind the edge of town, like the water towers. */
  distant?: ReactNode
  /** Stands on the lawn. */
  lawn?: ReactNode
  /** Stands on the path. */
  children?: ReactNode
}

/** A view of Bloomington on one of the game's five days. Decorative, so hidden from screen readers. */
export function Scene({ day, sunLeft = '24%', density = 2, className = '', distant, lawn, children }: SceneProps) {
  return (
    <SceneContext value={{ day, density }}>
      <div aria-hidden="true" className={`absolute inset-0 overflow-hidden ${className}`}>
        <Sky day={day} sunLeft={sunLeft} />
        <Layer name="hills" bottom={FOREGROUND + 40} />
        {distant}
        <Layer name="town" bottom={FOREGROUND + 38} />
        <Layer name="road" bottom={FOREGROUND + 12} />
        {lawn}
        <Layer name="ground" bottom={0} />
        {children}
      </div>
    </SceneContext>
  )
}
