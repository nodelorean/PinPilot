// Accueil Scrollytelling Vidéo (scroll.mp4, 0 Three.js, 0 GLB).
// - Scrub vidéo lié au scroll toujours actif sur desktop et mobile, y compris sous prefers-reduced-motion: reduce
// - Sous prefers-reduced-motion: reduce : uniquement l'intro splash est coupée (ainsi que smooth-scroll et transitions auto)
// - Vidéo inarrêtable pilotée uniquement par le scroll (rAF + seeked + garde-fou 120 ms, amorçage iOS play/pause)
// - Fin de scroll : léger flou sur le robot + arrivée flou -> net du slogan 2 lignes (« Don't buy it, » / « build it. »)

const BASE = import.meta.env.BASE_URL || '/'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

const CHEVRON_SVG =
  '<svg class="hero-cue__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

const REPLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>'

const CHAPTERS = [
  {
    kicker: '01 · Tes pièces',
    title: 'Chaque composant trouve sa place.',
    sub: 'Breadboard, Arduino, capteurs et fils Dupont : tout est repéré.',
    start: 0.02,
    peak: 0.14,
    end: 0.33,
  },
  {
    kicker: '02 · Assemblage guidé 3D',
    title: 'La coque se referme sur le circuit.',
    sub: 'Pose guidée verticale et câblage broche à broche sans collision.',
    start: 0.31,
    peak: 0.46,
    end: 0.64,
  },
  {
    kicker: '03 · Mise sous tension',
    title: 'Prêt à prendre vie.',
    sub: 'Alimentation USB 5 V, code Arduino commenté et test en direct.',
    start: 0.59,
    peak: 0.69,
    end: 0.79,
  },
]

