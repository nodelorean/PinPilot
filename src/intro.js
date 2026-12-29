// Accueil Scrollytelling Film Scrolltide (séquence d'images Remotion 168 frames @ 24 fps, 2 coupes d/m).
// - Zéro seek <video> : chaque frame décodée est un index de tableau peint en un drawImage sur <canvas>
// - Chargement coarse-to-fine (frame 0 + paliers clés puis pas 32 -> 16 -> 8 -> 4 -> 2 -> 1, 6 workers)
// - Courbe monotone cubique (Fritsch–Carlson) pour ralentir sur les chapitres clés et voyager entre eux
// - Une seule boucle rAF partagée avec Lenis via scroll-engine.js
import { clamp, createRemap, drive, easeOutCubic, range, smoothstep, startScroll } from './scroll-engine.js'

const BASE = import.meta.env.BASE_URL || '/'

const FPS = 24
const FRAME_COUNT = 168
const FILM_DURATION = (FRAME_COUNT - 1) / FPS // ~6.96 s

// Paliers de vitesse [progression_scroll, secondes_film]
// Chaque palier calme la caméra quand une carte éditoriale est affichée.
const FILM_BEATS = [
  [0.0, 0.0],
  [0.05, 0.25], // arrivée douce sur le robot éclaté
  [0.24, 1.45], // palier 01 · Tes pièces (callouts Arduino + Breadboard)
  [0.36, 2.55], // transition vers l'alignement
  [0.54, 4.15], // palier 02 · Assemblage guidé 3D
  [0.72, 5.65], // palier 03 · Mise sous tension & allumage des yeux
  [0.86, 6.75], // glissement caméra vers le cadrage éditorial final
  [1.0, FILM_DURATION], // arrêt net sur le robot illuminé
]

const filmTimeAt = createRemap(FILM_BEATS)

const CHAPTERS = [
  {
    code: '01',
    kicker: '01 · Tes pièces',
    title: 'Chaque composant trouve sa place.',
    sub: 'Breadboard 830 points, Arduino UNO, capteurs et fils Dupont : tout est repéré.',
    start: 0.04,
    peak: 0.14,
    holdEnd: 0.24,
    end: 0.33,
  },
  {
    code: '02',
    kicker: '02 · Assemblage guidé 3D',
    title: 'La coque se referme sur le circuit.',
    sub: 'Pose guidée verticale et câblage broche à broche sans collision ni soudure.',
    start: 0.33,
    peak: 0.43,
    holdEnd: 0.52,
    end: 0.61,
  },
  {
    code: '03',
    kicker: '03 · Mise sous tension',
    title: 'Prêt à prendre vie.',
    sub: 'Alimentation USB 5 V, code Arduino commenté et test en direct sur l’établi.',
    start: 0.59,
    peak: 0.68,
    holdEnd: 0.74,
    end: 0.81,
  },
]

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

const CHEVRON_SVG =
  '<svg class="hero-cue__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

const REPLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>'

function frameUrl(set, index) {
  return `${BASE}frames/${set}/f${String(index).padStart(3, '0')}.jpg`
}

function loadOrder(count, priority) {
  const seen = new Set()
  const order = []
  const push = (i) => {
    if (i < 0 || i >= count || seen.has(i)) return
    seen.add(i)
    order.push(i)
  }
  priority.forEach(push)
  for (let stride = 32; stride >= 1; stride >>= 1) {
    for (let i = 0; i < count; i += stride) push(i)
  }
  push(count - 1)
  return order
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onerror = () => reject(new Error(`Failed to load ${src}`))
    img.src = src
    if (typeof img.decode === 'function') {
      img.decode().then(
        () => resolve(img),
        () => (img.complete && img.naturalWidth > 0 ? resolve(img) : (img.onload = () => resolve(img))),
      )
    } else {
      img.onload = () => resolve(img)
    }
  })
}

