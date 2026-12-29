import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { play, type Effect } from '../../audio/effects'
import { useSpriteImage } from '../../hooks/useSpriteImage'
import { units } from './Scene'

/** What somebody does when they are poked. */
export type Trick = 'jiggle' | 'toot' | 'sneeze' | 'burp' | 'squirt'

interface Turn {
  sound: Effect
  /** How long it takes, and how far into it things start to fly. */
  ms: number
  bang: number
  /** What flies, how much of it, and how far it gets, in units. It falls down again unless it is lighter than air. */
  bits: { sprite: string; count: number; across: [number, number]; up: [number, number]; floats?: boolean }
}

const TRICKS: Record<Trick, Turn> = {
  jiggle: { sound: 'boing', ms: 750, bang: 60, bits: { sprite: 'droplet', count: 7, across: [-90, 90], up: [30, 90] } },
  toot: { sound: 'toot', ms: 600, bang: 0, bits: { sprite: 'puff', count: 3, across: [-190, -130], up: [0, 30], floats: true } },
  sneeze: { sound: 'sneeze', ms: 1500, bang: 720, bits: { sprite: 'puff', count: 8, across: [-150, 150], up: [-110, 40], floats: true } },
  burp: { sound: 'burp', ms: 1300, bang: 420, bits: { sprite: 'puff', count: 5, across: [-60, 60], up: [10, 80], floats: true } },
  squirt: { sound: 'squirt', ms: 1000, bang: 40, bits: { sprite: 'droplet', count: 16, across: [-55, 55], up: [70, 190] } },
}

const between = ([least, most]: readonly [number, number]) => least + Math.random() * (most - least)

/** Whatever comes flying out. */
function Bits({ trick }: { trick: Trick }) {
  const { bang, bits: { sprite, count, across, up, floats } } = TRICKS[trick]
  const image = useSpriteImage(sprite)
  const [flights] = useState(() => Array.from({ length: count }, () => ({ x: between(across), y: between(up), size: 0.8 + Math.random() * 0.8, late: Math.random() * 160 })))
  return (
    <div className={`poke-bits ${floats ? 'poke-bits-float' : ''}`}>
      {image && flights.map(({ x, y, size, late }, i) => (
        <span key={i} style={{ '--x': units(x), '--y': units(-y), animationDelay: `${bang + late}ms` } as CSSProperties}>
          <img src={image.url} alt="" style={{ width: units(image.width * size), animationDelay: `${bang + late}ms` }} />
        </span>
      ))}
    </div>
  )
}

interface PokeProps {
  trick: Trick
  className?: string
  /** Draws whoever it is, given whether they are in the middle of their trick. */
  children: (isBusy: boolean) => ReactNode
}

/**
 * Somebody in a scene who can be poked, just for fun. Nobody is told about it, and nothing depends on it, so like the rest
 * of the scene it is hidden from screen readers.
 */
export function Poke({ trick, className = '', children }: PokeProps) {
  const [isBusy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const { sound, ms, bits } = TRICKS[trick]
  // Ready for the first poke
  useSpriteImage(bits.sprite)

  const poke = () => {
    if (isBusy) return
    play(sound)
    setBusy(true)
    timer.current = setTimeout(() => setBusy(false), ms)
  }
  return (
    // Whatever was highlighted in the menu stays that way
    <div className={`poke ${isBusy ? `poke-${trick}` : ''} ${className}`} onPointerDown={poke} onMouseDown={event => event.preventDefault()}>
      <div className="poke-body" style={{ animationDuration: `${ms}ms` }}>{children(isBusy)}</div>
      {isBusy && <Bits trick={trick} />}
    </div>
  )
}