function buildMarkup({ skipIntro }) {
  const poster = `${BASE}scroll-poster.png`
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
      <div class="hero-scrolly__glow hero-scrolly__glow--cyan" id="hero-glow-cyan" aria-hidden="true"></div>
      <div class="hero-scrolly__glow hero-scrolly__glow--violet" id="hero-glow-violet" aria-hidden="true"></div>

      ${
        skipIntro
          ? ''
          : `<div class="hero-intro-splash" id="hero-intro-splash" aria-hidden="true">
               <span class="hero-intro-splash__word">PinPilot</span>
             </div>`
      }

      <div class="hero-video-stage" id="hero-video-stage">
        <video
          class="hero-video"
          id="hero-video"
          poster="${poster}"
          width="1280"
          height="720"
          muted
          playsinline
          webkit-playsinline
          preload="auto"
          disableRemotePlayback
          aria-hidden="true"
        ></video>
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
    </div>
  `
}

// Charge scroll.mp4 en blob local en mémoire : garantit video.seekable.end(0) === duration
// même quand le serveur (ex. Cloudflare Workers) répond 200 sans Accept-Ranges / 206.
function loadVideoAsBlob(video) {
  const url = `${BASE}scroll.mp4`
  let objectUrl = null
  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.blob()
    })
    .then((blob) => {
      objectUrl = URL.createObjectURL(blob)
      video.src = objectUrl
      video.load()
    })
    .catch(() => {
      // Repli réseau direct si fetch échoue
      video.src = url
      video.load()
    })
  window.addEventListener(
    'pagehide',
    () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
        objectUrl = null
      }
    },
    { once: true },
  )
}

function initHeroVideo(rootEl) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  // Sur un chargement frais à la racine (sans ancre ni lien ?guide=), on démarre bien à y = 0
  // pour que le navigateur ne restaure pas la position de scroll sur l'état final.
  const hasDeepLink = Boolean(window.location.search || window.location.hash)
  if (!hasDeepLink) {
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    } catch {
      /* ignore */
    }
    window.scrollTo(0, 0)
  }

  // Même sous prefers-reduced-motion: reduce, le pilotage vidéo au scroll reste actif ;
  // seule l'animation d'intro automatique est coupée.
  rootEl.classList.remove('is-static')
  rootEl.innerHTML = buildMarkup({ skipIntro: reduceMotion.matches })

  const video = document.getElementById('hero-video')
  const stage = document.getElementById('hero-video-stage')
  const finale = document.getElementById('hero-finale')
  const glowCyan = document.getElementById('hero-glow-cyan')
  const glowViolet = document.getElementById('hero-glow-violet')

  if (video) {
    video.controls = false
    video.muted = true
    video.playsInline = true
    video.disableRemotePlayback = true
    loadVideoAsBlob(video)
  }

  const splash = document.getElementById('hero-intro-splash')
  const skipBtn = document.getElementById('hero-skip')
  const cue = document.getElementById('hero-cue')
  const railFill = document.getElementById('hero-rail-fill')
  const chapterEls = [...rootEl.querySelectorAll('[data-chapter]')]
  const chapterDots = [...rootEl.querySelectorAll('[data-chapter-dot]')]

  // 0. Intro < 800 ms (uniquement hors prefers-reduced-motion), skippable au clic ou au scroll
  const dismissSplash = () => {
    if (!splash || splash.classList.contains('is-done')) return
    splash.classList.add('is-done')
    window.setTimeout(() => splash.remove(), reduceMotion.matches ? 0 : 420)
  }
  if (splash) {
    const splashTimer = window.setTimeout(dismissSplash, 520)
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

  // État vidéo sans empilement de seeks (attend `seeked` + garde-fou 120 ms pour ne jamais figer)
  let duration = 0
  let seeking = false
  let seekWatchdog = 0
  let desiredTime = 0
  let lastAppliedTime = -1
  let iosPrimed = false
  let priming = false

  function flushSeek() {
    if (!video || !duration || seeking) return
    const target = Math.max(0, Math.min(duration - 0.04, desiredTime))
    if (Math.abs(target - lastAppliedTime) < 0.015) return
    seeking = true
    lastAppliedTime = target
    window.clearTimeout(seekWatchdog)
    seekWatchdog = window.setTimeout(() => {
      seeking = false
      if (Math.abs(desiredTime - lastAppliedTime) >= 0.015) flushSeek()
    }, 120)
    try {
      video.currentTime = target
    } catch {
      seeking = false
      window.clearTimeout(seekWatchdog)
    }
  }

  function primeVideoPlayback() {
    if (!video || iosPrimed || priming) return
    priming = true
    const p = video.play()
    if (p && typeof p.then === 'function') {
      p.then(() => {
        video.pause()
        iosPrimed = true
        priming = false
        flushSeek()
      }).catch(() => {
        priming = false
      })
    } else {
      video.pause()
      iosPrimed = true
      priming = false
      flushSeek()
    }
  }

  if (video) {
    // La vidéo ne doit jamais tourner toute seule : uniquement pilotée par le scroll
    video.addEventListener('play', () => {
      if (!priming) video.pause()
    })

    const onMeta = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        duration = video.duration
        flushSeek()
      }
    }
    if (video.readyState >= 1) onMeta()
    else {
      video.addEventListener('loadedmetadata', onMeta)
      video.addEventListener('loadeddata', onMeta, { once: true })
    }

    video.addEventListener('seeked', () => {
      seeking = false
      window.clearTimeout(seekWatchdog)
      if (Math.abs(desiredTime - lastAppliedTime) >= 0.015) {
        flushSeek()
      }
    })

    // Amorçage iOS / mobile : play() puis pause() au premier geste tactile ou pointeur
    const onFirstGesture = () => primeVideoPlayback()
    window.addEventListener('touchstart', onFirstGesture, { once: true, passive: true })
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true })
  }

  // Métriques de scroll en cache (0 reflow dans rAF)
  let heroTop = 0
  let heroSpan = 1
  let rafId = 0
  let inViewport = true
  let activeTab = !rootEl.hidden

  const stickyEl = document.getElementById('hero-scrolly-sticky')

  function measure() {
    if (rootEl.hidden) return
    const rect = rootEl.getBoundingClientRect()
    heroTop = Math.max(0, rect.top + window.scrollY - (window.innerWidth <= 820 ? parseFloat(getComputedStyle(stickyEl || rootEl).top) || 0 : 0))
    const stickyH = stickyEl ? stickyEl.offsetHeight : window.innerHeight
    heroSpan = Math.max(1, rootEl.offsetHeight - stickyH)
  }

  function updateVisuals() {
    rafId = 0
    if (!activeTab || rootEl.hidden || !inViewport) return

    const p = clamp01((window.scrollY - heroTop) / heroSpan)
    if (p > 0.01) dismissSplash()

    // 1. Scrub vidéo fluide de 0 % à 78 % du parcours (actif dans tous les modes, reduced-motion inclus)
    const videoProgress = clamp01(p / 0.78)
    if (duration > 0) {
      desiredTime = videoProgress * (duration - 0.04)
      flushSeek()
    }

    // 2. Courts titres HTML + pastilles de chapitres pendant la séquence (avec entrée flou -> net + lueur)
    const noMotion = reduceMotion.matches
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i]
      const el = chapterEls[i]
      if (!el) continue
      const fadeIn = smoothstep(ch.start, ch.peak, p)
      const fadeOut = 1 - smoothstep(ch.peak + 0.08, ch.end, p)
      const alpha = fadeIn * fadeOut
      const blurAmt = noMotion ? 0 : (1 - fadeIn) * 6
      el.style.opacity = alpha.toFixed(3)
      el.style.setProperty('--chapter-glow', alpha.toFixed(3))
      el.style.transform = noMotion
        ? 'translate3d(0, 0, 0)'
        : `translate3d(0, ${((1 - fadeIn) * 14 - (1 - fadeOut) * 10).toFixed(1)}px, 0)`
      el.style.filter = blurAmt > 0.1 ? `blur(${blurAmt.toFixed(1)}px)` : 'none'
      const dot = chapterDots[i]
      if (dot) dot.classList.toggle('is-active', alpha > 0.35)
    }

    // 3. Fin de séquence : transition floutée douce sur la vidéo + arrivée du slogan hors du flou
    const finaleT = smoothstep(0.72, 0.94, p)
    const videoBlur = finaleT * 6.5
    const videoOpacity = 1 - finaleT * 0.24
    const sloganBlur = noMotion ? 0 : (1 - finaleT) * 10
    const mobile = window.innerWidth <= 820

    if (stage) {
      if (mobile) {
        const yShift = -finaleT * 10
        const sc = 1 - finaleT * 0.06
        stage.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`
      } else {
        const xShift = finaleT * 21
        const sc = 1 + finaleT * 0.04
        stage.style.transform = `translate3d(${xShift.toFixed(2)}vw, 0, 0) scale(${sc.toFixed(3)})`
      }
      stage.style.filter = videoBlur > 0.05 ? `blur(${videoBlur.toFixed(1)}px)` : 'none'
      stage.style.opacity = videoOpacity.toFixed(3)
    }

    if (finale) {
      finale.style.opacity = finaleT.toFixed(3)
      finale.style.filter = sloganBlur > 0.1 ? `blur(${sloganBlur.toFixed(1)}px)` : 'none'
      const sc = noMotion ? 1 : 0.97 + finaleT * 0.03
      finale.style.transform = noMotion
        ? 'translate3d(0, 0, 0)'
        : mobile
          ? `translate3d(0, ${((1 - finaleT) * 14).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`
          : `translate3d(${((1 - finaleT) * -14).toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`
      const interactive = finaleT > 0.6
      finale.classList.toggle('is-interactive', interactive)
      finale.setAttribute('aria-hidden', interactive ? 'false' : 'true')
    }

    // Halos cyan & violet : parallaxe verticale subtile + allumage synchronisé aux yeux du robot (0.56 → 0.92)
    const eyeIgnition = smoothstep(0.56, 0.88, p)
    const haloShiftX = mobile ? 0 : finaleT * 18
    const haloShiftY = noMotion ? 0 : (0.5 - p) * 28
    const haloScale = 0.88 + eyeIgnition * 0.22
    if (glowCyan) {
      glowCyan.style.opacity = (0.08 + eyeIgnition * 0.84).toFixed(3)
      glowCyan.style.transform = `translate3d(${haloShiftX.toFixed(2)}vw, ${haloShiftY.toFixed(1)}px, 0) scale(${haloScale.toFixed(3)})`
    }
    if (glowViolet) {
      glowViolet.style.opacity = (0.06 + smoothstep(0.62, 0.92, p) * 0.86).toFixed(3)
      glowViolet.style.transform = `translate3d(${haloShiftX.toFixed(2)}vw, ${(-haloShiftY * 0.7).toFixed(1)}px, 0) scale(${haloScale.toFixed(3)})`
    }
    if (cue) cue.style.opacity = (1 - smoothstep(0.01, 0.08, p)).toFixed(3)
    if (skipBtn) {
      const skipAlpha = 1 - smoothstep(0.8, 0.93, p)
      skipBtn.style.opacity = skipAlpha.toFixed(3)
      const skipVisible = skipAlpha > 0.08
      skipBtn.style.pointerEvents = skipVisible ? 'auto' : 'none'
      skipBtn.tabIndex = skipVisible ? 0 : -1
    }
    if (railFill) railFill.style.transform = `scaleY(${p.toFixed(4)})`
  }

  function schedule() {
    if (!rafId && activeTab && !rootEl.hidden && inViewport) {
      rafId = requestAnimationFrame(updateVisuals)
    }
  }

  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener(
    'resize',
    () => {
      measure()
      schedule()
    },
    { passive: true },
  )

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = Boolean(entries[0]?.isIntersecting)
        if (inViewport) {
          measure()
          schedule()
        }
      },
      { threshold: 0.01 },
    )
    io.observe(rootEl)
  }

  window.addEventListener('pinpilot:tabchange', (e) => {
    activeTab = e?.detail?.tab === 'montages' && !rootEl.hidden
    if (!activeTab && video) {
      video.pause()
    }
    if (activeTab) {
      measure()
      schedule()
    }
  })

  measure()
  updateVisuals()
}

const mount = document.getElementById('hero-scrolly')
if (mount) {
  initHeroVideo(mount)
}
