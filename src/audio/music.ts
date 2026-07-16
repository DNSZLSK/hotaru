import { useSyncExternalStore } from 'react'

// Background music (plays during gameplay only) + ambient night bed (crickets,
// always on). The <audio> elements live at module scope so playback survives
// screen changes and the runId remount of GameScreen. Volumes are user-set via
// the Settings screen; 0 means silent. A tiny external store exposes "is music
// playing" so the equalizer renders reactively.

// Asset URLs must carry Vite's base (/hotaru/ on GitHub Pages). These are plain
// runtime strings, so Vite never rewrites them the way it does index.html — we
// prefix BASE_URL by hand or they 404 under a non-root base (kills all audio).
const BASE = import.meta.env.BASE_URL
const TRACKS = [
  `${BASE}music/Hotaru1.mp3`,
  `${BASE}music/Hotaru2.mp3`,
  `${BASE}music/Hotaru3.mp3`,
  `${BASE}music/Hotaru4.mp3`,
]
const AMBIENT_SRC = `${BASE}sfx/ambient-night.mp3`
// The menu's neon sign — a looping buzz that plays only while the menu is shown.
const SIGN_SRC = `${BASE}sfx/${encodeURIComponent('Neon Light Flicker_menu')}.mp3`
const FADE_STEP = 0.03
const FADE_MS = 80

let music: HTMLAudioElement | null = null
let ambient: HTMLAudioElement | null = null
let sign: HTMLAudioElement | null = null
let signEnv: number[] | null = null // pre-baked amplitude envelope of the sign sample
let signFrameMs = 1000 / 60
let signBaking = false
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

function ensureSign(): HTMLAudioElement {
  if (!sign) {
    sign = new Audio(SIGN_SRC)
    sign.preload = 'auto'
    sign.loop = false
    sign.volume = ambientVol * 0.42
  }
  return sign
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
  if (sign) sign.volume = ambientVol * 0.42
  if (music && fadeTimer === null) music.volume = musicActive ? musicVol : 0
  emit()
}

/** Music plays only while active (the game screen). */
export function setMusicActive(active: boolean) {
  musicActive = active
  applyState()
}

/** Play the neon-sign sample once (an occasional menu buzz). Returns its length
 *  in ms so the title can flicker in sync for the whole sample. */
export function playSign(): number {
  const s = ensureSign()
  s.volume = ambientVol * 0.42
  try {
    s.currentTime = 0
  } catch {
    /* not seekable yet */
  }
  void s.play().catch(() => {})
  return Number.isFinite(s.duration) && s.duration > 0 ? s.duration * 1000 : 1400
}

// Decode the sign sample once and reduce it to a per-frame amplitude envelope
// (peak per ~1/60 s), normalised 0..1. Baked once, replayed forever — the title
// flicker reads straight from this array, no real-time analysis (mobile-safe).
async function bakeSignEnvelope(): Promise<void> {
  if (signEnv || signBaking) return
  signBaking = true
  try {
    const ctx = new AudioContext()
    const bytes = await (await fetch(SIGN_SRC)).arrayBuffer()
    const buffer = await ctx.decodeAudioData(bytes)
    void ctx.close()
    const data = buffer.getChannelData(0)
    const fps = 60
    const frames = Math.max(1, Math.ceil(buffer.duration * fps))
    const per = Math.max(1, Math.floor(data.length / frames))
    const env = new Array<number>(frames)
    let max = 0
    for (let f = 0; f < frames; f++) {
      let peak = 0
      const start = f * per
      const stop = Math.min(data.length, start + per)
      for (let i = start; i < stop; i++) {
        const v = data[i] < 0 ? -data[i] : data[i]
        if (v > peak) peak = v
      }
      env[f] = peak
      if (peak > max) max = peak
    }
    if (max > 0) for (let f = 0; f < frames; f++) env[f] = env[f] / max
    // Trim trailing silence (this sample flickers ~5 s then goes quiet ~7 s) so
    // the visual event ends when the zaps do instead of holding the title.
    let last = env.length - 1
    while (last > 0 && env[last] < 0.06) last--
    signEnv = env.slice(0, Math.min(env.length, last + 4))
    signFrameMs = 1000 / fps
  } catch {
    signEnv = null // decode/fetch failed → caller falls back to random flicker
  } finally {
    signBaking = false
  }
}

/** Kick off the one-time envelope bake (safe to call repeatedly). */
export function primeSign(): void {
  void bakeSignEnvelope()
}

/** The pre-baked sign envelope (null until the bake lands). */
export function getSignEnvelope(): { env: number[]; frameMs: number } | null {
  return signEnv ? { env: signEnv, frameMs: signFrameMs } : null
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
