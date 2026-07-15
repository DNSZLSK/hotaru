import type { Grid } from './types'
import { emptyGrid, isSolved, toggle } from './grid'

/** Deterministic PRNG (mulberry32): a given seed always yields the same puzzle. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Build a puzzle by pressing `scramble` DISTINCT random cells on a solved board.
 * Every position reachable from "all off" is solvable by construction, so this
 * guarantees solvability — no need to validate hand-authored grids.
 */
export function generatePuzzle(
  size: number,
  scramble: number,
  rng: () => number = Math.random,
): Grid {
  const target = Math.min(scramble, size * size)
  let grid = emptyGrid(size)
  const used = new Set<number>()

  while (used.size < target) {
    const r = Math.floor(rng() * size)
    const c = Math.floor(rng() * size)
    const key = r * size + c
    if (used.has(key)) continue
    used.add(key)
    grid = toggle(grid, r, c)
  }

  // A distinct-tap set can (very rarely) cancel back to all-off; nudge it once.
  if (isSolved(grid)) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!used.has(r * size + c)) return toggle(grid, r, c)
      }
    }
  }
  return grid
}
