import type { ReactNode } from 'react'
import { Header } from './Header'

export function PageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-mist text-ink">
      <Header />
      <main>{children}</main>
    </div>
  )
}
