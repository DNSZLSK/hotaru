import type { CSSProperties } from 'react'
import type { Grid } from '../game/types'
import { Cell } from './Cell'

interface BoardProps {
  grid: Grid
  won: boolean
  hintCell: [number, number] | null
  onTap: (r: number, c: number) => void
}

export function Board({ grid, won, hintCell, onTap }: BoardProps) {
  const size = grid.length
  const style = { '--size': size } as CSSProperties

  return (
    <div className="board" style={style} data-won={won ? 'true' : 'false'}>
      {grid.map((row, r) =>
        row.map((cell, c) => {
          const isHint = !!hintCell && hintCell[0] === r && hintCell[1] === c
          return (
            <Cell
              key={`${r}-${c}`}
              on={cell === 1}
              disabled={won}
              hint={isHint}
              won={won}
              delay={(r + c) * 55}
              label={`Ligne ${r + 1}, colonne ${c + 1}, ${cell === 1 ? 'allumée' : 'éteinte'}`}
              onTap={() => onTap(r, c)}
            />
          )
        }),
      )}
    </div>
  )
}
