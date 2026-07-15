// Tap / win sound effects played from short ORGANIC samples in /sfx/.
// No synthesis: a missing sample is a silent no-op (drop /sfx/tap.mp3 and
// /sfx/win.mp3 when ready). Volume is user-set via Settings; 0 means off.

let sfxVol = 0.7
const failed = new Set<string>()
const cache = new Map<string, HTMLAudioElement>()

export function setSfxVolume(v: number) {
  sfxVol = v
}

function base(name: string): HTMLAudioElement {
  let a = cache.get(name)
  if (!a) {
    a = new Audio(`/sfx/${name}.mp3`)
    a.preload = 'auto'
    a.addEventListener('error', () => failed.add(name), { once: true })
    cache.set(name, a)
  }
  return a
}

function play(name: string) {
  if (sfxVol <= 0 || failed.has(name)) return
  try {
    const a = base(name).cloneNode() as HTMLAudioElement
    a.volume = sfxVol
    void a.play().catch(() => {
      /* missing file / autoplay, stay silent */
    })
  } catch {
    /* no-op */
  }
}

/** Dry "tok" (wood / ceramic). */
export function playTap() {
  play('tap')
}

/** Soft chime. */
export function playWin() {
  play('win')
}
