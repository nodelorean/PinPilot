// Orchestration UI : boutons pilules à double pastille décalée & révélation progressive au défilement.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

const ORB_ARROW_SVG =
  '<svg class="btn__orb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

const REVEAL_SELECTOR = [
  'h1',
  'h2',
  'h3',
  '.eyebrow',
  '.banner__lead',
  '.inventory-head__lead',
  '.section-head > div > p',
  '.project-card',
  '.kit-card',
  '.idea-panel',
  '.progress-card',
  '.step-panel',
  '.code-card',
  '.viewer-panel',
  '[data-reveal]',
].join(', ')

const EXCLUDE_REVEAL_ANCESTOR = '.hero-scrolly, .site-header, .viewport__hud, .chat-panel, dialog'

function isArrowSvg(svg) {
  if (!svg) return false
  const html = svg.innerHTML || ''
  return html.includes('M5 12h14') || html.includes('M19 12H5')
}

export function enhancePillButtons(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  const buttons = []
  if (root instanceof Element && root.matches('.btn')) buttons.push(root)
  buttons.push(...root.querySelectorAll('.btn'))

  for (const btn of buttons) {
    if (btn.classList.contains('btn--no-orb') || btn.querySelector(':scope > .btn__orb')) continue

    const hasText = (btn.textContent || '').trim().length > 0
    if (!hasText) {
      btn.classList.add('btn--icon-only')
      btn.dataset.orbEnhanced = '1'
      continue
    }

    const orb = document.createElement('span')
    orb.className = 'btn__orb'
    orb.setAttribute('aria-hidden', 'true')

    const lastEl = btn.lastElementChild
    const trailingSvg = lastEl && lastEl.tagName.toLowerCase() === 'svg' ? lastEl : null
    const existingSvgs = [...btn.querySelectorAll('svg')]
    const hasLeadingSvg = existingSvgs.some((s) => s !== trailingSvg)
    const hasAnyArrow = existingSvgs.some(isArrowSvg)

    if (trailingSvg) {
      // Déplace l'icône existante dans la pastille pour éviter tout doublon visuel.
      orb.appendChild(trailingSvg)
      btn.classList.add('btn--has-orb', 'btn--orb-icon')
    } else if (!hasLeadingSvg && !hasAnyArrow) {
      orb.innerHTML = ORB_ARROW_SVG
      btn.classList.add('btn--has-orb', 'btn--orb-icon')
    } else {
      // Bouton possédant déjà une icône en tête : pastille sobre sans seconde flèche.
      orb.classList.add('btn__orb--node')
      btn.classList.add('btn--has-orb', 'btn--orb-node')
    }

    btn.appendChild(orb)
    btn.dataset.orbEnhanced = '1'
  }
}

let revealObserver = null
let safetyTimer = 0
let mutationFrame = 0

function isVisibleInViewport(el) {
  const rect = el.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return false
  return rect.top < window.innerHeight * 1.02 && rect.bottom > -20
}

function revealElement(el, delayMs = 0) {
  if (!el || el.classList.contains('is-revealed')) return
  if (delayMs > 0 && !reduceMotion.matches) {
    el.style.setProperty('--reveal-delay', `${Math.min(delayMs, 320)}ms`)
  } else {
    el.style.removeProperty('--reveal-delay')
  }
  el.classList.add('is-revealed')
  if (revealObserver) revealObserver.unobserve(el)
}

function shouldSkipReveal(el) {
  if (!(el instanceof HTMLElement)) return true
  if (el.closest(EXCLUDE_REVEAL_ANCESTOR)) return true
  const hiddenParent = el.closest('[hidden]')
  if (hiddenParent) return true
  return false
}

function ensureObserver() {
  if (revealObserver || typeof IntersectionObserver === 'undefined') return revealObserver
  revealObserver = new IntersectionObserver(
    (entries) => {
      let stagger = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        revealElement(entry.target, stagger * 45)
        stagger += 1
      }
    },
    { threshold: 0.05, rootMargin: '0px 0px -18px 0px' },
  )
  return revealObserver
}

export function scanReveals(root = document, { immediateVisible = true } = {}) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  const targets = []
  if (root instanceof HTMLElement && root.matches(REVEAL_SELECTOR)) targets.push(root)
  targets.push(...root.querySelectorAll(REVEAL_SELECTOR))

  if (reduceMotion.matches || typeof IntersectionObserver === 'undefined') {
    for (const el of targets) {
      if (shouldSkipReveal(el)) continue
      el.classList.add('is-revealed')
    }
    return
  }

  const io = ensureObserver()
  let immediateIndex = 0

  for (const el of targets) {
    if (shouldSkipReveal(el) || el.classList.contains('is-revealed')) continue
    if (!el.classList.contains('reveal-init')) {
      el.classList.add('reveal-init')
    }
    if (immediateVisible && isVisibleInViewport(el)) {
      const delay = Math.min(immediateIndex * 38, 220)
      immediateIndex += 1
      window.requestAnimationFrame(() => revealElement(el, delay))
    } else if (io) {
      io.observe(el)
    } else {
      revealElement(el, 0)
    }
  }
}

function flushVisibleSafetyNet() {
  window.clearTimeout(safetyTimer)
  safetyTimer = window.setTimeout(() => {
    const stuck = document.querySelectorAll('.reveal-init:not(.is-revealed)')
    for (const el of stuck) {
      if (shouldSkipReveal(el)) continue
      if (isVisibleInViewport(el) || el.getBoundingClientRect().top < window.innerHeight * 1.15) {
        revealElement(el, 0)
      }
    }
  }, 520)
}

function runPass() {
  enhancePillButtons(document)
  scanReveals(document)
  flushVisibleSafetyNet()
}

function schedulePass() {
  if (mutationFrame) return
  mutationFrame = window.requestAnimationFrame(() => {
    mutationFrame = 0
    runPass()
  })
}

function isIgnorableMutation(mutation) {
  if (mutation.type !== 'childList') return true
  const nodes = [...mutation.addedNodes]
  if (!nodes.length) return true
  return nodes.every((node) => {
    if (!(node instanceof Element)) return true
    return node.classList.contains('btn__orb') || node.classList.contains('btn__orb-icon')
  })
}

function initMotion() {
  runPass()

  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver((mutations) => {
      if (mutations.every(isIgnorableMutation)) return
      schedulePass()
    })
    mo.observe(document.body, { childList: true, subtree: true })
  }

  window.addEventListener('pinpilot:tabchange', () => {
    window.requestAnimationFrame(() => {
      runPass()
    })
  })

  window.addEventListener(
    'resize',
    () => {
      flushVisibleSafetyNet()
    },
    { passive: true },
  )

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      schedulePass()
    })
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion, { once: true })
} else {
  initMotion()
}
