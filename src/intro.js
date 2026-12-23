// Accueil Scrollytelling Vidéo (scroll.mp4, 0 Three.js, 0 GLB).
// - Toujours actif au chargement (aucun saut pour les visiteurs qui reviennent ; seul prefers-reduced-motion est statique)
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

const CHAPTERS = [
  { kicker: '01 · Composants', title: 'Chaque pièce trouve sa place.', start: 0.04, peak: 0.16, end: 0.34 },
  { kicker: '02 · Assemblage', title: 'La coque se referme sur le circuit.', start: 0.32, peak: 0.48, end: 0.64 },
  { kicker: '03 · Mise sous tension', title: 'Prêt à prendre vie.', start: 0.6, peak: 0.72, end: 0.8 },
]

function buildMarkup({ staticMode }) {
  const poster = staticMode ? `${BASE}scroll-end.png` : `${BASE}scroll-poster.png`
  const chaptersHtml = CHAPTERS.map(
    (c, i) => `
      <div class="hero-chapter" data-chapter="${i}">
        <p class="hero-chapter__kicker">${c.kicker}</p>
        <p class="hero-chapter__title">${c.title}</p>
      </div>`,
  ).join('')

  return `
    <div class="hero-scrolly__sticky" id="hero-scrolly-sticky">
      <div class="hero-scrolly__glow" id="hero-glow" aria-hidden="true"></div>

      ${
        staticMode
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
          width="640"
          height="360"
          muted
          playsinline
          webkit-playsinline
          preload="auto"
          disableRemotePlayback
          aria-hidden="true"
        ></video>
      </div>

      ${staticMode ? '' : `<div class="hero-chapters" aria-hidden="true">${chaptersHtml}</div>`}

      <div class="hero-finale${staticMode ? ' is-interactive' : ''}" id="hero-finale" aria-hidden="${staticMode ? 'false' : 'true'}">
        <div class="hero-finale__copy">
          <p class="hero-finale__brand">PinPilot</p>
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
          </div>
        </div>
      </div>

      ${
        staticMode
          ? ''
          : `<button class="hero-skip" id="hero-skip" type="button" data-hero-action="explore-montages">
               <span>Voir les montages</span>${ARROW_SVG}
             </button>
             <div class="hero-cue" id="hero-cue" aria-hidden="true">
               <span>Défiler</span>
               ${CHEVRON_SVG}
             </div>
             <div class="hero-rail" aria-hidden="true">
               <div class="hero-rail__fill" id="hero-rail-fill"></div>
             </div>`
      }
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
  if (!hasDeepLink && !reduceMotion.matches) {
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    } catch {
      /* ignore */
    }
    window.scrollTo(0, 0)
  }

  // Seul prefers-reduced-motion passe en mode statique : la vidéo est toujours présente sinon.
  const staticMode = reduceMotion.matches
  rootEl.classList.toggle('is-static', staticMode)
  rootEl.innerHTML = buildMarkup({ staticMode })

  const video = document.getElementById('hero-video')
  const stage = document.getElementById('hero-video-stage')
  const finale = document.getElementById('hero-finale')
  const glow = document.getElementById('hero-glow')

  if (video) {
    video.controls = false
    video.muted = true
    video.playsInline = true
    video.disableRemotePlayback = true
    loadVideoAsBlob(video)
  }

  const applyFinalPose = () => {
    const mobile = window.innerWidth <= 820
    if (stage) {
      stage.style.transform = mobile ? 'translate3d(0, -10px, 0) scale(0.94)' : 'translate3d(21vw, 0, 0) scale(1.04)'
      stage.style.filter = 'none'
      stage.style.opacity = '0.94'
    }
    if (finale) {
      finale.style.opacity = '1'
      finale.style.filter = 'none'
      finale.style.transform = 'translate3d(0, 0, 0) scale(1)'
      finale.classList.add('is-interactive')
      finale.setAttribute('aria-hidden', 'false')
    }
    if (glow) glow.style.opacity = '0.92'
  }

  if (staticMode) {
    applyFinalPose()
    if (video) {
      const seekEnd = () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          try {
            video.currentTime = Math.max(0, video.duration - 0.04)
          } catch {
            /* Safari iOS avant geste utilisateur : garde le poster final */
          }
        }
      }
      if (video.readyState >= 1) seekEnd()
      else video.addEventListener('loadedmetadata', seekEnd, { once: true })
    }
    window.addEventListener('resize', applyFinalPose, { passive: true })
    return
  }

  const splash = document.getElementById('hero-intro-splash')
  const skipBtn = document.getElementById('hero-skip')
  const cue = document.getElementById('hero-cue')
  const railFill = document.getElementById('hero-rail-fill')
  const chapterEls = [...rootEl.querySelectorAll('[data-chapter]')]

  // 0. Intro < 800 ms, skippable immédiatement au clic ou au scroll
  const dismissSplash = () => {
    if (!splash || splash.classList.contains('is-done')) return
    splash.classList.add('is-done')
    window.setTimeout(() => splash.remove(), 420)
  }
  const splashTimer = window.setTimeout(dismissSplash, 520)
  splash?.addEventListener('click', () => {
    window.clearTimeout(splashTimer)
    dismissSplash()
  })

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

    // 1. Scrub vidéo fluide de 0 % à 78 % du parcours
    const videoProgress = clamp01(p / 0.78)
    if (duration > 0) {
      desiredTime = videoProgress * (duration - 0.04)
      flushSeek()
    }

    // 2. Courts titres HTML pendant la séquence
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i]
      const el = chapterEls[i]
      if (!el) continue
      const fadeIn = smoothstep(ch.start, ch.peak, p)
      const fadeOut = 1 - smoothstep(ch.peak + 0.08, ch.end, p)
      const alpha = fadeIn * fadeOut
      el.style.opacity = alpha.toFixed(3)
      el.style.transform = `translate3d(0, ${((1 - fadeIn) * 14 - (1 - fadeOut) * 10).toFixed(1)}px, 0)`
    }

    // 3. Fin de séquence : transition floutée douce sur la vidéo + arrivée du slogan hors du flou
    const finaleT = smoothstep(0.72, 0.94, p)
    const videoBlur = finaleT * 6.5
    const videoOpacity = 1 - finaleT * 0.24
    const sloganBlur = (1 - finaleT) * 10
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
      const sc = 0.97 + finaleT * 0.03
      finale.style.transform = mobile
        ? `translate3d(0, ${((1 - finaleT) * 14).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`
        : `translate3d(${((1 - finaleT) * -14).toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`
      const interactive = finaleT > 0.6
      finale.classList.toggle('is-interactive', interactive)
      finale.setAttribute('aria-hidden', interactive ? 'false' : 'true')
    }

    if (glow) glow.style.opacity = (0.35 + finaleT * 0.6).toFixed(3)
    if (cue) cue.style.opacity = (1 - smoothstep(0.01, 0.08, p)).toFixed(3)
    if (skipBtn) skipBtn.style.opacity = (1 - smoothstep(0.8, 0.93, p)).toFixed(3)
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
