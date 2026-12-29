import type { Weather } from '../types'
import { DAY_INKS } from './palette'

/** How the weather changes the colours of a day. Colours are multiplied into the landscape, never into Willie or what is in his way. */
interface Light {
  sky: readonly [top: number, horizon: number]
  land: number
  /** From 0 to 1. */
  sun: number
  /** How far the sun has moved across the sky since the morning. */
  sunShift: number
  shadows: number
  /** How fast clouds go by, compared with a still day. */
  wind: number
  overcast: boolean
  wet: boolean
}

export const WEATHER: Record<Weather, Light> = {
  clear: { sky: [0xffffff, 0xffffff], land: 0xffffff, sun: 1, sunShift: 0, shadows: 1, wind: 1, overcast: false, wet: false },
  puddles: { sky: [0xeaf4ff, 0xf6fbff], land: 0xf0f7fc, sun: 1, sunShift: 40, shadows: 1, wind: 1, overcast: false, wet: true },
  breezy: { sky: [0xfff8f0, 0xffe9cb], land: 0xfff3df, sun: 1, sunShift: 80, shadows: 1, wind: 3.5, overcast: false, wet: false },
  cloudy: { sky: [0xc6ced9, 0xd6dae0], land: 0xd3dade, sun: 0.4, sunShift: 120, shadows: 0.7, wind: 2, overcast: true, wet: false },
  rain: { sky: [0x93a0b3, 0xb3bcc9], land: 0xb4c0cb, sun: 0, sunShift: 120, shadows: 0.5, wind: 2.5, overcast: true, wet: true },
}

/** How far rain moves sideways for every unit it falls. */
export const RAIN_SLANT = 0.62

/** One colour seen in the light of another. */
export const inLight = (color: number, light: number) =>
  [16, 8, 0].reduce((result, shift) => result | (Math.round((((color >> shift) & 255) * ((light >> shift) & 255)) / 255) << shift), 0)

// On a sky darker than this, white text stands out more than ink
const DARK = 0.24

/** Whether text on this sky should be white. */
export function hasDarkSky(day: number, weather: Weather = 'clear'): boolean {
  const light = WEATHER[weather].sky[0]
  const [r, g, b] = DAY_INKS[day].sky[0].map((value, i) => ((value / 255) * ((light >> (16 - 8 * i)) & 255) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < DARK
}
