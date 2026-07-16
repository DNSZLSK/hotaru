import { playSwitchOff } from '../audio/sfx'

type VolKey = 'volAmbient' | 'volMusic' | 'volSfx'

interface SliderProps {
  label: string
  value: number
  onChange: (v: number) => void
}

function Slider({ label, value, onChange }: SliderProps) {
  const pct = Math.round(value * 100)
  const fill = `linear-gradient(to right, var(--bulb) ${pct}%, rgba(255, 240, 214, 0.08) ${pct}%)`
  return (
    <label className="slider-row">
      <span className="slider-label">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="slider"
        style={{ background: fill }}
      />
      <span className="slider-val">{pct}</span>
    </label>
  )
}

interface SettingsScreenProps {
  volAmbient: number
  volMusic: number
  volSfx: number
  onChange: (key: VolKey, value: number) => void
  onBack: () => void
}

export function SettingsScreen({
  volAmbient,
  volMusic,
  volSfx,
  onChange,
  onBack,
}: SettingsScreenProps) {
  return (
    <div className="screen settings-screen">
      <header className="header">
        <h2 className="screen-title">Paramètres</h2>
      </header>

      <div className="settings-group">
        <p className="settings-heading">Sons</p>
        <Slider label="Ambiance" value={volAmbient} onChange={(v) => onChange('volAmbient', v)} />
        <Slider label="Musique" value={volMusic} onChange={(v) => onChange('volMusic', v)} />
        <Slider label="Effets" value={volSfx} onChange={(v) => onChange('volSfx', v)} />
      </div>

      <button
        className="btn"
        onClick={() => {
          playSwitchOff()
          onBack()
        }}
      >
        Retour
      </button>
    </div>
  )
}
