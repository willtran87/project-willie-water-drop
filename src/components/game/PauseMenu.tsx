import { ChannelButton } from '../ui/ChannelButton'
import { Sign } from '../ui/Sign'

interface PauseMenuProps {
  onResume: () => void
  onRestart: () => void
  onExit: () => void
}

export function PauseMenu({ onResume, onRestart, onExit }: PauseMenuProps) {
  return (
    <Sign title="Paused">
      <div className="mt-6 grid gap-4">
        <button data-first data-back onClick={onResume} className="button button-primary">Keep running</button>
        <button onClick={onRestart} className="button">Start over</button>
        <button onClick={onExit} className="button">Level map</button>
        <div className="grid grid-cols-2 gap-4">
          <ChannelButton channel="sound" className="button button-with-icon">Sound</ChannelButton>
          <ChannelButton channel="music" className="button button-with-icon">Music</ChannelButton>
        </div>
      </div>
    </Sign>
  )
}
