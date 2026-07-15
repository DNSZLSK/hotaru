import { useCallback, useMemo, useReducer } from 'react'
import type { Grid } from '../game/types'
import { cloneGrid, isSolved, litCount, toggle } from '../game/grid'
import { generatePuzzle } from '../game/generator'
import { minPresses, solve } from '../game/solver'
import { LEVELS, buildPuzzle } from '../game/levels'

export type GameTarget =
  | { kind: 'level'; id: number }
  | { kind: 'endless'; size: number }

interface State {
  size: number
  initial: Grid
  grid: Grid
  history: Grid[]
  moves: number
  par: number
  won: boolean
  hintsUsed: number
  hintCell: [number, number] | null
  nonce: number // bumped on reset/load so the board can remount cleanly
}

type Action =
  | { type: 'tap'; r: number; c: number }
  | { type: 'undo' }
  | { type: 'reset' }
  | { type: 'hint' }

function build(target: GameTarget): State {
  let grid: Grid
  let par: number
  if (target.kind === 'level') {
    const def = LEVELS.find((l) => l.id === target.id) ?? LEVELS[0]
    const puzzle = buildPuzzle(def)
    grid = puzzle.grid
    par = puzzle.par
  } else {
    grid = generatePuzzle(target.size, target.size * 2)
    par = minPresses(grid) ?? 0
  }
  return {
    size: grid.length,
    initial: cloneGrid(grid),
    grid: cloneGrid(grid),
    history: [],
    moves: 0,
    par,
    won: false,
    hintsUsed: 0,
    hintCell: null,
    nonce: 0,
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'tap': {
      if (state.won) return state
      const grid = toggle(state.grid, action.r, action.c)
      return {
        ...state,
        grid,
        history: [...state.history, state.grid],
        moves: state.moves + 1,
        won: isSolved(grid),
        hintCell: null,
      }
    }
    case 'undo': {
      if (state.history.length === 0) return state
      const history = state.history.slice()
      const grid = history.pop() as Grid
      return { ...state, grid, history, moves: state.moves - 1, won: false, hintCell: null }
    }
    case 'reset':
      return {
        ...state,
        grid: cloneGrid(state.initial),
        history: [],
        moves: 0,
        won: false,
        hintCell: null,
        nonce: state.nonce + 1,
      }
    case 'hint': {
      if (state.won) return state
      const sol = solve(state.grid)
      if (!sol) return state
      const idx = sol.findIndex((v) => v === 1)
      if (idx === -1) return state
      const n = state.size
      return {
        ...state,
        hintCell: [Math.floor(idx / n), idx % n] as [number, number],
        hintsUsed: state.hintsUsed + 1,
      }
    }
    default:
      return state
  }
}

export function useHotaru(target: GameTarget) {
  const [state, dispatch] = useReducer(reducer, target, build)
  const tap = useCallback((r: number, c: number) => dispatch({ type: 'tap', r, c }), [])
  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const reset = useCallback(() => dispatch({ type: 'reset' }), [])
  const hint = useCallback(() => dispatch({ type: 'hint' }), [])
  const lit = useMemo(() => litCount(state.grid), [state.grid])
  return { ...state, lit, canUndo: state.history.length > 0, tap, undo, reset, hint }
}
