import { circle, clamp, custom, drop, ellipse, intersect, length, line, polygon, polyline, rect, union, type Point, type Shape } from './shapes'
import { cylinder, flat, mix, paintSprite, rgb, vertical, type Painter, type Ramp, type Raster, type RGB } from './raster'
import { coarsely, createRandom, noise } from './noise'
import { smooth } from './landmarks'
import { DAY_INKS, type DayInks } from './palette'
import { curl } from './scenery'

// Two kinds of map, painted on paper: one of the town, with a district for every day, and one of each district.
// The pipe, the valves and everything that moves are laid on top by the page.

/** Maps are drawn twice, so that they fill a screen of either shape. */
export type MapShape = 'wide' | 'tall'
export const MAP_SIZE: Record<MapShape, readonly [width: number, height: number]> = { wide: [1000, 600], tall: [600, 1000] }

interface Plan {
  /** The way through the map. Each leg starts at a stop, and bends on its way to the next. The first comes in from the edge, and the last goes off it if there is another stop's map to go to. */
  legs: readonly (readonly Point[])[]
  /** Where the landmark stands, by the middle of its foot, and how large it is. */
  landmark: readonly [x: number, y: number, scale: number]
  /** Where a water tower stands. */
  tower?: readonly [x: number, y: number, scale: number]
  /** Where the sun looks down from. */
  sun: Point
  creek?: readonly Point[]
  /** Runs into the creek, by way of the landmark's bridge. */
  brook?: readonly Point[]
  roads?: readonly (readonly Point[])[]
  hills?: readonly (readonly [x: number, y: number, width: number, height: number])[]
  /** Where the ducks swim. */
  ducks?: Point
  ponds?: readonly (readonly [x: number, y: number, rx: number, ry: number])[]
  /** Ploughed fields, as the corner and size of each. */
  fields?: readonly (readonly [x: number, y: number, width: number, height: number])[]
  buildings?: readonly (readonly [kind: Building, x: number, y: number, scale?: number])[]
  trees: number
}

type Building = 'house' | 'barn' | 'flats' | 'tank' | 'lamp' | 'tent' | 'mill'

