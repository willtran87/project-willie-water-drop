// Every sound is made from these two: a tone that can slide in pitch, and filtered noise.

interface ToneOptions {
  wave?: OscillatorType
  pitch: number
  /** Slide to this pitch over `glide` seconds. */
  to?: number
  glide?: number
  attack?: number
  hold?: number
  /** Seconds to fade away to nothing. */
  decay: number
  level: number
  vibrato?: boolean
}

export function tone(out: AudioNode, at: number, options: ToneOptions) {
  const { wave = 'sine', pitch, to, glide = 0.1, attack = 0.003, hold = 0, decay, level, vibrato } = options
  const { context } = out
  const oscillator = context.createOscillator()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(pitch, at)
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, at + glide)
  const end = shape(oscillator, out, at, attack, hold, decay, level)
  oscillator.start(at)
  oscillator.stop(end)

  // Only long notes last until the wobble arrives
  if (vibrato && hold > 0.25) {
    // Bending the pitch for every single sample is slow, and sounds no different
    oscillator.frequency.automationRate = 'k-rate'
    const wobble = context.createOscillator()
    wobble.frequency.value = 5.2
    const amount = context.createGain()
    amount.gain.setValueAtTime(0, at + 0.12)
    amount.gain.linearRampToValueAtTime(pitch * 0.009, at + 0.4)
    wobble.connect(amount).connect(oscillator.frequency)
    wobble.start(at)
    wobble.stop(end)
  }
}

interface NoiseOptions {
  filter: BiquadFilterType
  pitch: number
  /** Sweep the filter to this pitch by the time the noise ends. */
  to?: number
  /** How narrow the band of noise is. */
  focus?: number
  attack?: number
  hold?: number
  decay: number
  level: number
}

export function noise(out: AudioNode, at: number, options: NoiseOptions) {
  const { filter: type, pitch, to, focus = 0.7, attack = 0.002, hold = 0, decay, level } = options
  const source = out.context.createBufferSource()
  source.buffer = whiteNoise(out.context)
  source.loop = true
  const filter = lowpass(out.context, at, pitch, to, attack + hold + decay)
  filter.type = type
  filter.Q.value = focus
  source.connect(filter)
  const end = shape(filter, out, at, attack, hold, decay, level)
  source.start(at, Math.random() * NOISE_SECONDS)
  source.stop(end)
}

/** Connects a sound to `out`, swelling to `level` and dying away. Returns when it is over. */
function shape(from: AudioNode, out: AudioNode, at: number, attack: number, hold: number, decay: number, level: number) {
  const gain = out.context.createGain()
  const end = at + attack + hold + decay
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + attack)
  gain.gain.setValueAtTime(level, at + attack + hold)
  gain.gain.exponentialRampToValueAtTime(level / 1000, end)
  from.connect(gain).connect(out)
  return end
}

function lowpass(context: BaseAudioContext, at: number, from: number, to: number | undefined, seconds: number) {
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(from, at)
  if (to) filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
  return filter
}

/** A tone whose brightness fades from one pitch to another. */
function softened(out: AudioNode, at: number, from: number, to: number, seconds: number) {
  const filter = lowpass(out.context, at, from, to, seconds)
  filter.connect(out)
  return filter
}

const NOISE_SECONDS = 2
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()

