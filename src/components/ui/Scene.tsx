import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DAY_INKS } from '../../art/palette'
import { LAUGHING, LIDS } from '../../art/obstacles'
import { PLACES } from '../../art/places'
import { daySprite, isDaySprite, SPRITES } from '../../art/sprites'
import { orderSpriteImage } from '../../art/studio'
import { TOWER_FACE_AT } from '../../art/sun'
import { WEATHER } from '../../art/weather'
import { WILLIE_BODY } from '../../art/willie'
import type { RGB } from '../../art/raster'
import { FOREGROUND, LANDSCAPE, townLine } from '../../game/layout'
import { useSpriteImage } from '../../hooks/useSpriteImage'
import { Poke, type Trick } from './Poke'
import type { Weather } from '../../types'

// Scenes are laid out in the game's own units, measured up from the bottom edge.
// The --u custom property says how large a unit is, so CSS can resize a whole scene.
export const units = (count: number) => `calc(var(--u) * ${count})`
export const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`
export const css = ([r, g, b]: RGB, alpha = 1) => `rgb(${r} ${g} ${b} / ${alpha})`

// Pixels drawn per unit. More than the screen can show would only take longer to draw.
const SHARP = Math.max(window.innerWidth / 1000, window.innerHeight / 640) * window.devicePixelRatio > 1.6 ? 2 : 1.5

// How fast the path goes by in a moving scene, in units per second
const SPEED = 300
// Layers repeat after this many units
const TILE = 1024

export const SceneContext = createContext({ day: 1, density: SHARP, waiting: new Set<object>() })

/** What a sprite is called in the colours of a day, if it has them. */
const onDay = (name: string, day: number) => isDaySprite(daySprite(name, day)) ? daySprite(name, day) : name

/** Everything that the parts of a scene share, and whether all of them have been drawn. */
export function useNewScene(day: number, density = SHARP) {
  const waiting = useRef(new Set<object>()).current
  const [isDrawn, setDrawn] = useState(false)
  const context = useMemo(() => ({ day, density, waiting }), [day, density, waiting])

  // Sprites are drawn one at a time, so look again whenever the page has had a chance to catch up
  useEffect(() => {
    if (isDrawn) return
    const check = () => { if (waiting.size === 0) setDrawn(true) }
    const timer = setInterval(check, 50)
    check()
    return () => clearInterval(timer)
  }, [isDrawn, waiting])
  return { context, isDrawn }
}

/** Fetches a sprite for a scene, and holds the scene back until it has been drawn. */
export function useSceneImage(name: string, whole = false, sharpness?: number) {
  const { day, density: usual, waiting } = useContext(SceneContext)
  const density = sharpness ?? usual
  const image = useSpriteImage(onDay(name, day), density, whole)
  const isReady = Boolean(image)
  useEffect(() => {
    if (isReady) return
    const ticket = {}
    waiting.add(ticket)
    return () => { waiting.delete(ticket) }
  }, [isReady, waiting])
  return image
}

/**
 * Has characters drawn before they are needed, once there is nothing more pressing to draw. Browsers only turn drawings
 * into images when they have a moment to spare, which can take seconds in the middle of a level.
 */
export function useCastAhead(names: readonly string[], isTime: boolean) {
  const cast = names.join()
  useEffect(() => {
    if (!isTime) return
    const orders = cast.split(',').map(name => orderSpriteImage(name, SHARP, true, false))
    return () => orders.forEach(({ cancel }) => cancel())
  }, [cast, isTime])
}

/** How something goes by in a moving scene: `span` units, then over again. The motion itself is in the CSS. */
const passing = (span: number, pace: number) => ({ '--span': span, '--time': `${span / (SPEED * pace)}s` }) as CSSProperties

function Layer({ name, bottom, pace }: { name: string; bottom: number; pace: number }) {
  const image = useSceneImage(name)
  if (!image) return null
  return (
    <div
      className="passing absolute left-0 bg-repeat-x"
      style={{
        ...passing(TILE, pace),
        width: `calc(100% + ${units(TILE)})`,
        bottom: units(bottom),
        height: units(image.height),
        backgroundImage: `url(${image.url})`,
        backgroundSize: `${units(image.width)} 100%`,
      }}
    />
  )
}

/** Things that go by together in a moving scene. They come round every `span` units, which must be wider than the screen. */
export function Strip({ span, pace = 1, children }: { span: number; pace?: number; children: ReactNode }) {
  return (
    <div className="passing absolute inset-y-0 left-0" style={{ ...passing(span, pace), width: units(span) }}>
      {children}
      <div className="absolute inset-y-0 left-full w-full">{children}</div>
    </div>
  )
}

interface CharacterProps {
  name: string
  scale?: number
  className?: string
}

/** A sprite with all its frames, untrimmed so that one pose can replace another. It plays inside `.running`. */
export function Character({ name, scale = 1, className = '' }: CharacterProps) {
  const { day } = useContext(SceneContext)
  const image = useSceneImage(name, true)
  const { frames, fps = 1 } = SPRITES[onDay(name, day)]
  if (!image) return null
  return (
    <div
      className={`overflow-hidden ${className}`}
      // The clip hides the neighbouring frames, which can show through by a hair
      style={{ width: units((image.width / frames) * scale), height: units(image.height * scale), clipPath: frames > 1 ? 'inset(0 1px)' : undefined }}
    >
      <img src={image.url} alt="" className="frames h-full max-w-none" style={{ width: `${frames * 100}%`, '--frames': frames, '--loop': `${frames / fps}s` } as CSSProperties} />
    </div>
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
  /** A shadow at its feet, or how wide to make it compared with the picture. */
  shadow?: boolean | number
  /** Whether it does something silly when it is poked. */
  pokeable?: boolean
  className?: string
}

// Everything along the road bobs to the music
const DANCERS = /^(tree-|obsticle-|bench|signpost|water-fountain|hydrant|rubber-duck)/

/** Something standing in a scene. Day-coloured sprites pick up the scene's own day, and Willie never keeps still. */
export function Prop({ name, left, right, above = 0, scale = 1, shadow = false, pokeable = false, className = '' }: PropProps) {
  const isWillie = name.startsWith('willie')
  const isLaughing = name in LAUGHING
  const image = useSceneImage(name, isWillie || isLaughing)
  if (!image) return null
  // His place is where his body is, so that waving an arm doesn't move him
  const width = (isWillie ? WILLIE_BODY.right - WILLIE_BODY.left : isLaughing ? image.width / SPRITES[name].frames : image.width) * scale
  const place: CSSProperties = { left, right, width: units(width) }
  return (
    <>
      {shadow && (
        <div
          className={`absolute ${className}`}
          style={{
            ...place,
            bottom: units(FOREGROUND + above - 7),
            height: units(14),
            background: 'radial-gradient(closest-side, rgb(31 44 68 / 0.38), transparent)',
            transform: `scaleX(${shadow === true ? 1.25 : shadow})`,
          }}
        />
      )}
      {isWillie ? (
        <div className={`running absolute ${className}`} style={{ ...place, bottom: units(FOREGROUND + above - WILLIE_BODY.below * scale) }}>
          <div className="w-max" style={{ marginLeft: units(-WILLIE_BODY.left * scale) }}><Character name={name} scale={scale} /></div>
        </div>
      ) : isLaughing ? (
        <div className={`running absolute ${className}`} style={{ ...place, bottom: units(FOREGROUND + above) }}><Character name={name} scale={scale} /></div>
      ) : name in TOWER_FACE_AT ? (
        <div className={`absolute ${className}`} style={{ ...place, bottom: units(FOREGROUND + above) }}>
          <Pokeable trick={pokeable && 'burp'}>
            <div className="dances-slowly">
              <img src={image.url} alt="" className="block w-full max-w-none" />
              <div className="running absolute left-1/2 -translate-x-1/2 translate-y-1/2" style={{ bottom: units((400 - TOWER_FACE_AT[name]) * scale) }}>
                <Character name="tower-face" scale={scale} />
              </div>
            </div>
          </Pokeable>
        </div>
      ) : pokeable ? (
        <PokeableHydrant name={name} scale={scale} place={{ ...place, bottom: units(FOREGROUND + above) }} />
      ) : (
        <img
          src={image.url}
          alt=""
          className={`absolute max-w-none ${name.startsWith('tree-') ? 'sways' : DANCERS.test(name) ? 'dances' : ''} ${className}`}
          style={{ ...place, bottom: units(FOREGROUND + above) }}
        />
      )}
    </>
  )
}

function Stars() {
  const image = useSceneImage('stars')
  return image && <div className="absolute inset-x-0 top-0" style={{ height: units(image.height), background: `url(${image.url}) 0 0 / ${units(image.width)} 100% repeat-x` }} />
}

/** Anybody who may or may not have a trick to do. */
function Pokeable({ trick, children }: { trick: Trick | false; children: ReactNode }) {
  return trick ? <Poke trick={trick}>{() => children}</Poke> : children
}

/** A hydrant that is more easily startled than it looks. */
function PokeableHydrant({ name, scale, place }: { name: string; scale: number; place: CSSProperties }) {
  const image = useSceneImage(name)
  const lid = useSceneImage('hydrant-lid')
  if (!image || !lid) return null
  const [{ x, above, size }] = LIDS[name]
  return (
    <div className="absolute" style={place}>
      <Poke trick="squirt" className="running">
        {isBusy => (
          <>
            <img src={image.url} alt="" className={`dances block w-full max-w-none ${isBusy ? 'opacity-0' : ''}`} />
            <div className={`absolute bottom-0 left-0 ${isBusy ? '' : 'opacity-0'}`}><Character name={`startled-${name}`} scale={scale} /></div>
            {isBusy && <img src={lid.url} alt="" className="poke-lid" style={{ width: units(lid.width * size * scale), left: units(x * scale), bottom: units(above * scale) }} />}
          </>
        )}
      </Poke>
    </div>
  )
}

/** How far up the sun is, which is different every day. A screen with something in the way can lower it, or say where it goes. */
const sunHeight = (day: number) => `calc(var(--u) * (var(--sun-up, ${400 - DAY_INKS[day].sun.y}) - var(--sun-drop, 0)))`

/** The sun, or the moon on Day 5, with its face. */
function Sun({ left, light, isCheering, pokeable }: { left: string; light: number; isCheering: boolean; pokeable: boolean }) {
  const { day } = useContext(SceneContext)
  const calm = <Character name={isCheering ? 'sun-cheering' : 'sun-face'} />
  return (
    <div className="fades running absolute -translate-x-1/2 translate-y-1/2" style={{ opacity: Math.min(1, light * 2.5), left, bottom: sunHeight(day) }}>
      {pokeable && light > 0 ? (
        <Poke trick="sneeze">
          {isBusy => (
            <>
              <div className={isBusy ? 'opacity-0' : ''}>{calm}</div>
              <div className={`absolute inset-0 ${isBusy ? '' : 'opacity-0'}`}><Character name="sun-shocked" /></div>
            </>
          )}
        </Poke>
      ) : calm}
    </div>
  )
}

/** The day's sky, from the horizon up. */
export function skyGradient(day: number, [low, middle, high]: readonly [string, string, string]) {
  const { sky } = DAY_INKS[day]
  return `linear-gradient(to top, ${css(sky[2])} ${low}, ${css(sky[1])} ${middle}, ${css(sky[0])} ${high})`
}

function Sky({ day, sunLeft, sunlight }: { day: number; sunLeft: string; sunlight: number }) {
  const { sun } = DAY_INKS[day]
  return (
    <div
      className="absolute inset-0"
      style={{ background: skyGradient(day, [units(130), `var(--sky-middle, ${units(265)})`, `var(--sky-top, ${units(420)})`]) }}
    >
      <div
        className="fades absolute aspect-square -translate-x-1/2 translate-y-1/2"
        style={{
          opacity: sunlight,
          left: sunLeft,
          bottom: sunHeight(day),
          width: units(sun.r * 12),
          background: `radial-gradient(closest-side, ${css(sun.color, 0.42)} 17%, ${css(sun.color, 0.12)} 50%, transparent)`,
        }}
      />
      <div className="absolute inset-0" style={{ background: `var(--paper) 0 0 / ${units(256)}` }} />
    </div>
  )
}

// Where clouds are, as [sprite, percentage from the left, height above the path]
type Cloud = readonly [name: string, left: number, above: number]
const CLOUDS: Record<'fair' | 'overcast', Record<'still' | 'moving', readonly Cloud[]>> = {
  // Clear of the words on the level map
  fair: {
    still: [['cloud-b', 46, 282], ['cloud-a', 87, 200]],
    moving: [['cloud-b', 9, 300], ['cloud-a', 47, 250], ['cloud-c', 79, 330]],
  },
  overcast: {
    still: [['cloud-c', 60, 228]],
    moving: [['cloud-c', 28, 226], ['cloud-b', 63, 305], ['cloud-a', 93, 215]],
  },
}

function Clouds({ kind, shown = true, moving }: { kind: keyof typeof CLOUDS; shown?: boolean; moving: boolean }) {
  const clouds = CLOUDS[kind][moving ? 'moving' : 'still'].map(([name, left, above]) => <Prop key={left} name={name} left={`${left}%`} above={above} />)
  return (
    <div className="clouds fades absolute inset-0" style={{ opacity: shown ? 1 : 0 }}>
      {moving ? <Strip span={1500} pace={0.03}>{clouds}</Strip> : clouds}
    </div>
  )
}

/** The puddles that rain leaves on the path. */
function Puddles({ shown, moving }: { shown: boolean; moving: boolean }) {
  const puddles = (
    <>
      <Prop name="puddle" left="24%" above={-21} />
      <Prop name="puddle" left="66%" above={-25} scale={1.25} />
    </>
  )
  return (
    <div className="fades absolute inset-0" style={{ opacity: shown ? 1 : 0 }}>
      {moving ? <Strip span={1400}>{puddles}</Strip> : puddles}
    </div>
  )
}

export function Rain() {
  const image = useSceneImage('rain')
  return image && <div className="rain" style={{ backgroundImage: `url(${image.url})` }} />
}

/** The colour of the light, laid over the whole landscape as the game does to each part of it. */
export function Light({ weather }: { weather: Weather }) {
  const { sky: [top, horizon], land } = WEATHER[weather]
  return <div className="light" style={{ '--top': hex(top), '--horizon': hex(horizon), '--land': hex(land) } as CSSProperties} />
}

interface SceneProps {
  day: number
  weather?: Weather
  sunLeft?: string
  /** Pixels drawn per unit; small scenes need fewer. */
  density?: number
  className?: string
  /** Whether there is room in the sky for clouds. */
  clouds?: boolean
  /** Where the day's landmark stands, from the left edge. */
  landmark?: string
  /** Whether the landscape goes by, as it does in the game. */
  moving?: boolean
  /** Whether the sun sneezes when it is poked. */
  pokeable?: boolean
  /** Whether there is something for the sun to cheer about. */
  cheering?: boolean
  /** Stands behind the edge of town, like the water towers. */
  distant?: ReactNode
  /** Stands on the lawn. */
  lawn?: ReactNode
  /** Stands on the far side of the road, for a scene with a truck on it. The road then goes by as fast as the path. */
  roadside?: ReactNode
  /** Stands on the path. */
  children?: ReactNode
}

/** A view of Bloomington on one of the game's five days. Decorative, so hidden from screen readers. */
export function Scene({ day, weather = 'clear', sunLeft = '24%', density = SHARP, className = '', clouds = false, landmark, moving = false, pokeable = false, cheering = false, distant, lawn, roadside, children }: SceneProps) {
  const { context, isDrawn } = useNewScene(day, density)
  const { river, distantLandmark } = PLACES[day]
  // Now and then it is a goose
  const [flier] = useState(() => Math.random() < 0.2 ? 'goose' : 'bird')
  const { sun, overcast, wet } = WEATHER[weather]
  // A moving scene keeps the same weather, so it only needs what it starts with
  const mayHave = (feature: boolean) => feature || !moving
  const layer = `landscape absolute inset-0 ${isDrawn ? moving ? 'moving' : '' : 'opacity-0'}`
  const standing = landmark && <Prop name="landmark" left={landmark} above={LANDSCAPE.landmark} />
  const building = moving ? <Strip span={1900} pace={0.05}>{standing}</Strip> : standing
  return (
    <SceneContext value={context}>
      <div aria-hidden="true" className={`scene absolute inset-0 isolate overflow-hidden ${className}`}>
        <Sky day={day} sunLeft={sunLeft} sunlight={sun} />
        <div className={layer}>
          {DAY_INKS[day].stars && <Stars />}
          <Sun left={sunLeft} light={sun} isCheering={cheering} pokeable={pokeable} />
          {clouds && <Clouds kind="fair" moving={moving} />}
          {clouds && moving && day < 5 && weather !== 'rain' && <div className="bird running"><Character name={flier} /></div>}
          {mayHave(overcast) && <Clouds kind="overcast" shown={overcast} moving={moving} />}
          <Layer name="hills" bottom={FOREGROUND + LANDSCAPE.hills} pace={0.01} />
          {distant}
          {distantLandmark && building}
          <Layer name="town" bottom={FOREGROUND + townLine(day)} pace={0.05} />
          {river && <Layer name="river" bottom={FOREGROUND + LANDSCAPE.river} pace={0.1} />}
          {!distantLandmark && building}
          <Layer name="road" bottom={FOREGROUND + LANDSCAPE.road} pace={roadside ? 1 : 0.2} />
          {roadside}
          <Layer name="lawn" bottom={FOREGROUND + LANDSCAPE.lawn} pace={roadside ? 1 : 0.45} />
          {lawn}
          <Layer name="ground" bottom={0} pace={1} />
          {mayHave(wet) && <Puddles shown={wet} moving={moving} />}
        </div>
        {mayHave(weather !== 'clear') && <Light weather={weather} />}
        {/* Whatever stands on the path keeps its own colours, as it does in the game */}
        <div className={layer}>
          {children}
          {moving && <Layer name="fringe" bottom={0} pace={1.7} />}
          {weather === 'rain' && <Rain />}
        </div>
      </div>
    </SceneContext>
  )
}
