/**
 * The stops on the town map. The code calls each of them a day, because there is one for every day of Drinking Water
 * Week, but players only ever see their names.
 */
export interface DayInfo {
  title: string
  flavor: string
  /** What is new about playing here, shown during the first level. The first stop explains how to jump. */
  tip?: string
}

export const DAYS = [1, 2, 3, 4, 5]

export const DAY_INFO: Record<number, DayInfo> = {
  1: {
    title: 'Drip Training',
    flavor: "Welcome to Drinking Water Week. Willie is a tiny water drop learning the ropes around Bloomington's pipes, hydrants, and meters.",
  },
  2: {
    title: 'Double Splash',
    flavor: 'Willie has been training at the water treatment plant. He can now jump twice before landing, and the questions get trickier.',
    tip: 'Jump again in mid-air to go higher',
  },
  3: {
    title: 'Current Affairs',
    flavor: 'The current is picking up. Willie sets off faster along the creek, and there is more in his way.',
    tip: 'Obstacles come thicker here, so find the rhythm',
  },
  4: {
    title: 'Meter Madness',
    flavor: 'The water meters have gone haywire. They come at Willie in pairs, some high and some low, so he has to find the gap.',
    tip: 'Aim for the gap between the meters',
  },
  5: {
    title: 'Jet-Willie',
    flavor: 'Willie straps into the water jet truck for the finale. Each jump moves it to the other lane.',
    tip: 'Jump to switch lanes. Only your own lane can hurt you.',
  },
}