/** The town, and then each day's part of it. */
export const MAPS: Record<number, Record<MapShape, Plan>> = {
  0: {
    wide: {
      legs: [[[-20, 520], [70, 500]], [[175, 455], [255, 440], [262, 350]], [[362, 300], [450, 300], [430, 420]], [[520, 480], [640, 520], [610, 370]], [[690, 285], [790, 270], [760, 400]], [[850, 465]]],
      landmark: [0, 0, 0], sun: [905, 118],
      creek: [[480, -10], [505, 90], [455, 190], [520, 330], [480, 420], [565, 520], [560, 620]],
      hills: [[90, 230, 150, 66], [210, 190, 120, 52], [600, 130, 130, 50], [935, 300, 130, 60]],
      trees: 95,
    },
    tall: {
      legs: [[[80, 1020], [60, 940]], [[170, 860], [330, 890], [320, 760]], [[430, 705], [540, 640], [300, 620]], [[165, 535], [80, 440], [300, 460]], [[430, 375], [540, 290], [320, 290]], [[175, 215]]],
      landmark: [0, 0, 0], sun: [500, 130],
      creek: [[610, 540], [500, 520], [390, 580], [250, 540], [120, 600], [-10, 580]],
      hills: [[480, 900, 150, 66], [530, 830, 110, 46], [90, 710, 120, 50], [60, 340, 110, 50]],
      trees: 85,
    },
  },
  // The park, with its pond and its bandshell
  1: {
    wide: {
      legs: [[[-20, 330], [50, 390]], [[130, 420], [230, 450], [215, 300]], [[305, 262], [400, 250], [350, 420]], [[450, 448], [560, 470], [500, 330]], [[590, 292], [690, 280], [640, 420]], [[742, 450], [860, 460], [760, 300]], [[872, 268], [945, 246], [1020, 254]]],
      landmark: [440, 196, 0.62], tower: [672, 214, 0.36], sun: [910, 98], ducks: [250, 520],
      ponds: [[252, 512, 74, 26], [598, 520, 56, 18]],
      hills: [[90, 226, 130, 60], [190, 196, 100, 46]],
      buildings: [['house', 910, 470, 1.2], ['house', 868, 520, 1], ['house', 60, 510, 1.1], ['tent', 130, 296, 1], ['tent', 560, 395, 0.9]],
      trees: 80,
    },
    tall: {
      legs: [[[-20, 960], [60, 930]], [[160, 848], [270, 875], [300, 760]], [[430, 735], [520, 640], [300, 660]], [[165, 590], [60, 480], [280, 500]], [[430, 452], [530, 350], [300, 380]], [[165, 315], [60, 210], [290, 230]], [[395, 178], [490, 190], [620, 180]]],
      landmark: [185, 178, 0.56], tower: [64, 440, 0.36], sun: [512, 90],
      ponds: [[440, 890, 92, 30]], ducks: [440, 898],
      hills: [[536, 596, 84, 42], [330, 965, 110, 40]],
      buildings: [['house', 60, 730, 1.1], ['house', 545, 780, 1], ['tent', 290, 590, 1], ['house', 330, 330, 1]],
      trees: 70,
    },
  },
  // The treatment plant, among its tanks
  2: {
    wide: {
      legs: [[[110, 620], [90, 560]], [[128, 300], [160, 210], [280, 230]], [[300, 330], [310, 440], [390, 480]], [[470, 440], [560, 400], [470, 290]], [[585, 262], [700, 240], [680, 360]], [[720, 440], [760, 520], [880, 470]], [[880, 290], [945, 246], [1020, 254]]],
      landmark: [412, 200, 0.66], tower: [765, 246, 0.36], sun: [905, 98],
      hills: [[70, 196, 100, 42]],
      roads: [[[-10, 420], [120, 440], [240, 400], [400, 380], [560, 460], [640, 540], [660, 620]]],
      buildings: [['tank', 208, 480, 1.2], ['tank', 600, 385, 1], ['tank', 380, 330, 0.9], ['house', 60, 500, 1], ['tank', 800, 385, 1.1], ['flats', 935, 500, 0.9], ['house', 540, 545, 1]],
      trees: 80,
    },
    tall: {
      legs: [[[300, 1020], [310, 960]], [[430, 880], [540, 800], [330, 830]], [[165, 770], [50, 690], [240, 640]], [[425, 615], [540, 540], [330, 520]], [[165, 480], [60, 390], [260, 360]], [[430, 340], [540, 260], [330, 240]], [[165, 200], [80, 188], [-20, 200]]],
      landmark: [385, 180, 0.58], tower: [62, 334, 0.36], sun: [512, 90],
      hills: [[70, 640, 90, 40]],
      roads: [[[-10, 900], [120, 930], [220, 880], [300, 740], [310, 560], [300, 420], [300, 300], [260, 100], [240, -10]]],
      buildings: [['tank', 540, 745, 1.1], ['tank', 60, 590, 1], ['tank', 300, 460, 0.9], ['house', 90, 880, 1], ['flats', 545, 960, 0.9], ['tank', 325, 285, 0.9]],
      trees: 65,
    },
  },
  // Farms along the creek
  3: {
    wide: {
      legs: [[[-20, 250], [40, 300]], [[118, 330], [190, 380], [170, 470]], [[290, 468], [400, 470], [330, 300]], [[430, 262], [540, 230], [500, 400]], [[590, 448], [700, 500], [640, 330]], [[735, 280], [850, 250], [790, 420]], [[885, 445], [950, 432], [1020, 440]]],
      landmark: [580, 196, 0.72], tower: [768, 212, 0.36], sun: [905, 98],
      creek: [[-10, 420], [110, 440], [225, 380], [330, 400], [420, 360], [520, 330], [600, 350], [700, 390], [780, 350], [900, 340], [1010, 370]], ducks: [905, 350],
      brook: [[575, -10], [540, 60], [562, 130], [552, 200], [588, 262], [600, 350]],
      hills: [[120, 236, 130, 54], [230, 210, 100, 40]],
      fields: [[60, 490, 110, 62], [400, 500, 104, 56], [690, 505, 110, 50]],
      buildings: [['barn', 210, 548, 1.2], ['barn', 660, 555, 1], ['mill', 462, 430, 1.1], ['barn', 935, 290, 0.9]],
      trees: 80,
    },
    tall: {
      legs: [[[-20, 900], [60, 900]], [[165, 856], [300, 875], [300, 770]], [[430, 725], [540, 640], [330, 650]], [[165, 595], [50, 500], [280, 510]], [[430, 455], [530, 370], [330, 380]], [[165, 325], [60, 230], [290, 250]], [[405, 195], [490, 202], [620, 192]]],
      landmark: [195, 180, 0.6], tower: [62, 742, 0.36], sun: [512, 90],
      creek: [[330, 1010], [370, 900], [270, 800], [330, 690], [270, 600], [330, 520], [270, 430], [330, 340], [290, 270], [320, 170], [380, 90], [370, -10]], ducks: [374, 100],
      brook: [[-10, 70], [90, 84], [152, 130], [172, 186], [236, 208], [318, 176]],
      fields: [[470, 850, 90, 70], [40, 430, 90, 60], [490, 560, 80, 60]],
      buildings: [['barn', 60, 965, 1.1], ['barn', 535, 800, 1], ['mill', 395, 580, 1.1], ['barn', 540, 500, 0.9]],
      trees: 65,
    },
  },
  // Downtown, with its blocks and boulevards
  4: {
    wide: {
      legs: [[[-20, 470], [60, 470]], [[130, 455], [230, 450], [230, 300]], [[300, 278], [390, 270], [370, 450]], [[460, 460], [570, 470], [530, 300]], [[600, 272], [700, 270], [680, 460]], [[755, 455], [870, 440], [820, 300]], [[888, 262], [950, 240], [1020, 248]]],
      landmark: [470, 214, 0.78], tower: [745, 232, 0.36], sun: [905, 98],
      roads: [[[-10, 368], [1010, 368]], [[-10, 545], [1010, 545]], [[378, -10], [378, 610]], [[678, -10], [678, 610]], [[215, -10], [215, 610]], [[528, 368], [528, 610]], [[840, -10], [840, 610]]],
      buildings: [['flats', 70, 340, 1.2], ['flats', 130, 330, 1.6], ['flats', 300, 524, 1.2], ['flats', 440, 350, 1.3], ['flats', 484, 352, 1], ['flats', 602, 525, 1.4], ['flats', 640, 526, 1], ['flats', 760, 352, 1.5], ['flats', 925, 350, 1.2], ['flats', 915, 526, 1.5], ['lamp', 195, 362, 1], ['lamp', 398, 362, 1], ['lamp', 658, 362, 1], ['lamp', 862, 540, 1]],
      trees: 26,
    },
    tall: {
      legs: [[[-20, 930], [70, 930]], [[165, 850], [290, 856], [300, 750]], [[430, 725], [530, 630], [300, 650]], [[165, 590], [60, 480], [290, 500]], [[430, 455], [530, 360], [310, 380]], [[165, 320], [60, 220], [280, 240]], [[395, 185], [490, 196], [620, 186]]],
      landmark: [185, 186, 0.62], tower: [62, 780, 0.36], sun: [512, 90],
      roads: [[[298, -10], [298, 1010]], [[-10, 665], [610, 665]], [[-10, 395], [610, 395]], [[-10, 805], [610, 805]], [[-10, 530], [610, 530]]],
      buildings: [['flats', 420, 940, 1.5], ['flats', 470, 942, 1.1], ['flats', 235, 796, 1.3], ['flats', 545, 794, 1.2], ['flats', 510, 796, 0.9], ['flats', 545, 520, 1.3], ['flats', 508, 522, 0.9], ['flats', 70, 384, 1.2], ['flats', 372, 338, 1.1], ['flats', 420, 338, 0.9], ['lamp', 324, 798, 1], ['lamp', 272, 384, 1]],
      trees: 24,
    },
  },
  // The public works garage, at night
  5: {
    wide: {
      legs: [[[-20, 280], [50, 270]], [[130, 290], [240, 290], [180, 450]], [[295, 460], [410, 460], [350, 300]], [[455, 285], [570, 270], [500, 440]], [[610, 460], [720, 470], [650, 310]], [[755, 290], [860, 290], [790, 440]], [[885, 455]]],
      landmark: [560, 204, 0.74], tower: [768, 218, 0.36], sun: [905, 98],
      roads: [[[-10, 380], [200, 372], [420, 380], [620, 374], [840, 380], [1010, 372]], [[555, 180], [550, 380]]],
      hills: [[90, 200, 120, 50]],
      buildings: [['house', 90, 520, 1.1], ['house', 180, 548, 1], ['house', 450, 540, 1.1], ['house', 750, 540, 1], ['lamp', 250, 366, 1.3], ['lamp', 410, 372, 1.3], ['lamp', 690, 368, 1.3], ['lamp', 850, 374, 1.3], ['flats', 945, 350, 0.9]],
      trees: 80,
    },
    tall: {
      legs: [[[620, 950], [540, 930]], [[430, 880], [310, 890], [300, 780]], [[165, 740], [60, 650], [290, 660]], [[430, 610], [530, 510], [310, 520]], [[165, 465], [60, 370], [290, 390]], [[430, 340], [530, 240], [310, 250]], [[165, 195]]],
      landmark: [385, 186, 0.56], tower: [60, 616, 0.36], sun: [512, 90],
      roads: [[[-10, 830], [200, 820], [400, 800], [610, 806]], [[300, 820], [306, 560], [296, 300], [300, 200], [385, 190]]],
      hills: [[540, 740, 90, 40]],
      buildings: [['house', 80, 900, 1.1], ['house', 200, 945, 1], ['house', 540, 690, 1], ['lamp', 330, 790, 1.3], ['lamp', 280, 606, 1.3], ['lamp', 325, 330, 1.3], ['house', 70, 300, 1]],
      trees: 60,
    },
  },
}

