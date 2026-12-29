// Interactions globales légères :
// - État de défilement sur <html> (voile noir pur + compression fluide du header sticky, zéro reflow)
// - Inclinaison 3D avec interpolation ressort amortie en rAF + suivi d'angle spéculaire (.tilt-card)
// - Micro-attraction magnétique (2–3 px) sur boutons principaux (.btn--accent / .btn--primary)
// - Révélation échelonnée IntersectionObserver (once: true, 35 ms × max 6) sur cartes
// - Scroll lissé Lenis sur desktop uniquement ; respect strict de prefers-reduced-motion.
import Lenis from 'lenis'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = window.matchMedia('(pointer: fine)')

// 1. État de défilement sur <html> + fil de progression global (compositor transform: scaleX)
function initScrollHeaderState() {
  const root = document.documentElement
  let lastScrolled = null
  let lastProgress = -1
  let rafId = 0

  const barWrap = document.createElement('div')
  barWrap.className = 'nyx-scroll-progress'
  barWrap.setAttribute('aria-hidden', 'true')
  const bar = document.createElement('span')
  bar.className = 'nyx-scroll-progress__bar'
  barWrap.appendChild(bar)
  if (document.body) document.body.appendChild(barWrap)

  const sync = () => {
    rafId = 0
    const y = window.scrollY
    const scrolled = y > 12
    if (scrolled !== lastScrolled) {
      lastScrolled = scrolled
      root.classList.toggle('is-scrolled', scrolled)
    }
    const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight)
    const p = Math.max(0, Math.min(1, y / maxScroll))
    if (Math.abs(p - lastProgress) > 0.002) {
      lastProgress = p
      bar.style.transform = `scaleX(${p.toFixed(4)})`
    }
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

// 2. Inclinaison 3D avec ressort amorti en rAF & reflet spéculaire + angle de bordure (.tilt-card)
function initCardTilt() {
  const settling = new Map()
  let activeCard = null
  let rafId = 0

  const ensureState = (card) => {
    let s = settling.get(card)
    if (!s) {
      s = { rx: 0, ry: 0, mx: 50, my: 50, angle: 132, trx: 0, try: 0, tmx: 50, tmy: 50, tangle: 132, active: false }
      settling.set(card, s)
    }
    return s
  }

  const applyVars = (card, s) => {
    card.style.setProperty('--rx', `${s.rx.toFixed(2)}deg`)
    card.style.setProperty('--ry', `${s.ry.toFixed(2)}deg`)
    card.style.setProperty('--mx', `${s.mx.toFixed(1)}%`)
    card.style.setProperty('--my', `${s.my.toFixed(1)}%`)
    card.style.setProperty('--rim-angle', `${s.angle.toFixed(1)}deg`)
  }

  const resetImmediate = (card, clearSpotlight = false) => {
    if (!card) return
    card.style.setProperty('--rx', '0deg')
    card.style.setProperty('--ry', '0deg')
    card.style.removeProperty('--rim-angle')
    if (clearSpotlight) {
      card.style.removeProperty('--mx')
      card.style.removeProperty('--my')
    }
    settling.delete(card)
  }

  const tick = () => {
    rafId = 0
    if (reduceMotion.matches || !finePointer.matches) {
      for (const card of [...settling.keys()]) resetImmediate(card, true)
      activeCard = null
      return
    }

    const k = 0.18
    let keepRunning = false

    for (const [card, s] of settling.entries()) {
      if (!card.isConnected) {
        settling.delete(card)
        continue
      }
      s.rx += (s.trx - s.rx) * k
      s.ry += (s.try - s.ry) * k
      s.mx += (s.tmx - s.mx) * k
      s.my += (s.tmy - s.my) * k
      s.angle += (s.tangle - s.angle) * k

      const done =
        Math.abs(s.trx - s.rx) < 0.02 &&
        Math.abs(s.try - s.ry) < 0.02 &&
        Math.abs(s.tmx - s.mx) < 0.1 &&
        Math.abs(s.tmy - s.my) < 0.1

      if (done) {
        s.rx = s.trx
        s.ry = s.try
        s.mx = s.tmx
        s.my = s.tmy
        s.angle = s.tangle
        applyVars(card, s)
        if (!s.active) settling.delete(card)
      } else {
        applyVars(card, s)
        keepRunning = true
      }
    }

    if (keepRunning) rafId = requestAnimationFrame(tick)
  }

  const kick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick)
  }

  const releaseActive = () => {
    if (!activeCard) return
    const s = settling.get(activeCard)
    if (s) {
      s.active = false
      s.trx = 0
      s.try = 0
      s.tangle = 132
      kick()
    }
    activeCard = null
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (reduceMotion.matches || !finePointer.matches) return
      const card = e.target instanceof Element ? e.target.closest('.tilt-card') : null
      if (activeCard && activeCard !== card) releaseActive()
      if (!card) return

      const rect = card.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))

      activeCard = card
      const s = ensureState(card)
      s.active = true
      s.tmx = px * 100
      s.tmy = py * 100
      s.trx = (0.5 - py) * 4.8
      s.try = (px - 0.5) * 5.6
      s.tangle = (Math.atan2(py - 0.5, px - 0.5) * 180) / Math.PI + 90
      kick()
    },
    { passive: true },
  )

  document.addEventListener('pointerleave', releaseActive, { passive: true })
  window.addEventListener('blur', releaseActive)

  reduceMotion.addEventListener?.('change', (e) => {
    if (!e.matches) return
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    for (const card of [...settling.keys()]) resetImmediate(card, true)
    activeCard = null
  })
}

