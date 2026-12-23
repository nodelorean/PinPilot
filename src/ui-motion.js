// Interactions globales légères :
// - Inclinaison 3D légère sous la souris + reflet lumineux sur les cartes (.tilt-card)
// - Scroll lissé Lenis sur desktop uniquement (clavier, ancres, modales et zones internes préservés)
// - Aucun fondu systématique sur chaque bloc ; respect strict de prefers-reduced-motion.
import Lenis from 'lenis'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = window.matchMedia('(pointer: fine)')

// 1. Inclinaison 3D légère & reflet spéculaire au survol sur les cartes
function initCardTilt() {
  if (reduceMotion.matches || !finePointer.matches) return

  let activeCard = null

  document.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target instanceof Element ? e.target.closest('.tilt-card') : null
      if (activeCard && activeCard !== card) {
        activeCard.style.setProperty('--rx', '0deg')
        activeCard.style.setProperty('--ry', '0deg')
        activeCard = null
      }
      if (!card) return
      activeCard = card

      const rect = card.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = (e.clientX - rect.left) / rect.width
      const py = (e.clientY - rect.top) / rect.height
      const rx = (0.5 - py) * 5.2
      const ry = (px - 0.5) * 6.0

      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
      card.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
      card.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
    },
    { passive: true },
  )

  document.addEventListener(
    'pointerleave',
    () => {
      if (!activeCard) return
      activeCard.style.setProperty('--rx', '0deg')
      activeCard.style.setProperty('--ry', '0deg')
      activeCard = null
    },
    { passive: true },
  )
}

// 2. Lenis sur desktop uniquement (désactivé sur mobile, tactile et prefers-reduced-motion)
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
  function raf(time) {
    lenis.raf(time)
    rafId = requestAnimationFrame(raf)
  }
  rafId = requestAnimationFrame(raf)

  // Pause automatique si l'onglet est caché
  document.addEventListener('visibilitychange', () => {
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
    const anyOpen = Boolean(document.querySelector('dialog[open]'))
    if (anyOpen) lenis.stop()
    else lenis.start()
  }
  const mo = new MutationObserver(syncDialogState)
  document.querySelectorAll('dialog').forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ['open'] }))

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
  initCardTilt()
  initDesktopLenis()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion, { once: true })
} else {
  initMotion()
}
