import { useEffect, useRef } from 'react'

// Living fireflies on a canvas: small, vivid, with irregular (multi-frequency)
// trajectories. They breathe (fade in, glow, fade out) then respawn elsewhere.
// Depth via layers. Paused when the tab is hidden or reduced-motion is on.

interface Mote {
  x: number
  y: number
  r: number
  layer: number
  phase: number
  speed: number
  fx: number
  fy: number
  driftX: number
  driftY: number
  life: number
  maxLife: number
  baseAlpha: number
}

export function Fireflies() {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const cv = canvas
    const g = context

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const count = window.innerWidth < 560 ? 20 : 38
    const motes: Mote[] = []

    const rand = (a: number, b: number) => a + Math.random() * (b - a)

    function spawn(m: Mote, initial: boolean) {
      m.layer = Math.floor(rand(0, 3))
      m.x = rand(0, w || window.innerWidth)
      m.y = rand(0, h || window.innerHeight)
      m.r = (0.5 + m.layer * 0.7) * rand(0.7, 1.3)
      m.phase = rand(0, Math.PI * 2)
      m.speed = rand(0.4, 1.1) + m.layer * 0.15
      m.fx = rand(0.6, 1.6)
      m.fy = rand(0.6, 1.6)
      m.driftX = rand(-1, 1)
      m.driftY = rand(-1, -0.2)
      m.maxLife = rand(3, 7)
      m.life = initial ? rand(0, m.maxLife) : 0
      m.baseAlpha = 0.5 + m.layer * 0.28
    }

    for (let i = 0; i < count; i++) {
      const m = {} as Mote
      spawn(m, true)
      motes.push(m)
    }

    function resize() {
      w = window.innerWidth
      h = window.innerHeight
      cv.width = Math.floor(w * dpr)
      cv.height = Math.floor(h * dpr)
      cv.style.width = w + 'px'
      cv.style.height = h + 'px'
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let last = performance.now()
    let running = true

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      g.clearRect(0, 0, w, h)
      for (const m of motes) {
        m.life += dt
        if (m.life >= m.maxLife) spawn(m, false)
        m.phase += dt * m.speed
        const depth = 0.5 + m.layer * 0.4
        m.x +=
          (Math.sin(m.phase * m.fx) * 0.35 +
            Math.sin(m.phase * 2.7 + m.fy) * 0.14 +
            m.driftX * 0.1) *
          depth
        m.y +=
          (Math.cos(m.phase * m.fy * 0.8) * 0.22 +
            Math.sin(m.phase * 1.9) * 0.1 +
            m.driftY * 0.16) *
          depth
        if (m.x < -20) m.x = w + 20
        else if (m.x > w + 20) m.x = -20
        if (m.y < -20) m.y = h + 20
        else if (m.y > h + 20) m.y = -20

        const t = m.life / m.maxLife
        const env = Math.sin(Math.PI * t) // 0 -> 1 -> 0 across its life
        const twinkle = 0.7 + 0.3 * Math.sin(m.phase * 3.3)
        const alpha = m.baseAlpha * env * twinkle
        if (alpha <= 0.01) continue

        const glow = m.r * (2.4 + m.layer * 0.9)
        const grad = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, glow)
        grad.addColorStop(0, `rgba(255, 247, 220, ${Math.min(1, alpha * 1.4)})`)
        grad.addColorStop(0.35, `rgba(255, 202, 100, ${alpha * 0.5})`)
        grad.addColorStop(1, 'rgba(255, 190, 80, 0)')
        g.fillStyle = grad
        g.beginPath()
        g.arc(m.x, m.y, glow, 0, Math.PI * 2)
        g.fill()
      }
      if (running) raf = requestAnimationFrame(frame)
    }

    if (reduce) {
      running = false
      frame(performance.now())
    } else {
      raf = requestAnimationFrame(frame)
    }

    function onVis() {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (!reduce) {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={ref} className="fireflies" aria-hidden="true" />
}
