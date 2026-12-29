// The words and the timing of the opening. A beat is 0.625 seconds and a bar is 2.5, so that every cut lands on the music.

export const BEAT = 0.625

/** When each part starts, in seconds. */
export const CUES = {
  /** A single drip in the dark. */
  drip: 1.25,
  town: 3.75,
  /** Down through the street, to the water main. */
  descent: 9.4,
  main: 12.5,
  wheel: 16.25,
  gate: 18.75,
  /** The first valve shuts. */
  slam: 20.625,
  map: 21.25,
  /** The rest of them, from the far end of town to the near one. */
  slams: [22.5, 23.75, 25, 25.625, 26.25],
  lightsOut: 27.5,
  /** Street lamps going out, one by one. */
  lamps: [28.125, 28.75, 29.375, 30],
  moonWakes: 31.25,
  lastDrop: 32.5,
  falls: 36.25,
  /** It lands, and it is Willie. */
  willie: 37.5,
  /** Eyes in the dark. */
  eyes: 42.5,
  storm: 45,
  stomps: [47.5, 48.125, 48.75, 49.375],
  resolve: 50,
  looksUp: 51.875,
  run: 57.5,
  /** The first four valves, each of which opens the next part of town. */
  valves: [62.5, 65, 67.5, 70],
  truck: 72.5,
  crash: 75,
  leap: 77.5,
  dive: 80.625,
  /** The last valve opens. */
  flood: 82.5,
  dark: 83.75,
  lastDrip: 84.375,
  title: 85,
  /** Water rises over the title, and drains from the menu. */
  end: 88.9,
} as const

/** When the storm lights everything up. */
export const LIGHTNING = [CUES.storm, 48.75, 55, CUES.run, 60]

export interface Caption {
  from: number
  to: number
  text: string
}

// Like the cards between the scenes of a silent film
export const CAPTIONS: Caption[] = [
  { from: 1.55, to: 3.4, text: 'Listen.' },
  { from: 4.7, to: 7.1, text: 'All night long, while the town sleeps,' },
  { from: 7.4, to: 9.7, text: 'the water runs.' },
  { from: 12.9, to: 15.9, text: 'Under every street, to every tap.' },
  { from: 16.5, to: 18.5, text: 'Until tonight.' },
  { from: 22.6, to: 26.2, text: 'One by one, the valves slammed shut.' },
  { from: 28.4, to: 31.1, text: 'The town ran dry.' },
  { from: 33.2, to: 36, text: 'All but one drop.' },
  { from: 39.6, to: 42.2, text: 'One small drop,' },
  { from: 45.7, to: 48.6, text: 'and a whole town in his way.' },
  { from: 52.3, to: 56.6, text: 'But water always finds a way.' },
  { from: 78.6, to: 82, text: 'It only takes one drop.' },
]

export const captionAt = (t: number) => CAPTIONS.find(({ from, to }) => t >= from && t < to)
