export interface DayInfo {
  title: string
  flavor: string
  /** What is new about playing this day, shown during its first level. The first day explains how to jump. */
  tip?: string
}

export const DAYS = [1, 2, 3, 4, 5]

export const DAY_INFO: Record<number, DayInfo> = {
  1: {
    title: 'Drip Training',
    flavor: "Welcome to Water Week. Willie is a tiny water drop learning the ropes around Bloomington's pipes, hydrants, and meters.",
  },
  2: {
    title: 'Double Splash',
    flavor: 'Willie has been training at the water treatment plant. He can now jump twice before landing, and the trivia gets trickier.',
    tip: 'Jump again in mid-air to go higher',
  },
  3: {
    title: 'Current Affairs',
    flavor: 'The current is picking up. Same double-jump moves, but the obstacle rhythm gets denser as the water flows faster.',
    tip: 'Obstacles come thicker today, so find the rhythm',
  },
  4: {
    title: 'Meter Madness',
    flavor: 'The water meters have gone haywire. They appear in coordinated pairs at different heights, so Willie has to thread the gap.',
    tip: 'Aim for the gap between the meters',
  },
  5: {
    title: 'Jet-Willie',
    flavor: 'Willie straps into the water jet truck for the finale. Each jump switches between foreground and background lanes.',
    tip: 'Jump to switch lanes. Only your own lane can hurt you.',
  },
}
