import { DAY_INKS } from '../art/palette'
import { PLACES } from '../art/places'
import { WEATHER } from '../art/weather'
import type { GameState, LevelConfig } from '../types'
import { BOSS_INFO } from './bosses'
import { RIVALS } from './hydrants'
import { getLevelById, isBossHelped, isCleared, levels } from './levels'

/** What a character's picture is taken against. */
type Backdrop = 'path' | 'creek' | 'sky' | 'night'

interface Picture {
  sprite: string
  scale: number
  backdrop: Backdrop
  /** Which of its frames to show, if the first one won't do. */
  frame?: number
  /** Somebody else's face, for a water tower. */
  face?: string
  /** Comes up out of the ground or the water. */
  isRising?: boolean
}

export interface CastMember {
  id: string
  name: string
  fact: string
  /** What it is called in a level, by the names of its sprites. A boss has many, and goes by his own name. */
  sprites: readonly string[]
  picture: Picture
  /** What a boss looks like once Willie has helped him. His id is what his level calls him. */
  helped?: Picture
  /** Stays away from players who have asked their device for less motion. */
  isRestless?: boolean
}

// Everybody with a face, roughly in the order that players meet them, with the bosses together at the end. Somebody new needs a place in this list. Unless they
// stand in the way or drive along the road, lookAround() in PlayScene.ts has to know about them too. The facts were checked
// in December 2026, and have their source above them. Leave the ids alone: players' progress refers to them. Whatever Willie
// runs into goes by the name that the card after a bump gives it.
export const CAST: readonly CastMember[] = [
  // https://www.usgs.gov/water-science-school/science/are-raindrops-shaped-teardrops
  { id: 'willie', name: 'Willie', sprites: ['willie'], picture: { sprite: 'willie-idle', scale: 1.25, backdrop: 'path' }, fact: 'Real raindrops never look like him. Small ones are round, and larger ones flatten out like a hamburger bun.' },
  // https://webarchive.library.unt.edu/eot2008/20090305023122/http:/www.nesc.wvu.edu/ndwc/pdf/OT/TB/OT_HowTo_f02.pdf
  { id: 'dot', name: RIVALS['obsticle-1'].name, sprites: ['obsticle-1'], picture: { sprite: 'obsticle-1', scale: 1.35, backdrop: 'path' }, fact: 'Where winters are cold, a hydrant is empty until it is opened. Its valve is deep underground, where water does not freeze.' },
  // https://firemuseumcanada.com/fire-hydrants/
  { id: 'pip-and-squeak', name: RIVALS['obsticle-2'].name, sprites: ['obsticle-2'], picture: { sprite: 'obsticle-2', scale: 1.35, backdrop: 'path' }, fact: 'Water mains used to be wooden. Firefighters bored a hole in one to get water, then closed it with a fire plug.' },
  // https://www.minneapolismn.gov/government/departments/public-works/water-treatment-distribution/maintenance/hydrant-flushing
  { id: 'little-squirts', name: RIVALS['obsticle-3'].name, sprites: ['obsticle-3'], picture: { sprite: 'obsticle-3', scale: 1.35, backdrop: 'path' }, fact: 'City crews open hydrants now and then to keep the water in the pipes good, and to check that the hydrants work.' },
  // https://www.nyc.gov/site/dep/news/19-059/city-h-e-a-t-campaign-warns-dangers-illegally-opening-fire-hydrants
  { id: 'gus', name: RIVALS['obsticle-4'].name, sprites: ['obsticle-4'], picture: { sprite: 'obsticle-4', scale: 1.22, backdrop: 'path' }, fact: 'A hydrant left wide open can pour out more than 1,000 gallons of water a minute.' },
  // https://www.calgary.ca/water/customer-service/unidirectional-flushing.html
  { id: 'gush-brothers', name: RIVALS['obsticle-5'].name, sprites: ['obsticle-5'], picture: { sprite: 'obsticle-5', scale: 1.22, backdrop: 'path' }, fact: "A city's hydrants usually give drinking water. It comes from the same pipes as the water in people's homes." },
  // https://www.mtas.tennessee.edu/reference/marking-all-fire-hydrants
  { id: 'spout-quartet', name: RIVALS['obsticle-6'].name, sprites: ['obsticle-6'], picture: { sprite: 'obsticle-6', scale: 1, backdrop: 'path' }, fact: 'In many places, the color of its top shows how much water a hydrant gives: blue the most, then green, orange and red.' },
  // https://www.epa.gov/watersense/fix-leak-week
  { id: 'water-meter', name: RIVALS['water-meter'].name, sprites: ['water-meter'], picture: { sprite: 'water-meter', scale: 1.6, backdrop: 'sky' }, fact: 'An average home loses more than 9,300 gallons of water a year to leaks, and the meter counts every one.' },
  // https://www.bloomingtonmn.gov/sites/default/files/media/uar2017.pdf
  { id: 'tree-roots', name: RIVALS['root-ball'].name, sprites: ['root-ball'], picture: { sprite: 'root-ball', scale: 1.4, backdrop: 'path' }, fact: 'Roots grow into old sewer pipes through the joints and block them. Bloomington has a truck that cuts them out.' },
  // https://www.epa.gov/watersense/fix-leak-week
  { id: 'leaky-tap', name: 'Leaky tap', sprites: ['leaky-tap', 'leaky-tap-shut'], picture: { sprite: 'leaky-tap', scale: 1.4, backdrop: 'path', frame: 5 }, fact: 'Leaks in homes across the United States waste nearly 1 trillion gallons of water a year.' },
  // https://www.usgs.gov/water-science-school/science/evaporation-and-water-cycle
  { id: 'sun', name: 'The sun', sprites: ['sun'], picture: { sprite: 'sun-face-1', scale: 1.25, backdrop: 'sky' }, fact: 'The sun turns water into vapor. Nearly 90% of the moisture in the air comes from oceans, seas, lakes and rivers.' },
  // https://www.usgs.gov/water-science-school/science/how-much-does-a-cloud-weigh
  { id: 'clouds', name: 'The clouds', sprites: ['cloud'], picture: { sprite: 'cloud-a-1', scale: 1.25, backdrop: 'sky' }, fact: 'The water in an ordinary puffy cloud weighs about a million pounds. It stays up because the air below it is heavier.' },
  // https://www.charlottenc.gov/water/About-Us/News/How-Do-Water-Towers-Work
  { id: 'water-tower', name: 'The water tower', sprites: ['water-tower'], picture: { sprite: 'water-tower-2-1', scale: 0.76, backdrop: 'sky', face: 'tower-face-1' }, fact: 'Cities often fill their water towers at night, while most people are asleep, so that they are ready for the morning.' },
  // https://www.bloomingtonmn.gov/sites/default/files/2026-06/06_26wqr_web.pdf
  { id: 'city-truck', name: 'City truck', sprites: ['vroom-vroom_small', 'vroom-vroom_big', 'jet-small', 'jet-big'], picture: { sprite: 'vroom-vroom_small', scale: 0.9, backdrop: 'path' }, fact: "City crews look after the water all year round. In 2025, Bloomington's lab ran more than 9,600 tests on it." },
  // https://www.bloomingtonmn.gov/fin/utility-billing
  { id: 'meter-van', name: 'Meter van', sprites: ['meter-van'], picture: { sprite: 'meter-van', scale: 1.35, backdrop: 'path' }, fact: 'Bloomington reads its water meters six times a year, to work out how much each home has used.' },
  // https://infrastructurereportcard.org/wp-content/uploads/2017/01/Drinking-Water-2021.pdf
  { id: 'repair-truck', name: 'Repair truck', sprites: ['utility-truck'], picture: { sprite: 'utility-truck', scale: 1.15, backdrop: 'path' }, fact: 'Somewhere in the United States, a water main breaks about every two minutes.' },
  // https://www.nssl.noaa.gov/education/svrwx101/winter/faq/
  { id: 'snowplow', name: 'Snowplow', sprites: ['snowplow'], picture: { sprite: 'snowplow', scale: 0.9, backdrop: 'path' }, fact: 'On average, 13 inches of snow melt down to only 1 inch of water.' },
  // https://www.epa.gov/insect-repellents/tips-prevent-mosquito-bites
  { id: 'songbird', name: 'Songbird', sprites: ['bird'], picture: { sprite: 'bird', scale: 2.1, backdrop: 'sky' }, isRestless: true, fact: "Birds need clean water to drink and bathe in. Change a birdbath at least once a week, so that mosquitoes can't grow up in it." },
  // https://www.dnr.state.mn.us/livingwith_wildlife/geese/landscaping.html
  { id: 'goose', name: 'Goose', sprites: ['goose'], picture: { sprite: 'goose', scale: 1.6, backdrop: 'sky' }, isRestless: true, fact: 'Geese avoid tall plants that block their view. Plants like that along a shore also keep dirt out of the lake.' },
  // https://www.noaa.gov/mapping-friendly-floatees
  { id: 'rubber-duck', name: 'Rubber duck', sprites: ['runaway-duck', 'rubber-duck'], picture: { sprite: 'rubber-duck', scale: 2, backdrop: 'creek' }, fact: 'In 1992 about 29,000 bath toys fell off a ship into the Pacific. They helped scientists study ocean currents.' },
  // https://www.dnr.state.mn.us/safety/ice/thickness.html
  { id: 'frozen-willie', name: 'Frozen Willie', sprites: ['willie-ice'], picture: { sprite: 'willie-ice', scale: 1.5, backdrop: 'path' }, fact: 'Ice on a lake is never completely safe. Minnesota says to stay off until there are at least 4 inches of new, clear ice.' },
  // https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/high-altitude-cooking
  { id: 'steamy-willie', name: 'Steamy Willie', sprites: ['willie-steam'], picture: { sprite: 'willie-steam', scale: 1.25, backdrop: 'sky' }, fact: 'Water boils at 212\u00b0F beside the sea, but at about 198\u00b0F on a mountain 7,500 feet high.' },
  // https://www.ducks.org/conservation/waterfowl-research-science/understanding-waterfowl-waterfowl-feathers
  { id: 'creek-ducks', name: 'Creek ducks', sprites: ['ducks'], picture: { sprite: 'ducks', scale: 1.55, backdrop: 'creek' }, fact: 'A duck has oil near its tail. It spreads the oil over its feathers with its bill, and water rolls right off.' },
  // https://www.navalunderseamuseum.org/wp-content/uploads/2020/04/Reflecting-Light-and-Periscopes.pdf
  { id: 'periscope', name: 'The periscope', sprites: ['periscope'], picture: { sprite: 'periscope', scale: 1.9, backdrop: 'creek', frame: 13 }, isRestless: true, fact: 'A periscope is a tube with a mirror or a prism at each end. A submarine crew can see above the water without coming up.' },
  // https://oceanservice.noaa.gov/facts/tidefrequency.html
  { id: 'moon', name: 'The moon', sprites: ['moon'], picture: { sprite: 'sun-face-5', scale: 1.75, backdrop: 'night' }, fact: "The moon's gravity pulls on the sea and makes the tides. Most coasts have two high tides in a little over a day." },
  // https://www.bloomingtonmn.gov/sites/default/files/media/uar2017.pdf
  { id: 'jet-willie', name: 'Jet-Willie', sprites: ['jet-willie'], picture: { sprite: 'jet-willie', scale: 0.42, backdrop: 'night' }, fact: 'Bloomington cleans its sewers with jet trucks. They wash out the pipes with water at high pressure.' },

  // https://www.epa.gov/watersense/fix-leak-week
  { id: 'drippy', name: BOSS_INFO.drippy.name, sprites: ['drippy'], picture: { sprite: 'portrait-drippy', scale: 0.46, backdrop: 'path', isRising: true }, helped: { sprite: 'portrait-drippy-fixed', scale: 0.48, backdrop: 'path', isRising: true }, fact: 'Fixing the easy leaks in a home, like his, can take about 10% off its water bill.' },
  // https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations
  { id: 'murk', name: BOSS_INFO.murk.name, sprites: ['murk'], picture: { sprite: 'portrait-murk', scale: 0.53, backdrop: 'path', isRising: true }, helped: { sprite: 'portrait-murk-fixed', scale: 0.54, backdrop: 'path' }, fact: 'Turbidity is a word for how cloudy water is. Water plants measure it to see how well their filters are working.' },
  // https://www.health.state.mn.us/diseases/hab/prevention.html
  { id: 'al', name: BOSS_INFO.al.name, sprites: ['al'], picture: { sprite: 'portrait-al', scale: 0.5, backdrop: 'creek', isRising: true }, helped: { sprite: 'portrait-al-fixed', scale: 0.8, backdrop: 'creek' }, fact: "Nobody can tell just by looking whether algae in a lake are harmful. Stay out, and keep pets out, until they're gone." },
  // https://19january2017snapshot.epa.gov/www3/watersense/kids/fixleak.html
  { id: 'flusher', name: BOSS_INFO.flusher.name, sprites: ['flusher'], picture: { sprite: 'portrait-flusher', scale: 0.44, backdrop: 'path' }, helped: { sprite: 'portrait-flusher-fixed', scale: 0.42, backdrop: 'path' }, fact: 'A leaky toilet can waste about 200 gallons of water a day. That is like flushing it more than 50 times.' },
  // https://www.guinnessworldrecords.com/news/2025/2/royal-flush-worlds-largest-fatberg-clogged-london-sewage-pipe-and-cost-city-220000
  { id: 'greasy', name: BOSS_INFO.greasy.name, sprites: ['greasy'], picture: { sprite: 'portrait-greasy', scale: 0.48, backdrop: 'path' }, helped: { sprite: 'portrait-greasy-fixed', scale: 0.66, backdrop: 'path' }, fact: 'In 2017, a lump of grease and wipes under London was 820 feet long, and as heavy as 11 double-decker buses.' },
]

