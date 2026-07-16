import { useEffect, useRef } from 'react'
import { playSwitchOn } from '../audio/sfx'
import { playSign, getSignEnvelope, primeSign } from '../audio/music'

interface MenuScreenProps {
  onPlay: () => void
  onLevels: () => void
  onHowto: () => void
  onSettings: () => void
  onEndless: () => void
}

export function MenuScreen({ onPlay, onLevels, onHowto, onSettings, onEndless }: MenuScreenProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // The neon sign buzzes now and then. We play the sample and drive the title's
  // opacity from the sample's own pre-baked amplitude envelope, frame for frame,
  // so the flicker matches the sound exactly. Random flicker until the bake lands.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Skip the Web Audio decode on touch devices — a heavy one-off on mobile
    // CPUs that can also glitch HTML audio; they get the light random flicker.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) primeSign()
    const set = (v: string) => {
      const el = titleRef.current
      if (el) el.style.opacity = v
    }
    let raf = 0
    let timer = 0

    const buzz = () => {
      const durMs = playSign()
      const sig = getSignEnvelope()
      const total = sig ? sig.env.length * sig.frameMs : durMs
      const start = performance.now()
      let lastStep = -1
      const tick = () => {
        const t = performance.now() - start
        if (t >= total) {
          set('1')
          timer = window.setTimeout(buzz, 9000 + Math.random() * 12000)
          return
        }
        if (sig) {
          const f = Math.min(sig.env.length - 1, Math.floor(t / sig.frameMs))
          // sign stays lit; each amplitude spike is a brief dark flicker-dip
          set((1 - 0.85 * Math.pow(sig.env[f], 0.5)).toFixed(3))
        } else {
          const s = Math.floor(t / 90)
          if (s !== lastStep) {
            lastStep = s
            set(Math.random() < 0.55 ? '1' : String(0.1 + Math.random() * 0.35))
          }
        }
        raf = requestAnimationFrame(tick)
      }
      tick()
    }

    timer = window.setTimeout(buzz, 2500 + Math.random() * 3500)
    return () => {
      window.clearTimeout(timer)
      if (raf) cancelAnimationFrame(raf)
      set('1')
    }
  }, [])

  // Menu buttons click on like a light switch.
  const click = (fn: () => void) => () => {
    playSwitchOn()
    fn()
  }

  return (
    <div className="screen menu-screen">
      <header className="header">
        <h1 className="title" ref={titleRef}>
          HOTARU<span className="kanji">蛍</span>
        </h1>
      </header>

      <nav className="menu-list" aria-label="Menu principal">
        <button className="menu-item primary" onClick={click(onPlay)}>
          Jouer
        </button>
        <button className="menu-item" onClick={click(onLevels)}>
          Niveaux
        </button>
        <button className="menu-item" onClick={click(onHowto)}>
          Comment jouer
        </button>
        <button className="menu-item" onClick={click(onSettings)}>
          Paramètres
        </button>
        <button className="menu-item ghost" onClick={click(onEndless)}>
          Mode infini ∞
        </button>
      </nav>

      {/* Light the sign casts down onto the buttons (additive) */}
      <div className="menu-light" aria-hidden="true" />
    </div>
  )
}
