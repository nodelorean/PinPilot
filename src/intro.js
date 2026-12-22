// Scrollytelling 3D d'entrée : remplace l'ancienne vidéo par une scène Three.js plein écran
// avec décomposition séquentielle au scroll, étiquettes flottantes Liquid Glass et transition
// finale vers le slogan « Build it, don't buy it ».
import './hero-scrolly.css'
import { createHeroExplodedScene, HERO_PARTS } from './hero-exploded-scene.js'

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

function snapHalf(v) {
  return Math.round(v * 2) * 0.5
}

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

const DOWN_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'

function buildMarkup() {
  const calloutsHtml = HERO_PARTS.map(
    (p) => `
      <article class="hero-callout hero-callout--${p.side}" data-callout-id="${p.id}" aria-hidden="true">
        <div class="hero-callout__head">
          <span class="hero-callout__num">${p.num}</span>
          <span class="hero-callout__rule"></span>
        </div>
        <h3 class="hero-callout__name">${p.name}</h3>
        <p class="hero-callout__spec">${p.spec}</p>
      </article>`,
  ).join('')

  const mobileChipsHtml = HERO_PARTS.map(
    (p) => `
      <div class="hero-mobile-chip" data-mobile-chip="${p.id}">
        <span class="hero-mobile-chip__num">${p.num}</span>
        <span class="hero-mobile-chip__name">${p.name}</span>
      </div>`,
  ).join('')

  const leadersSvgHtml = HERO_PARTS.map(
    (p) => `
      <g class="hero-leader" data-leader-id="${p.id}" opacity="0">
        <path class="hero-leader__glow" d="" />
        <path class="hero-leader__line" d="" />
        <circle class="hero-leader__anchor-ring" cx="0" cy="0" r="6" />
        <circle class="hero-leader__anchor-core" cx="0" cy="0" r="2.4" />
        <circle class="hero-leader__end-dot" cx="0" cy="0" r="2.6" />
      </g>`,
  ).join('')

  const fallbackCardsHtml = HERO_PARTS.map(
    (p) => `
      <div class="hero-fallback__card">
        <span class="hero-callout__num">${p.num}</span>
        <h3 class="hero-callout__name" style="margin-top:8px">${p.name}</h3>
        <p class="hero-callout__spec">${p.spec}</p>
      </div>`,
  ).join('')

  return `
    <div class="hero-scrolly__sticky" id="hero-scrolly-sticky">
      <div class="hero-scrolly__bg" aria-hidden="true">
        <div class="hero-scrolly__halo hero-scrolly__halo--center"></div>
        <div class="hero-scrolly__halo hero-scrolly__halo--top"></div>
        <div class="hero-scrolly__halo hero-scrolly__halo--bottom"></div>
        <div class="hero-scrolly__beam hero-scrolly__beam--one"></div>
        <div class="hero-scrolly__beam hero-scrolly__beam--two"></div>
        <div class="hero-scrolly__beam hero-scrolly__beam--three"></div>
        <div class="hero-scrolly__grid"></div>
      </div>

      <div class="hero-scrolly__canvas-wrap" id="hero-canvas-wrap">
        <canvas class="hero-scrolly__canvas" id="hero-canvas" aria-hidden="true"></canvas>
      </div>

      <div class="hero-scrolly__intro" id="hero-intro-copy">
        <p class="hero-scrolly__eyebrow">
          <span class="hero-scrolly__eyebrow-dot" aria-hidden="true"></span>
          <span>PINPILOT · STUDIO 3D</span>
        </p>
        <h2 class="hero-scrolly__title">Kit Arduino Uno R3</h2>
        <p class="hero-scrolly__lead">Fais défiler pour décomposer chaque composant et voir son câblage réel.</p>
      </div>

      <div class="hero-scrolly__skip-wrap">
        <button class="hero-scrolly__skip" type="button" data-hero-action="explore-montages">
          <span>Passer à l'atelier</span>
          <span class="hero-scrolly__skip-arrow" aria-hidden="true">${DOWN_SVG}</span>
        </button>
      </div>

      <aside class="hero-scrolly__gauge" aria-hidden="true">
        <span class="hero-scrolly__gauge-pct" id="hero-gauge-pct">00%</span>
        <div class="hero-scrolly__gauge-track">
          <div class="hero-scrolly__gauge-fill" id="hero-gauge-fill"></div>
          <div class="hero-scrolly__gauge-dot" id="hero-gauge-dot"></div>
          <div class="hero-scrolly__gauge-ticks">
            <span class="hero-scrolly__gauge-tick" style="top:10%" data-tick="0.1"></span>
            <span class="hero-scrolly__gauge-tick" style="top:32%" data-tick="0.32"></span>
            <span class="hero-scrolly__gauge-tick" style="top:56%" data-tick="0.56"></span>
            <span class="hero-scrolly__gauge-tick" style="top:78%" data-tick="0.78"></span>
          </div>
        </div>
        <span class="hero-scrolly__gauge-label">Vue</span>
      </aside>

      <div class="hero-scrolly__scroll-cue" id="hero-scroll-cue" aria-hidden="true">
        <span class="hero-scrolly__scroll-text">Défiler</span>
        <span class="hero-scrolly__scroll-line"></span>
      </div>

      <svg class="hero-scrolly__leaders" id="hero-leaders" aria-hidden="true" focusable="false">
        ${leadersSvgHtml}
      </svg>

      <div class="hero-scrolly__callouts" id="hero-callouts">
        ${calloutsHtml}
      </div>

      <div class="hero-scrolly__mobile-dock" id="hero-mobile-dock" aria-hidden="true">
        ${mobileChipsHtml}
      </div>

      <div class="hero-finale" id="hero-finale" aria-hidden="true">
        <div class="hero-finale__scrim" aria-hidden="true"></div>
        <p class="hero-finale__badge" id="hero-finale-badge">Atelier interactif · Sans soudure</p>
        <h2 class="hero-finale__headline" id="hero-finale-headline">
          <span class="hero-word hero-word--accent"><span>Build</span></span>
          <span class="hero-word hero-word--accent"><span>it,</span></span><br />
          <span class="hero-word hero-word--light"><span>don't</span></span>
          <span class="hero-word hero-word--light"><span>buy</span></span>
          <span class="hero-word hero-word--light"><span>it.</span></span>
        </h2>
        <p class="hero-finale__sub" id="hero-finale-sub">
          Apprends, assemble et câble chaque montage en 3D — sans soudure ni devinette.
        </p>
        <div class="hero-finale__actions" id="hero-finale-actions">
          <button class="hero-btn hero-btn--primary btn--no-orb" type="button" data-hero-action="explore-montages">
            <span class="hero-btn__label">Explorer les montages</span>
            <span class="hero-btn__pills" aria-hidden="true">
              <span class="hero-btn__pill-disc hero-btn__pill-disc--back"></span>
              <span class="hero-btn__pill-disc hero-btn__pill-disc--front">${ARROW_SVG}</span>
            </span>
          </button>
          <button class="hero-btn hero-btn--ghost btn--no-orb" type="button" data-hero-action="open-guide">
            <span class="hero-btn__label">Ouvrir le Guide 3D</span>
            <span class="hero-btn__pills" aria-hidden="true">
              <span class="hero-btn__pill-disc hero-btn__pill-disc--back"></span>
              <span class="hero-btn__pill-disc hero-btn__pill-disc--front">${ARROW_SVG}</span>
            </span>
          </button>
        </div>
      </div>

      <div class="hero-fallback" id="hero-fallback" hidden>
        <p class="hero-fallback__note">Mode studio allégé · aperçu du kit</p>
        <h2 class="hero-finale__headline">
          <span class="hero-word hero-word--accent"><span style="transform:none">Build</span></span>
          <span class="hero-word hero-word--accent"><span style="transform:none">it,</span></span><br />
          <span class="hero-word hero-word--light"><span style="transform:none">don't</span></span>
          <span class="hero-word hero-word--light"><span style="transform:none">buy</span></span>
          <span class="hero-word hero-word--light"><span style="transform:none">it.</span></span>
        </h2>
        <p class="hero-finale__sub" style="margin-top:16px">
          Apprends, assemble et câble chaque montage en 3D — sans soudure ni devinette.
        </p>
        <div class="hero-finale__actions">
          <button class="hero-btn hero-btn--primary btn--no-orb" type="button" data-hero-action="explore-montages">
            <span class="hero-btn__label">Explorer les montages</span>
            <span class="hero-btn__pills" aria-hidden="true">
              <span class="hero-btn__pill-disc hero-btn__pill-disc--back"></span>
              <span class="hero-btn__pill-disc hero-btn__pill-disc--front">${ARROW_SVG}</span>
            </span>
          </button>
        </div>
        <div class="hero-fallback__grid">${fallbackCardsHtml}</div>
      </div>

      <div class="hero-scrolly__seam" aria-hidden="true"></div>
    </div>
  `
}

