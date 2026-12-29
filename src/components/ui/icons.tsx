import type { ReactNode } from 'react'

const icon = (paths: ReactNode) => function Icon() {
  return (
    <svg viewBox="0 0 24 24" width="1.5rem" height="1.5rem" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths}
    </svg>
  )
}

const speaker = <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />

const note = <><circle cx="7.2" cy="17" r="2.3" fill="currentColor" /><circle cx="16.2" cy="15" r="2.3" fill="currentColor" /></>

export const PauseIcon = icon(<path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth="4" />)
export const BackIcon = icon(<path d="M14.5 5.5L8 12l6.5 6.5" strokeWidth="3.2" />)
export const SoundOnIcon = icon(<>{speaker}<path d="M15.8 9a4.2 4.2 0 0 1 0 6M18.5 6.3a8 8 0 0 1 0 11.4" /></>)
export const SoundOffIcon = icon(<>{speaker}<path d="M16 9.5l5 5M21 9.5l-5 5" /></>)
export const MusicOnIcon = icon(<>{note}<path d="M9.5 17V6l9-2v11" /></>)
export const MusicOffIcon = icon(<>{note}<path d="M9.5 17V6l9-2v11M4 4l16.5 16.5" /></>)
export const TimerOnIcon = icon(<><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V9.8M9.8 3.5h4.4" /></>)
export const TimerOffIcon = icon(<><circle cx="12" cy="13.5" r="7" /><path d="M9.8 3.5h4.4M4 4l16.5 16.5" /></>)
export const FullScreenIcon = icon(<path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />)
export const CheckIcon = icon(<path d="M5 12.5l4.8 4.8L19 7.5" strokeWidth="4.5" />)
export const LockIcon = icon(<><rect x="6" y="11" width="12" height="8.5" rx="1.5" fill="currentColor" /><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></>)
