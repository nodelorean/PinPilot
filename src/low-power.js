// Mode « sans accélération matérielle » (rendu logiciel : SwiftShader, llvmpipe, WARP…).
//
// La détection se fait hors du fil principal dans gpu-warmup.js (Web Worker + OffscreenCanvas) ;
// dès qu'un rendu logiciel est reconnu (ou WebGL absent), la classe `low-power` est posée sur
// <html> pour que le CSS et les scènes 3D allègent leurs effets : flous d'arrière-plan, ombres,
// suréchantillonnage, matériaux clearcoat, PMREM HDRI…
// Ce module est volontairement sans import de Three.js : main.js peut l'importer sans embarquer
// three dans le bundle initial. Les helpers 3D reçoivent THREE en paramètre.

const SOFTWARE_RE = /swiftshader|llvmpipe|softpipe|lavapipe|swangle|software|basic render|microsoft basic|\bwarp\b/i

let lowPower = false
let reason = ''

export function isSoftwareRendererName(name) {
  return SOFTWARE_RE.test(String(name || ''))
}

export function isLowPower() {
  return lowPower
}

export function lowPowerReason() {
  return reason
}

// Active le mode allégé (idempotent). Appelable avant le premier rendu : la classe CSS
// s'applique immédiatement à tout le document. Si la page refuse ensuite WebGL alors que le
// Worker avait vu un renderer logiciel, la raison est mise à jour en `no-webgl`.
export function markLowPower(why = 'software') {
  if (lowPower) {
    if (why === 'no-webgl' && reason !== 'no-webgl') {
      reason = 'no-webgl'
      try {
        const root = document.documentElement
        if (root) root.dataset.renderMode = 'none'
      } catch {
        /* hors navigateur */
      }
    }
    return true
  }
  lowPower = true
  reason = why
  try {
    const root = document.documentElement
    if (root) {
      root.classList.add('low-power')
      root.dataset.renderMode = why === 'no-webgl' ? 'none' : 'software'
    }
  } catch {
    /* hors navigateur */
  }
  return true
}

// WebGL totalement absent du navigateur (accélération désactivée et aucun repli logiciel).
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  try {
    if (!('WebGLRenderingContext' in window) && !('WebGL2RenderingContext' in window)) markLowPower('no-webgl')
  } catch {
    /* ignoré */
  }
}

/* ---------- Helpers 3D (scènes, visionneuse) ---------- */

// Configure un renderer WebGL pour le rendu logiciel : pas d'ombres (passe de profondeur et
// échantillonnage PCF en moins). La résolution reste pilotée par la scène et sa qualité
// adaptative (nette au repos sur écran HiDPI, 1× pendant les mouvements uniquement).
export function applyLowPowerRenderer(renderer) {
  if (!renderer) return
  try {
    renderer.shadowMap.enabled = false
    renderer.shadowMap.autoUpdate = false
  } catch {
    /* ignoré */
  }
}

// Simplifie les matériaux pour le rendu logiciel : par défaut, remplace les MeshPhysicalMaterial
// (clearcoat, transmission… très coûteux) par des MeshStandardMaterial équivalents ; avec
// `{ lambert: true }`, tous les matériaux PBR (Standard et Physical) deviennent des
// MeshLambertMaterial allégés (éclairage diffus seul, cartes de normales/occlusion retirées) :
// c'est ce qui divise par ~3 le temps de compilation et de rendu en SwiftShader.
// `THREE` est passé par l'appelant pour ne pas embarquer three dans ce module.
// Retourne le nombre de matériaux remplacés.
export function simplifyMaterials(root, THREE, { lambert = false } = {}) {
  if (!root || typeof root.traverse !== 'function' || !THREE) return 0
  const cache = new Map()
  let replaced = 0
  const commonKeys = [
    'name', 'color', 'map', 'lightMap', 'lightMapIntensity', 'aoMap', 'aoMapIntensity',
    'emissive', 'emissiveMap', 'emissiveIntensity', 'bumpMap', 'bumpScale', 'normalMap',
    'normalMapType', 'normalScale', 'displacementMap', 'displacementScale', 'displacementBias',
    'alphaMap', 'alphaTest', 'envMap', 'envMapIntensity', 'transparent', 'opacity', 'depthTest',
    'depthWrite', 'side', 'shadowSide', 'blending', 'blendSrc', 'blendDst', 'blendEquation',
    'blendSrcAlpha', 'blendDstAlpha', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits',
    'toneMapped', 'fog', 'vertexColors', 'flatShading', 'wireframe',
  ]
  const pbrKeys = ['roughnessMap', 'roughness', 'metalnessMap', 'metalness']
  // Lambert allégé : on garde les cartes de couleur/émissif/alpha, on laisse tomber les cartes
  // de normales et d'occlusion (échantillons et shaders en moins, écart visuel minime en 3D).
  const lambertSkip = new Set(['bumpMap', 'bumpScale', 'normalMap', 'normalMapType', 'normalScale', 'displacementMap', 'displacementScale', 'displacementBias', 'lightMap', 'lightMapIntensity', 'aoMap', 'aoMapIntensity'])
  const convert = (m) => {
    if (!m) return m
    const physical = m.isMeshPhysicalMaterial === true
    const standard = m.isMeshStandardMaterial === true && !physical
    if (!physical && !(lambert && standard)) return m
    const cached = cache.get(m)
    if (cached) return cached
    const next = lambert ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial()
    const keys = lambert ? commonKeys.filter((k) => !lambertSkip.has(k)) : commonKeys.concat(pbrKeys)
    for (const k of keys) {
      if (!(k in m) || m[k] === undefined) continue
      const v = m[k]
      if (v && typeof v.clone === 'function' && (v.isColor || v.isVector2 || v.isVector3)) next[k] = v.clone()
      else next[k] = v
    }
    // Ne jamais recopier `m.defines` : MeshStandardMaterial porte `{ STANDARD: '' }`, qui
    // ferait compiler le shader PBR dans un matériau Lambert/Phong (erreur de compilation).
    next.userData = m.userData ? { ...m.userData } : {}
    next.needsUpdate = true
    cache.set(m, next)
    replaced += 1
    return next
  }
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return
    if (Array.isArray(o.material)) o.material = o.material.map(convert)
    else o.material = convert(o.material)
  })
  return replaced
}
