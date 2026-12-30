import { GROUND_HEIGHT, PATH_LINE } from '../art/backdrop'
import { PLACES } from '../art/places'
import type { LevelConfig } from '../types'

/** Ground shown below Willie's feet. Levels are laid out above it, so it doesn't affect play. */
export const FOREGROUND = GROUND_HEIGHT - PATH_LINE

/** How far above the path each part of the landscape sits, in the game and in the menus. */
export const LANDSCAPE = { hills: 40, river: 40, landmark: 43, roadside: 41, road: 12, lawn: 9, furniture: 20, traffic: 33 }

/** Cooler and darker, so whatever is in the truck's far lane looks further away. */
export const FAR_LANE_TINT = 0x9fa8cf

/** The town moves back to make room for a river. */
export const townLine = (day: number) => PLACES[day].river ? 56 : 38

// The least ground that still looks like something to run on
const MIN_FOREGROUND = 26
// Ground added to tall pictures, where a thumb would rest
const MAX_APRON = 0.24
// The least of that ground which has room for what lies under it
const DEEP_APRON = 180
// On a phone held upright, the least warning of what is coming, in seconds. Once a level is too fast for that, all of it is shown.
const WARNING_S = 0.7
// Where the front of Willie and of his truck are
const FRONT = { 'willie': 104, 'jet-willie': 500 }
// More pixels than this can slow a phone down
const MOST_PIXELS = 7e6

/**
 * The size of the picture for a level, in game units, at the full width of the level.
 * Taller screens get more sky, and a little more ground.
 */
export function pictureSize({ canvasSize: [width, playHeight] }: Pick<LevelConfig, 'canvasSize'>, aspect?: number) {
  const standard = playHeight + FOREGROUND
  const wanted = aspect ? Math.round(width / aspect) : standard
  const extra = Math.max(0, wanted - standard)
  const apron = Math.round(Math.min(MAX_APRON * width, extra / 5))
  return {
    width,
    height: Math.max(wanted, playHeight + MIN_FOREGROUND),
    /** Extra sky above the level. */
    headroom: extra - apron,
    /** Extra ground below it. */
    apron,
    /** How much larger to draw the sun, clouds and hills, so they fill a tall sky. */
    grandeur: extra < 250 ? 1 : 1 + Math.min(0.9, extra / 1500),
  }
}

/** Whether a picture is tall enough to show the water main under the path. */
export const showsUnderground = (level: Pick<LevelConfig, 'canvasSize'>, aspect?: number) => pictureSize(level, aspect).apron >= DEEP_APRON

type Moving = Pick<LevelConfig, 'canvasSize' | 'playerType'>

/**
 * How much of a level's width is shown at a speed. Wide screens show all of it. On a phone held upright that would
 * make Willie tiny, so the view starts closer, and moves back as the level speeds up and there is less time to react.
 */
export function viewWidth({ canvasSize: [width], playerType }: Moving, aspect: number | undefined, speed: number): number {
  if (!aspect || aspect >= 1) return width
  const needed = FRONT[playerType] + speed * 60 * WARNING_S
  return Math.round(Math.min(width, Math.max(needed, width * aspect * 1.3)))
}

// How much of an upright phone's width the row with the score is high, with some room under it, and how much with the notices
const SCORE_ROW = 0.2
const NOTICES = 0.26
// How far the sun stays below the top of a phone held sideways, so that the progress bar isn't in its face
const BELOW_BAR = 130
// The size of the water towers, and how far their feet are below the path
export const TOWER = { height: 400, width: 210, sunk: 90 }

/** Where the sun or the moon is, in a picture that starts out this wide. On an upright phone it keeps clear of the notices too, if there is room. */
export function sunPlace(level: Pick<LevelConfig, 'canvasSize'>, aspect: number | undefined, view: number, sun: { x: number; y: number; r: number }) {
  const { width, height, headroom, grandeur } = pictureSize(level, aspect)
  // The higher the sun already is, the more it makes of a taller sky
  const y = sun.y - headroom * Math.max(0, 1 - sun.y / 200)
  if (!aspect) return { x: sun.x, y }
  if (aspect >= 1) return { x: sun.x, y: Math.max(y, BELOW_BAR - headroom) }
  // An upright phone only shows part of the level, so there it keeps between the score and the top of the water tower, or beside the tower
  const reach = sun.r * 1.7 * grandeur
  const top = height - headroom - (height * view) / width
  const highest = top + view * SCORE_ROW + reach
  const lowest = level.canvasSize[1] + TOWER.sunk - TOWER.height * grandeur - reach * 0.8
  const rightmost = highest > lowest ? view - TOWER.width * grandeur - reach : view - reach
  return { x: Math.max(Math.min((sun.x / width) * view, rightmost), reach), y: Math.max(highest, Math.min(Math.max(y, top + view * NOTICES + reach), lowest)) }
}

interface Span { left: number; right: number }
// How long before a jump the player has to see what it is for, in seconds
const NOTICE_S = 0.5

/**
 * Whether a vehicle close to the camera would hide an obstacle just when Willie has to deal with it.
 * It comes from the right, faster than the obstacle, so it catches up with it and leaves it behind. Speeds are in units per second.
 */
export function wouldHide(vehicle: Span & { speed: number }, obstacle: Span & { speed: number }, willie: Span): boolean {
  const closing = vehicle.speed - obstacle.speed
  const hidden = [(vehicle.left - obstacle.right) / closing, (vehicle.right - obstacle.left) / closing]
  const matters = [(obstacle.left - willie.right) / obstacle.speed - NOTICE_S, (obstacle.right - willie.left) / obstacle.speed]
  return hidden[0] < matters[1] && hidden[1] > matters[0]
}

/** How many canvas pixels to use per unit for a view, given how finely everything in it has been drawn. */
export const sharpness = (width: number, height: number, density: number) =>
  width * height * density ** 2 > MOST_PIXELS ? 1 : density

let webglSupported: boolean | undefined

/** Probe WebGL support once and release the temporary context immediately to avoid exhausting browser limits. */
function hasWebGLSupport(): boolean {
  if (webglSupported !== undefined) return webglSupported
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl')
    webglSupported = Boolean(gl)
    if (gl) {
      gl.getExtension?.('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    webglSupported = false
  }
  return webglSupported
}

/** Reset cached WebGL probe state (for tests). */
export function resetWebGLSupportCache(): void {
  webglSupported = undefined
}

/** How finely to draw a level's art, in pixels per game unit, so that it stays sharp on high-resolution screens. */
export function levelDensity(level: Moving & { startSpeed: number }, aspect = window.innerWidth / window.innerHeight): number {
  return pixelsPerUnit(viewWidth(level, aspect, level.startSpeed))
}

export function pixelsPerUnit(width: number): number {
  if ((window.innerWidth * window.devicePixelRatio) / width < 1.2) return 1
  // Only the WebGL renderer can draw textures at a different size from the art.
  // Anything between 1 and 2 lets the edges of tiles and frames show through as thin lines.
  return hasWebGLSupport() ? 2 : 1
}