/** Somebody's picture as things are now. */
export const pictureOf = ({ id, picture, helped }: CastMember, progress: GameState['progress']): Picture =>
  helped && levels.some(level => level.boss === id && isBossHelped(level, progress[level.id])) ? helped : picture

const idsOf = (sprites: readonly string[]) => CAST.filter(member => member.sprites.some(name => sprites.includes(name))).map(({ id }) => id)

/** Whoever among these sprites the player hasn't met yet, by id. */
export const newFaces = (sprites: readonly string[], met: readonly string[]) => idsOf(sprites).filter(id => !met.includes(id))

/** Who is there as soon as a level starts, whatever happens in it. */
export function regularsOf({ day, weather, playerType, state }: LevelConfig): string[] {
  return [
    playerType === 'jet-willie' ? 'jet-willie' : state ? `willie-${state}` : 'willie',
    'cloud',
    'water-tower',
    ...WEATHER[weather].sun > 0 ? [DAY_INKS[day].stars ? 'moon' : 'sun'] : [],
    ...PLACES[day].river ? ['ducks'] : [],
  ]
}

/** Everybody the player has met according to the rest of what is saved. `hasCounted` says whether it was noted down whenever they saw something in the way. */
export function metSoFar({ progress, ducks, bumps, taps }: Pick<GameState, 'progress' | 'ducks' | 'bumps' | 'taps'>, hasCounted: boolean): string[] {
  const seen = Object.entries(progress).flatMap(([id, played]) => {
    const level = getLevelById(Number(id))
    if (!level) return []
    if (!isCleared(played)) return regularsOf(level)
    // Whoever has cleared a level has most likely seen everything in the way. That is only a guess. The maps already show
    // them its boss.
    return [...regularsOf(level), ...hasCounted ? [] : level.obstacleTypes, ...level.boss ? [level.boss] : []]
  })
  return idsOf([...seen, ...Object.keys(bumps), ...ducks.length > 0 ? ['rubber-duck'] : [], ...taps > 0 ? ['leaky-tap'] : []])
}
