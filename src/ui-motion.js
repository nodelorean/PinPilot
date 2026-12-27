// Interactions globales légères :
// - État de défilement sur <html> (voile noir pur du header sticky, zéro reflow)
// - Inclinaison 3D légère sous la souris + reflet spéculaire sur les cartes (.tilt-card)
// - Scroll lissé Lenis sur desktop uniquement (clavier, ancres, modales et zones internes préservés)
// - Aucun fondu systématique sur chaque bloc ; respect strict de prefers-reduced-motion.
import Lenis from 'lenis'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = window.matchMedia('(pointer: fine)')

// 1. État de défilement sur <html> (pilote le voile noir pur du header sticky sans reflow)
function initScrollHeaderState() {
  const root = document.documentElement
  let lastScrolled = null
  let rafId = 0

  const sync = () => {
    rafId = 0
    const scrolled = window.scrollY > 12
    if (scrolled === lastScrolled) return
    lastScrolled = scrolled
    root.classList.toggle('is-scrolled', scrolled)
  }

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(sync)
  }

  sync()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  window.addEventListener('pageshow', sync)
  window.addEventListener('pinpilot:tabchange', schedule)
}

// 2. Inclinaison 3D légère & reflet spéculaire au survol sur les cartes
function initCardTilt() {
  let activeCard = null
  let pendingEvent = null
  let rafId = 0

  const resetCard = (card, clearSpotlight = false) => {
    if (!card) return
    card.style.setProperty('--rx', '0deg')
    card.style.setProperty('--ry', '0deg')
    if (clearSpotlight) {
      card.style.removeProperty('--mx')
      card.style.removeProperty('--my')
    }
  }

  const flush = () => {
    rafId = 0
    const e = pendingEvent
    pendingEvent = null
    if (!e || reduceMotion.matches || !finePointer.matches) return

    const card = e.target instanceof Element ? e.target.closest('.tilt-card') : null
    if (activeCard && activeCard !== card) {
      resetCard(activeCard)
      activeCard = null
    }
    if (!card) return
    activeCard = card

    const rect = card.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    const rx = (0.5 - py) * 4.8
    const ry = (px - 0.5) * 5.6

    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    card.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
    card.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (reduceMotion.matches || !finePointer.matches) return
      pendingEvent = e
      if (!rafId) rafId = requestAnimationFrame(flush)
    },
    { passive: true },
  )

  document.addEventListener(
    'pointerleave',
    () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      pendingEvent = null
      if (!activeCard) return
      resetCard(activeCard)
      activeCard = null
    },
    { passive: true },
  )

  window.addEventListener('blur', () => {
    if (!activeCard) return
    resetCard(activeCard)
    activeCard = null
  })

  reduceMotion.addEventListener?.('change', (e) => {
    if (!e.matches) return
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    pendingEvent = null
    if (activeCard) {
      resetCard(activeCard, true)
      activeCard = null
    }
  })
}

// 3. Lenis sur desktop uniquement (désactivé sur mobile, tactile et prefers-reduced-motion)
function initDesktopLenis() {
  if (reduceMotion.matches || !finePointer.matches || window.innerWidth < 960) return null

  const lenis = new Lenis({
    duration: 0.95,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1.0,
    prevent: (node) =>
      Boolean(
        node.closest(
          'dialog[open], .chat-panel, .code, .table-wrap, .stepper, .viewport, .part-viewer__stage, select, textarea',
        ),
      ),
  })

  let rafId = 0
  let stoppedForMotion = false
  function raf(time) {
    if (stoppedForMotion) return
    lenis.raf(time)
    rafId = requestAnimationFrame(raf)
  }
  rafId = requestAnimationFrame(raf)

  // Pause automatique si l'onglet est caché
  document.addEventListener('visibilitychange', () => {
    if (stoppedForMotion) return
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      lenis.stop()
    } else {
      lenis.start()
      if (!rafId) rafId = requestAnimationFrame(raf)
    }
  })

  // Pause quand une modale native <dialog> est ouverte
  const syncDialogState = () => {
    if (stoppedForMotion) return
    const anyOpen = Boolean(document.querySelector('dialog[open]'))
    if (anyOpen) lenis.stop()
    else lenis.start()
  }
  const mo = new MutationObserver(syncDialogState)
  document.querySelectorAll('dialog').forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ['open'] }))

  reduceMotion.addEventListener?.('change', (e) => {
    stoppedForMotion = e.matches
    if (e.matches) {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      lenis.stop()
    } else if (!document.hidden && !document.querySelector('dialog[open]')) {
      lenis.start()
      if (!rafId) rafId = requestAnimationFrame(raf)
    }
  })

  window.__pinpilotLenis = lenis
  return lenis
}

// Helper View Transitions (avec repli fluide immédiat si non supporté ou mouvement réduit)
export function withViewTransition(fn) {
  if (typeof fn !== 'function') return
  if (reduceMotion.matches || typeof document.startViewTransition !== 'function') {
    fn()
    return
  }
  try {
    document.startViewTransition(() => {
      fn()
    })
  } catch {
    fn()
  }
}

function initMotion() {
  initScrollHeaderState()
  initCardTilt()
  initDesktopLenis()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion, { once: true })
} else {
  initMotion()
}