/** Where each stop on a map is. */
export const mapStops = (map: number, shape: MapShape): Point[] => MAPS[map][shape].legs.slice(1).map(([stop]) => stop)

/** The way to each stop from the one before, and then off the map if it goes on, as points close enough together to look like a curve. */
export function mapRoute(map: number, shape: MapShape): Point[][] {
  const { legs } = MAPS[map][shape]
  const all = smooth(legs.flat(), 10)
  let start = 0
  // A last stop with nowhere to go is only a point
  return legs.filter(leg => leg.length > 1).map(leg => {
    const end = start + leg.length * 10
    const way = all.slice(start, end + 1)
    start = end
    return way
  })
}

// How wide the paper is around what is drawn on it
const MARGIN = 20
const PAPER = [rgb('#c99f63'), rgb('#ecd5a0'), rgb('#f8e9c4')]
const PEN = rgb('#4a3428')

const pen = (color: RGB) => mix(color, [34, 24, 34], 0.55)

/** What a map is made of. Every part goes to a place on the map, by the middle of its foot. */
class Cartographer {
  constructor(private readonly p: Painter, private readonly land: Shape, readonly inks: DayInks) {}

  private line(color: RGB, weight = 0.9) { return { color: pen(color), weight } }
  private at(x: number, y: number, scale: number) { return this.p.at(x, y, scale, this.land) }

