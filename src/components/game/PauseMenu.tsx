import { SettingButton } from '../ui/SettingButton'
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
        <div className="setting-buttons">
          <SettingButton setting="sound" className="button button-with-icon">Sound</SettingButton>
          <SettingButton setting="music" className="button button-with-icon">Music</SettingButton>
          <SettingButton setting="timer" className="button button-with-icon">Timer</SettingButton>
        </div>
      </div>
    </Sign>
  )
}
