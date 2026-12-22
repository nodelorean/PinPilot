// Scrollytelling 3D d'entrée haute performance (60 FPS, rendu à la demande, zéro reflow).
// Pilote la vue éclatée du robot Robonaut 2, les étiquettes flottantes et « Build it, don't buy it. ».
import './hero-scrolly.css'
import { createHeroExplodedScene, HERO_PARTS } from './hero-exploded-scene.js'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
const snapHalf = (v) => Math.round(v * 2) * 0.5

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
        <path class="hero-leader__line" d="" />
        <circle class="hero-leader__anchor-ring" cx="0" cy="0" r="5" />
        <circle class="hero-leader__anchor-core" cx="0" cy="0" r="2" />
        <circle class="hero-leader__end-dot" cx="0" cy="0" r="2.2" />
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
      <div class="hero-scrolly__canvas-wrap" id="hero-canvas-wrap">
        <canvas class="hero-scrolly__canvas" id="hero-canvas" aria-hidden="true"></canvas>
      </div>

      <div class="hero-scrolly__grid" aria-hidden="true"></div>

      <div class="hero-scrolly__intro" id="hero-intro-copy">
        <p class="hero-scrolly__eyebrow">
          <span class="hero-scrolly__eyebrow-dot" aria-hidden="true"></span>
          <span>ROBONAUT 2 · ARCHITECTURE 3D</span>
        </p>
        <h2 class="hero-scrolly__title">Explore chaque pièce.</h2>
      </div>

      <div class="hero-scrolly__skip-wrap">
        <button class="hero-scrolly__skip" type="button" data-hero-action="explore-montages">
          <span>Atelier</span>
          <span class="hero-scrolly__skip-arrow" aria-hidden="true">${DOWN_SVG}</span>
        </button>
      </div>

      <div class="hero-scrolly__rail" id="hero-rail" aria-hidden="true">
        <div class="hero-scrolly__rail-fill" id="hero-rail-fill"></div>
      </div>

      <div class="hero-scrolly__scroll-cue" id="hero-scroll-cue" aria-hidden="true">
        <span class="hero-scrolly__scroll-text">Scroll</span>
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
        <p class="hero-fallback__note">Mode studio allégé · vue éclatée</p>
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

  const canvasWrap = document.getElementById('hero-canvas-wrap')
  const canvas = document.getElementById('hero-canvas')
  const introCopy = document.getElementById('hero-intro-copy')
  const scrollCue = document.getElementById('hero-scroll-cue')
  const rail = document.getElementById('hero-rail')
  const railFill = document.getElementById('hero-rail-fill')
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
  const cardState = new Map()

  for (const p of HERO_PARTS) {
    const card = rootEl.querySelector(`[data-callout-id="${p.id}"]`)
    if (card) calloutEls.set(p.id, card)
    const grp = rootEl.querySelector(`[data-leader-id="${p.id}"]`)
    if (grp) {
      leaderEls.set(p.id, {
        group: grp,
        line: grp.querySelector('.hero-leader__line'),
        ring: grp.querySelector('.hero-leader__anchor-ring'),
        core: grp.querySelector('.hero-leader__anchor-core'),
        dot: grp.querySelector('.hero-leader__end-dot'),
      })
    }
    const chip = rootEl.querySelector(`[data-mobile-chip="${p.id}"]`)
    if (chip) mobileChipEls.set(p.id, chip)
    cardState.set(p.id, { visible: false })
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let sceneApi = null
  let rafId = 0
  let lastTime = performance.now()
  let inViewport = true
  let activeTab = !rootEl.hidden

  // Métriques DOM mises en cache hors boucle rAF (0 layout reflow pendant le scroll)
  let heroTop = 0
  let heroScrollSpan = 1
  let lastSvgBox = ''
  let lastOverlayP = -1
  let lastCardW = 0

  function measureMetrics() {
    if (rootEl.hidden) return
    const rect = rootEl.getBoundingClientRect()
    heroTop = rect.top + window.scrollY
    heroScrollSpan = Math.max(1, rootEl.offsetHeight - window.innerHeight)
  }

  function computeScrollProgress() {
    if (rootEl.hidden) return 0
    return clamp01((window.scrollY - heroTop) / heroScrollSpan)
  }

  function showFallback() {
    rootEl.classList.add('is-fallback')
    if (fallback) fallback.hidden = false
    if (canvasWrap) canvasWrap.style.display = 'none'
    if (introCopy) introCopy.style.display = 'none'
    if (scrollCue) scrollCue.style.display = 'none'
    if (leadersSvg) leadersSvg.style.display = 'none'
    if (mobileDock) mobileDock.style.display = 'none'
    if (finale) finale.style.display = 'none'
    if (rail) rail.style.display = 'none'
    const skipWrap = rootEl.querySelector('.hero-scrolly__skip-wrap')
    if (skipWrap) skipWrap.style.display = 'none'
    const calloutsWrap = document.getElementById('hero-callouts')
    if (calloutsWrap) calloutsWrap.style.display = 'none'
  }

  function requestTick() {
    if (!sceneApi || !activeTab || rootEl.hidden || !inViewport || document.hidden) return
    if (!rafId) {
      lastTime = performance.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  try {
    sceneApi = createHeroExplodedScene({
      canvas,
      container: canvasWrap,
      onLoadError: showFallback,
      onStateChange: requestTick,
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

  function updateCalloutsAndLeaders(p, anchors, vw, vh) {
    const isMobile = vw < 768
    if (mobileDock) {
      mobileDock.style.opacity = (1 - smoothstep(0.68, 0.78, p)).toFixed(3)
    }

    if (isMobile) {
      for (let i = 0; i < HERO_PARTS.length; i++) {
        const part = HERO_PARTS[i]
        const chip = mobileChipEls.get(part.id)
        const a = anchors[i]
        if (!chip || !a) continue
        const show = a.opacity > 0.25
        const st = cardState.get(part.id)
        if (st.visible !== show) {
          st.visible = show
          chip.classList.toggle('is-visible', show)
        }
      }
      return
    }

    const marginX = Math.max(20, Math.min(48, vw * 0.032))
    const cardW = Math.round(Math.min(256, Math.max(192, vw * 0.175)))
    const topBand = Math.max(146, vh * 0.2)
    const botBand = Math.max(88, vh * 0.14)
    const usableH = Math.max(250, vh - topBand - botBand)
    const slotStep = usableH / 2.2
    const estH = 76

    const svgBox = `0 0 ${vw} ${vh}`
    if (leadersSvg && svgBox !== lastSvgBox) {
      leadersSvg.setAttribute('viewBox', svgBox)
      lastSvgBox = svgBox
    }

    const widthChanged = cardW !== lastCardW
    if (widthChanged) lastCardW = cardW

    for (let i = 0; i < HERO_PARTS.length; i++) {
      const part = HERO_PARTS[i]
      const card = calloutEls.get(part.id)
      const leader = leaderEls.get(part.id)
      const a = anchors[i]
      const st = cardState.get(part.id)
      if (!card || !leader || !a) continue

      const alpha = a.visible ? a.opacity : 0
      if (alpha < 0.02) {
        if (st.visible) {
          st.visible = false
          card.style.opacity = '0'
          card.style.visibility = 'hidden'
          leader.group.setAttribute('opacity', '0')
        }
        continue
      }

      if (!st.visible) {
        st.visible = true
        card.style.visibility = 'visible'
      }
      if (widthChanged || !card.style.width) {
        card.style.width = `${cardW}px`
      }

      const targetCenterY = topBand + part.slot * slotStep + (part.slot === 1 ? 12 : 0)
      const clampedY = Math.max(topBand - 20, Math.min(vh - botBand - estH * 0.5, targetCenterY))
      const slideOffset = (1 - alpha) * (part.side === 'left' ? -14 : 14)

      const xCard = part.side === 'left' ? marginX + slideOffset : vw - marginX - cardW - 14 + slideOffset
      const yCard = clampedY - estH * 0.5

      card.style.transform = `translate3d(${snapHalf(xCard)}px, ${snapHalf(yCard)}px, 0)`
      card.style.opacity = alpha.toFixed(3)

      const endX = part.side === 'left' ? xCard + cardW : xCard
      const endY = clampedY
      const elbowX = part.side === 'left' ? endX + 24 : endX - 24
      const ax = Math.max(0, Math.min(vw, a.x))
      const ay = Math.max(0, Math.min(vh, a.y))
      const path = `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${elbowX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`

      leader.line.setAttribute('d', path)
      leader.ring.setAttribute('cx', ax.toFixed(1))
      leader.ring.setAttribute('cy', ay.toFixed(1))
      leader.core.setAttribute('cx', ax.toFixed(1))
      leader.core.setAttribute('cy', ay.toFixed(1))
      leader.dot.setAttribute('cx', endX.toFixed(1))
      leader.dot.setAttribute('cy', endY.toFixed(1))
      leader.group.setAttribute('opacity', (alpha * 0.88).toFixed(3))
    }
  }

  function updateOverlays(p) {
    if (Math.abs(p - lastOverlayP) < 0.0004) return
    lastOverlayP = p

    // En-tête minimaliste discret (s'efface dès les premiers pixels de scroll)
    if (introCopy) {
      const introAlpha = 1 - smoothstep(0.03, 0.14, p)
      introCopy.style.opacity = introAlpha.toFixed(3)
      introCopy.style.transform = `translate3d(0, ${snapHalf((1 - introAlpha) * -12)}px, 0)`
      introCopy.style.visibility = introAlpha > 0.01 ? 'visible' : 'hidden'
    }

    // Indicateur discret de scroll bas-centre
    if (scrollCue) {
      const cueAlpha = 1 - smoothstep(0.015, 0.08, p)
      scrollCue.style.opacity = cueAlpha.toFixed(3)
      scrollCue.style.transform = `translate3d(-50%, ${snapHalf((1 - cueAlpha) * 10)}px, 0)`
      scrollCue.style.visibility = cueAlpha > 0.01 ? 'visible' : 'hidden'
    }

    // Fil de progression ultra-discret sur le bord droit (0 lecture DOM)
    if (rail && railFill) {
      const railFade = 1 - smoothstep(0.84, 0.94, p)
      rail.style.opacity = (railFade * 0.42).toFixed(3)
      railFill.style.transform = `scaleY(${p.toFixed(4)})`
    }

    // Révélation typographique finale « Build it, don't buy it. »
    if (finale) {
      const vis = smoothstep(0.73, 0.82, p)
      finale.style.opacity = vis.toFixed(3)
      finale.style.visibility = vis > 0.01 ? 'visible' : 'hidden'
      finale.setAttribute('aria-hidden', vis > 0.5 ? 'false' : 'true')
      finale.classList.toggle('is-interactive', vis > 0.55)

      if (vis > 0.01) {
        if (finaleBadge) {
          const bT = smoothstep(0.75, 0.84, p)
          finaleBadge.style.opacity = bT.toFixed(3)
          finaleBadge.style.transform = `translate3d(0, ${snapHalf((1 - bT) * 14)}px, 0)`
        }

        for (let idx = 0; idx < finaleWords.length; idx++) {
          const wStart = 0.75 + idx * 0.022
          const wT = smoothstep(wStart, wStart + 0.085, p)
          finaleWords[idx].style.transform = `translate3d(0, ${((1 - wT) * 110).toFixed(1)}%, 0)`
          finaleWords[idx].style.opacity = wT.toFixed(3)
        }

        if (finaleSub) {
          const sT = smoothstep(0.83, 0.93, p)
          finaleSub.style.opacity = sT.toFixed(3)
          finaleSub.style.transform = `translate3d(0, ${snapHalf((1 - sT) * 14)}px, 0)`
        }

        if (finaleActions) {
          const aT = smoothstep(0.86, 0.95, p)
          finaleActions.style.opacity = aT.toFixed(3)
          finaleActions.style.transform = `translate3d(0, ${snapHalf((1 - aT) * 14)}px, 0)`
        }
      }
    }
  }

  function frame(now) {
    rafId = 0
    if (!activeTab || rootEl.hidden || !inViewport || document.hidden) return
    const dt = (now - lastTime) / 1000
    lastTime = now

    const res = sceneApi.tick(dt)
    if (res.rendered) {
      updateOverlays(res.progress)
      updateCalloutsAndLeaders(res.progress, res.anchors, res.width, res.height)
    }

    if (res.needsMoreFrames) {
      rafId = requestAnimationFrame(frame)
    }
  }

  const onScroll = () => {
    if (!activeTab || rootEl.hidden || !inViewport) return
    sceneApi.setProgress(computeScrollProgress())
    requestTick()
  }
  window.addEventListener('scroll', onScroll, { passive: true })

  const onResize = () => {
    measureMetrics()
    sceneApi.setProgress(computeScrollProgress())
    requestTick()
  }
  window.addEventListener('resize', onResize, { passive: true })

  let io = null
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        inViewport = Boolean(entries[0]?.isIntersecting)
        if (inViewport) {
          measureMetrics()
          sceneApi.setProgress(computeScrollProgress())
          requestTick()
        } else if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      },
      { threshold: 0.01 },
    )
    io.observe(rootEl)
  }

  const onTabChange = (e) => {
    const tab = e?.detail?.tab
    activeTab = tab === 'montages' && !rootEl.hidden
    if (activeTab) {
      measureMetrics()
      sceneApi.setProgress(computeScrollProgress())
      requestTick()
    } else if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }
  window.addEventListener('pinpilot:tabchange', onTabChange)

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    } else if (!document.hidden) {
      requestTick()
    }
  })

  // Initialisation immédiate
  measureMetrics()
  sceneApi.setProgress(computeScrollProgress())
  requestTick()
}

const mount = document.getElementById('hero-scrolly')
if (mount) {
  initHeroScrolly(mount)
}