  hill(x: number, y: number, width: number, height: number) {
    const { hills, lawn, foliage } = this.inks
    const p = this.at(x, y, 1)
    const colors: Ramp = [mix(hills, foliage[0], 0.25), mix(hills, lawn[1], 0.45), mix(lawn[1], [255, 250, 220], 0.12)]
    // A lower hill behind, and a taller one in front of it
    for (const [cx, w, h] of [[width * 0.2, width * 0.6, height * 0.72], [-width * 0.12, width * 0.76, height]]) {
      const mound = intersect(custom([cx - w / 2, -h, cx + w / 2, 1], (px, py) => {
        const u = clamp(Math.abs(px - cx) / (w / 2))
        return (-py - h * (0.5 + 0.5 * Math.cos(u * Math.PI)) ** 0.8) * 0.6
      }), rect(cx - w / 2, -h - 2, cx + w / 2, 0))
      p.paint(mound, colors, (px, py) => clamp(0.72 - (px - cx) / w - 0.35 * (1 + py / h)), { outline: this.line(hills) })
      for (let i = 0; i < 5; i++) {
        const [hx, hy] = [cx + w * (0.06 + i * 0.07), -h * (0.78 - i * 0.14)]
        p.paint(line(hx, hy, hx + w * 0.045, hy + h * 0.2, 0.8, 0.3), [pen(hills)], flat(0), { alpha: 0.5, clip: mound })
      }
    }
  }

  water(shape: Shape, ripples: number, seed: number) {
    const { sky, town } = this.inks
    const p = this.at(0, 0, 1)
    p.paint(shape, [mix(sky[0], town, 0.3), mix(sky[0], sky[1], 0.3)], (_x, _y, d) => clamp(-d / 9), { outline: this.line(town, 1.5) })
    const random = createRandom(seed)
    const [left, top, right, bottom] = shape.box
    for (let i = 0; i < ripples; i++) {
      const [x, y, r] = [random.between(left, right), random.between(top, bottom), random.between(3, 6)]
      if (shape.d(x, y) < -r - 2) p.paint(curl(x, y, r, 0.7), [mix(sky[1], [255, 255, 255], 0.5)], flat(0), { alpha: 0.7 })
    }
  }

  way(points: readonly Point[], width: number, color: RGB, isPaved = false) {
    const p = this.at(0, 0, 1)
    const course = points.length > 2 ? smooth(points, 6) : points
    // A piece at a time, so that only what is near each one has to be worked out. The edges go under all of them.
    const pieces = course.slice(1).map((to, i) => line(course[i][0], course[i][1], to[0], to[1], width))
    for (const piece of pieces) p.paint(piece, [color], flat(0), { outline: this.line(color, 1.1) })
    for (const piece of pieces) p.paint(piece, [color], flat(0), { dry: true })
    if (!isPaved) return
    let walked = 0
    for (const [i, to] of course.slice(1).entries()) {
      const from = course[i]
      const long = length(to[0] - from[0], to[1] - from[1])
      for (let at = 10 - (walked % 22); at < long - 6; at += 22) {
        const point = (d: number): Point => [from[0] + ((to[0] - from[0]) * d) / long, from[1] + ((to[1] - from[1]) * d) / long]
        if (at > 0) p.paint(line(...point(at), ...point(at + 8), 0.9), [this.inks.path[1]], flat(0), { alpha: 0.8 })
      }
      walked += long
    }
  }

  field(x: number, y: number, width: number, height: number) {
    const { lawn, trunk, foliage } = this.inks
    const p = this.at(x, y, 1)
    const plot = polygon([[8, 0], [width - 4, 3], [width, height - 4], [0, height]], 3)
    const soil = mix(lawn[1], trunk, 0.32)
    p.paint(plot, [soil], flat(0), { outline: this.line(soil) })
    for (let row = 8; row < height - 4; row += 9) {
      for (let px = 12; px < width - 10; px += 8) p.paint(curl(px + (row % 2) * 3, row + 3, 3, 0.9), [foliage[1]], flat(0), { clip: plot })
    }
  }

  tree(x: number, y: number, size: number, isPine: boolean) {
    const { foliage, trunk } = this.inks
    const p = this.at(x, y, size)
    const outline = this.line(foliage[0], 0.95)
    p.paint(ellipse(3, 0, 10, 3), [[20, 30, 40]], flat(0), { alpha: 0.2 })
    p.paint(rect(-1.5, -9, 1.5, 0.6), [trunk], flat(0), { outline })
    const crown = isPine
      ? union(polygon([[0, -35], [8, -19], [-8, -19]], 1), polygon([[0, -28], [10.5, -7], [-10.5, -7]], 1.2))
      : union(circle(0, -21, 9), circle(-7, -14, 7), circle(7, -14, 7))
    p.paint(crown, foliage, (px, py) => clamp(0.62 - px / 26 - (py + 18) / 34), { outline })
    p.paint(isPine ? line(-3, -20, -6, -10, 0.7, 0.3) : curl(-3, -17, 3.6, 0.75), [foliage[0]], flat(0), { alpha: 0.7 })
  }

