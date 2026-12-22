// Renderer WebGL préchauffé pendant un temps mort : la première scène 3D réutilise un contexte
// déjà créé au lieu d'en créer un pendant que la nouvelle vue se peint (cette création pouvait
// attendre le processus GPU ou la composition plusieurs centaines de millisecondes).
import * as THREE from 'three'
import { warmStudioEnvironment, releaseWarmEnvironment } from './env-hdri.js'
import { isSoftwareRenderer } from './gpu-warmup.js'
import { isLowPower, markLowPower } from './low-power.js'

const ATTEMPTS = [
  { antialias: true, powerPreference: 'high-performance' },
  { antialias: true, powerPreference: 'default' },
  { antialias: false, powerPreference: 'default' },
  { antialias: false, powerPreference: 'low-power' },
]

let spare = null
let replenishScheduled = false
let lastSceneStart = 0

// Suivi de l'activité utilisateur : le préchauffage lourd (PMREM du HDRI) ne doit pas
// s'exécuter pendant un défilement ou une interaction, mais pendant un vrai temps calme.
let lastActivity = -1e9
let activityBound = false
function bindActivity() {
  if (activityBound || typeof window === 'undefined') return
  activityBound = true
  const mark = () => {
    lastActivity = performance.now()
  }
  for (const ev of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'touchmove', 'keydown', 'scroll']) {
    window.addEventListener(ev, mark, { passive: true, capture: true })
  }
}

// Vrai si un défilement, un mouvement de pointeur ou une touche vient d'avoir lieu.
export function isUserBusy(quietMs = 350) {
  bindActivity()
  return performance.now() - lastActivity < quietMs
}

bindActivity()

// Rendu logiciel : le contexte WebGL est créé ici puis transmis à THREE.WebGLRenderer, ce qui
// évite les messages d'erreur de three.js quand la page refuse WebGL (cachette ou blocage) tout
// en gardant un seul contexte et aucun antialiasing matériel (MSAA très coûteux en SwiftShader).
function tryContextRenderer({ alpha = false, preserveDrawingBuffer = false } = {}) {
  const variants = [
    { antialias: true, alpha, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer, powerPreference: 'high-performance' },
    { antialias: true, alpha, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer, powerPreference: 'default' },
    { antialias: false, alpha, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer, powerPreference: 'default' },
  ]
  for (const attrs of variants) {
    let gl = null
    const canvas = document.createElement('canvas')
    try {
      gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs)
    } catch {
      gl = null
    }
    if (!gl) continue
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, ...attrs })
      renderer.debug.checkShaderErrors = false
      return renderer
    } catch {
      // Essai raté : rendre immédiatement le contexte pour ne pas saturer le navigateur.
      try {
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      } catch {
        /* ignoré */
      }
    }
  }
  return null
}

// Sonde brute : vrai si le navigateur sait créer un contexte WebGL en ce moment. Un échec
// transitoire (limite de contextes atteinte, onglet en cours de restauration) n'est PAS une
// absence de WebGL : ne jamais figer « no-webgl » sur un essai isolé.
function rawWebglProbe() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return false
    // Sonde immédiatement relâchée : ne jamais laisser un contexte ouvert derrière soi.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

// Point d'entrée unique pour les renderers hors scènes (visionneuse de pièces) : même repli que
// les scènes avec un canvas transparent. Retourne null (sans erreur console) si WebGL manque.
export function createViewRenderer({ alpha = true, preserveDrawingBuffer = false } = {}) {
  if (typeof document === 'undefined') return null
  if (isLowPower()) {
    // Rendu logiciel ou mode allégé : tentative à chaque appel (aucun état collant).
    return tryContextRenderer({ alpha, preserveDrawingBuffer })
  }
  const attempts = [
    { antialias: true, alpha, preserveDrawingBuffer, powerPreference: 'high-performance' },
    { antialias: true, alpha, preserveDrawingBuffer, powerPreference: 'default' },
    { antialias: false, alpha, preserveDrawingBuffer, powerPreference: 'default' },
  ]
  for (const opts of attempts) {
    try {
      const renderer = new THREE.WebGLRenderer(opts)
      renderer.debug.checkShaderErrors = false
      return renderer
    } catch {
      /* essai suivant */
    }
  }
  if (!rawWebglProbe()) markLowPower('no-webgl')
  return null
}

