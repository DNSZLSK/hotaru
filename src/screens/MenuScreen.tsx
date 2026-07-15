import { useEffect, useRef } from 'react'

interface MenuScreenProps {
  onPlay: () => void
  onLevels: () => void
  onHowto: () => void
  onSettings: () => void
  onEndless: () => void
}

export function MenuScreen({ onPlay, onLevels, onHowto, onSettings, onEndless }: MenuScreenProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Real neon-sign flicker: a random hard micro-cut every 5 to 8 seconds,
  // sometimes a quick double. Driven in JS so the timing is not predictable.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0
    const set = (v: string) => {
      const el = titleRef.current
      if (el) el.style.opacity = v
    }
    const flick = () => {
      set('0.12')
      window.setTimeout(() => set('1'), 70)
      if (Math.random() < 0.45) {
        window.setTimeout(() => set('0.28'), 150)
        window.setTimeout(() => set('1'), 215)
      }
      timer = window.setTimeout(flick, 5000 + Math.random() * 3000)
    }
    timer = window.setTimeout(flick, 3500 + Math.random() * 3000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="screen menu-screen">
      {/* Far, out-of-focus lights in the night */}
      <div className="menu-bokeh" aria-hidden="true">
        <span className="bokeh" />
        <span className="bokeh" />
        <span className="bokeh" />
        <span className="bokeh" />
        <span className="bokeh" />
      </div>

      <header className="header">
        <h1 className="title" ref={titleRef}>
          HOTARU<span className="kanji">蛍</span>
        </h1>
        <p className="subtitle">Éteins les lucioles.</p>
      </header>

      <nav className="menu-list" aria-label="Menu principal">
        <button className="menu-item primary" onClick={onPlay}>
          Jouer
        </button>
        <button className="menu-item" onClick={onLevels}>
          Niveaux
        </button>
        <button className="menu-item" onClick={onHowto}>
          Comment jouer
        </button>
        <button className="menu-item" onClick={onSettings}>
          Paramètres
        </button>
        <button className="menu-item ghost" onClick={onEndless}>
          Mode infini ∞
        </button>
      </nav>

      {/* Light the sign casts down onto the buttons (additive) */}
      <div className="menu-light" aria-hidden="true" />
    </div>
  )
}
