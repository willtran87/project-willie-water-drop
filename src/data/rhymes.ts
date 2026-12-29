/** Four signs along the road, read one after another, and each of them on one or two lines. */
export type Rhyme = readonly [string, string, string, string]

// In the manner of the shaving cream signs that American drivers read out loud from the 1920s to the 1960s. Each one says
// the same as a fact in trivia.ts, whose number is above it, so check there before changing one.
export const RHYMES: Record<number, readonly Rhyme[]> = {
  1: [
    // 21-1
    ['Drip\nby drip', 'by drip\nby drip', '3,000\ngallons', 'give you\nthe slip'],
    // 15-3
    ['Want it\ncold?', "Don't run\nthe spout", 'Chill\na pitcher', 'Pour\nit out'],
  ],
  2: [
    // 23-2
    ['Water waits', 'up in\nthe tower', 'till gravity', 'runs\nyour shower'],
    // 44-3
    ['Before\nyou dig', 'that\ngarden plot', 'call 811', "They'll mark\nthe spot"],
  ],
  3: [
    // 33-2
    ['Leaves in\nthe street', 'wash down\nthe drain', 'and out to\nthe creek', 'with\nevery rain'],
    // 31-1
    ['Brush\nyour teeth', 'but shut\nthe tap', 'The water\nyou save', 'could fill\nyour lap'],
  ],
  4: [
    // 42-2
    ['Wipes say\nflush', 'The pipes\nsay no', 'The trash\nis where', 'they ought\nto go'],
    // 44-1
    ['Bacon\ndone?', 'Fetch\na can', 'Save\nthe sewer', 'from\nthe pan'],
  ],
  5: [
    // 43-2
    ['Snow\npiled high?', 'Grab\na spade', 'Dig out\nthe hydrant', 'for the\nfire brigade'],
  ],
}

/** Which of its rhymes a level has. They take turns. */
export const rhymeOf = ({ day, levelInDay }: { day: number; levelInDay: number }) => (levelInDay - 1) % RHYMES[day].length

export const signName = (day: number, rhyme: number, sign: number) => `rhyme-${day}-${rhyme}-${sign}`
