// Speeds in the level data are tuned in pixels per frame at 60 fps.
const REFERENCE_FRAME_MS = 1000 / 60

/** How many 60 fps frames `delta` ms is worth, so movement is the same at any refresh rate. */
export function toReferenceFrames(delta: number): number {
  return delta / REFERENCE_FRAME_MS
}
