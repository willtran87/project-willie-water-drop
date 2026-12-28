import { useMuted } from '../../game/sound'
import { Sign } from '../ui/Sign'

interface PauseMenuProps {
  onResume: () => void
  onRestart: () => void
  onExit: () => void
}

export function PauseMenu({ onResume, onRestart, onExit }: PauseMenuProps) {
  const [muted, toggleMuted] = useMuted()
  return (
    <Sign title="Paused">
      <div className="mt-6 grid gap-4">
        <button data-first data-back onClick={onResume} className="button button-primary">Keep running</button>
        <button onClick={onRestart} className="button">Start over</button>
        <button onClick={onExit} className="button">Level map</button>
        <button onClick={toggleMuted} className="button">{muted ? 'Turn sound on' : 'Turn sound off'}</button>
      </div>
    </Sign>
  )
}
