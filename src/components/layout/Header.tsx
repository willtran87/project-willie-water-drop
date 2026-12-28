import { NavLink, Link } from 'react-router'
import { Sprite } from '../ui/Sprite'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-2 py-1 transition-colors ${isActive ? 'border-water text-ink' : 'border-transparent text-ink/70 hover:text-ink'}`

export function Header() {
  return (
    <header className="bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-semibold sm:text-xl">
          <span className="flex h-9 w-7 items-center"><Sprite name="logo" scale={0.85} /></span>
          Willie Water Drop
        </Link>
        <nav className="flex gap-6 font-medium">
          <NavLink to="/" className={linkClass}>Home</NavLink>
          <NavLink to="/levels" className={linkClass}>Play</NavLink>
        </nav>
      </div>
    </header>
  )
}
