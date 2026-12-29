import { useEffect } from 'react'
import { INSTRUMENTS, rainfall } from './instruments'
import { getMixer, openMixerOnFirstPress, type Mixer } from './mixer'
import { BEATS_IN_BAR, chordNotes, frequency, pitchOf, readBar, type Song } from './notation'
import { isOff } from '../settings'

// Notes are handed over this many seconds early, so the music holds steady while a level is drawn
const AHEAD = 0.45
const CHECK_EVERY_MS = 50
// How much faster the music is by the end of a level
const SPEED_UP = 0.12
const FADE_SECONDS = 0.15
// How far from a beat still sounds like it was on it, in seconds. It has to allow for a slow frame or two.
const ON_THE_BEAT = 0.055
// Rain stays well behind the music
const RAIN_LEVEL = 0.05
const DROPS_PER_SECOND = 9

interface Band {
  song: Song
  out: GainNode
  /** One for each part, at its own volume and place. */
  stands: AudioNode[]
  isPlaying: boolean[]
  /** The next beat to play, and when. */
  beat: number
  at: number
}

let wanted: Song | undefined
let band: Band | undefined
let progress = 0
let reasonsToBeUnder = 0
let isRaining = false
let rain: ReturnType<typeof rainfall> | undefined

export const currentKey = () => wanted?.key ?? 'c4'

const secondsPerBeat = ({ bpm }: Song, progress: number) => 60 / (bpm * (1 + SPEED_UP * progress))

/**
 * How many beats of the music have gone by, so that the pictures can dance to it. It keeps count when the music is off, at
 * the same pace throughout: this counts from when the page opened, so any change of pace would move every beat so far.
 */
export function beatNow(): number {
  const mixer = getMixer()
  if (band && mixer) return band.beat - (band.at - mixer.context.currentTime) / secondsPerBeat(band.song, progress)
  return performance.now() / 1000 / (wanted ? secondsPerBeat(wanted, 0) : 0.5)
}

/** The notes of the chord being played, from its root up, for anyone who wants to join in. */
export function chordNow(low = 'c5'): number[] {
  if (!wanted) return chordNotes('C', pitchOf(low))
  // A song that is about to start hasn't got to its first beat yet
  const bar = Math.max(0, beatNow()) / BEATS_IN_BAR
  const { chords } = wanted
  const harmony = chords[Math.floor(bar) % chords.length].split(' ')
  return chordNotes(harmony[Math.floor((bar % 1) * harmony.length)], pitchOf(low))
}

/** Whether something happening now is in time with the music. */
export function isOnBeat(): boolean {
  if (!wanted) return false
  const beat = beatNow()
  return Math.abs(beat - Math.round(beat)) * secondsPerBeat(wanted, progress) < ON_THE_BEAT
}

/** How far the player is through the level, from 0 to 1. The music fills out and speeds up along the way. */
export function setMusicProgress(value: number) { progress = Math.min(1, value) }

/** The song for a screen, if it has one. It carries on without a break when the next screen has the same one. */
export function useSong(song: Song | undefined) {
  useEffect(() => {
    wanted = song
    progress = 0
  }, [song])
}

/** Muffles the music while something covers the game. */
export function useUnderwater(under = true) {
  useEffect(() => {
    if (!under) return
    reasonsToBeUnder++
    return () => { reasonsToBeUnder-- }
  }, [under])
}

/** The sound of rain while a level is open. It is muffled along with the music. */
export function useRain(raining: boolean) {
  useEffect(() => {
    if (!raining) return
    isRaining = true
    return () => { isRaining = false }
  }, [raining])
}

export function startAudio() {
  openMixerOnFirstPress()
  setInterval(() => {
    const mixer = getMixer()
    if (mixer) keepPlaying(mixer)
  }, CHECK_EVERY_MS)
}

function keepPlaying(mixer: Mixer) {
  mixer.setUnderwater(reasonsToBeUnder > 0)

  const now = mixer.context.currentTime
  if (isRaining) {
    rain ??= rainfall(mixer.music, now, RAIN_LEVEL)
    if (Math.random() < (DROPS_PER_SECOND * CHECK_EVERY_MS) / 1000) rain.patter(now + Math.random() * 0.05)
  } else if (rain) {
    rain.stop(now)
    rain = undefined
  }

  const song = isOff('sound') || isOff('music') ? undefined : wanted
  if (song !== band?.song) {
    if (band) fadeOut(band, now)
    band = song && takeStage(mixer, song, now + FADE_SECONDS)
  }
  if (!band) return

  // After a hold-up, carry on from here instead of rushing to catch up
  if (band.at < now) band.at = now + 0.05
  while (band.at < now + AHEAD) playBeat(band, progress)
}

function fadeOut({ out }: Band, now: number) {
  out.gain.setTargetAtTime(0, now, FADE_SECONDS / 3)
  setTimeout(() => out.disconnect(), 1000)
}

export function takeStage({ context, music }: Mixer, song: Song, at: number): Band {
  const out = context.createGain()
  out.connect(music)
  const stands = song.parts.map(({ volume, pan = 0 }) => {
    const stand = context.createGain()
    stand.gain.value = volume
    const place = context.createStereoPanner()
    place.pan.value = pan
    stand.connect(place).connect(out)
    return stand
  })
  return { song, out, stands, isPlaying: [], beat: 0, at }
}

export function playBeat(band: Band, progress: number) {
  const { song, stands, isPlaying, beat, at } = band
  const seconds = secondsPerBeat(song, progress)
  const bar = Math.floor(beat / BEATS_IN_BAR)
  const beatInBar = beat % BEATS_IN_BAR

  song.parts.forEach((part, i) => {
    // Wait for a new bar before joining in or dropping out
    if (beatInBar === 0) isPlaying[i] = progress >= (part.from ?? 0)
    if (!isPlaying[i]) return
    for (const note of readBar(song, part, bar)) {
      if (Math.floor(note.at) !== beatInBar) continue
      // Nobody plays every note exactly alike
      const touch = (note.at === 0 ? 1 : 0.9) - Math.random() * 0.12
      const start = at + (note.at - beatInBar) * seconds
      for (const pitch of note.pitches) {
        INSTRUMENTS[part.instrument](stands[i], start, frequency(pitch), note.length * seconds, touch)
      }
    }
  })

  band.beat++
  band.at += seconds
}
