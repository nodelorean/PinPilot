/* Intro plein écran (vidéo /intro.mp4) + cooldown d'1 minute au rafraîchissement.
   Le script inline de index.html pose déjà `intro-skip` ou `intro-open` sur <html> avant le premier rendu. */

const DURATION_HINT = 10.026667
const CTA_LEAD = 3.45 // le bouton « Entrer sur le site » apparaît quand le plan final se pose (≈ 6,6 s)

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

  // Le chargement de la vidéo ne démarre que si l'intro s'affiche : au rechargement sous 60 s,
  // aucun octet de intro.mp4 n'est téléchargé.
  video.muted = true
  video.playsInline = true
  video.src = '/intro.mp4'
  video.load()
  const start = () => {
    const p = video.play()
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay refusé : on laisse « Passer » et on affiche l'entrée pour ne jamais bloquer l'utilisateur.
        showCta()
      })
    }
  }
  if (video.readyState >= 3) start()
  else video.addEventListener('canplay', start, { once: true })
  requestAnimationFrame(watchTime)

  // Si la lecture est toujours bloquée après 2,5 s, on propose l'entrée.
  window.setTimeout(() => {
    if (!revealed && !ready && video.currentTime === 0 && video.paused) showCta()
  }, 2500)
}
