import { useState } from 'react'
import type { Grid } from '../game/types'
import { emptyGrid, isSolved, toggle } from '../game/grid'
import { Board } from '../components/Board'
import { playSwitchOn, playSwitchOff, playWin } from '../audio/sfx'

const SIZE = 3
const CENTER: [number, number] = [1, 1]

const MESSAGES = [
  'Touche la luciole au centre. 👇',
  'Tu vois ? Sa case ET ses 4 voisines se sont inversées. Re-touche le centre pour tout éteindre.',
  'Voilà tout le jeu : éteindre chaque luciole. À toi de jouer !',
]

interface HowToScreenProps {
  onDone: () => void
  onBack: () => void
}

export function HowToScreen({ onDone, onBack }: HowToScreenProps) {
  const [grid, setGrid] = useState<Grid>(() => emptyGrid(SIZE))
  const [step, setStep] = useState(0)
  const done = step >= 2

  const tap = (r: number, c: number) => {
    if (done) return
    if (grid[r][c] === 0) playSwitchOn()
    else playSwitchOff()
    const next = toggle(grid, r, c)
    setGrid(next)
    if (step === 0) {
      setStep(1)
    } else if (step === 1 && isSolved(next)) {
      setStep(2)
      playWin()
    }
  }

  return (
    <div className="screen howto-screen">
      <header className="header">
        <h2 className="screen-title">Comment jouer</h2>
      </header>

      <p className="howto-msg" role="status">
        {MESSAGES[step]}
      </p>

      <Board grid={grid} won={done} hintCell={done ? null : CENTER} onTap={tap} />

      <div className="controls">
        {done ? (
          <button className="btn primary" onClick={onDone}>
            Jouer →
          </button>
        ) : (
          <button
            className="btn"
            onClick={() => {
              playSwitchOff()
              onBack()
            }}
          >
            Retour
          </button>
        )}
      </div>
    </div>
  )
}
