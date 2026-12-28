export interface DayInfo {
  title: string
  flavor: string
  mechanics: string[]
  tip: string
}

export const DAYS = [1, 2, 3, 4, 5]

export const DAY_INFO: Record<number, DayInfo> = {
  1: {
    title: 'Drip Training',
    flavor: "Welcome to Water Week. Willie is a tiny water drop learning the ropes around Bloomington's pipes, hydrants, and meters.",
    mechanics: [
      'Single jump only',
      'Hydrants and water meters as obstacles',
      'Reach the score target, then answer trivia to advance',
    ],
    tip: 'Time your jumps carefully. You only get one.',
  },
  2: {
    title: 'Double Splash',
    flavor: 'Willie has been training at the water treatment plant. He can now jump twice before landing, and the trivia gets trickier.',
    mechanics: [
      'Double jump unlocked',
      'Jump again mid-air for extra height',
      'Four trivia answers',
    ],
    tip: 'Save your double jump for high water meters.',
  },
  3: {
    title: 'Current Affairs',
    flavor: 'The current is picking up. Same double-jump moves, but the obstacle rhythm gets denser as the water flows faster.',
    mechanics: [
      'Double jump continues',
      'Tighter obstacle spacing',
      'Faster pace as your score climbs',
    ],
    tip: 'Rhythm beats reaction when obstacles stack up.',
  },
  4: {
    title: 'Meter Madness',
    flavor: 'The water meters have gone haywire. They appear in coordinated pairs at different heights, so Willie has to thread the gap.',
    mechanics: [
      'Paired water meters at coordinated heights',
      'Double jump required for tight gaps',
      'Slower speed ramp with more precision',
    ],
    tip: 'Watch the gap between the pair.',
  },
  5: {
    title: 'Jet-Willie',
    flavor: 'Willie straps into the water jet truck for the finale. Each jump switches between foreground and background lanes.',
    mechanics: [
      'Willie drives the jet truck',
      'Jumping switches lanes',
      'Obstacles appear in either lane',
      'Only your current lane can hurt you',
    ],
    tip: 'Jump to switch lanes, not to clear height.',
  },
}
