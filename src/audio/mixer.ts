import { isOff, onSettingsChange } from '../settings'

export interface Mixer {
  context: BaseAudioContext
  music: AudioNode
  effects: AudioNode
  /** Muffles the music, as if the player's ears were under water. */
  setUnderwater: (under: boolean) => void
  setMuted: (muted: boolean) => void
}

const LOUDNESS = 0.8
// How far the music's filter closes under water, in cents: from 18 kHz down to about 450 Hz
const UNDERWATER_CENTS = -6400
const ROOM_SECONDS = 1.1

/** The echo of a small bandshell. */
function roomEcho(context: BaseAudioContext) {
  const length = Math.round(ROOM_SECONDS * context.sampleRate)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (const side of [0, 1]) {
    const samples = buffer.getChannelData(side)
    let smooth = 0
    for (let i = 0; i < length; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * 0.35
      samples[i] = smooth * (1 - i / length) ** 4
    }
  }
  return buffer
}

export function buildMixer(context: BaseAudioContext): Mixer {
  const node = (value: number) => {
    const gain = context.createGain()
    gain.gain.value = value
    return gain
  }
  const master = node(LOUDNESS)
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -9
  limiter.ratio.value = 10
  limiter.attack.value = 0.003
  limiter.release.value = 0.2
  master.connect(limiter).connect(context.destination)

  const echo = node(0.22)
  const room = context.createConvolver()
  room.buffer = roomEcho(context)
  echo.connect(room).connect(master)

  const music = node(1)
  const surface = context.createBiquadFilter()
  surface.type = 'lowpass'
  surface.frequency.value = 18000
  const depth = node(1)
  music.connect(surface).connect(depth).connect(master)
  depth.connect(echo)

  const effects = node(1)
  effects.connect(master)
  effects.connect(echo)

  let isUnder = false
  return {
    context,
    music,
    effects,
    setUnderwater(under) {
      if (under === isUnder) return
      isUnder = under
      surface.detune.setTargetAtTime(under ? UNDERWATER_CENTS : 0, context.currentTime, 0.12)
      depth.gain.setTargetAtTime(under ? 0.7 : 1, context.currentTime, 0.12)
    },
    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : LOUDNESS, context.currentTime, 0.015)
    },
  }
}

let live: { mixer: Mixer; context: AudioContext } | undefined

/** The mixer, whenever it can be heard. */
export const getMixer = () => (live?.context.state === 'running' ? live.mixer : undefined)

/** Browsers keep a page silent until the player presses something, so everything waits for that. */
export function openMixerOnFirstPress() {
  const wake = () => {
    if (document.hidden || typeof AudioContext === 'undefined') return
    // Some presses don't count, such as Escape or the start of a swipe
    if (navigator.userActivation?.hasBeenActive === false) return
    if (!live) {
      try {
        const context = new AudioContext()
        const mixer = buildMixer(context)
        live = { mixer, context }
        mixer.setMuted(isOff('sound'))
        onSettingsChange(() => mixer.setMuted(isOff('sound')))
      } catch {
        return
      }
    }
    // A phone call can stop the sound too, so this is worth another try on every press
    if (live.context.state !== 'running') live.context.resume().catch(() => {})
  }
  for (const press of ['pointerdown', 'pointerup', 'keydown', 'click']) window.addEventListener(press, wake, true)

  // Nobody wants to hear a game in a tab they can't see
  document.addEventListener('visibilitychange', () => {
    if (!live) return
    const change = document.hidden ? live.context.suspend() : live.context.resume()
    change.catch(() => {})
  })
}
