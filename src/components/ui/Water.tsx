import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode, type Ref } from 'react'
import { Link, useLocation, useNavigate, type LinkProps, type NavigateOptions } from 'react-router'
import { play } from '../../audio/effects'
import { useUnderwater } from '../../audio/music'
import { isScreenDrawn } from './whenDrawn'

// These match the animations in index.css
const RISE_MS = 420
export const DRAIN_MS = 650
// The longest to keep the next screen under water while it is drawn
const DRAW_MS = 2500

export const prefersStillness = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** A screenful of water, with waves along the top while it moves. */
export function Water({ state, children }: { state: 'rising' | 'full' | 'draining'; children?: ReactNode }) {
  useUnderwater(state !== 'draining')
  useEffect(() => {
    if (state === 'rising') play('fill')
    else if (state === 'draining') play('drain')
  }, [state])
  return <div className={`water water-${state}`}>{children}</div>
}

type Go = (to: string, options?: NavigateOptions) => void

interface Transitions {
  go: Go
  wash: (change: () => void) => void
}

const TransitionsContext = createContext<Transitions | null>(null)

/** Changes screens by filling the old one with water and draining it from the new one. */
export function WaterTransitions({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState<'idle' | 'rising' | 'full' | 'draining'>('idle')
  const [next, setNext] = useState<() => void>()

  /** Does something once the water has covered the screen. Until then, nothing else can be asked for. */
  const cover = useCallback((then: () => void) => setNext(current => current ?? then), [])

  // A key can be pressed while the water of the last change is still there. It drains first, unless it hides everything already.
  useEffect(() => {
    if (!next || state === 'draining') return
    if (state === 'idle') {
      setState('rising')
      return
    }
    const covered = setTimeout(() => {
      setNext(undefined)
      next()
    }, state === 'rising' ? RISE_MS : 0)
    return () => clearTimeout(covered)
  }, [next, state])

  const transitions = useMemo<Transitions>(() => ({
    go: (to, options) => {
      if (prefersStillness()) navigate(to, options)
      else cover(() => navigate(to, options))
    },
    wash: change => {
      if (prefersStillness()) change()
      else cover(() => {
        change()
        setState('full')
      })
    },
  }), [navigate, cover])

  // Levels open full of water themselves, and drain it when they are ready to play
  useLayoutEffect(() => {
    setNext(undefined)
    setState(state => (state === 'rising' || state === 'full') && !location.pathname.startsWith('/game/') ? 'full' : 'idle')
  }, [location])

  // Where nothing is highlighted, such as on a touch screen, a screen reader goes on from the new heading
  useEffect(() => {
    const isFirstScreen = location.key === 'default'
    if (isFirstScreen || document.activeElement !== document.body) return
    const heading = document.querySelector<HTMLElement>('[data-menu] h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus({ preventScroll: true })
  }, [location])

  useEffect(() => {
    if (state !== 'full') return
    const since = performance.now()
    const waiting = setInterval(() => {
      if (isScreenDrawn() || performance.now() - since > DRAW_MS) setState('draining')
    }, 40)
    return () => clearInterval(waiting)
  }, [state])

  useEffect(() => {
    if (state !== 'draining') return
    const finished = setTimeout(() => setState('idle'), DRAIN_MS)
    return () => clearTimeout(finished)
  }, [state])

  return (
    <TransitionsContext value={transitions}>
      {children}
      {state !== 'idle' && <div className="fixed inset-0 z-50 overflow-hidden"><Water state={state} /></div>}
    </TransitionsContext>
  )
}

/** Goes to another screen, by way of the water when there is any. */
export function useGo(): Go {
  const navigate = useNavigate()
  return useContext(TransitionsContext)?.go ?? navigate
}

const changeAtOnce = (change: () => void) => change()

/** Changes something on this screen while water hides it, when there is any. */
export function useWash(): (change: () => void) => void {
  return useContext(TransitionsContext)?.wash ?? changeAtOnce
}

export function GoLink({ to, onClick, ...props }: LinkProps & { to: string; ref?: Ref<HTMLAnchorElement> }) {
  const go = useGo()
  return (
    <Link
      {...props}
      to={to}
      onClick={event => {
        onClick?.(event)
        // Leave opening in a new tab to the browser
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
        event.preventDefault()
        go(to)
      }}
    />
  )
}