  building(kind: Building, x: number, y: number, scale: number, seed: number) {
    const { houses, windows, tower, trunk, stars, sky, town, path } = this.inks
    const p = this.at(x, y, scale)
    const outline = this.line(houses[0])
    const walls: Ramp = [mix(houses[0], houses[1], 0.6), houses[1]]
    const light = (px: number) => clamp(0.95 - (px + 12) / 34)
    p.paint(ellipse(5, 0, 22, 4), [[20, 30, 40]], flat(0), { alpha: 0.18 })
    if (kind === 'house' || kind === 'barn') {
      const [half, tall, roof] = kind === 'house' ? [13, 13, 12] : [16, 14, 13]
      p.paint(rect(-half, -tall, half, 0), walls, light, { outline })
      const gable = kind === 'house'
        ? polygon([[-half - 3, -tall + 1], [0, -tall - roof], [half + 3, -tall + 1]], 0.8)
        : polygon([[-half - 3, -tall + 1], [-half + 3, -tall - roof * 0.7], [0, -tall - roof], [half - 3, -tall - roof * 0.7], [half + 3, -tall + 1]], 0.8)
      if (kind === 'house') p.paint(rect(5, -tall - 12, 9, -tall - 3), [houses[0]], flat(0), { outline })
      p.paint(gable, [houses[0], mix(houses[0], houses[1], 0.25)], light, { outline })
      p.paint(rect(-3, -8, 3, 0, 0.6), [stars ? windows : trunk], flat(0), { outline })
      if (kind === 'house') for (const wx of [-8.6, 8.6]) p.paint(rect(wx - 2, -9.4, wx + 2, -5.4), [windows])
      else p.paint(circle(0, -tall - 4, 2.2), [windows])
    } else if (kind === 'flats') {
      const random = createRandom(seed)
      const tall = random.between(34, 48)
      const wall: Ramp = [mix(town, houses[0], 0.35), mix(houses[1], sky[1], 0.35)]
      p.paint(rect(-12, -tall, 12, 0), wall, light, { outline })
      p.paint(polygon([[12, -tall], [17, -tall - 4], [17, -3], [12, 0]]), [wall[0]], flat(0), { outline })
      p.paint(polygon([[-12, -tall], [-7, -tall - 4], [17, -tall - 4], [12, -tall]]), [mix(wall[1], [255, 255, 255], 0.2)], flat(0), { outline })
      for (let wy = -tall + 5; wy < -8; wy += 7) {
        for (const wx of [-9, -3, 3]) p.paint(rect(wx, wy, wx + 4, wy + 4), [windows], flat(0), { alpha: random.next() < 0.6 ? 0.95 : 0.35 })
      }
    } else if (kind === 'tank') {
      p.paint(union(rect(-26, -12, 26, 0), ellipse(0, 0, 26, 8)), tower, cylinder(0, 30), { outline })
      p.paint(ellipse(0, -12, 26, 9), [mix(tower[1], tower[2], 0.6)], flat(0), { outline })
      p.paint(ellipse(0, -12, 21, 6.6), [mix(sky[0], town, 0.15), mix(sky[0], sky[1], 0.5)], (px) => clamp(0.5 - px / 40))
      p.paint(line(-20, -14, 0, -13, 1.1), [houses[0]])
      p.paint(rect(-3, -20, 3, -12, 1), walls, light, { outline })
    } else if (kind === 'lamp') {
      if (stars) p.paint(ellipse(0, -14, 26, 22), [windows], flat(0), { alpha: (px, py) => 0.42 * clamp(1 - length(px / 26, (py + 14) / 22)) ** 1.4 })
      p.paint(rect(-0.8, -26, 0.8, 0), [trunk], flat(0), { outline })
      p.paint(circle(0, -28, 3.6), [stars ? windows : tower[2]], flat(0), { outline })
    } else if (kind === 'tent') {
      // For the picnic, with stripes
      const roof = polygon([[-18, -10], [0, -30], [18, -10]], 1)
      p.paint(rect(-14, -11, 14, 0), [houses[1]], flat(0), { outline })
      p.paint(roof, [rgb('#fbf0d8')], flat(0), { outline })
      for (const wx of [-13, -1, 11]) p.paint(polygon([[wx - 3, -9], [0, -30], [wx + 3, -9]]), [rgb('#d3574a')], flat(0), { clip: roof })
      p.paint(rect(-4, -9, 4, 0), [trunk])
      p.paint(union(line(0, -30, 0, -38, 0.7), polygon([[0, -38], [9, -35], [0, -32]], 0.4)), [rgb('#d3574a')], flat(0), { outline })
    } else {
      // A mill, with its wheel in the water
      p.paint(rect(-12, -24, 12, 0), walls, light, { outline })
      p.paint(polygon([[-15, -23], [0, -38], [15, -23]], 0.8), [houses[0]], flat(0), { outline })
      p.paint(rect(-3, -18, 3, -11), [windows])
      const wheel = custom([7, -20, 33, 6], (px, py) => Math.abs(length(px - 20, py + 7) - 10.5) - 1.4)
      p.paint(union(...[0, 1, 2, 3].map(i => {
        const [cos, sin] = [Math.cos((i * Math.PI) / 4) * 12, Math.sin((i * Math.PI) / 4) * 12]
        return line(20 - cos, -7 - sin, 20 + cos, -7 + sin, 0.9)
      })), [trunk], flat(0), { outline })
      p.paint(wheel, [mix(trunk, path[0], 0.35)], flat(0), { outline })
    }
  }

