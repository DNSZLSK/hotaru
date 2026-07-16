import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Board } from '../components/Board'
import { Stars } from '../components/Stars'
import { Equalizer } from '../components/Equalizer'
import { useHotaru, type GameTarget } from '../hooks/useHotaru'
import { starsFor } from '../game/progress'
import { playSwitchOn, playSwitchOff, playWin } from '../audio/sfx'

const WIN_ADVANCE_MS = 2200

interface GameScreenProps {
  target: GameTarget
  title: string
  onExit: () => void
  onContinue: () => void
  onResult: (stars: number) => void
}

export function GameScreen({ target, title, onExit, onContinue, onResult }: GameScreenProps) {
  const game = useHotaru(target)
  const recorded = useRef(false)

  useEffect(() => {
    if (!game.won) {
      recorded.current = false
      return
    }
    playWin()
    if (target.kind === 'level' && !recorded.current) {
      recorded.current = true
      onResult(starsFor(game.moves, game.par, game.hintsUsed))
    }
  }, [game.won])

  const contRef = useRef(onContinue)
  useEffect(() => {
    contRef.current = onContinue
  })

  useEffect(() => {
    if (!game.won) return
    const id = window.setTimeout(() => contRef.current(), WIN_ADVANCE_MS)
    return () => window.clearTimeout(id)
  }, [game.won])

  const handleTap = (r: number, c: number) => {
    if (game.won) return
    // the tapped cell flips: play the switch that matches its new state
    if (game.grid[r][c] === 0) playSwitchOn()
    else playSwitchOff()
    game.tap(r, c)
  }

  const stars = starsFor(game.moves, game.par, game.hintsUsed)
  const litRatio = game.lit / (game.size * game.size)

  return (
    <div className="screen game-screen">
      <div className="game-top">
        <button
          className="icon-btn"
          onClick={() => {
            playSwitchOff()
            onExit()
          }}
          aria-label="Retour au menu"
        >
          ←
        </button>
        <span className="game-title">{title}</span>
        <Equalizer />
        <button
          className="icon-btn"
          onClick={game.hint}
          disabled={game.won}
          aria-label="Indice"
          title="Indice, surligne un bon coup (coûte une étoile)"
        >
          💡
        </button>
      </div>

      <div className="stats">
        <span className="stat">
          Coups <strong>{game.moves}</strong>
        </span>
        <span className="stat">
          Par <strong>{game.par}</strong>
        </span>
        <span className="stat">
          Restantes{' '}
          <strong data-done={game.lit === 0 ? 'true' : 'false'}>{game.lit}</strong>
        </span>
      </div>

      <div className="board-wrap" style={{ '--lit': litRatio } as CSSProperties}>
        <div className="board-glow" aria-hidden="true" />
        <Board grid={game.grid} won={game.won} hintCell={game.hintCell} onTap={handleTap} />
      </div>

      <div className="controls">
        <button className="btn" onClick={game.undo} disabled={!game.canUndo}>
          ↶ Annuler
        </button>
        <button className="btn" onClick={game.reset}>
          ⟳ Recommencer
        </button>
      </div>

      {game.won && (
        <div className="win" role="status">
          <Stars value={stars} size={30} />
          <p className="win-title">{stars === 3 ? 'Parfait ✨' : 'Résolu'}</p>
          <p className="win-sub">
            {game.moves} coup{game.moves > 1 ? 's' : ''} · par {game.par}
            {game.hintsUsed > 0
              ? ` · ${game.hintsUsed} indice${game.hintsUsed > 1 ? 's' : ''}`
              : ''}
          </p>
          <div className="win-actions">
            <button className="btn" onClick={game.reset}>
              Rejouer
            </button>
            <button className="btn primary" onClick={onContinue}>
              Passer →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
