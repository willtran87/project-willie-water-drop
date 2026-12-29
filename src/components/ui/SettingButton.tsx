import { useSetting, type Setting } from '../../settings'
import { MusicOffIcon, MusicOnIcon, SoundOffIcon, SoundOnIcon, TimerOffIcon, TimerOnIcon } from './icons'

const LOOKS = {
  sound: { name: 'sound', on: <SoundOnIcon />, off: <SoundOffIcon /> },
  music: { name: 'music', on: <MusicOnIcon />, off: <MusicOffIcon /> },
  timer: { name: 'question timer', on: <TimerOnIcon />, off: <TimerOffIcon /> },
}

interface SettingButtonProps {
  setting: Setting
  className: string
  /** Shown beside the icon. */
  children?: string
}

/** Switches all sound, only the music, or the countdown on questions, on and off. */
export function SettingButton({ setting, className, children }: SettingButtonProps) {
  const [off, toggle] = useSetting(setting)
  const [silent] = useSetting('sound')
  // There is no music to switch while everything is off
  const disabled = setting === 'music' && silent
  const look = LOOKS[setting]
  return (
    <button
      onClick={toggle}
      disabled={disabled}
      aria-label={`Turn ${look.name} ${off ? 'on' : 'off'}`}
      className={`${className} ${disabled ? 'opacity-55' : ''}`}
    >
      {off ? look.off : look.on}
      {children}
    </button>
  )
}
