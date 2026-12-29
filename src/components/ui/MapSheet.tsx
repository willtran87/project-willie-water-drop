import { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { MAP_SIZE, MAPS, mapRoute, mapStops, type MapShape } from '../../art/maps'
import { DAY_INKS } from '../../art/palette'
import type { Point } from '../../art/shapes'
import { TOWER_FACE_AT } from '../../art/sun'
import { WILLIE_BODY } from '../../art/willie'
import { DAYS } from '../../data/days'
import { orderSpriteImage } from '../../art/studio'
import type { Weather } from '../../types'
import { Character, Light, Rain, SceneContext, units, useNewScene, useSceneImage } from './Scene'
import { whenDrawn } from './whenDrawn'
import { prefersStillness } from './Water'

const tallScreen = () => window.matchMedia?.('(max-aspect-ratio: 1)')

/** Which way up the map suits the screen best. */
export function useMapShape(): MapShape {
  return useSyncExternalStore(
    onChange => {
      const screen = tallScreen()
      screen?.addEventListener('change', onChange)
      return () => screen?.removeEventListener('change', onChange)
    },
    () => tallScreen()?.matches ? 'tall' : 'wide',
  )
}

/** Pixels drawn per unit of a map. Paper needn't be as sharp as what stands on it, and is slow to draw. */
function mapDensity(shape: MapShape) {
  const [width, height] = MAP_SIZE[shape]
  const pixels = Math.min(window.devicePixelRatio || 1, 2) * Math.min(window.innerWidth / width, window.innerHeight / height)
  return Math.min(Math.max(Math.ceil(pixels * 4) / 4, 1), 1.5)
}

const pictureOf = (map: number, shape: MapShape) => map === 0 ? `town-${shape}` : `map-${shape}-${map}`

/** Paints the map the player is likely to open next, once everything on this screen is done. */
export function useMapAhead(map: number) {
  const shape = useMapShape()
  useEffect(() => {
    let order: ReturnType<typeof orderSpriteImage> | undefined
    const callOff = whenDrawn(() => { order = orderSpriteImage(pictureOf(map, shape), mapDensity(shape), true) })
    return () => {
      callOff()
      order?.cancel()
    }
  }, [map, shape])
}

/** A place on the map, as CSS. */
const spot = ([x, y]: Point) => ({ left: units(x), top: units(y) })

/** Something standing on the map, by the middle of its foot. */
function Standing({ at: [x, y], className = '', children }: { at: Point; className?: string; children: ReactNode }) {
  return <div className={`map-standing ${className}`} style={spot([x, y])}>{children}</div>
}

/** A day's landmark, in that day's colours. */
function Landmark({ day, at, scale, className = '' }: { day: number; at: Point; scale: number; className?: string }) {
  const { density, waiting } = useContext(SceneContext)
  const context = useMemo(() => ({ day, density, waiting }), [day, density, waiting])
  return (
    <SceneContext value={context}>
      <Standing at={at} className={`map-grounded dances-slowly ${className}`}><Character name="landmark" scale={scale} /></Standing>
    </SceneContext>
  )
}

const line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')

/** The water main, full as far as the water has got. */
function Pipe({ map, shape, supplied }: { map: number; shape: MapShape; supplied: readonly boolean[] }) {
  const legs = useMemo(() => mapRoute(map, shape).map(line), [map, shape])
  const whole = legs.join('')
  return (
    <svg className="pipe" viewBox={`0 0 ${MAP_SIZE[shape].join(' ')}`} aria-hidden="true">
      <path d={whole} className="pipe-edge" />
      {/* The dry end first, so that it never covers the water */}
      {legs.map((leg, i) => !supplied[i] && <path key={i} d={leg} className="pipe-dry" />)}
      {legs.map((leg, i) => supplied[i] && <path key={i} d={leg} className="pipe-full" />)}
      <path d={whole} className="pipe-shine" />
      {legs.map((leg, i) => supplied[i] && <path key={i} d={leg} className="pipe-flow" />)}
      <path d={whole} className="pipe-joints" />
    </svg>
  )
}

// How far Willie runs in a second, in units, and the longest he may take to get anywhere
const PACE = 520
const LONGEST_MS = 1500
// How far from a valve he starts to climb onto it
const STEP_FROM = 46

/** Willie, or his truck on Day 5, who runs along the pipe to whichever stop is chosen. */
function Walker({ day, map, shape, stop }: { day: number; map: number; shape: MapShape; stop: number }) {
  const place = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLDivElement>(null)
  // How far along the pipe he has come
  const walked = useRef<{ map: number; shape: MapShape; at: number }>(undefined)
  const [isRunning, setRunning] = useState(false)

  const way = useMemo(() => {
    const legs = mapRoute(map, shape)
    const points = legs.flatMap((leg, i) => i ? leg.slice(1) : leg)
    const lengths = [0]
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
    let last = 0
    const stops = legs.map(leg => lengths[last += leg.length - 1])
    return { points, lengths, stops }
  }, [map, shape])

  useEffect(() => {
    const { points, lengths, stops } = way
    const goTo = (at: number) => {
      walked.current = { map, shape, at }
      const next = Math.max(1, lengths.findIndex(length => length >= at))
      const [from, to] = [points[next - 1], points[next]]
      const t = (at - lengths[next - 1]) / (lengths[next] - lengths[next - 1] || 1)
      const climb = Math.max(0, 1 - Math.min(...stops.map(length => Math.abs(length - at))) / STEP_FROM)
      Object.assign(place.current!.style, spot([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]))
      place.current!.style.setProperty('--climb', climb.toFixed(3))
      return to[0] - from[0]
    }

    const target = stops[stop]
    const start = walked.current?.map === map && walked.current.shape === shape ? walked.current.at : target
    const face = (forward: boolean) => { figure.current!.style.transform = forward ? '' : 'scaleX(-1)' }
    if (start === target || prefersStillness()) {
      goTo(target)
      face(true)
      return
    }
    setRunning(true)
    const time = Math.min((Math.abs(target - start) / PACE) * 1000, LONGEST_MS)
    let since: number | undefined
    let frame = requestAnimationFrame(function run(now) {
      const t = Math.min((now - (since ??= now)) / time, 1)
      const rightward = goTo(start + (target - start) * t) * Math.sign(target - start)
      // On a stretch that goes straight up or down he keeps facing the way he was
      if (Math.abs(rightward) > 1) face(rightward > 0)
      if (t < 1) frame = requestAnimationFrame(run)
      else {
        face(true)
        setRunning(false)
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      setRunning(false)
    }
  }, [way, map, shape, stop])

  const scale = 0.62
  return (
    <div ref={place} className="map-standing map-walker">
      <div ref={figure} className="running">
        {day === 5
          ? <Character name="jet-willie" scale={0.23} />
          : (
            // His place is where his body is, so that waving an arm doesn't move him
            <div style={{ width: units((WILLIE_BODY.right - WILLIE_BODY.left) * scale), marginBottom: units(-WILLIE_BODY.below * scale) }}>
              <div className="w-max" style={{ marginLeft: units(-WILLIE_BODY.left * scale) }}><Character name={isRunning ? 'willie' : 'willie-idle'} scale={scale} /></div>
            </div>
          )}
      </div>
    </div>
  )
}

/** The sun on the compass, or a rain cloud over it. */
function Compass({ day, at, weather }: { day: number; at: Point; weather: Weather }) {
  const isWet = weather === 'rain'
  return (
    <div className="map-compass" style={spot(at)}>
      <div className="fades running" style={{ opacity: isWet ? 0 : 1 }}><Character name="sun-face" scale={26 / DAY_INKS[day].sun.r} /></div>
      <div className="fades" style={{ opacity: isWet ? 1 : 0 }}><Character name="cloud-a" scale={0.56} /></div>
    </div>
  )
}

interface MapSheetProps {
  /** A day's own map, or 0 for the town. */
  map: number
  /** The day whose sun is up. */
  day: number
  weather?: Weather
  /** Whether the water has reached each stop, and then the next map. */
  supplied: readonly boolean[]
  /** The stop where Willie is. */
  stop: number
  /** The next one to do, which has a flag. Missing once there is nothing left to do. */
  current?: number
  /** Printed in a corner of the map when there is room. */
  legend?: ReactNode
  /** Makes the stops, given where they go. */
  children: (places: CSSProperties[]) => ReactNode
}

/** A map on a sheet of paper, with the water main and Willie on top. All but the stops is decorative, so hidden from screen readers. */
export function MapSheet({ map, day, weather = 'clear', supplied, stop, current, legend, children }: MapSheetProps) {
  const shape = useMapShape()
  const { context, isDrawn } = useNewScene(day)
  const { landmark, tower, sun, ducks } = MAPS[map][shape]
  const stops = useMemo(() => mapStops(map, shape), [map, shape])
  const towerName = day % 2 === 0 ? 'water-tower-1' : 'water-tower-2'

  return (
    <SceneContext value={context}>
      <div className="map-room">
        <div className={`map-sheet map-${shape} ${map === 0 ? 'map-of-town' : ''}`}>
          <div className={`map-land landscape ${isDrawn ? '' : 'opacity-0'}`} aria-hidden="true">
            <Picture map={map} shape={shape} />
            {map === 0
              ? stops.map(([x, y], i) => <Landmark key={DAYS[i]} day={DAYS[i]} at={[x, y]} scale={0.48} className="map-behind" />)
              : <Landmark day={day} at={[landmark[0], landmark[1]]} scale={landmark[2]} />}
            {tower && (
              <Standing at={[tower[0], tower[1]]} className="map-grounded dances-slowly">
                <Character name={towerName} scale={tower[2]} />
                <div className="running absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: units(TOWER_FACE_AT[towerName] * tower[2]) }}>
                  <Character name="tower-face" scale={tower[2]} />
                </div>
              </Standing>
            )}
            {ducks && <Standing at={ducks} className="map-ducks running"><Character name="ducks" scale={0.5} /></Standing>}
            <Pipe map={map} shape={shape} supplied={supplied} />
            <div className="map-weather">
              {map > 0 && <Light weather={weather} />}
              <div className="map-cloud"><Character name="cloud-b" scale={0.8} /></div>
              <div className="map-cloud map-cloud-low"><Character name="cloud-a" scale={0.62} /></div>
              {weather !== 'rain' && day < 5 && <div className="map-bird running"><Character name="bird" scale={0.7} /></div>}
              {weather === 'rain' && <Rain />}
            </div>
            <Compass day={day} at={sun} weather={weather} />
            {current !== undefined && <Standing at={stops[current]} className="map-flag"><Character name="flag" /></Standing>}
          </div>
          <div className="map-land">
            {legend && <p className="map-legend">{legend}</p>}
            {children(stops.map(spot))}
            <div aria-hidden="true" className={`landscape ${isDrawn ? '' : 'opacity-0'}`}><Walker day={map ? day : 1} map={map} shape={shape} stop={stop} /></div>
          </div>
        </div>
      </div>
    </SceneContext>
  )
}

function Picture({ map, shape }: { map: number; shape: MapShape }) {
  const image = useSceneImage(pictureOf(map, shape), true, mapDensity(shape))
  return image && <img src={image.url} alt="" className="absolute inset-0 size-full max-w-none" />
}
