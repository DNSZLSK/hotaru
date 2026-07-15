import type { Grid } from './types'
import { generatePuzzle, mulberry32 } from './generator'
import { minPresses } from './solver'

export interface LevelDef {
  id: number
  name: string
  size: number
  seed: number
  scramble: number
}

/**
 * Curated progression. A level is stored as a reproducible SEED, never a raw
 * grid — so it is always solvable and its "par" is computed, not guessed.
 * Seeds can be tuned later to hit a target par per level.
 */
export const LEVELS: LevelDef[] = [
  { id: 1, name: 'Éveil', size: 4, seed: 1004006, scramble: 6 }, // par 2
  { id: 2, name: 'Lueur', size: 4, seed: 1000003, scramble: 3 }, // par 3
  { id: 3, name: 'Braise', size: 4, seed: 1000004, scramble: 4 }, // par 4
  { id: 4, name: 'Clairière', size: 4, seed: 1000005, scramble: 5 }, // par 5
  { id: 5, name: 'Rosée', size: 4, seed: 1000006, scramble: 6 }, // par 6
  { id: 6, name: 'Halo', size: 4, seed: 1002007, scramble: 7 }, // par 7
  { id: 7, name: 'Crépuscule', size: 5, seed: 1000003, scramble: 3 }, // par 3
  { id: 8, name: 'Tamis', size: 5, seed: 1000004, scramble: 4 }, // par 4
  { id: 9, name: 'Nuée', size: 5, seed: 1000006, scramble: 6 }, // par 6
  { id: 10, name: 'Brume', size: 5, seed: 1000007, scramble: 7 }, // par 7
  { id: 11, name: 'Écho', size: 5, seed: 1000008, scramble: 8 }, // par 8
  { id: 12, name: 'Lanterne', size: 5, seed: 1000010, scramble: 10 }, // par 10
  { id: 13, name: 'Minuit', size: 5, seed: 1000011, scramble: 11 }, // par 11
  { id: 14, name: 'Cendre', size: 5, seed: 1000012, scramble: 12 }, // par 12
  { id: 15, name: 'Reflet', size: 5, seed: 1013014, scramble: 14 }, // par 14
  { id: 16, name: 'Vertige', size: 5, seed: 1034015, scramble: 15 }, // par 15
  { id: 17, name: 'Silence', size: 6, seed: 1000003, scramble: 3 }, // par 3
  { id: 18, name: 'Filament', size: 6, seed: 1000007, scramble: 7 }, // par 7
  { id: 19, name: 'Abîme', size: 6, seed: 1000011, scramble: 11 }, // par 11
  { id: 20, name: 'Aurore', size: 6, seed: 1000015, scramble: 15 }, // par 15
  { id: 21, name: 'Ombre', size: 6, seed: 1000019, scramble: 19 }, // par 19
  { id: 22, name: 'Étincelle', size: 6, seed: 1000023, scramble: 23 }, // par 23
  { id: 23, name: 'Murmure', size: 6, seed: 1000027, scramble: 27 }, // par 27
  { id: 24, name: 'Dérive', size: 6, seed: 1000031, scramble: 31 }, // par 31
  { id: 25, name: 'Vestige', size: 6, seed: 1000035, scramble: 35 }, // par 35
  { id: 26, name: 'Éclipse', size: 7, seed: 1000003, scramble: 3 }, // par 3
  { id: 27, name: 'Constellation', size: 7, seed: 1000013, scramble: 13 }, // par 13
  { id: 28, name: 'Zénith', size: 7, seed: 1000025, scramble: 25 }, // par 25
  { id: 29, name: 'Faille', size: 7, seed: 1000035, scramble: 35 }, // par 35
  { id: 30, name: 'Nadir', size: 7, seed: 1000047, scramble: 47 }, // par 47
]

export interface Puzzle {
  grid: Grid
  size: number
  par: number
}

export function buildPuzzle(def: LevelDef): Puzzle {
  const grid = generatePuzzle(def.size, def.scramble, mulberry32(def.seed))
  const par = minPresses(grid) ?? def.scramble
  return { grid, size: def.size, par }
}