  /** Little marks that say what the ground is like. */
  tufts(count: number, seed: number, isClear: (x: number, y: number) => boolean, [width, height]: readonly [number, number]) {
    const { foliage, stars } = this.inks
    const p = this.at(0, 0, 1)
    const random = createRandom(seed)
    for (let i = 0; i < count; i++) {
      const [x, y] = [random.between(40, width - 40), random.between(40, height - 40)]
      if (!isClear(x, y)) continue
      if (i % 5 === 0 && !stars) {
        for (const [dx, dy] of [[0, 0], [5, 2], [2, 5]]) p.paint(circle(x + dx, y + dy, 1.5), [i % 2 ? rgb('#fff4d6') : rgb('#e87862')])
      } else p.paint(union(line(x, y, x - 2.4, y - 5, 0.6, 0.3), line(x, y, x + 0.4, y - 6.4, 0.6, 0.3), line(x, y, x + 3, y - 4.4, 0.6, 0.3)), [foliage[0]], flat(0), { alpha: 0.7 })
    }
  }
}

/** The same shape with its distances worked out here and there and filled in between, for large ones that take long to measure. */
function roughly({ box, d }: Shape, step: number): Shape {
  const [left, top, right, bottom] = box
  const near = coarsely(right - left, bottom - top, step, (x, y) => d(x + left, y + top))
  return custom(box, (x, y) => near(x - left, y - top))
}

/** Which day's district a place is in, on the map of the town: whichever is nearest, give or take. */
function district(places: readonly Point[], i: number): Shape {
  const [x, y] = places[i]
  return roughly(custom([0, 0, 1000, 1000], (px, py) => {
    const [ox, oy] = [px + 46 * (noise(px / 52, py / 52, 5) - 0.5), py + 46 * (noise(px / 52, py / 52, 9) - 0.5)]
    const own = length(ox - x, oy - y)
    let nearest = Infinity
    for (let k = 0; k < places.length; k++) if (k !== i) nearest = Math.min(nearest, length(ox - places[k][0], oy - places[k][1]))
    return (own - nearest) / 2
  }), 5)
}

/** The paper itself, a little torn at the edges, and marked where it has been folded. */
function paper(p: Painter, width: number, height: number, ground: () => void) {
  const ragged = custom([0, 0, width, height], (x, y) => {
    const deep = Math.min(x, y, width - x, height - y)
    if (deep > MARGIN) return -deep
    const tear = 2.4 + 3.2 * noise(x / 17, y / 17, 3) + 1.2 * noise(x / 4, y / 4, 8)
    return Math.max(tear - x, tear - y, x - width + tear, y - height + tear)
  })
  p.paint(ragged, PAPER, (_x, _y, d) => clamp(-d / 16), { outline: { color: PEN, weight: 1.6 } })
  ground()
  // Two lines around the edge, as printed maps have, with a mark for every square
  const frame = (inset: number, weight: number) => {
    const [left, top, right, bottom] = [MARGIN - inset, MARGIN - inset, width - MARGIN + inset, height - MARGIN + inset]
    for (const [x1, y1, x2, y2] of [[left, top, right, top], [right, top, right, bottom], [left, bottom, right, bottom], [left, top, left, bottom]]) {
      p.paint(rect(x1 - weight, y1 - weight, x2 + weight, y2 + weight), [PEN])
    }
  }
  frame(0, 1.4)
  frame(6, 0.6)
  for (let x = 100; x < width; x += 100) for (const y of [MARGIN - 5, height - MARGIN + 1]) p.paint(rect(x - 0.7, y, x + 0.7, y + 4), [PEN])
  for (let y = 100; y < height; y += 100) for (const x of [MARGIN - 5, width - MARGIN + 1]) p.paint(rect(x, y - 0.7, x + 4, y + 0.7), [PEN])
  const [across, down] = width > height ? [3, 2] : [2, 3]
  const crease = (at: number, isDown: boolean) => {
    const strip = (from: number, to: number) => isDown ? rect(at + from, 0, at + to, height) : rect(0, at + from, width, at + to)
    const away = (x: number, y: number) => (isDown ? x : y) - at
    p.paint(strip(-14, 0), [[70, 44, 24]], flat(0), { alpha: (x, y) => 0.13 * clamp(1 + away(x, y) / 14), clip: ragged, dry: true })
    p.paint(strip(0, 9), [[255, 248, 226]], flat(0), { alpha: (x, y) => 0.17 * clamp(1 - away(x, y) / 9), clip: ragged, dry: true })
  }
  for (let i = 1; i < across; i++) crease((width * i) / across, true)
  for (let i = 1; i < down; i++) crease((height * i) / down, false)
}

