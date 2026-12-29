// Moteur de défilement Scrolltide unifié :
// - Une seule boucle requestAnimationFrame pour toute la page (Lenis + sections épinglées)
// - Fritsch-Carlson monotone cubic (createRemap) pour des paliers de lecture fluides
// - Respect strict de prefers-reduced-motion, visibilitychange et modales <dialog>
import Lenis from 'lenis'

export const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const range = (v, a, b) => clamp((v - a) / (b - a))
export const smoothstep = (t) => t * t * (3 - 2 * t)
export const easeOutCubic = (t) => 1 - (1 - t) ** 3

/**
 * Progression 0..1 dans une section haute dont l'enfant est position: sticky.
 */
export function pinProgress(el) {
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight || 1
  const span = Math.max(1, rect.height - vh)
  return { p: clamp(-rect.top / span), rect, vh }
}

/**
 * Courbe monotone cubique (Fritsch–Carlson) à travers des paires [u, secondes].
 * Garantit que le film ne recule jamais quand on défile vers le bas et permet des paliers nets.
 */
export function createRemap(beats) {
  const n = beats.length
  const xs = beats.map((b) => b[0])
  const ys = beats.map((b) => b[1])
  const d = []
  for (let i = 0; i < n - 1; i++) {
    d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]))
  }
  const m = new Array(n)
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (u) => {
    const x = clamp(u, xs[0], xs[n - 1])
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const h = Math.max(1e-6, xs[i + 1] - xs[i])
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1]
    )
  }
}

const subscribers = new Set()
let lenis = null
let rafId = 0
let started = false

export function getLenis() {
  return lenis
}

export function onFrame(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

/**
 * Pilote une section épinglée uniquement lorsqu'elle est visible et que sa progression bouge.
 */
export function drive(section, render) {
  let last = -1
  let forceNext = true

  const trigger = () => {
    forceNext = true
  }

  window.addEventListener('resize', trigger, { passive: true })
  window.addEventListener('pinpilot:tabchange', trigger)

  const unsub = onFrame((time) => {
    if (!section || section.hidden) return
    const { p, rect, vh } = pinProgress(section)
    if (rect.bottom < -80 || rect.top > vh + 80) return
    if (!forceNext && Math.abs(p - last) < 0.00004) return
    forceNext = false
    last = p
    render(p, rect, vh, time)
  })

  return () => {
    unsub()
    window.removeEventListener('resize', trigger)
    window.removeEventListener('pinpilot:tabchange', trigger)
  }
}

export function startScroll() {
  if (started) return () => {}
  started = true

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const finePointer = window.matchMedia('(pointer: fine)')

  const createLenis = () => {
    if (lenis || reduceMotion.matches || !finePointer.matches || window.innerWidth < 960) return
    lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      prevent: (node) =>
        Boolean(
          node.closest(
            'dialog[open], .chat-panel, .code, .table-wrap, .stepper, .viewport, .part-viewer__stage, select, textarea',
          ),
        ),
    })
    window.__pinpilotLenis = lenis
  }

  createLenis()

  let paused = false
  const loop = (time) => {
    if (paused) {
      rafId = 0
      return
    }
    lenis?.raf(time)
    subscribers.forEach((fn) => fn(time))
    rafId = requestAnimationFrame(loop)
  }
  rafId = requestAnimationFrame(loop)

  const syncDialogState = () => {
    if (!lenis) return
    const anyOpen = Boolean(document.querySelector('dialog[open]'))
    if (anyOpen) lenis.stop()
    else if (!document.hidden && !reduceMotion.matches) lenis.start()
  }

  const mo = new MutationObserver(syncDialogState)
  document.querySelectorAll('dialog').forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ['open'] }))

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      paused = true
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      lenis?.stop()
    } else {
      paused = false
      if (!reduceMotion.matches && !document.querySelector('dialog[open]')) lenis?.start()
      if (!rafId) rafId = requestAnimationFrame(loop)
    }
  })

  reduceMotion.addEventListener?.('change', (e) => {
    if (e.matches) {
      lenis?.destroy()
      lenis = null
      window.__pinpilotLenis = null
    } else {
      createLenis()
    }
  })

  return () => {
    paused = true
    if (rafId) cancelAnimationFrame(rafId)
    mo.disconnect()
    lenis?.destroy()
    lenis = null
    started = false
  }
}