// Crée un renderer WebGL avec les replis habituels (certains pilotes refusent antialias ou high-performance).
// Chaque appel retente une création fraîche : un échec passé (trop de contextes ouverts) ne doit
// pas condamner définitivement la vue 3D.
export function createRendererWithFallback() {
  if (isLowPower()) {
    return tryContextRenderer()
  }
  for (const opts of ATTEMPTS) {
    try {
      const renderer = new THREE.WebGLRenderer(opts)
      // Les shaders sont connus et validés : sauter la lecture des journaux de compilation
      // (getShaderInfoLog / getProgramInfoLog), très lente sous ANGLE et inutile en production.
      renderer.debug.checkShaderErrors = false
      return renderer
    } catch {
      /* essai suivant */
    }
  }
  // Aucun contexte créé : le mode allégé n'est posé que si une sonde fraîche confirme l'absence
  // réelle de WebGL ; sinon (échec passager) le prochain essai pourra réussir.
  if (!rawWebglProbe()) markLowPower('no-webgl')
  return null
}

// Lit une seule fois les capacités utiles (anisotropie max, rendu logiciel ou non) et les mémorise
// sur le renderer : au clic, aucun appel gl.getParameter ne vient attendre le processus GPU.
const capsCache = new WeakMap()

function readRendererCaps(renderer) {
  const cached = capsCache.get(renderer)
  if (cached) return cached
  const caps = { software: false, maxAniso: 1 }
  try {
    caps.software = isSoftwareRenderer(renderer) || isLowPower()
  } catch {
    /* ignoré */
  }
  if (caps.software) markLowPower('renderer')
  try {
    // Anisotropie réelle même en rendu logiciel (SwiftShader la prend en charge) : les textures
    // du tapis et des circuits restent nettes à angle rasant.
    const max = renderer.capabilities.getMaxAnisotropy()
    caps.maxAniso = Number.isFinite(max) && max >= 1 ? max : 1
  } catch {
    /* ignoré */
  }
  capsCache.set(renderer, caps)
  return caps
}

export function getRendererCaps(renderer) {
  return capsCache.get(renderer) || readRendererCaps(renderer)
}

// Signale qu'une scène 3D commence : le préchauffage ne doit pas créer un second contexte en même temps.
export function noteSceneStart() {
  lastSceneStart = performance.now()
}

// Vrai si aucun préchauffage n'a eu lieu et qu'aucune scène n'est en cours de création.
export function warmNeeded() {
  if (spare) return false
  // Une scène vient de démarrer (clic précoce) : inutile de créer un second contexte en parallèle.
  return !(lastSceneStart > 0 && performance.now() - lastSceneStart < 4000)
}

// Crée (ou renvoie) le renderer d'avance. À appeler quand le processus GPU est déjà amorcé.
export function prewarmRenderer() {
  // En rendu logiciel, pas de contexte d'avance ni de PMREM au repos : chaque contexte et chaque
  // conversion coûtent trop cher, et la mémoire GPU logicielle est précieuse.
  if (isLowPower()) return null
  if (spare) return spare
  const renderer = createRendererWithFallback()
  if (renderer) {
    renderer.domElement.setAttribute('aria-hidden', 'true')
    readRendererCaps(renderer)
    spare = renderer
  }
  return spare
}

export function peekWarmRenderer() {
  return spare
}

// Récupère le renderer préchauffé pour une scène ; un remplaçant est préparé plus tard, au repos.
// Prépare un renderer de réserve (et son environnement) après l'usage du précédent, pendant un
// temps calme uniquement : jamais pendant un défilement ou une interaction en cours.
// Utile aussi après une création « à froid » (lien direct) pour que les changements de guide
// suivants ne repaient pas la conversion PMREM.
export function scheduleReplenish() {
  if (isLowPower() || replenishScheduled || typeof window === 'undefined') return
  replenishScheduled = true
  // Laisse la scène s'installer (et le GPU se reposer) avant de recréer un contexte d'avance :
  // le créer pendant le premier rendu de la scène provoquerait un à-coup.
  window.setTimeout(() => {
    const run = () => {
      if (isUserBusy(350)) {
        window.setTimeout(run, 200)
        return
      }
      replenishScheduled = false
      const renderer = prewarmRenderer()
      if (renderer) warmStudioEnvironment(renderer)
    }
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 2000 })
    else window.setTimeout(run, 800)
  }, 2200)
}

export function takeWarmRenderer() {
  const renderer = spare
  spare = null
  if (!renderer) return null
  try {
    if (renderer.getContext().isContextLost()) {
      releaseWarmEnvironment(renderer)
      try {
        renderer.dispose()
      } catch {
        /* ignoré */
      }
      scheduleReplenish()
      return null
    }
  } catch {
    try {
      renderer.dispose()
    } catch {
      /* ignoré */
    }
    return null
  }
  scheduleReplenish()
  return renderer
}
