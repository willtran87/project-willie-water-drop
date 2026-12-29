import { useSong } from '../audio/music'
import { MENU_SONG } from '../audio/songs'
import { Prop, Scene } from '../components/ui/Scene'
import { GoLink } from '../components/ui/Water'

export function NotFoundPage({ message = 'There is no page at this address.' }: { message?: string }) {
  useSong(MENU_SONG)
  return (
    <main data-menu className="screen title-screen text-ink">
      <Scene day={2} sunLeft="78%" landmark="46%" lawn={<Prop name="tree-pine" right="-3%" above={12} />}>
        <Prop name="willie-sobbing" left="18%" scale={1.4} shadow />
      </Scene>
      <div className="relative flex h-full flex-col items-center px-5 pt-[14dvh] text-center">
        <h1 className="max-w-2xl text-4xl font-semibold sm:text-6xl">{message}</h1>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <GoLink to="/levels" className="button button-primary">See all levels</GoLink>
          <GoLink to="/" data-back className="button">Title screen</GoLink>
        </div>
      </div>
    </main>
  )
}
