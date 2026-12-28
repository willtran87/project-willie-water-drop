/** What sets each day's part of town apart. The game and the menus both build their scenery from this. */
export interface Place {
  /** Two kinds for the lawn, then the kind that lines the far side of the road. */
  trees: readonly [lawn: TreeKind, lawn: TreeKind, far: TreeKind]
  buildings: 'houses' | 'barns' | 'flats'
  /** How far the bluffs and hills rise, from 0 to 1. */
  relief: number
  /** Nine Mile Creek runs between the town and the road. */
  river?: boolean
  /** Whether the landmark stands beyond the rooftops instead of in front of them. */
  distantLandmark?: boolean
}

export type TreeKind = 'oak' | 'maple' | 'pine' | 'birch' | 'willow' | 'poplar'

export const PLACES: Record<number, Place> = {
  // The park, with its bandshell ready for Water Week
  1: { trees: ['maple', 'oak', 'pine'], buildings: 'houses', relief: 0.75 },
  // The water treatment plant
  2: { trees: ['birch', 'pine', 'birch'], buildings: 'flats', relief: 0.45 },
  // The creek and its stone bridge
  3: { trees: ['willow', 'oak', 'maple'], buildings: 'barns', relief: 1, river: true },
  // Downtown at sunset
  4: { trees: ['poplar', 'maple', 'poplar'], buildings: 'flats', relief: 0.3, distantLandmark: true },
  // The public works garage, where the jet truck lives
  5: { trees: ['oak', 'pine', 'pine'], buildings: 'houses', relief: 0.65 },
}