/** North, south, east and west, around where the sun will be. */
function compass(p: Painter, [x, y]: Point) {
  const c = p.at(x, y)
  c.paint(circle(0, 0, 50), [PAPER[1], PAPER[2]], vertical(-50, 50, 1, 0), { outline: { color: PEN, weight: 1.4 } })
  c.paint(custom([-46, -46, 46, 46], (px, py) => Math.abs(length(px, py) - 44) - 0.6), [PEN])
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    const at = (a: number, r: number): Point => [Math.sin(a) * r, -Math.cos(a) * r]
    const point = polygon([at(angle, 62), at(angle + 0.24, 40), at(angle - 0.24, 40)], 0.6)
    c.paint(point, [i === 0 ? rgb('#c23a30') : PEN], flat(0), { outline: { color: PEN, weight: 1.1 } })
  }
}

/** One map. The town is number 0, and each day's district has the day's number. */
export function renderMap(map: number, shape: MapShape): Raster {
  const plan = MAPS[map][shape]
  const size = MAP_SIZE[shape]
  const [width, height] = size
  const inks = DAY_INKS[map || 1]
  const stops = mapStops(map, shape)
  const route = mapRoute(map, shape)
  const seed = 40 + map * 7

  return paintSprite(width, height, p => {
    const land = rect(MARGIN, MARGIN, width - MARGIN, height - MARGIN, 3)
    const by = (day: number) => new Cartographer(p, land, DAY_INKS[day])
    const home = by(map || 1)
    const dayAt = (x: number, y: number) => map || 1 + stops.reduce((best, stop, i) => length(x - stop[0], y - stop[1]) < length(x - stops[best][0], y - stops[best][1]) ? i : best, 0)

    paper(p, width, height, () => {
      const turf = ({ lawn, verge }: DayInks) => [mix(lawn[0], verge[1], 0.25), mix(lawn[0], lawn[1], 0.6)]
      p.paint(land, turf(inks), flat(0.7))
      if (!map) for (const [i] of stops.entries()) p.paint(district(stops, i), turf(DAY_INKS[i + 1]), flat(0.7), { clip: land })
      const random = createRandom(seed)
      for (let i = 0; i < 16; i++) {
        const [x, y] = [random.between(0, width), random.between(0, height)]
        p.paint(ellipse(x, y, random.between(40, 95), random.between(18, 40)), [i % 2 ? DAY_INKS[dayAt(x, y)].lawn[1] : DAY_INKS[dayAt(x, y)].verge[1]], flat(0), { alpha: 0.2, clip: land })
      }

      const streams = [{ course: plan.creek, r: 15 }, { course: plan.brook, r: 9 }].flatMap(({ course, r }) => course ? [{ points: smooth(course, 8), r }] : [])
      const points = streams.flatMap(stream => stream.points)
      // Nothing grows on the way, under the names of the stops, or where something else stands
      const [lx, ly, ls] = plan.landmark
      const busy: (readonly [left: number, top: number, right: number, bottom: number])[] = [
        ...stops.map(([x, y]) => map ? [x - 74, y - 66, x + 74, y + 72] as const : [x - 118, y - 104, x + 118, y + 62] as const),
        [lx - 200 * ls, ly - 142 * ls, lx + 200 * ls, ly + 14],
        [plan.sun[0] - 66, plan.sun[1] - 66, plan.sun[0] + 66, plan.sun[1] + 96],
        ...(plan.tower ? [[plan.tower[0] - 50, plan.tower[1] - 140, plan.tower[0] + 50, plan.tower[1] + 18] as const] : []),
        ...(plan.buildings ?? []).map(([, x, y, s = 1]) => [x - 26 * s, y - 34 * s, x + 28 * s, y + 24] as const),
        ...(plan.ponds ?? []).map(([x, y, rx, ry]) => [x - rx - 12, y - ry - 10, x + rx + 12, y + ry + 26] as const),
        ...(plan.fields ?? []).map(([x, y, w, h]) => [x - 8, y - 6, x + w + 8, y + h + 22] as const),
        ...(plan.hills ?? []).map(([x, y, w, h]) => [x - w / 2, y - h, x + w / 2, y + 8] as const),
      ]
      const ways = [...route.flat(), ...points, ...(plan.roads ?? []).flatMap(road => road.length > 2 ? smooth(road, 8) : Array.from({ length: 40 }, (_, i): Point => [road[0][0] + ((road[1][0] - road[0][0]) * i) / 39, road[0][1] + ((road[1][1] - road[0][1]) * i) / 39]))]
      const isClear = (x: number, y: number) =>
        !busy.some(([left, top, right, bottom]) => x > left && x < right && y > top && y < bottom)
        && ways.every(([wx, wy]) => length(x - wx, (y - 4) - wy) > 27)

      home.tufts(map === 4 ? 90 : 190, seed + 1, isClear, size)
      for (const [x, y, w, h] of plan.hills ?? []) by(dayAt(x, y)).hill(x, y, w, h)
      for (const [x, y, w, h] of plan.fields ?? []) home.field(x, y, w, h)
      for (const [i, [x, y, rx, ry]] of (plan.ponds ?? []).entries()) home.water(union(ellipse(x, y, rx, ry), ellipse(x + rx * 0.35, y + ry * 0.3, rx * 0.7, ry * 0.9)), 14, seed + i)
      const { sky, town } = inks
      const c = p.at(0, 0, 1, land)
      for (const { points, r } of streams) {
        for (const [i, to] of points.slice(1).entries()) c.paint(line(points[i][0], points[i][1], to[0], to[1], r), [mix(sky[0], town, 0.4)], flat(0), { outline: { color: pen(town), weight: 1.5 } })
      }
      for (const { points, r } of streams) {
        // Shaded as one piece, so that the joins don't show
        c.paint(roughly(polyline(points, r), 3), [mix(sky[0], town, 0.3), mix(sky[0], sky[1], 0.25)], (_x, _y, d) => clamp(-d / 12), { dry: true })
        for (const [i, [x, y]] of points.entries()) if (i % 3 === 1) c.paint(curl(x + (i % 2 ? 0.27 : -0.33) * r, y, r * 0.3, 0.8), [mix(sky[1], [255, 255, 255], 0.5)], flat(0), { alpha: 0.75 })
      }
      for (const road of plan.roads ?? []) home.way(road, map === 4 ? 13 : 11, mix(inks.road, inks.path[0], 0.2), true)
      // A lane beside the pipe, for Willie to run along
      for (const leg of route) by(dayAt(...leg[leg.length >> 1])).way(leg.filter((_, i) => i % 2 === 0 || i === leg.length - 1), 13, map ? mix(inks.path[0], inks.path[1], 0.7) : mix(DAY_INKS[1].path[0], DAY_INKS[1].path[1], 0.7))
      if (streams.length > 0) bridges(p.at(0, 0, 1, land), route.flat(), points, inks)

      // From the back of the map to the front, so that whatever is nearer goes over what is further away
      const trees = Array.from({ length: plan.trees * 5 }, () => [random.between(34, width - 34), random.between(62, height - 30), random.next()] as const).filter(([x, y]) => isClear(x, y)).slice(0, plan.trees)
      const standing: { y: number; draw: () => void }[] = [
        ...trees.map(([x, y, chance]) => {
          const day = dayAt(x, y)
          const isPine = noise(x / 90, y / 90, seed) > (day === 2 || day === 5 ? 0.4 : 0.58)
          return { y, draw: () => by(day).tree(x, y, 0.85 + chance * 0.45, isPine) }
        }),
        ...(plan.buildings ?? []).map(([kind, x, y, scale = 1], i) => ({ y, draw: () => home.building(kind, x, y, scale, seed + i) })),
      ]
      for (const { draw } of standing.sort((a, b) => a.y - b.y)) draw()
    })
    compass(p, plan.sun)
  }, { wash: 0.9 })
}

