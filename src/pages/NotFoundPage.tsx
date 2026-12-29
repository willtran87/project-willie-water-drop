import { useEffect, useRef } from 'react'
import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { Prop, Scene } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'
import { highlightsChoices } from '../hooks/useMenuKeys'

interface NotFoundPageProps {
  message?: string
  /** The nearest screen above the one that isn't there. */
  up?: { to: string; label: string }
}

export function NotFoundPage({ message = 'There is no page at this address.', up = { to: '/levels', label: 'Town map' } }: NotFoundPageProps) {
  useSong(MENU_SONG)
  const first = useRef<HTMLAnchorElement>(null)
  useEffect(() => { if (highlightsChoices()) first.current?.focus() }, [])
  return (
    <main data-menu className="screen title-screen text-ink">
      <Scene day={2} sunLeft="78%" landmark="46%" lawn={<Prop name="tree-pine" right="-3%" above={18} shadow={0.5} />}>
        <Prop name="willie-sobbing" left="18%" scale={1.4} shadow />
      </Scene>
      <div className="relative flex h-full flex-col items-center px-5 pt-[14dvh] text-center">
        <h1 className="headline max-w-2xl">{message}</h1>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <GoLink ref={first} to={up.to} data-back className="button button-primary">{up.label}</GoLink>
          <GoLink to="/" className="button">Title screen</GoLink>
        </div>
      </div>
    </main>
  )
}