// 3. Micro-attraction magnétique (2–3 px) sur boutons principaux (.btn--accent, .btn--primary)
function initMagneticButtons() {
  let activeBtn = null

  const clearBtn = (btn) => {
    if (!btn) return
    btn.style.removeProperty('--mag-x')
    btn.style.removeProperty('--mag-y')
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (reduceMotion.matches || !finePointer.matches) return
      const btn = e.target instanceof Element ? e.target.closest('.btn--accent:not(:disabled), .btn--primary:not(:disabled)') : null
      if (activeBtn && activeBtn !== btn) {
        clearBtn(activeBtn)
        activeBtn = null
      }
      if (!btn) return
      const rect = btn.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))
      activeBtn = btn
      btn.style.setProperty('--mag-x', `${(nx * 2.6).toFixed(2)}px`)
      btn.style.setProperty('--mag-y', `${(ny * 2.0).toFixed(2)}px`)
    },
    { passive: true },
  )

  const release = () => {
    if (!activeBtn) return
    clearBtn(activeBtn)
    activeBtn = null
  }

  document.addEventListener('pointerleave', release, { passive: true })
  window.addEventListener('blur', release)

  reduceMotion.addEventListener?.('change', (e) => {
    if (e.matches) release()
  })
}

// 4. Révélation échelonnée IntersectionObserver (once: true, 35 ms × max 6) sur cartes
let revealObserver = null

function getRevealObserver() {
  if (revealObserver || typeof IntersectionObserver === 'undefined') return revealObserver
  revealObserver = new IntersectionObserver(
    (entries) => {
      let batchIdx = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target
        revealObserver.unobserve(el)
        if (!el.classList.contains('nyx-reveal')) continue
        const stagger = Math.min(5, batchIdx++)
        el.style.setProperty('--reveal-i', String(stagger))
        el.classList.add('is-revealed')
        window.setTimeout(() => {
          el.classList.remove('nyx-reveal', 'is-revealed')
          el.style.removeProperty('--reveal-i')
        }, 440 + stagger * 35)
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -12px 0px' },
  )
  return revealObserver
}

export function observeCardReveals(root = document) {
  if (!root || reduceMotion.matches || typeof IntersectionObserver === 'undefined') return
  const observer = getRevealObserver()
  if (!observer) return
  const cards = root.querySelectorAll('.project-card, .part-card, .kit-card, .onboarding-card')
  cards.forEach((card) => {
    if (card.dataset.revealBound === '1') return
    card.dataset.revealBound = '1'
    card.classList.add('nyx-reveal')
    observer.observe(card)
  })
}

// 5. Lenis sur desktop uniquement (désactivé sur mobile, tactile et prefers-reduced-motion)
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
  initMagneticButtons()
  observeCardReveals(document)
  initDesktopLenis()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion, { once: true })
} else {
  initMotion()
}
