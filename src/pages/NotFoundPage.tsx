import { Link } from 'react-router'
import { PageLayout } from '../components/layout/PageLayout'
import { Prop, Scene } from '../components/ui/Scene'

export function NotFoundPage({ message = 'There is no page at this address.' }: { message?: string }) {
  return (
    <PageLayout>
      <section className="relative h-[calc(100dvh-4rem)] min-h-[420px] overflow-hidden [--u:1px] sm:[--u:1.3px]">
        <Scene day={2} sunLeft="78%" landmark="46%" lawn={<Prop name="tree-pine" right="-3%" above={12} />}>
          <Prop name="willie-sobbing" left="18%" scale={1.4} shadow />
        </Scene>
        <div className="relative mx-auto max-w-6xl px-5 pt-12 sm:px-8 sm:pt-16">
          <h1 className="max-w-lg text-4xl font-semibold sm:text-5xl">{message}</h1>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/levels" className="button button-primary">See all levels</Link>
            <Link to="/" className="button button-secondary bg-white/60">Go to the home page</Link>
          </div>
        </div>
      </section>
    </PageLayout>
  )
}
