import { useEffect, useRef } from 'react'

// The night scene, painted on one canvas — built to read like a photo of a
// firefly meadow: a deep blue-night sky, small crisp stars, an immense low moon
// just clearing the horizon, soft ground fog that fades INTO the sky (no cut),
// fireflies nestled in the vegetation, and — the real subject — tall grass and
// reeds as dense black foreground silhouettes framing the sides and bottom,
// swaying in the wind. Depth is parallax: far sky barely moves, near grass
// swings wide. Sprites are pre-rendered so a few hundred lights hold 60fps; the
// loop pauses when hidden and draws one still frame under reduced-motion.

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
  adv: boolean
}

interface Star {
  x: number
  y: number
  r: number
  phase: number
  twSpeed: number
}

interface Blade {
  x: number
  height: number
  width: number
  lean: number
  swayAmp: number
  swayPhase: number
  swaySpeed: number
  parallax: number
  fill: string
  front: boolean
}

type Stop = [number, string]

function makeSprite(size: number, stops: Stop[]): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [o, col] of stops) grad.addColorStop(o, col)
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

export function Scene() {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const cv = canvas
    const g = context

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 560 ? 1.5 : 2)
    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const small = window.innerWidth < 560

    const fireSprite = makeSprite(64, [
      [0, 'rgba(255,247,222,1)'],
      [0.32, 'rgba(255,201,98,0.55)'],
      [1, 'rgba(255,188,78,0)'],
    ])
    const starSprite = makeSprite(16, [
      [0, 'rgba(255,255,255,1)'],
      [0.3, 'rgba(210,224,255,0.4)'],
      [1, 'rgba(210,224,255,0)'],
    ])
    let w = 0
    let h = 0
    let horizon = 0
    let sky: CanvasGradient | null = null
    let ground: CanvasGradient | null = null
    const moon = { x: 0, y: 0, r: 0 }
    const stars: Star[] = []
    const motes: Mote[] = []
    let blades: Blade[] = []

    function spawnMote(m: Mote, initial: boolean) {
      m.layer = Math.floor(rand(0, 3))
      m.x = rand(0, w)
      if (m.adv) {
        // a rare wanderer that climbs slowly out of the grass into the sky
        m.y = horizon - rand(0, 24)
        m.maxLife = rand(9, 15)
        m.driftY = rand(-1, -0.4)
      } else {
        // nestled at stem height: near the edges they ride up the tall stems,
        // toward the centre they hug the low grass line — never floating in the
        // empty gap between the grass and the sky.
        const edge = Math.min(1, Math.abs(m.x / w - 0.5) * 2)
        const top = horizon - 16 - edge * h * 0.22
        m.y = top + Math.pow(Math.random(), 1.5) * (h - top)
        m.maxLife = rand(3.5, 8)
        m.driftY = rand(-0.5, 0.4)
      }
      m.r = (1.1 + m.layer * 0.8) * rand(0.7, 1.3)
      m.phase = rand(0, Math.PI * 2)
      m.speed = rand(0.4, 1.1) + m.layer * 0.15
      m.fx = rand(0.6, 1.6)
      m.fy = rand(0.6, 1.6)
      m.driftX = rand(-1, 1)
      m.life = initial ? rand(0, m.maxLife) : 0
      m.baseAlpha = 0.4 + m.layer * 0.14
    }

    function initMotes() {
      motes.length = 0
      const count = small ? 75 : 210
      for (let i = 0; i < count; i++) {
        const m = {} as Mote
        m.adv = i < 3 // 3 daredevils allowed above the horizon
        spawnMote(m, true)
        motes.push(m)
      }
    }

    function initStars() {
      stars.length = 0
      const count = small ? 85 : 150
      for (let i = 0; i < count; i++) {
        stars.push({
          x: rand(-20, w + 20),
          y: rand(-10, horizon - 20),
          r: rand(0.4, 1.5),
          phase: rand(0, Math.PI * 2),
          twSpeed: rand(0.6, 2.2),
        })
      }
    }

    function initBlades() {
      // Tall grass framing the scene: dense clumps at the left/right edges (and
      // a low fringe across the bottom), leaving an open clearing in the centre
      // for the sky, moon and menu. Edge blades are tall foreground; centre ones
      // stay short — that concentration is what frames the shot like the photo.
      blades = []
      // Dense reeds you're sitting IN — spread across the WHOLE width (the centre
      // is never empty), just a bit thicker at the two edges. Every blade rolls
      // its OWN length from a short-biased-but-long-tailed curve, so heights vary
      // a lot; the ceiling rises toward the edges (centre up to ~25% h, edges ~57%).
      const count = small ? 260 : 760
      for (let i = 0; i < count; i++) {
        const roll = Math.random()
        let x: number
        if (roll < 0.25) x = w * (Math.pow(Math.random(), 1.5) * 0.4)
        else if (roll < 0.5) x = w * (1 - Math.pow(Math.random(), 1.5) * 0.4)
        else x = rand(-20, w + 20)
        const edgeness = Math.min(1, Math.abs(x / w - 0.5) * 2)
        const front = Math.random() < 0.62
        const lenVar = Math.pow(Math.random(), 1.7)
        const reach = h * (0.05 + lenVar * (0.2 + edgeness * 0.32))
        blades.push({
          x,
          height: reach,
          width: rand(3, 7.5) * (front ? 1.2 : 0.85),
          lean: rand(-1, 1) * (10 + edgeness * 30),
          swayAmp: (rand(4, 11) + reach * 0.035) * (0.5 + edgeness * 0.7),
          swayPhase: rand(0, Math.PI * 2),
          swaySpeed: rand(0.3, 0.8),
          parallax: front ? rand(38, 62) : rand(22, 38),
          fill: front ? 'rgba(0,1,4,0.98)' : 'rgba(5,9,15,0.8)',
          front,
        })
      }
    }

    function layout(first: boolean) {
      w = window.innerWidth
      h = window.innerHeight
      horizon = Math.round(h * 0.66)
      cv.width = Math.floor(w * dpr)
      cv.height = Math.floor(h * dpr)
      cv.style.width = w + 'px'
      cv.style.height = h + 'px'
      g.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Deep blue night — never black-brown; a touch lighter toward the horizon
      // where the moon is rising.
      // One continuous vertical tone across the horizon — the sky's last stop is
      // the ground's first, so the haze is baked in and there is NO overlaid band
      // to leave a seam. The horizon just glows softly and fades both ways.
      sky = g.createLinearGradient(0, 0, 0, horizon)
      sky.addColorStop(0, '#081121')
      sky.addColorStop(0.5, '#0a1628')
      sky.addColorStop(0.82, '#0f1e33')
      sky.addColorStop(1, '#14243a')
      ground = g.createLinearGradient(0, horizon, 0, h)
      ground.addColorStop(0, '#14243a')
      ground.addColorStop(0.4, '#0a1322')
      ground.addColorStop(1, '#04070f')

      // Immense moon. Landscape: low, just clearing the horizon. Portrait: the
      // centred menu is wide, so lift it into the open sky above the menu instead
      // of leaving it hidden behind the buttons.
      moon.r = Math.max(90, Math.min(w, h) * 0.15)
      moon.x = w * 0.72
      moon.y = h > w ? h * 0.16 : horizon - moon.r * 0.62

      initStars()
      initBlades()
      if (first) initMotes()
    }

    function drawBlade(b: Blade, t: number, px: number) {
      const sway = Math.sin(t * b.swaySpeed + b.swayPhase) * b.swayAmp
      const off = b.lean + sway
      const bx = b.x + px * b.parallax
      const topY = h - b.height
      const midY = h - b.height * 0.5
      const midX = bx + off * 0.4
      const tipX = bx + off
      g.beginPath()
      g.moveTo(bx - b.width / 2, h + 4)
      g.quadraticCurveTo(midX - b.width * 0.18, midY, tipX, topY)
      g.quadraticCurveTo(midX + b.width * 0.18, midY, bx + b.width / 2, h + 4)
      g.closePath()
      g.fillStyle = b.fill
      g.fill()
    }

    function readVar(name: string): number {
      const v = parseFloat(document.documentElement.style.getPropertyValue(name))
      return Number.isFinite(v) ? v : 0
    }

    function render(t: number, dt: number) {
      const px = readVar('--px')
      const py = readVar('--py')

      // Sky
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.fillStyle = sky!
      g.fillRect(0, 0, w, horizon + 1)
      g.fillStyle = ground!
      g.fillRect(0, horizon, w, h - horizon)

      // Stars (small, crisp, additive) high in the sky
      g.globalCompositeOperation = 'lighter'
      for (const s of stars) {
        let a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twSpeed + s.phase))
        // stars close to the moon are washed out by its brightness
        const wash = Math.min(1, Math.hypot(s.x - moon.x, s.y - moon.y) / (moon.r * 2.6))
        a *= wash * wash
        if (a <= 0.01) continue
        const size = s.r * 4.5
        g.globalAlpha = a
        g.drawImage(starSprite, s.x + px * 6 - size / 2, s.y + py * 5 - size / 2, size, size)
      }
      g.globalAlpha = 1

      // Moon halo
      const mox = px * 10
      const moy = py * 7
      const halo = g.createRadialGradient(
        moon.x + mox, moon.y + moy, moon.r * 0.6,
        moon.x + mox, moon.y + moy, moon.r * 3.4,
      )
      halo.addColorStop(0, 'rgba(255,190,112,0.42)')
      halo.addColorStop(0.4, 'rgba(255,168,88,0.12)')
      halo.addColorStop(1, 'rgba(255,168,88,0)')
      g.fillStyle = halo
      g.fillRect(moon.x + mox - moon.r * 3.4, moon.y + moy - moon.r * 3.4, moon.r * 6.8, moon.r * 6.8)

      // Moon disc, softly shaded so it reads as a sphere, not a flat coin
      g.globalCompositeOperation = 'source-over'
      const mg = g.createRadialGradient(
        moon.x + mox - moon.r * 0.22, moon.y + moy - moon.r * 0.26, moon.r * 0.1,
        moon.x + mox, moon.y + moy, moon.r,
      )
      mg.addColorStop(0, '#ffe0a0')
      mg.addColorStop(0.6, '#f4ac52')
      mg.addColorStop(1, '#df8a34')
      g.beginPath()
      g.arc(moon.x + mox, moon.y + moy, moon.r, 0, Math.PI * 2)
      g.fillStyle = mg
      g.fill()

      // Dissolve the moon's base into the horizon mist, clipped to the disc so
      // the seamless background is never touched — the moon rises out of haze.
      g.save()
      g.beginPath()
      g.arc(moon.x + mox, moon.y + moy, moon.r, 0, Math.PI * 2)
      g.clip()
      const veil = g.createLinearGradient(0, moon.y + moy + moon.r * 0.1, 0, moon.y + moy + moon.r)
      veil.addColorStop(0, 'rgba(30,32,42,0)')
      veil.addColorStop(1, 'rgba(30,32,42,0.95)')
      g.fillStyle = veil
      g.fillRect(moon.x + mox - moon.r, moon.y + moy, moon.r * 2, moon.r)
      g.restore()

      // Moonlight warming the mist — a wide, soft amber radial centred on the moon
      // that tints the haze around it and ties the palette to the amber fireflies.
      // Transparent inside the disc so it never blows out the moon itself.
      g.globalCompositeOperation = 'lighter'
      const mglow = g.createRadialGradient(
        moon.x + mox, moon.y + moy, moon.r * 0.5,
        moon.x + mox, moon.y + moy, moon.r * 5,
      )
      mglow.addColorStop(0, 'rgba(255,172,86,0)')
      mglow.addColorStop(0.18, 'rgba(255,172,86,0.2)')
      mglow.addColorStop(1, 'rgba(255,150,70,0)')
      g.fillStyle = mglow
      g.fillRect(moon.x + mox - moon.r * 5, moon.y + moy - moon.r * 5, moon.r * 10, moon.r * 10)
      g.globalAlpha = 1

      // Back grass (behind the swarm)
      g.globalCompositeOperation = 'source-over'
      for (const b of blades) {
        if (!b.front) drawBlade(b, t, px)
      }

      // Fireflies — nestled in the grass, wandering, breathing in and out
      g.globalCompositeOperation = 'lighter'
      for (const m of motes) {
        m.life += dt
        if (m.life >= m.maxLife) spawnMote(m, false)
        m.phase += dt * m.speed
        const depth = 0.5 + m.layer * 0.4
        m.x +=
          (Math.sin(m.phase * m.fx) * 0.35 + Math.sin(m.phase * 2.7 + m.fy) * 0.14 + m.driftX * 0.1) *
          depth
        m.y +=
          (Math.cos(m.phase * m.fy * 0.8) * 0.22 + Math.sin(m.phase * 1.9) * 0.1 + m.driftY * 0.16) *
          depth
        if (m.x < -20) m.x = w + 20
        else if (m.x > w + 20) m.x = -20
        if (m.adv) {
          m.y -= 32 * dt // the daredevils climb slowly toward the stars
          if (m.y < -30) m.y = h + 20
        } else if (m.y < horizon - h * 0.26) m.y = horizon - h * 0.26
        else if (m.y > h + 10) m.y = h + 10

        const env = Math.sin(Math.PI * (m.life / m.maxLife))
        const twinkle = 0.7 + 0.3 * Math.sin(m.phase * 3.3)
        const alpha = m.baseAlpha * env * twinkle
        if (alpha <= 0.01) continue
        const size = m.r * (4 + m.layer * m.layer * 3.2)
        const ox = m.x + px * (16 + m.layer * 8)
        const oy = m.y + py * (12 + m.layer * 5)
        g.globalAlpha = Math.min(1, alpha)
        g.drawImage(fireSprite, ox - size / 2, oy - size / 2, size, size)
      }
      g.globalAlpha = 1

      // Front grass (in front of the swarm — fireflies nestle between the layers)
      g.globalCompositeOperation = 'source-over'
      for (const b of blades) {
        if (b.front) drawBlade(b, t, px)
      }
    }

    layout(true)
    window.addEventListener('resize', () => layout(false))

    let raf = 0
    let last = performance.now()
    let t = 0
    let running = true

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      render(t, dt)
      if (running) raf = requestAnimationFrame(frame)
    }

    if (reduce) {
      render(1.2, 0)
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
      window.removeEventListener('resize', () => layout(false))
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={ref} className="night-scene" aria-hidden="true" />
}
