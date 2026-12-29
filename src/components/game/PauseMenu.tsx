import { SettingButton } from '../ui/SettingButton'
import { Sign } from '../ui/Sign'
import type { State } from '../../types'

interface PauseMenuProps {
  /** What Willie is at the moment, when he isn't liquid. */
  state?: State
  onResume: () => void
  onRestart: () => void
  onExit: () => void
}

export function PauseMenu({ state, onResume, onRestart, onExit }: PauseMenuProps) {
  return (
    <Sign title="Paused" perch={state ? `willie-${state}` : 'willie-idle'}>
      <div className="mt-6 grid gap-4 [@media(height<520px)]:mt-4 [@media(height<520px)]:grid-cols-2">
        <button data-first data-back onClick={onResume} className="button button-primary [@media(height<520px)]:col-span-2">Keep running</button>
        <button onClick={onRestart} className="button">Start over</button>
        <button onClick={onExit} className="button">Level map</button>
        <div className="setting-buttons [@media(height<520px)]:col-span-2">
          <SettingButton setting="sound" className="button button-with-icon">Sound</SettingButton>
          <SettingButton setting="music" className="button button-with-icon">Music</SettingButton>
        </div>
      </div>
    </Sign>
  )
}
