import { GROUND_HEIGHT, PATH_LINE } from '../art/backdrop'
import type { LevelConfig } from '../types'

/** Ground shown below Willie's feet. Levels are laid out above it, so it doesn't affect play. */
export const FOREGROUND = GROUND_HEIGHT - PATH_LINE

/** The size of the picture for a level, in game units. */
export function pictureSize({ canvasSize: [width, height] }: Pick<LevelConfig, 'canvasSize'>) {
  return { width, height: height + FOREGROUND }
}

/** How many canvas pixels to use per game unit, so the art stays sharp on high-resolution screens. */
export function pixelsPerUnit(width: number): number {
  const shownWidth = Math.min(window.innerWidth, width)
  if ((shownWidth * window.devicePixelRatio) / width < 1.2) return 1
  // Only the WebGL renderer can draw textures at a different size from the art
  return document.createElement('canvas').getContext('webgl') ? 2 : 1
}
