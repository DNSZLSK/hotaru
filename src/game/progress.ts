const KEY = 'hotaru:v3'

export interface Progress {
  unlocked: number // highest unlocked level id
  stars: Record<number, number> // levelId -> best stars (0..3)
  volAmbient: number // 0..1
  volMusic: number // 0..1
  volSfx: number // 0..1
}

function vol(v: unknown, def: number): number {
  return typeof v === 'number' && v >= 0 && v <= 1 ? v : def
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Progress>
      return {
        unlocked: typeof p.unlocked === 'number' ? p.unlocked : 1,
        stars: p.stars && typeof p.stars === 'object' ? (p.stars as Record<number, number>) : {},
        volAmbient: vol(p.volAmbient, 0.65),
        volMusic: vol(p.volMusic, 0.4),
        volSfx: vol(p.volSfx, 0.65),
      }
    }
  } catch {
    // corrupt / unavailable storage, fall through to defaults
  }
  return { unlocked: 1, stars: {}, volAmbient: 0.65, volMusic: 0.4, volSfx: 0.65 }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // ignore
  }
}

/** 3 stars at or under par, 2 within ~1.6x par, else 1. Any hint caps at 2. */
export function starsFor(moves: number, par: number, hints: number): number {
  let s = moves <= par ? 3 : moves <= Math.ceil(par * 1.6) ? 2 : 1
  if (hints > 0) s = Math.min(s, 2)
  return s
}
