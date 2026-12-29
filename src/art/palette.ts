import { ramp, rgb, type Ramp, type RGB } from './raster'

// Each day is painted with a handful of aged watercolours, shared by everything
// in the landscape. Only Willie, the obstacles and the city's vehicles have
// colours of their own, so they are what the eye follows.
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
    sky: ramp('#7fb8c0', '#c0dac9', '#f8e8c2'),
    sun: { x: 236, y: 108, r: 27, color: rgb('#fff3cc') },
    stars: false,
    cloud: ramp('#dccfb4', '#fffaec'),
    far: rgb('#a8c7b2'),
    hills: rgb('#7dab92'),
    town: rgb('#4e8772'),
    houses: ramp('#ab7463', '#f0dfbc'),
    windows: rgb('#5a7f72'),
    foliage: ramp('#2d6552', '#4d8f60', '#a0bd63'),
    trunk: rgb('#5e4a3b'),
    tower: ramp('#7f9b98', '#bdd0c2', '#f6f0dc'),
    road: rgb('#9d9c87'),
    lawn: ramp('#6b9a5b', '#a8bf6b'),
    path: ramp('#c4a67c', '#efdab1'),
    verge: ramp('#3a6a4d', '#5f9059'),
    ambient: 0xffffff,
  },
  // Midday
  2: {
    sky: ramp('#4d9fb8', '#98cbc9', '#f1f0d0'),
    sun: { x: 500, y: 78, r: 25, color: rgb('#fffbe2') },
    stars: false,
    cloud: ramp('#cfdcd4', '#fffef6'),
    far: rgb('#9bc3b6'),
    hills: rgb('#62a08f'),
    town: rgb('#397b6e'),
    houses: ramp('#7f9488', '#e9e1c4'),
    windows: rgb('#3f7a74'),
    foliage: ramp('#215d4c', '#3e8a59', '#8ab856'),
    trunk: rgb('#54463a'),
    tower: ramp('#7596a2', '#b9d1cf', '#f7f3e2'),
    road: rgb('#909b8c'),
    lawn: ramp('#579251', '#97bb5e'),
    path: ramp('#bca982', '#eddfba'),
    verge: ramp('#2b6148', '#4c8a54'),
    ambient: 0xffffff,
  },
  // Late afternoon
  3: {
    sky: ramp('#8cb5a8', '#ecd293', '#fde4a6'),
    sun: { x: 540, y: 118, r: 31, color: rgb('#fff2c4') },
    stars: false,
    cloud: ramp('#e6c88c', '#fff3d2'),
    far: rgb('#cfbb83'),
    hills: rgb('#a5a065'),
    town: rgb('#74784b'),
    houses: ramp('#a86a4b', '#eed8a3'),
    windows: rgb('#7a6a45'),
    foliage: ramp('#4d582b', '#838136', '#cfae4c'),
    trunk: rgb('#5f4630'),
    tower: ramp('#9c8c6a', '#d8c594', '#fcecc2'),
    road: rgb('#a99b73'),
    lawn: ramp('#8f9046', '#c8b661'),
    path: ramp('#c49f66', '#f1d8a2'),
    verge: ramp('#586034', '#81833f'),
    ambient: 0xfff1d6,
  },
  // Sunset
  4: {
    sky: ramp('#5c5086', '#c8707d', '#fdc188'),
    sun: { x: 410, y: 166, r: 38, color: rgb('#ffe6ae') },
    stars: false,
    cloud: ramp('#d28a86', '#fdd2a8'),
    far: rgb('#ca8685'),
    hills: rgb('#94617d'),
    town: rgb('#624570'),
    houses: ramp('#81577a', '#c78c8d'),
    windows: rgb('#ffda8e'),
    foliage: ramp('#3f2f59', '#5e436d', '#a96b80'),
    trunk: rgb('#3c2c4c'),
    tower: ramp('#825c7c', '#c68e8d', '#facca2'),
    road: rgb('#886478'),
    lawn: ramp('#73587a', '#ae7d81'),
    path: ramp('#b27c72', '#ebba96'),
    verge: ramp('#443259', '#66496c'),
    ambient: 0xffe0cf,
  },
  // Dusk
  5: {
    sky: ramp('#1b2745', '#42527a', '#b0929a'),
    sun: { x: 250, y: 96, r: 21, color: rgb('#fbf0d2') },
    stars: true,
    cloud: ramp('#525c84', '#7f84a6'),
    far: rgb('#6e7197'),
    hills: rgb('#46517c'),
    town: rgb('#2d3a62'),
    houses: ramp('#4c4a70', '#666c94'),
    windows: rgb('#f8cf83'),
    foliage: ramp('#1d2a4b', '#2f4166', '#54698c'),
    trunk: rgb('#1f2743'),
    tower: ramp('#4a5880', '#7d8aac', '#c9cbd8'),
    road: rgb('#47537a'),
    lawn: ramp('#33506c', '#517088'),
    path: ramp('#5f688c', '#8b92b0'),
    verge: ramp('#212f55', '#2f4169'),
    ambient: 0xc3c8e4,
  },
}
