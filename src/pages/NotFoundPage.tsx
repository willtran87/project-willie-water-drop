import { useEffect, useRef } from 'react'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { Prop, Scene } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { highlightsChoices } from '../hooks/useMenuKeys'
import { useScreenName } from '../hooks/useScreenName'

interface NotFoundPageProps {
  message?: string
  /** The nearest screen above the one that isn't there. */
  up?: { to: string; label: string }
  /** For something that may be there the next time. */
  onRetry?: () => void
}

export function NotFoundPage({ message = 'There is no page at this address.', up = { to: '/levels', label: 'Town map' }, onRetry }: NotFoundPageProps) {
  useSong(MENU_SONG)
  useScreenName()
  const choices = useRef<HTMLDivElement>(null)
  useEffect(() => { if (highlightsChoices()) choices.current?.querySelector<HTMLElement>('.button')?.focus() }, [])
  return (
    <main data-menu className="screen title-screen lost text-ink">
      <Scene day={2} sunLeft="var(--sun)" landmark="46%" lawn={<Prop name="tree-pine" right="-3%" above={18} shadow={0.5} />}>
        <Prop name="willie-sobbing" left="18%" scale={1.4} shadow />
      </Scene>
      <div className="lost-words">
        <h1 className="headline">{message}</h1>
        <div ref={choices} className="flex flex-wrap justify-center gap-4">
          {onRetry && <button onClick={onRetry} className="button button-primary">Try again</button>}
          <GoLink to={up.to} data-back className={`button ${onRetry ? '' : 'button-primary'}`}>{up.label}</GoLink>
          {!onRetry && <GoLink to="/" className="button">Title screen</GoLink>}
        </div>
      </div>
    </main>
  )
}
