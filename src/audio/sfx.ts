// Sound effects from samples in /sfx/. A missing sample is a silent no-op.
// Volume is user-set via Settings (0 = off); each cue can also carry its own
// gain (the menu click is deliberately quiet). File names keep their spaces —
// encodeURIComponent handles the URL, and BASE_URL the GitHub Pages base.

const BASE = import.meta.env.BASE_URL
let sfxVol = 0.7
const failed = new Set<string>()
const cache = new Map<string, HTMLAudioElement>()

export function setSfxVolume(v: number) {
  sfxVol = v
}

function base(file: string): HTMLAudioElement {
  let a = cache.get(file)
  if (!a) {
    a = new Audio(`${BASE}sfx/${encodeURIComponent(file)}.mp3`)
    a.preload = 'auto'
    a.addEventListener('error', () => failed.add(file), { once: true })
    cache.set(file, a)
  }
  return a
}

function play(file: string, gain = 1) {
  if (sfxVol <= 0 || failed.has(file)) return
  try {
    const a = base(file).cloneNode() as HTMLAudioElement
    a.volume = Math.min(1, sfxVol * gain)
    void a.play().catch(() => {
      /* missing file / autoplay, stay silent */
    })
  } catch {
    /* no-op */
  }
}

/** Light switch flicking on — a cell lighting up. */
export function playSwitchOn() {
  play('Light Switch_ON')
}

/** Light switch flicking off — a cell going dark. */
export function playSwitchOff() {
  play('Light Switch_OFF')
}

/** Win chime (no asset yet → silent no-op). */
export function playWin() {
  play('win')
}
