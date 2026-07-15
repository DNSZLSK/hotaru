// Subtle parallax: exposes smoothed --px / --py (-1..1) on the document root,
// driven by pointer (desktop) or device tilt (mobile). CSS layers translate by
// different amounts to build depth. Disabled under reduced-motion.

let installed = false
let px = 0
let py = 0
let targetX = 0
let targetY = 0
let raf = 0

function tick() {
  px += (targetX - px) * 0.08
  py += (targetY - py) * 0.08
  const s = document.documentElement.style
  s.setProperty('--px', px.toFixed(4))
  s.setProperty('--py', py.toFixed(4))
  if (Math.abs(targetX - px) > 0.0015 || Math.abs(targetY - py) > 0.0015) {
    raf = window.requestAnimationFrame(tick)
  } else {
    raf = 0
  }
}

function ensureLoop() {
  if (!raf) raf = window.requestAnimationFrame(tick)
}

function onPointer(e: PointerEvent) {
  targetX = (e.clientX / window.innerWidth - 0.5) * 2
  targetY = (e.clientY / window.innerHeight - 0.5) * 2
  ensureLoop()
}

function onOrient(e: DeviceOrientationEvent) {
  const gx = (e.gamma ?? 0) / 30 // left-right tilt
  const gy = ((e.beta ?? 0) - 45) / 30 // front-back, centered on a natural hold
  targetX = Math.max(-1, Math.min(1, gx))
  targetY = Math.max(-1, Math.min(1, gy))
  ensureLoop()
}

export function installParallax() {
  if (installed) return
  installed = true
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('deviceorientation', onOrient, { passive: true })
}
