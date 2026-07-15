import type { Cell, Grid } from './types'

/** Offsets flipped by one press: the cell itself + its 4 cardinal neighbours. */
export const CROSS: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

export function emptyGrid(size: number): Grid {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0 as Cell),
  )
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice())
}

/** Returns a NEW grid with (r,c) and its cardinal neighbours flipped. */
export function toggle(grid: Grid, r: number, c: number): Grid {
  const size = grid.length
  const next = cloneGrid(grid)
  for (const [dr, dc] of CROSS) {
    const tr = r + dr
    const tc = c + dc
    if (tr >= 0 && tr < size && tc >= 0 && tc < size) {
      next[tr][tc] = next[tr][tc] === 1 ? 0 : 1
    }
  }
  return next
}

export function isSolved(grid: Grid): boolean {
  return grid.every((row) => row.every((cell) => cell === 0))
}

export function litCount(grid: Grid): number {
  return grid.reduce(
    (sum, row) => sum + row.reduce<number>((a, cell) => a + cell, 0),
    0,
  )
}
