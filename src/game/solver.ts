import type { Grid } from './types'

/**
 * Lights Out is a linear system over GF(2): find a press vector x with
 * A·x = b (mod 2), where b is the lit pattern and A the cross-toggle matrix.
 * We Gaussian-eliminate, then scan the solution coset (2^nullity vectors) for
 * the minimum-weight one — i.e. the true "par" (fewest presses) of the puzzle.
 *
 * Each equation row is packed into a BigInt bitmask over the N = size² columns.
 */

const CROSS: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

/** Minimum-weight press vector that solves `grid`, or null if unsolvable. */
export function solve(grid: Grid): number[] | null {
  const n = grid.length
  const N = n * n
  const at = (r: number, c: number) => r * n + c

  const mask = new Array<bigint>(N).fill(0n)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const j = at(r, c)
      for (const [dr, dc] of CROSS) {
        const tr = r + dr
        const tc = c + dc
        if (tr >= 0 && tr < n && tc >= 0 && tc < n) {
          mask[at(tr, tc)] |= 1n << BigInt(j)
        }
      }
    }
  }

  const rhs = new Array<number>(N)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) rhs[at(r, c)] = grid[r][c]
  }

  // Gaussian elimination to reduced row echelon form.
  const where = new Array<number>(N).fill(-1)
  let row = 0
  for (let col = 0; col < N && row < N; col++) {
    let pivot = -1
    for (let k = row; k < N; k++) {
      if ((mask[k] >> BigInt(col)) & 1n) {
        pivot = k
        break
      }
    }
    if (pivot === -1) continue
    ;[mask[row], mask[pivot]] = [mask[pivot], mask[row]]
    ;[rhs[row], rhs[pivot]] = [rhs[pivot], rhs[row]]
    for (let k = 0; k < N; k++) {
      if (k !== row && ((mask[k] >> BigInt(col)) & 1n)) {
        mask[k] ^= mask[row]
        rhs[k] ^= rhs[row]
      }
    }
    where[col] = row
    row++
  }

  // Inconsistent row (0 = 1) ⇒ no solution exists.
  for (let k = 0; k < N; k++) {
    if (mask[k] === 0n && rhs[k] === 1) return null
  }

  // Particular solution: pivot vars take their rhs, free vars = 0.
  const base = new Array<number>(N).fill(0)
  for (let col = 0; col < N; col++) {
    if (where[col] !== -1) base[col] = rhs[where[col]]
  }

  const free: number[] = []
  for (let col = 0; col < N; col++) if (where[col] === -1) free.push(col)

  const popcount = (v: number[]) => v.reduce((a, x) => a + x, 0)

  // Scan the coset for the fewest presses. For our sizes nullity is tiny
  // (5×5 → 2, 4×4 → 4); guard against pathological blow-ups just in case.
  const k = free.length
  if (k > 20) return base

  const basis = free.map((f) => {
    const v = new Array<number>(N).fill(0)
    v[f] = 1
    for (let col = 0; col < N; col++) {
      if (where[col] !== -1 && ((mask[where[col]] >> BigInt(f)) & 1n)) v[col] = 1
    }
    return v
  })

  let best = base
  let bestWeight = popcount(base)
  for (let m = 1; m < 1 << k; m++) {
    const x = base.slice()
    for (let b = 0; b < k; b++) {
      if (m & (1 << b)) {
        const bv = basis[b]
        for (let col = 0; col < N; col++) x[col] ^= bv[col]
      }
    }
    const w = popcount(x)
    if (w < bestWeight) {
      bestWeight = w
      best = x
    }
  }
  return best
}

/** Fewest presses needed to solve `grid`, or null if unsolvable. */
export function minPresses(grid: Grid): number | null {
  const x = solve(grid)
  return x ? x.reduce((a, b) => a + b, 0) : null
}