function whiteNoise(context: BaseAudioContext) {
  let buffer = noises.get(context)
  if (!buffer) {
    buffer = context.createBuffer(1, NOISE_SECONDS * context.sampleRate, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noises.set(context, buffer)
  }
  return buffer
}

/** A drop landing in water: the bubble it traps rings higher and higher as it closes. */
export function drop(out: AudioNode, at: number, pitch: number, level: number, seconds = 0.1) {
  tone(out, at, { pitch, to: pitch * 2.3, glide: seconds, attack: 0.004, decay: seconds * 1.5, level })
}

/** Steady rain, until it is told to stop. */
export function rainfall(out: AudioNode, at: number, level: number) {
  const { context } = out
  const near = context.createGain()
  near.gain.setValueAtTime(0, at)
  near.gain.linearRampToValueAtTime(level, at + 1.2)
  near.connect(out)
  // The wash of it over the whole town, and the hiss of it on the path
  const sources = ([['lowpass', 650, 1], ['bandpass', 3800, 0.45]] as const).map(([type, pitch, share]) => {
    const source = context.createBufferSource()
    source.buffer = whiteNoise(context)
    source.loop = true
    const filter = lowpass(context, at, pitch, undefined, 0)
    filter.type = type
    filter.Q.value = 0.4
    const amount = context.createGain()
    amount.gain.value = share
    source.connect(filter).connect(amount).connect(near)
    source.start(at, Math.random() * NOISE_SECONDS)
    return source
  })
  return {
    /** One drop landing close by. */
    patter: (when: number) => drop(near, when, 900 + Math.random() * 1500, 0.1 + Math.random() * 0.25, 0.025),
    stop(when: number) {
      near.gain.cancelScheduledValues(when)
      near.gain.setTargetAtTime(0, when, 0.2)
      sources.forEach(source => source.stop(when + 1.5))
    },
  }
}

/** Plays one note. Drums and the sounds of nature take no notice of its pitch. */
export type Instrument = (out: AudioNode, at: number, pitch: number, length: number, level: number) => void

// Low bars ring for longer than high ones
const ring = (seconds: number, pitch: number) => seconds * Math.min(2, Math.sqrt(440 / pitch))

export const INSTRUMENTS = {
  marimba(out, at, pitch, _length, level) {
    tone(out, at, { pitch, attack: 0.002, decay: ring(0.9, pitch), level })
    tone(out, at, { pitch: pitch * 3.93, attack: 0.001, decay: 0.1, level: level * 0.25 })
  },
  // An upright piano that nobody has tuned for a while
  piano(out, at, pitch, _length, level) {
    const body = softened(out, at, 3600, 700, 0.3)
    for (const drift of [0.9975, 1.0035]) {
      tone(body, at, { wave: 'triangle', pitch: pitch * drift, attack: 0.002, decay: ring(0.6, pitch), level: level * 0.55 })
    }
    tone(body, at, { wave: 'sawtooth', pitch, attack: 0.001, decay: 0.09, level: level * 0.25 })
  },
  // Its strings stop almost as soon as they start
  banjo(out, at, pitch, _length, level) {
    const body = softened(out, at, 5200, 1300, 0.12)
    tone(body, at, { wave: 'sawtooth', pitch, attack: 0.001, decay: 0.16, level: level * 0.55 })
    tone(body, at, { wave: 'triangle', pitch: pitch * 2.004, attack: 0.001, decay: 0.09, level: level * 0.5 })
  },
  // With a plunger over the bell, which opens and shuts for every note
  trumpet(out, at, pitch, length, level) {
    const mute = out.context.createBiquadFilter()
    mute.type = 'bandpass'
    mute.Q.value = 1.1
    const open = 0.05 + Math.min(length, 0.4) * 0.4
    mute.frequency.setValueAtTime(700, at)
    mute.frequency.linearRampToValueAtTime(2100, at + open)
    mute.frequency.linearRampToValueAtTime(1150, at + Math.max(length, open + 0.08))
    mute.connect(out)
    tone(mute, at, { wave: 'sawtooth', pitch: pitch * 0.965, to: pitch, glide: 0.045, attack: 0.014, hold: length * 0.72, decay: 0.12, level: level * 1.1, vibrato: true })
    tone(out, at, { wave: 'triangle', pitch: pitch * 0.965, to: pitch, glide: 0.045, attack: 0.014, hold: length * 0.72, decay: 0.12, level: level * 0.28, vibrato: true })
  },
  // Woody and hollow, sliding up into its notes
  clarinet(out, at, pitch, length, level) {
    const body = softened(out, at, pitch * 5, pitch * 3, length + 0.1)
    tone(body, at, { wave: 'square', pitch: pitch * 0.955, to: pitch, glide: 0.04, attack: 0.018, hold: length * 0.75, decay: 0.1, level: level * 0.5, vibrato: true })
    tone(body, at, { pitch: pitch * 0.955, to: pitch, glide: 0.04, attack: 0.018, hold: length * 0.75, decay: 0.1, level: level * 0.45, vibrato: true })
  },
  // The slide takes its time
  trombone(out, at, pitch, length, level) {
    const bell = softened(out, at, pitch * 6, pitch * 3, length + 0.15)
    const glide = Math.min(0.13, length * 0.5)
    tone(bell, at, { wave: 'sawtooth', pitch: pitch * 0.87, to: pitch, glide, attack: 0.025, hold: length * 0.75, decay: 0.14, level: level * 0.6, vibrato: true })
    tone(bell, at, { wave: 'triangle', pitch: pitch * 0.87, to: pitch, glide, attack: 0.025, hold: length * 0.75, decay: 0.14, level: level * 0.5, vibrato: true })
  },
  tuba(out, at, pitch, length, level) {
    const bell = softened(out, at, pitch * 6, pitch * 2.5, 0.25)
    tone(bell, at, { wave: 'sawtooth', pitch: pitch * 0.96, to: pitch, glide: 0.03, attack: 0.016, hold: Math.min(length, 0.3) * 0.6, decay: 0.16, level: level * 0.55 })
    tone(out, at, { wave: 'triangle', pitch, attack: 0.016, hold: Math.min(length, 0.3) * 0.6, decay: 0.16, level: level * 0.6 })
  },
  // A double bass, plucked, with the thump of the string on the wood
  upright(out, at, pitch, length, level) {
    const body = softened(out, at, 1100, 240, 0.22)
    tone(body, at, { wave: 'triangle', pitch: pitch * 0.985, to: pitch, glide: 0.04, attack: 0.004, hold: length * 0.45, decay: 0.32, level })
    tone(out, at, { pitch, attack: 0.004, hold: length * 0.45, decay: 0.32, level: level * 0.45 })
    noise(out, at, { filter: 'bandpass', pitch: 1500, focus: 1.4, decay: 0.03, level: level * 0.12 })
  },

  kick(out, at, _pitch, _length, level) {
    tone(out, at, { pitch: 135, to: 46, glide: 0.09, attack: 0.002, decay: 0.3, level })
  },
  brush(out, at, _pitch, _length, level) {
    noise(out, at, { filter: 'bandpass', pitch: 2600, focus: 0.5, attack: 0.012, decay: 0.2, level })
  },
  snare(out, at, _pitch, _length, level) {
    noise(out, at, { filter: 'highpass', pitch: 1500, decay: 0.2, level: level * 0.7 })
    tone(out, at, { wave: 'triangle', pitch: 230, to: 160, glide: 0.05, decay: 0.12, level: level * 0.6 })
  },
  hat(out, at, _pitch, _length, level) {
    noise(out, at, { filter: 'highpass', pitch: 7500, decay: 0.07, level })
  },
  ride(out, at, _pitch, _length, level) {
    noise(out, at, { filter: 'highpass', pitch: 6800, decay: 0.3, level: level * 0.6 })
    for (const pitch of [3170, 4410]) tone(out, at, { wave: 'square', pitch, attack: 0.001, decay: 0.22, level: level * 0.09 })
  },
  tom(out, at, pitch, _length, level) {
    tone(out, at, { pitch: pitch * 1.5, to: pitch, glide: 0.06, attack: 0.002, decay: 0.32, level })
    noise(out, at, { filter: 'lowpass', pitch: 900, decay: 0.05, level: level * 0.35 })
  },
  woodblock(out, at, pitch, _length, level) {
    tone(out, at, { pitch, attack: 0.001, decay: 0.07, level })
    tone(out, at, { pitch: pitch * 2.6, attack: 0.001, decay: 0.03, level: level * 0.4 })
  },
  drip(out, at, _pitch, _length, level) {
    drop(out, at, 620 + Math.random() * 380, level, 0.07)
  },

  bird(out, at, _pitch, _length, level) {
    const pitch = 2700 + Math.random() * 700
    for (let i = 0; i < 3; i++) {
      tone(out, at + i * 0.13, { pitch: pitch * (1 + i * 0.05), to: pitch * 1.35, glide: 0.06, attack: 0.012, decay: 0.09, level })
    }
  },
  cricket(out, at, _pitch, _length, level) {
    for (let i = 0; i < 4; i++) tone(out, at + i * 0.045, { pitch: 4300, attack: 0.008, decay: 0.035, level })
  },
  creek(out, at, _pitch, length, level) {
    noise(out, at, { filter: 'bandpass', pitch: 500 + Math.random() * 300, focus: 0.8, attack: length * 0.4, decay: length * 1.4, level })
    for (let i = 0; i < 3; i++) drop(out, at + Math.random() * length, 350 + Math.random() * 500, level * 0.3, 0.06)
  },

  // The rest are a picture-house orchestra, for the opening

  /** Many players on one note, none of them quite in tune with the others. */
  strings(out, at, pitch, length, level) {
    const body = softened(out, at, Math.min(pitch * 6, 7000), Math.min(pitch * 4, 5000), length)
    const attack = Math.min(0.3, length * 0.35)
    for (const drift of [0.9955, 1, 1.0048]) {
      tone(body, at, { wave: 'sawtooth', pitch: pitch * drift, attack, hold: Math.max(0, length - attack), decay: 0.45, level: level * 0.34, vibrato: true })
    }
  },
  /** Bows that shiver on the string. */
  tremolo(out, at, pitch, length, level) {
    const shiver = out.context.createGain()
    const bow = out.context.createOscillator()
    const depth = out.context.createGain()
    shiver.gain.value = 0.6
    depth.gain.value = 0.4
    bow.type = 'triangle'
    bow.frequency.value = 13
    bow.connect(depth).connect(shiver.gain)
    bow.start(at)
    bow.stop(at + length + 0.5)
    shiver.connect(out)
    const body = softened(shiver, at, Math.min(pitch * 4, 6000), Math.min(pitch * 7, 9000), length)
    for (const drift of [0.996, 1.004]) {
      tone(body, at, { wave: 'sawtooth', pitch: pitch * drift, attack: Math.min(0.2, length * 0.3), hold: length * 0.7, decay: 0.3, level: level * 0.45 })
    }
  },
  /** Low strings, dug into with the bow. */
  chug(out, at, pitch, _length, level) {
    const body = softened(out, at, 1500, 280, 0.16)
    for (const drift of [0.994, 1.006]) tone(body, at, { wave: 'sawtooth', pitch: pitch * drift, attack: 0.006, hold: 0.02, decay: 0.17, level: level * 0.55 })
    tone(out, at, { pitch, attack: 0.006, decay: 0.2, level: level * 0.4 })
  },
  pizzicato(out, at, pitch, _length, level) {
    const body = softened(out, at, pitch * 8, pitch * 2, 0.12)
    tone(body, at, { wave: 'triangle', pitch, attack: 0.002, decay: ring(0.35, pitch), level })
    tone(body, at, { wave: 'sawtooth', pitch: pitch * 1.002, attack: 0.001, decay: 0.08, level: level * 0.35 })
  },
  /** Voices that sing nothing but "ah". */
  choir(out, at, pitch, length, level) {
    const attack = Math.min(0.45, length * 0.4)
    for (const [formant, focus, share] of [[760, 5, 1], [1180, 7, 0.7], [2850, 9, 0.28]]) {
      const mouth = out.context.createBiquadFilter()
      mouth.type = 'bandpass'
      mouth.frequency.value = formant
      mouth.Q.value = focus
      mouth.connect(out)
      for (const drift of [0.994, 1.006]) tone(mouth, at, { wave: 'sawtooth', pitch: pitch * drift, attack, hold: Math.max(0, length - attack), decay: 0.6, level: level * share, vibrato: true })
    }
  },
  /** Brass without a mute, which gets brighter as it gets louder. */
  horn(out, at, pitch, length, level) {
    const bell = out.context.createBiquadFilter()
    const bright = Math.min(pitch * 7, 6500)
    bell.type = 'lowpass'
    bell.frequency.setValueAtTime(pitch * 1.5, at)
    bell.frequency.linearRampToValueAtTime(bright, at + Math.min(0.09, length * 0.5))
    bell.frequency.linearRampToValueAtTime(bright * 0.55, at + length + 0.1)
    bell.connect(out)
    for (const drift of [0.997, 1.003]) {
      tone(bell, at, { wave: 'sawtooth', pitch: pitch * drift * 0.985, to: pitch * drift, glide: 0.03, attack: 0.02, hold: length * 0.8, decay: 0.16, level: level * 0.5, vibrato: true })
    }
  },
  timpani(out, at, pitch, _length, level) {
    tone(out, at, { pitch: pitch * 1.06, to: pitch, glide: 0.05, attack: 0.002, decay: 1, level })
    tone(out, at, { pitch: pitch * 1.5, attack: 0.002, decay: 0.45, level: level * 0.35 })
    noise(out, at, { filter: 'lowpass', pitch: 700, to: 120, decay: 0.12, level: level * 0.5 })
  },
  /** The music box. */
  celesta(out, at, pitch, _length, level) {
    tone(out, at, { pitch, attack: 0.002, decay: ring(2, pitch), level })
    tone(out, at, { pitch: pitch * 4.02, attack: 0.001, decay: 0.35, level: level * 0.22 })
    tone(out, at, { pitch: pitch * 6.7, attack: 0.001, decay: 0.06, level: level * 0.12 })
  },
  cymbal(out, at, _pitch, _length, level) {
    noise(out, at, { filter: 'highpass', pitch: 4200, decay: 2.4, level })
    noise(out, at, { filter: 'bandpass', pitch: 8200, focus: 0.9, decay: 1.1, level: level * 0.8 })
  },
} satisfies Record<string, Instrument>

export type InstrumentName = keyof typeof INSTRUMENTS
