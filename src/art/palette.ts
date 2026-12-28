import { ramp, rgb, type Ramp, type RGB } from './raster'

// Each day is printed like an old public works poster: a handful of muted inks
// shared by everything in the landscape. Only Willie, the obstacles and the
// city's vehicles have colours of their own, so they are what the eye follows.
export interface DayInks {
  /** From the top of the sky down to the horizon. */
  sky: Ramp
  sun: { x: number; y: number; r: number; color: RGB }
  stars: boolean
  /** Underside, then top. */
  cloud: Ramp
  /** Distant bluffs, nearer hills, then the trees at the edge of town. */
  far: RGB
  hills: RGB
  town: RGB
  houses: Ramp
  windows: RGB
  /** Shade, body and sunlit side of trees. */
  foliage: Ramp
  trunk: RGB
  tower: Ramp
  road: RGB
  lawn: Ramp
  path: Ramp
  verge: Ramp
  /** Multiplied into vehicles and street furniture. */
  ambient: number
}

export const DAY_INKS: Record<number, DayInks> = {
  // Clear morning
  1: {
    sky: ramp('#8cc1d6', '#bfdfe5', '#f3eedd'),
    sun: { x: 236, y: 108, r: 27, color: rgb('#fffaea') },
    stars: false,
    cloud: ramp('#dbe9ea', '#fdfcf6'),
    far: rgb('#b3d1d0'),
    hills: rgb('#8bbab3'),
    town: rgb('#5f998e'),
    houses: ramp('#86b1a6', '#cfe0d6'),
    windows: rgb('#5f998e'),
    foliage: ramp('#3d7c6b', '#55977d', '#83b891'),
    trunk: rgb('#5b6a5e'),
    tower: ramp('#86adb8', '#b9d4d8', '#eaf3f1'),
    road: rgb('#8fa9a2'),
    lawn: ramp('#6da57f', '#94c193'),
    path: ramp('#cfc6b1', '#e8e1cf'),
    verge: ramp('#3f7a67', '#56937a'),
    ambient: 0xffffff,
  },
  // Midday
  2: {
    sky: ramp('#4d9cc8', '#92c7de', '#dfefeb'),
    sun: { x: 500, y: 78, r: 25, color: rgb('#fffef4') },
    stars: false,
    cloud: ramp('#d6e8ef', '#ffffff'),
    far: rgb('#a1cbd2'),
    hills: rgb('#6eadb0'),
    town: rgb('#41888a'),
    houses: ramp('#6fa9a9', '#c4dedb'),
    windows: rgb('#41888a'),
    foliage: ramp('#2f7467', '#48936f', '#7cb97c'),
    trunk: rgb('#4c6358'),
    tower: ramp('#82adc2', '#bedae2', '#f3f9f8'),
    road: rgb('#83a5a6'),
    lawn: ramp('#5fa071', '#8dc282'),
    path: ramp('#cdc8b8', '#ebe7da'),
    verge: ramp('#2f7360', '#478c70'),
    ambient: 0xffffff,
  },
  // Late afternoon
  3: {
    sky: ramp('#7eafb5', '#cccfab', '#f8e2ac'),
    sun: { x: 540, y: 118, r: 31, color: rgb('#fff6d6') },
    stars: false,
    cloud: ramp('#ecdcb2', '#fff8e3'),
    far: rgb('#d4c997'),
    hills: rgb('#adb082'),
    town: rgb('#7c8c65'),
    houses: ramp('#a2a878', '#e8dcae'),
    windows: rgb('#7c8c65'),
    foliage: ramp('#58693f', '#7d8b4d', '#b4b066'),
    trunk: rgb('#6a5c40'),
    tower: ramp('#a6a187', '#d7cea9', '#faeecb'),
    road: rgb('#a9a57f'),
    lawn: ramp('#929a55', '#bfbd74'),
    path: ramp('#d3bf93', '#eedfbb'),
    verge: ramp('#5e6e43', '#7a8850'),
    ambient: 0xfff1d6,
  },
  // Sunset
  4: {
    sky: ramp('#5d5f95', '#c77f91', '#f9c497'),
    sun: { x: 410, y: 166, r: 38, color: rgb('#ffeac0') },
    stars: false,
    cloud: ramp('#d99b9f', '#fbd6b9'),
    far: rgb('#cb9097'),
    hills: rgb('#966c8c'),
    town: rgb('#69527c'),
    houses: ramp('#8a6788', '#b98a98'),
    windows: rgb('#ffdc9c'),
    foliage: ramp('#4a3e64', '#634f77', '#976f8d'),
    trunk: rgb('#4a3e64'),
    tower: ramp('#896a8d', '#c2959d', '#f5ccb1'),
    road: rgb('#8b6f88'),
    lawn: ramp('#786684', '#a4838f'),
    path: ramp('#c1958d', '#e4bda6'),
    verge: ramp('#4a3e64', '#624f76'),
    ambient: 0xffe0cf,
  },
  // Dusk
  5: {
    sky: ramp('#1e2b4f', '#45547f', '#a78fa6'),
    sun: { x: 250, y: 96, r: 21, color: rgb('#f7f1df') },
    stars: true,
    cloud: ramp('#56608b', '#757da4'),
    far: rgb('#6c729b'),
    hills: rgb('#475381'),
    town: rgb('#303e69'),
    houses: ramp('#3f4d79', '#58658f'),
    windows: rgb('#f3cf8e'),
    foliage: ramp('#212e52', '#30426a', '#4f6790'),
    trunk: rgb('#212e52'),
    tower: ramp('#4b5a84', '#7a8ab0', '#bfc8dc'),
    road: rgb('#47547c'),
    lawn: ramp('#345070', '#4d6c8a'),
    path: ramp('#626d92', '#838eb0'),
    verge: ramp('#22315a', '#2f416b'),
    ambient: 0xc3c8e4,
  },
}
