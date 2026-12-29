import { useChannel, type Channel } from '../../audio/settings'
import { MusicOffIcon, MusicOnIcon, SoundOffIcon, SoundOnIcon } from './icons'

const ICONS = {
  sound: { on: <SoundOnIcon />, off: <SoundOffIcon /> },
  music: { on: <MusicOnIcon />, off: <MusicOffIcon /> },
}

interface ChannelButtonProps {
  channel: Channel
  className: string
  /** Shown beside the icon. */
  children?: string
}

/** Switches all sound, or only the music, on and off. */
export function ChannelButton({ channel, className, children }: ChannelButtonProps) {
  const [off, toggle] = useChannel(channel)
  const [silent] = useChannel('sound')
  // There is no music to switch while everything is off
  const disabled = channel === 'music' && silent
  return (
    <button
      onClick={toggle}
      disabled={disabled}
      aria-label={`Turn ${channel} ${off ? 'on' : 'off'}`}
      className={`${className} ${disabled ? 'opacity-55' : ''}`}
    >
      {off ? ICONS[channel].off : ICONS[channel].on}
      {children}
    </button>
  )
}