function loadFrames(set, count, priority, onFrame) {
  const queue = loadOrder(count, priority)
  let cancelled = false

  const worker = async () => {
    while (!cancelled && queue.length) {
      const idx = queue.shift()
      try {
        const img = await loadImage(frameUrl(set, idx))
        if (!cancelled) onFrame(idx, img)
      } catch {
        // Une frame manquante laisse la frame voisine affichée sans clignoter.
      }
    }
  }

  const first = queue.shift()
  loadImage(frameUrl(set, first))
    .then((img) => {
      if (!cancelled) onFrame(first, img)
    })
    .catch(() => {})
    .finally(() => {
      if (cancelled) return
      for (let k = 0; k < 6; k++) worker()
    })

  return () => {
    cancelled = true
  }
}

function nearestFrame(frames, idx) {
  if (frames[idx]) return frames[idx]
  for (let d = 1; d < frames.length; d++) {
    if (idx - d >= 0 && frames[idx - d]) return frames[idx - d]
    if (idx + d < frames.length && frames[idx + d]) return frames[idx + d]
  }
  return null
}

function drawCover(ctx, img, w, h, fx = 0.5, fy = 0.5) {
  const iw = img.naturalWidth || 1920
  const ih = img.naturalHeight || 1080
  const s = Math.max(w / iw, h / ih)
  const dw = iw * s
  const dh = ih * s
  const dx = clamp(w / 2 - fx * dw, w - dw, 0)
  const dy = clamp(h / 2 - fy * dh, h - dh, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, dx, dy, dw, dh)
}

function buildMarkup({ skipIntro }) {
  const chaptersHtml = CHAPTERS.map(
    (c, i) => `
      <div class="hero-chapter" data-chapter="${i}">
        <span class="hero-chapter__kicker">${c.kicker}</span>
        <p class="hero-chapter__title">${c.title}</p>
        <p class="hero-chapter__sub">${c.sub}</p>
      </div>`,
  ).join('')
  const dotsHtml = CHAPTERS.map((_, i) => `<span class="hero-rail__dot" data-chapter-dot="${i}"></span>`).join('')

  return `
    <div class="hero-scrolly__sticky" id="hero-scrolly-sticky">
      ${
        skipIntro
          ? ''
          : `<div class="hero-intro-splash" id="hero-intro-splash" aria-hidden="true">
               <span class="hero-intro-splash__word">PinPilot</span>
             </div>`
      }

      <div class="hero-film-stage" id="hero-film-stage">
        <canvas class="hero-film-canvas" id="hero-film-canvas" aria-hidden="true"></canvas>
        <div class="hero-film-vignette" aria-hidden="true"></div>
      </div>

      <div class="hero-hud" id="hero-hud" aria-hidden="true">
        <span class="hero-hud__dot"></span>
        <span class="hero-hud__phase" id="hero-hud-phase">SEQ 01/03</span>
        <span class="hero-hud__sep">·</span>
        <span class="hero-hud__metric" id="hero-hud-frame">F 001/168</span>
        <span class="hero-hud__sep">·</span>
        <span class="hero-hud__metric" id="hero-hud-pct">00%</span>
      </div>

      <div class="hero-chapters" aria-hidden="true">${chaptersHtml}</div>

      <div class="hero-finale" id="hero-finale" aria-hidden="true">
        <div class="hero-finale__copy">
          <div class="hero-finale__top">
            <p class="hero-finale__brand">
              <span>PinPilot</span>
              <span class="hero-finale__eyes" aria-hidden="true">
                <span class="hero-finale__eye hero-finale__eye--cyan"></span>
                <span class="hero-finale__eye hero-finale__eye--violet"></span>
              </span>
            </p>
            <button class="hero-replay" type="button" data-hero-action="replay-intro" aria-label="Revoir l'animation d'intro">
              ${REPLAY_SVG}<span>Revoir</span>
            </button>
          </div>
          <h1 class="hero-finale__headline">
            <span class="hero-finale__line">Don’t buy it,</span>
            <span class="hero-finale__line">build it.</span>
          </h1>
          <p class="hero-finale__sub">
            Apprends, assemble et câble chaque montage en 3D — sans soudure ni devinette.
          </p>
          <div class="hero-finale__actions">
            <button class="btn btn--accent btn--lg" type="button" data-hero-action="explore-montages">
              <span>Voir les montages</span>${ARROW_SVG}
            </button>
            <button class="btn btn--ghost btn--lg" type="button" data-hero-action="open-guide">
              <span>Ouvrir le Guide 3D</span>
            </button>
          </div>
        </div>
      </div>

      <button class="hero-skip" id="hero-skip" type="button" data-hero-action="explore-montages">
        <span>Voir les montages</span>${ARROW_SVG}
      </button>

      <div class="hero-cue" id="hero-cue" aria-hidden="true">
        <span>Défiler</span>
        ${CHEVRON_SVG}
      </div>

      <div class="hero-rail-wrap" aria-hidden="true">
        <div class="hero-rail__dots">${dotsHtml}</div>
        <div class="hero-rail">
          <div class="hero-rail__fill" id="hero-rail-fill"></div>
        </div>
      </div>

      <div class="hero-apron" aria-hidden="true"></div>
    </div>
  `
}

