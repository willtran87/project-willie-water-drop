// Speeds in the level data are tuned in pixels per frame at 60 fps.
const REFERENCE_FRAME_MS = 1000 / 60
/** Cap a single update step so tab switches or frame stalls cannot tunnel obstacles past Willie. */
export const MAX_FRAME_DELTA_MS = 50

/** Clamp a raw frame delta in milliseconds to a safe non-negative simulation step. */
export function clampFrameDelta(delta: number): number {
  if (!Number.isFinite(delta) || delta <= 0) return 0
  return Math.min(delta, MAX_FRAME_DELTA_MS)
}

/** How many 60 fps frames `delta` ms is worth, so movement is the same at any refresh rate. */
export function toReferenceFrames(delta: number): number {
  return clampFrameDelta(delta) / REFERENCE_FRAME_MS
}