function initHeroScrolly(rootEl) {
  rootEl.innerHTML = buildMarkup()

  const sticky = document.getElementById('hero-scrolly-sticky')
  const canvasWrap = document.getElementById('hero-canvas-wrap')
  const canvas = document.getElementById('hero-canvas')
  const introCopy = document.getElementById('hero-intro-copy')
  const scrollCue = document.getElementById('hero-scroll-cue')
  const gaugePct = document.getElementById('hero-gauge-pct')
  const gaugeFill = document.getElementById('hero-gauge-fill')
  const gaugeDot = document.getElementById('hero-gauge-dot')
  const ticks = [...rootEl.querySelectorAll('.hero-scrolly__gauge-tick')]
  const mobileDock = document.getElementById('hero-mobile-dock')
  const finale = document.getElementById('hero-finale')
  const finaleBadge = document.getElementById('hero-finale-badge')
  const finaleWords = [...rootEl.querySelectorAll('#hero-finale-headline .hero-word > span')]
  const finaleSub = document.getElementById('hero-finale-sub')
  const finaleActions = document.getElementById('hero-finale-actions')
  const fallback = document.getElementById('hero-fallback')
  const leadersSvg = document.getElementById('hero-leaders')

  const calloutEls = new Map()
  const leaderEls = new Map()
  const mobileChipEls = new Map()

  for (const p of HERO_PARTS) {
    const card = rootEl.querySelector(`[data-callout-id="${p.id}"]`)
    if (card) calloutEls.set(p.id, card)
    const grp = rootEl.querySelector(`[data-leader-id="${p.id}"]`)
    if (grp) {
      leaderEls.set(p.id, {
        group: grp,
        glow: grp.querySelector('.hero-leader__glow'),
        line: grp.querySelector('.hero-leader__line'),
        ring: grp.querySelector('.hero-leader__anchor-ring'),
        core: grp.querySelector('.hero-leader__anchor-core'),
        dot: grp.querySelector('.hero-leader__end-dot'),
      })
    }
    const chip = rootEl.querySelector(`[data-mobile-chip="${p.id}"]`)
    if (chip) mobileChipEls.set(p.id, chip)
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let sceneApi = null
  let rafId = 0
  let lastTime = performance.now()
  let inViewport = true
  let activeTab = !rootEl.hidden

  function showFallback() {
    rootEl.classList.add('is-fallback')
    if (fallback) fallback.hidden = false
    if (canvasWrap) canvasWrap.style.display = 'none'
    if (introCopy) introCopy.style.display = 'none'
    if (scrollCue) scrollCue.style.display = 'none'
    if (leadersSvg) leadersSvg.style.display = 'none'
    if (mobileDock) mobileDock.style.display = 'none'
    if (finale) finale.style.display = 'none'
    const skipWrap = rootEl.querySelector('.hero-scrolly__skip-wrap')
    if (skipWrap) skipWrap.style.display = 'none'
    const gauge = rootEl.querySelector('.hero-scrolly__gauge')
    if (gauge) gauge.style.display = 'none'
    const calloutsWrap = document.getElementById('hero-callouts')
    if (calloutsWrap) calloutsWrap.style.display = 'none'
  }

  try {
    sceneApi = createHeroExplodedScene({
      canvas,
      container: canvasWrap,
      onLoadError: showFallback,
    })
  } catch {
    sceneApi = null
  }

  if (!sceneApi) {
    showFallback()
    return
  }

  sceneApi.setReducedMotion(reduceMotion.matches)
  const onMotionChange = (e) => {
    if (sceneApi) sceneApi.setReducedMotion(e.matches)
  }
  reduceMotion.addEventListener?.('change', onMotionChange)

  function readScrollProgress() {
    if (rootEl.hidden) return 0
    const rect = rootEl.getBoundingClientRect()
    const total = Math.max(1, rootEl.offsetHeight - window.innerHeight)
    return clamp01(-rect.top / total)
  }

  // Placement net des étiquettes Liquid Glass dans deux colonnes latérales sans collision.
  function updateCalloutsAndLeaders(p, anchors, vw, vh) {
    const isMobile = vw < 768
    if (mobileDock) {
      mobileDock.style.opacity = String(1 - smoothstep(0.7, 0.8, p))
    }

    if (isMobile) {
      for (const part of HERO_PARTS) {
        const chip = mobileChipEls.get(part.id)
        if (!chip) continue
        const a = anchors.find((item) => item.id === part.id)
        chip.classList.toggle('is-visible', Boolean(a && a.opacity > 0.25))
      }
      return
    }

    const marginX = Math.max(20, Math.min(48, vw * 0.032))
    const cardW = Math.min(274, Math.max(194, vw * 0.19))
    const topBand = Math.max(150, vh * 0.2)
    const botBand = Math.max(92, vh * 0.14)
    const usableH = Math.max(260, vh - topBand - botBand)
    const slotStep = usableH / 2.2
    const estH = 82

    if (leadersSvg) {
      leadersSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`)
    }

    for (const part of HERO_PARTS) {
      const card = calloutEls.get(part.id)
      const leader = leaderEls.get(part.id)
      const a = anchors.find((item) => item.id === part.id)
      if (!card || !leader || !a) continue

      const alpha = a.visible ? a.opacity : 0
      if (alpha < 0.02) {
        card.style.opacity = '0'
        card.style.visibility = 'hidden'
        leader.group.setAttribute('opacity', '0')
        continue
      }

      const targetCenterY = topBand + part.slot * slotStep + (part.slot === 1 ? 14 : 0)
      const clampedY = Math.max(topBand - 24, Math.min(vh - botBand - estH * 0.5, targetCenterY))
      const slideOffset = (1 - alpha) * (part.side === 'left' ? -18 : 18)

      const xCard = part.side === 'left' ? marginX + slideOffset : vw - marginX - cardW - 22 + slideOffset
      const yCard = clampedY - estH * 0.5

      card.style.width = `${cardW}px`
      card.style.transform = `translate3d(${snapHalf(xCard)}px, ${snapHalf(yCard)}px, 0)`
      card.style.opacity = alpha.toFixed(3)
      card.style.visibility = 'visible'

      const endX = part.side === 'left' ? xCard + cardW : xCard
      const endY = clampedY
      const elbowX = part.side === 'left' ? endX + 26 : endX - 26
      const ax = Math.max(0, Math.min(vw, a.x))
      const ay = Math.max(0, Math.min(vh, a.y))
      const path = `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${elbowX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`

      leader.glow.setAttribute('d', path)
      leader.line.setAttribute('d', path)
      leader.ring.setAttribute('cx', ax.toFixed(1))
      leader.ring.setAttribute('cy', ay.toFixed(1))
      leader.core.setAttribute('cx', ax.toFixed(1))
      leader.core.setAttribute('cy', ay.toFixed(1))
      leader.dot.setAttribute('cx', endX.toFixed(1))
      leader.dot.setAttribute('cy', endY.toFixed(1))
      leader.group.setAttribute('opacity', (alpha * 0.94).toFixed(3))
    }
  }

  function updateOverlays(p) {
    const explodeGlobal = smoothstep(0.08, 0.72, p)
    const finaleBlend = smoothstep(0.75, 0.96, p)

    sticky.style.setProperty('--hs-explode', explodeGlobal.toFixed(3))
    sticky.style.setProperty('--hs-finale', finaleBlend.toFixed(3))

    // En-tête minimaliste visible à l'ouverture
    if (introCopy) {
      const introAlpha = 1 - smoothstep(0.1, 0.24, p)
      introCopy.style.opacity = introAlpha.toFixed(3)
      introCopy.style.transform = `translate3d(0, ${snapHalf((1 - introAlpha) * -14)}px, 0)`
      introCopy.style.visibility = introAlpha > 0.01 ? 'visible' : 'hidden'
    }

    // Indicateur de scroll bas-centre
    if (scrollCue) {
      const cueAlpha = 1 - smoothstep(0.03, 0.11, p)
      scrollCue.style.opacity = cueAlpha.toFixed(3)
      scrollCue.style.transform = `translate3d(-50%, ${snapHalf((1 - cueAlpha) * 14)}px, 0)`
      scrollCue.style.visibility = cueAlpha > 0.01 ? 'visible' : 'hidden'
    }

    // Jauge verticale droite
    if (gaugePct) gaugePct.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`
    if (gaugeFill) gaugeFill.style.transform = `scaleY(${p.toFixed(4)})`
    if (gaugeDot) {
      const trackH = gaugeFill?.parentElement?.clientHeight || 140
      gaugeDot.style.transform = `translate3d(-50%, ${snapHalf(p * trackH)}px, 0)`
    }
    for (const tick of ticks) {
      const thresh = Number(tick.dataset.tick || 0)
      tick.classList.toggle('is-active', p >= thresh)
    }

    // Révélation typographique finale « Build it, don't buy it. »
    if (finale) {
      const vis = smoothstep(0.74, 0.82, p)
      finale.style.opacity = vis.toFixed(3)
      finale.style.visibility = vis > 0.01 ? 'visible' : 'hidden'
      finale.setAttribute('aria-hidden', vis > 0.5 ? 'false' : 'true')
      finale.classList.toggle('is-interactive', vis > 0.55)

      if (finaleBadge) {
        const bT = smoothstep(0.76, 0.85, p)
        finaleBadge.style.opacity = bT.toFixed(3)
        finaleBadge.style.transform = `translate3d(0, ${snapHalf((1 - bT) * 18)}px, 0)`
      }

      finaleWords.forEach((span, idx) => {
        const wStart = 0.76 + idx * 0.022
        const wT = smoothstep(wStart, wStart + 0.085, p)
        span.style.transform = `translate3d(0, ${((1 - wT) * 112).toFixed(2)}%, 0)`
        span.style.opacity = wT.toFixed(3)
      })

      if (finaleSub) {
        const sT = smoothstep(0.84, 0.94, p)
        finaleSub.style.opacity = sT.toFixed(3)
        finaleSub.style.transform = `translate3d(0, ${snapHalf((1 - sT) * 18)}px, 0)`
      }

      if (finaleActions) {
        const aT = smoothstep(0.87, 0.96, p)
        finaleActions.style.opacity = aT.toFixed(3)
        finaleActions.style.transform = `translate3d(0, ${snapHalf((1 - aT) * 18)}px, 0)`
      }
    }
  }

  function frame(now) {
    rafId = 0
    if (!activeTab || rootEl.hidden || !inViewport || document.hidden) return
    const dt = (now - lastTime) / 1000
    lastTime = now

    sceneApi.setTargetProgress(readScrollProgress())
    const renderedP = sceneApi.render(dt)
    const { width: vw, height: vh } = sceneApi.getViewport()
    updateOverlays(renderedP)
    updateCalloutsAndLeaders(renderedP, sceneApi.getAnchorProjections(), vw, vh)

    rafId = requestAnimationFrame(frame)
  }

  function ensureRunning() {
    if (!activeTab || rootEl.hidden || !inViewport || document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      return
    }
    if (!rafId) {
      lastTime = performance.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  // Parallaxe souris doux
  const onPointerMove = (e) => {
    if (!activeTab || rootEl.hidden || !inViewport || reduceMotion.matches) return
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1
    sceneApi.setPointer(nx, ny)
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  // Mise en pause dès que la section quitte le viewport
  let io = null
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        inViewport = Boolean(entries[0]?.isIntersecting)
        ensureRunning()
      },
      { threshold: 0.01 },
    )
    io.observe(rootEl)
  }

  // Synchronisation avec la navigation par onglets (0 % GPU hors « Montages »)
  const onTabChange = (e) => {
    const tab = e?.detail?.tab
    activeTab = tab === 'montages' && !rootEl.hidden
    if (activeTab) {
      sceneApi.resize()
      sceneApi.setTargetProgress(readScrollProgress())
    }
    ensureRunning()
  }
  window.addEventListener('pinpilot:tabchange', onTabChange)

  document.addEventListener('visibilitychange', ensureRunning)

  // Premier rendu immédiat
  const initialP = readScrollProgress()
  sceneApi.setTargetProgress(initialP)
  const p0 = sceneApi.render(0.016)
  const vp0 = sceneApi.getViewport()
  updateOverlays(p0)
  updateCalloutsAndLeaders(p0, sceneApi.getAnchorProjections(), vp0.width, vp0.height)
  ensureRunning()
}

const mount = document.getElementById('hero-scrolly')
if (mount) {
  initHeroScrolly(mount)
}
