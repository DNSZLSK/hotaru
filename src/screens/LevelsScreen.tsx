import { LEVELS } from '../game/levels'
import type { Progress } from '../game/progress'
import { Stars } from '../components/Stars'
import { playSwitchOff } from '../audio/sfx'

interface LevelsScreenProps {
  progress: Progress
  onPick: (id: number) => void
  onBack: () => void
}

export function LevelsScreen({ progress, onPick, onBack }: LevelsScreenProps) {
  return (
    <div className="screen levels-screen">
      <header className="header">
        <h2 className="screen-title">Niveaux</h2>
      </header>

      <div className="level-grid">
        {LEVELS.map((l) => {
          const locked = l.id > progress.unlocked
          const stars = progress.stars[l.id] ?? 0
          return (
            <button
              key={l.id}
              className="level-card"
              data-locked={locked ? 'true' : 'false'}
              disabled={locked}
              onClick={() => onPick(l.id)}
            >
              <span className="level-num">{locked ? '🔒' : l.id}</span>
              <span className="level-name">{l.name}</span>
              <Stars value={stars} size={13} />
            </button>
          )
        })}
      </div>

      <button
        className="btn"
        onClick={() => {
          playSwitchOff()
          onBack()
        }}
      >
        ← Menu
      </button>
    </div>
  )
}