/** Planks wherever the lane crosses the creek. */
function bridges(p: Painter, lane: readonly Point[], creek: readonly Point[], { houses, trunk }: DayInks) {
  let last: Point | undefined
  for (const [i, [x, y]] of lane.entries()) {
    const isOver = creek.some(([cx, cy]) => length(cx - x, cy - y) < 9)
    if (!isOver || (last && length(last[0] - x, last[1] - y) < 60)) continue
    last = [x, y]
    const [before, after] = [lane[Math.max(0, i - 2)], lane[Math.min(lane.length - 1, i + 2)]]
    const long = length(after[0] - before[0], after[1] - before[1]) || 1
    const [dx, dy] = [(after[0] - before[0]) / long, (after[1] - before[1]) / long]
    const at = (along: number, across: number): Point => [x + dx * along - dy * across, y + dy * along + dx * across]
    const outline = { color: pen(houses[0]), weight: 1.1 }
    p.paint(polygon([at(-27, -15), at(27, -15), at(27, 15), at(-27, 15)], 1), [mix(trunk, houses[1], 0.45)], flat(0), { outline })
    for (let along = -22; along < 26; along += 7) p.paint(line(...at(along, -14), ...at(along, 14), 0.6), [pen(houses[0])], flat(0), { alpha: 0.6 })
    for (const side of [-16, 16]) p.paint(line(...at(-29, side), ...at(29, side), 2.2), [houses[0]], flat(0), { outline })
  }
}

/** A flag for whichever stop comes next. */
export const renderFlag = (): Raster => paintSprite(30, 44, p => {
  const outline = { color: [21, 26, 46] as const, weight: 1.2 }
  p.paint(rect(5, 4, 7.4, 43, 1), [rgb('#8a5f3c')], flat(0), { outline })
  p.paint(circle(6.2, 4.4, 2.6), [rgb('#f5b83d')], flat(0), { outline })
  p.paint(polygon([[8, 7], [27, 11], [22, 16], [27, 23], [8, 22]], 1), [rgb('#d94a45'), rgb('#ea6a5c')], vertical(7, 23, 1, 0), { outline })
  p.paint(drop(14.5, 17, 2.7, 10.6, 0, 0.45), [rgb('#ffffff')])
})
