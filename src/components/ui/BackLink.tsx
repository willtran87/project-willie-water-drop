import { BackIcon } from './icons'
import { GoLink } from './Water'

/** The way back up, always in the top left corner. It says where it leads when there is room. */
export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <GoLink to={to} data-back aria-label={children} className="button back-link">
      <BackIcon /><span>{children}</span>
    </GoLink>
  )
}
