/* Intro plein écran (vidéo /intro.mp4) + cooldown d'1 minute au rafraîchissement.
   Le script inline de index.html pose déjà `intro-skip` ou `intro-open` sur <html> avant le premier rendu. */

const DURATION_HINT = 10.026667
const CTA_LEAD = 3.45 // la pastille « Entrer sur le site » peinte dans la vidéo apparaît vers 6,6 s
// Pastille « Entrer sur le site » peinte dans la vidéo (fin de plan) : x 0,359–0,654, y 0,771–0,892.
const PILL = { cx: 0.5068, cy: 0.835, w: 0.31, h: 0.156 }
const VIDEO_W = 1280
const VIDEO_H = 720

const root = document.documentElement
const overlay = document.getElementById('intro')

if (overlay) {
  if (root.classList.contains('intro-skip')) {
    // Visite récente : on retire l'intro et la vidéo tout de suite, le site est déjà là.
    const v = document.getElementById('intro-video')
    if (v) {
      try {
        v.pause()
        v.removeAttribute('src')
        v.load()
      } catch {
        /* ignoré */
      }
    }
    overlay.remove()
    root.classList.remove('intro-open')
  } else {
    initIntro(overlay)
  }
}

function initIntro(el) {
  const video = document.getElementById('intro-video')
  const skip = document.getElementById('intro-skip')
  const cta = document.getElementById('intro-cta')
  const locked = () => document.querySelectorAll('.skip-link, .site-header, .site-main, .site-footer, .chat-launcher, .chat-panel')
  let revealed = false
  let ready = false
  let rafId = 0

  locked().forEach((node) => node.setAttribute('inert', ''))

  // Superposition exacte sur la pastille peinte dans la vidéo (object-fit: cover plein écran).
  const layout = () => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const scale = Math.max(vw / VIDEO_W, vh / VIDEO_H)
    const W = VIDEO_W * scale
    const H = VIDEO_H * scale
    const ox = (vw - W) / 2
    const oy = (vh - H) / 2
    const compact = vw < 760

    let w = PILL.w * W
    let h = PILL.h * H
    let cx = ox + PILL.cx * W
    let cy = oy + PILL.cy * H
    w = Math.min(w, vw - 24)
    h = Math.min(h, vh - 24)
    cx = Math.min(Math.max(cx, w / 2 + 12), vw - w / 2 - 12)
    cy = Math.min(Math.max(cy, h / 2 + 12), vh - h / 2 - 12)
    el.style.setProperty('--cta-x', `${cx - w / 2}px`)
    el.style.setProperty('--cta-y', `${cy - h / 2}px`)
    el.style.setProperty('--cta-w', `${w}px`)
    el.style.setProperty('--cta-h', `${h}px`)
    el.style.setProperty('--cta-font', `${Math.max(15, Math.min(38, h * 0.3))}px`)
    el.classList.toggle('intro--compact', compact)
  }
  layout()
  window.addEventListener('resize', layout)
  window.addEventListener('orientationchange', layout)

  const showCta = () => {
    if (ready || revealed) return
    ready = true
    el.classList.add('is-ready')
    skip.tabIndex = -1
    cta.tabIndex = 0
  }

  const watchTime = () => {
    if (revealed || ready) return
    if (video.ended) return showCta()
    const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : DURATION_HINT
    if (video.currentTime >= d - CTA_LEAD) return showCta()
    if (!video.paused) rafId = requestAnimationFrame(watchTime)
  }

  const reveal = (instant = false) => {
    if (revealed) return
    revealed = true
    cancelAnimationFrame(rafId)
    root.classList.add('intro-revealed')
    root.classList.remove('intro-open')
    el.classList.add('is-leaving')
    el.setAttribute('aria-hidden', 'true')
    locked().forEach((node) => node.removeAttribute('inert'))
    try {
      video.pause()
    } catch {
      /* ignoré */
    }
    const finish = () => {
      try {
        video.removeAttribute('src')
        video.load()
      } catch {
        /* ignoré */
      }
      el.remove()
      window.dispatchEvent(new CustomEvent('pinpilot:intro-done'))
    }
    if (instant) finish()
    else window.setTimeout(finish, 820)
  }

  skip.addEventListener('click', () => reveal())
  cta.addEventListener('click', () => reveal())
  window.addEventListener('keydown', (e) => {
    if (!revealed && e.key === 'Escape') reveal()
  })

  video.addEventListener('timeupdate', watchTime)
  video.addEventListener('ended', showCta)
  video.addEventListener('error', () => reveal(true), { once: true })
  video.addEventListener('play', () => requestAnimationFrame(watchTime))
  video.addEventListener('loadedmetadata', () => {
    // Filet de sécurité si l'événement `play` a été émis avant l'écouteur.
    requestAnimationFrame(watchTime)
  })

  // Lance la lecture explicitement (muet + inline) et gère un éventuel blocage d'autoplay.
  video.muted = true
  video.playsInline = true
  const start = () => {
    const p = video.play()
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay refusé : on laisse « Passer » et on affiche l'entrée pour ne jamais bloquer l'utilisateur.
        showCta()
      })
    }
  }
  if (video.readyState >= 1) start()
  else video.addEventListener('canplay', start, { once: true })
  requestAnimationFrame(watchTime)

  // Si la lecture est toujours bloquée après 2,5 s, on propose l'entrée.
  window.setTimeout(() => {
    if (!revealed && !ready && video.currentTime === 0 && video.paused) showCta()
  }, 2500)
}
