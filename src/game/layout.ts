import { GROUND_HEIGHT, PATH_LINE } from '../art/backdrop'
import { PLACES } from '../art/places'
import type { LevelConfig } from '../types'

/** Ground shown below Willie's feet. Levels are laid out above it, so it doesn't affect play. */
export const FOREGROUND = GROUND_HEIGHT - PATH_LINE

/** How far above the path each part of the landscape sits, in the game and in the menus. */
export const LANDSCAPE = { hills: 40, river: 40, landmark: 43, roadside: 41, road: 12, lawn: 9, furniture: 27, traffic: 33 }

/** The town moves back to make room for a river. */
export const townLine = (day: number) => PLACES[day].river ? 56 : 38

// The least ground that still looks like something to run on
const MIN_FOREGROUND = 26
// Ground added to tall pictures, where a thumb would rest
const MAX_APRON = 170

/**
 * The size of the picture for a level, in game units. The level itself is always shown at full width,
 * so everyone sees obstacles coming equally early. Taller screens get more sky, and a little more ground.
 */
export function pictureSize({ canvasSize: [width, playHeight] }: Pick<LevelConfig, 'canvasSize'>, aspect?: number) {
  const standard = playHeight + FOREGROUND
  const wanted = aspect ? Math.round(width / aspect) : standard
  const extra = Math.max(0, wanted - standard)
  const apron = Math.min(MAX_APRON, Math.round(extra / 5))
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

/** How many canvas pixels to use per game unit, so the art stays sharp on high-resolution screens. */
export function pixelsPerUnit(width: number): number {
  if ((window.innerWidth * window.devicePixelRatio) / width < 1.2) return 1
  // Only the WebGL renderer can draw textures at a different size from the art.
  // Anything between 1 and 2 lets the edges of tiles and frames show through as thin lines.
  return hasWebGLSupport() ? 2 : 1
}