function initHeroFilm(rootEl) {
  startScroll()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  const hasDeepLink = Boolean(window.location.search || window.location.hash)
  if (!hasDeepLink) {
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    } catch {
      /* ignore */
    }
    window.scrollTo(0, 0)
  }

  rootEl.classList.remove('is-static')
  rootEl.innerHTML = buildMarkup({ skipIntro: reduceMotion.matches })

  const canvas = document.getElementById('hero-film-canvas')
  const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null
  const finale = document.getElementById('hero-finale')
  const splash = document.getElementById('hero-intro-splash')
  const skipBtn = document.getElementById('hero-skip')
  const cue = document.getElementById('hero-cue')
  const railFill = document.getElementById('hero-rail-fill')
  const hud = document.getElementById('hero-hud')
  const hudPhase = document.getElementById('hero-hud-phase')
  const hudFrame = document.getElementById('hero-hud-frame')
  const hudPct = document.getElementById('hero-hud-pct')
  const chapterEls = [...rootEl.querySelectorAll('[data-chapter]')]
  const chapterDots = [...rootEl.querySelectorAll('[data-chapter-dot]')]

  // Splash court (< 650 ms), skippable et levé dès que la frame 0 est peinte
  const dismissSplash = () => {
    if (!splash || splash.classList.contains('is-done')) return
    splash.classList.add('is-done')
    window.setTimeout(() => splash.remove(), reduceMotion.matches ? 0 : 420)
  }
  if (splash) {
    const splashTimer = window.setTimeout(dismissSplash, 560)
    splash.addEventListener('click', () => {
      window.clearTimeout(splashTimer)
      dismissSplash()
    })
    reduceMotion.addEventListener?.('change', (e) => {
      if (e.matches) {
        window.clearTimeout(splashTimer)
        splash.remove()
      }
    })
  }

  // Choix automatique de la coupe portrait ('m') ou paysage ('d')
  const pickSet = () => (window.innerWidth / Math.max(1, window.innerHeight) < 0.82 ? 'm' : 'd')
  let activeSet = pickSet()
  let frames = new Array(FRAME_COUNT)
  let cancelLoad = null
  let currentFrameIndex = 0
  let lastPaintedImg = null

  function sizeCanvas() {
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      lastPaintedImg = null
    }
  }

  function paintFrame(idx, force = false) {
    if (!ctx || !canvas) return
    const img = nearestFrame(frames, idx)
    if (!img) return
    if (!force && img === lastPaintedImg) return
    lastPaintedImg = img
    drawCover(ctx, img, canvas.width, canvas.height, 0.5, 0.5)
  }

  function startLoadingSet(set) {
    if (cancelLoad) cancelLoad()
    activeSet = set
    frames = new Array(FRAME_COUNT)
    lastPaintedImg = null
    const priority = [0, 18, 48, 84, 120, 152, FRAME_COUNT - 1]
    cancelLoad = loadFrames(set, FRAME_COUNT, priority, (idx, img) => {
      frames[idx] = img
      if (idx === 0) {
        paintFrame(currentFrameIndex, true)
      } else if (idx === currentFrameIndex) {
        paintFrame(currentFrameIndex, true)
      }
    })
  }

  sizeCanvas()
  startLoadingSet(activeSet)

  if (canvas && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      sizeCanvas()
      const nextSet = pickSet()
      if (nextSet !== activeSet) {
        startLoadingSet(nextSet)
      } else {
        paintFrame(currentFrameIndex, true)
      }
    }).observe(canvas)
  }

  let lastHudPhase = ''
  let lastHudFrame = -1
  let lastHudPct = -1

  function renderAt(p) {
    if (p > 0.01) dismissSplash()

    // 1. Frame de film pilotée par la courbe monotone cubique
    const sec = filmTimeAt(p)
    currentFrameIndex = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(sec * FPS)))
    paintFrame(currentFrameIndex)

    // 2. Télémétrie live discrète (mise à jour DOM uniquement au changement de valeur)
    if (hud) {
      const hudAlpha = 1 - smoothstep(range(p, 0.78, 0.88))
      hud.style.opacity = hudAlpha.toFixed(3)
      const phaseLabel = p < 0.33 ? 'SEQ 01/03' : p < 0.61 ? 'SEQ 02/03' : 'SEQ 03/03'
      if (hudPhase && phaseLabel !== lastHudPhase) {
        lastHudPhase = phaseLabel
        hudPhase.textContent = phaseLabel
      }
      const fNum = currentFrameIndex + 1
      if (hudFrame && fNum !== lastHudFrame) {
        lastHudFrame = fNum
        hudFrame.textContent = `F ${String(fNum).padStart(3, '0')}/${FRAME_COUNT}`
      }
      const pct = Math.round(p * 100)
      if (hudPct && pct !== lastHudPct) {
        lastHudPct = pct
        hudPct.textContent = `${String(pct).padStart(2, '0')}%`
      }
    }

    // 3. Chapitres éditoriaux sur leurs paliers dédiés
    const noMotion = reduceMotion.matches
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i]
      const el = chapterEls[i]
      if (!el) continue
      const fadeIn = easeOutCubic(range(p, ch.start, ch.peak))
      const fadeOut = 1 - smoothstep(range(p, ch.holdEnd, ch.end))
      const alpha = fadeIn * fadeOut
      el.style.opacity = alpha.toFixed(3)
      el.style.transform = noMotion
        ? 'translate3d(0, 0, 0)'
        : `translate3d(0, ${((1 - fadeIn) * 18 - (1 - fadeOut) * 12).toFixed(1)}px, 0)`
      const dot = chapterDots[i]
      if (dot) dot.classList.toggle('is-active', alpha > 0.35)
    }

    // 4. Arrivée du lockup final (« Don't buy it, build it. ») dans l'espace négatif gauche (desktop) / bas (mobile)
    const finaleT = easeOutCubic(range(p, 0.78, 0.93))
    const mobile = window.innerWidth <= 820

    if (finale) {
      finale.style.opacity = finaleT.toFixed(3)
      finale.style.transform = noMotion
        ? 'translate3d(0, 0, 0)'
        : mobile
          ? `translate3d(0, ${((1 - finaleT) * 20).toFixed(1)}px, 0)`
          : `translate3d(${((1 - finaleT) * -22).toFixed(1)}px, 0, 0)`
      const interactive = finaleT > 0.55
      finale.classList.toggle('is-interactive', interactive)
      finale.setAttribute('aria-hidden', interactive ? 'false' : 'true')
    }

    if (cue) cue.style.opacity = (1 - smoothstep(range(p, 0.01, 0.07))).toFixed(3)
    if (skipBtn) {
      const skipAlpha = 1 - smoothstep(range(p, 0.78, 0.9))
      skipBtn.style.opacity = skipAlpha.toFixed(3)
      const skipVisible = skipAlpha > 0.08
      skipBtn.style.pointerEvents = skipVisible ? 'auto' : 'none'
      skipBtn.tabIndex = skipVisible ? 0 : -1
    }
    if (railFill) railFill.style.transform = `scaleY(${p.toFixed(4)})`
  }

  drive(rootEl, (p) => renderAt(p))
  renderAt(0)
}

const mount = document.getElementById('hero-scrolly')
if (mount) {
  initHeroFilm(mount)
}
