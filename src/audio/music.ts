import { useSyncExternalStore } from 'react'

// Background music (plays during gameplay only) + ambient night bed (crickets,
// always on). The <audio> elements live at module scope so playback survives
// screen changes and the runId remount of GameScreen. Volumes are user-set via
// the Settings screen; 0 means silent. A tiny external store exposes "is music
// playing" so the equalizer renders reactively.

const TRACKS = [
  '/music/Hotaru1.mp3',
  '/music/Hotaru2.mp3',
  '/music/Hotaru3.mp3',
  '/music/Hotaru4.mp3',
]
const AMBIENT_SRC = '/sfx/ambient-night.mp3'
const FADE_STEP = 0.03
const FADE_MS = 80

let music: HTMLAudioElement | null = null
let ambient: HTMLAudioElement | null = null
let index = 0
let ambientVol = 0.65
let musicVol = 0.4
let musicActive = false // true only on the game screen
let started = false
let unlocked = false
let fadeTimer: number | null = null
let unlockInstalled = false

const listeners = new Set<() => void>()
let snapshot = { playing: false }

function emit() {
  snapshot = { playing: musicActive && !!music && !music.paused }
  for (const l of listeners) l()
}

function ensureMusic(): HTMLAudioElement {
  if (!music) {
    music = new Audio(TRACKS[index])
    music.preload = 'auto'
    music.loop = false
    music.addEventListener('ended', handleEnded)
  }
  return music
}

function ensureAmbient(): HTMLAudioElement {
  if (!ambient) {
    ambient = new Audio(AMBIENT_SRC)
    ambient.preload = 'auto'
    ambient.loop = true
    ambient.volume = ambientVol
  }
  return ambient
}

function clearFade() {
  if (fadeTimer !== null) {
    window.clearInterval(fadeTimer)
    fadeTimer = null
  }
}

function fadeInMusic() {
  const m = ensureMusic()
  clearFade()
  let v = 0
  m.volume = 0
  fadeTimer = window.setInterval(() => {
    v = Math.min(musicVol, v + FADE_STEP)
    m.volume = v
    if (v >= musicVol) clearFade()
  }, FADE_MS)
}

function playTrack() {
  const m = ensureMusic()
  m.src = TRACKS[index]
  m.currentTime = 0
  if (musicActive) {
    m.volume = 0
    m.play()
      .then(() => fadeInMusic())
      .catch(() => {})
  }
  emit()
}

function handleEnded() {
  index = (index + 1) % TRACKS.length
  playTrack()
}

function applyState() {
  if (!unlocked) return
  const a = ensureAmbient()
  a.volume = ambientVol
  if (a.paused) a.play().catch(() => {})
  if (musicActive) {
    // Create the music element only now, so its MP3 is not downloaded early.
    const m = ensureMusic()
    if (m.paused) {
      if (!started) {
        started = true
        m.volume = 0
        m.play()
          .then(() => fadeInMusic())
          .catch(() => {})
      } else {
        m.play().catch(() => {})
      }
    }
  } else if (music && !music.paused) {
    music.pause()
  }
  emit()
}

function onGesture() {
  if (unlocked) return
  unlocked = true
  removeUnlock()
  applyState()
}

function removeUnlock() {
  window.removeEventListener('pointerdown', onGesture)
  window.removeEventListener('keydown', onGesture)
  window.removeEventListener('touchstart', onGesture)
}

/** Arm one-shot gesture listeners so audio can start under autoplay policy. */
export function installUnlock() {
  if (unlockInstalled) return
  unlockInstalled = true
  window.addEventListener('pointerdown', onGesture, { passive: true })
  window.addEventListener('keydown', onGesture)
  window.addEventListener('touchstart', onGesture, { passive: true })
}

/** Live volume update from Settings (0..1 each). */
export function setVolumes(ambient_: number, music_: number) {
  ambientVol = ambient_
  musicVol = music_
  if (ambient) ambient.volume = ambientVol
  if (music && fadeTimer === null) music.volume = musicActive ? musicVol : 0
  emit()
}

/** Music plays only while active (the game screen). */
export function setMusicActive(active: boolean) {
  musicActive = active
  applyState()
}

/** Skip to the next music track. */
export function nextTrack() {
  index = (index + 1) % TRACKS.length
  playTrack()
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function getSnapshot() {
  return snapshot
}

export function useMusic() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
