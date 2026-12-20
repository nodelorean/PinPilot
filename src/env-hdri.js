// Éclairage d'environnement HDRI du studio (reflets crédibles sur le métal, le verre et le PCB).
// Chaîne : RGBELoader → PMREMGenerator.fromEquirectangular → scene.environment.
// Le HDRI est décodé une seule fois (préchargé pendant un temps mort). Sur un renderer préchauffé,
// la conversion PMREM est elle aussi calculée à l'avance puis simplement adoptée par la scène :
// la création de l'environnement au clic sur la 3D ne compile plus aucun shader.
// Si le fichier .hdr est absent ou illisible, le repli RoomEnvironment reste actif sans erreur visible.
import * as THREE from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { isLowPower } from './low-power.js'

const ENV_URL = `${import.meta.env.BASE_URL}env/studio.hdr`

// Intensité des reflets sur les matériaux PBR des modèles GLB (multipliée par scene.environmentIntensity).
export const MODEL_ENV_INTENSITY = 1.15

// Intensité de l'environnement par scène (réglage centralisé, modulé ensuite par le thème).
export const ENV_INTENSITY = { guide: 0.85, viewer: 0.95 }

let hdrPromise = null
let hdrTexture = null

// Renderers préchauffés → { target, pmrem, hdr } : environnement déjà converti, prêt à adopter.
const warmed = new WeakMap()
// Renderers déjà pris en charge par une scène : empêche un préchauffage tardif de créer un
// second PMREM (et une entrée `warmed` orpheline) après le démarrage de la scène.
const claimed = new WeakSet()

// Préchargement (temps mort) : décode le HDRI avant l'ouverture du guide pour que l'environnement soit prêt.
// En rendu logiciel, le PMREM HDRI est trop coûteux : aucun téléchargement ni préchargement.
export function preloadStudioEnvironment() {
  if (isLowPower()) return
  loadStudioHdr()
}

// Le fichier HDRI est chargé une seule fois puis partagé par toutes les scènes (même données sources).
function loadStudioHdr() {
  if (!hdrPromise) {
    hdrPromise = new RGBELoader()
      .setDataType(THREE.HalfFloatType)
      .loadAsync(ENV_URL)
      .then((texture) => {
        hdrTexture = texture
        return texture
      })
      .catch(() => {
        hdrPromise = null
        return null
      })
  }
  return hdrPromise
}

/**
 * Prépare (pendant un temps mort) la conversion PMREM du HDRI sur un renderer préchauffé.
 * Le résultat (render target + générateur compilé) est conservé et adopté directement par
 * createStudioEnvironment() quand ce renderer reçoit sa scène : plus aucun shader à compiler au clic.
 */
export function warmStudioEnvironment(renderer) {
  if (!renderer || isLowPower()) return Promise.resolve()
  if (warmed.has(renderer)) return Promise.resolve()
  return loadStudioHdr()
    .then((hdr) => {
      if (!hdr || warmed.has(renderer) || claimed.has(renderer)) return
      try {
        const pmrem = new THREE.PMREMGenerator(renderer)
        const target = pmrem.fromEquirectangular(hdr)
        warmed.set(renderer, { target, pmrem, hdr })
      } catch {
        /* ignoré : la conversion normale se fera à la création de la scène */
      }
    })
    .catch(() => {})
}

// Libère un environnement préchauffé resté inutilisé (scène annulée ou renderer abandonné).
export function releaseWarmEnvironment(renderer) {
  const entry = renderer && warmed.get(renderer)
  if (!entry) return
  warmed.delete(renderer)
  try {
    entry.target.dispose()
    entry.pmrem.dispose()
  } catch {
    /* ignoré */
  }
}

/**
 * Installe l'environnement PBR de la scène.
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {{ intensity?: number }} [options]
 * @returns {{ setIntensity(v:number):void, dispose():void, ready: Promise<void>, readonly source: 'hdri'|'room'|'none' }}
 */
export function createStudioEnvironment(renderer, scene, { intensity = 0.85, skip = false } = {}) {
  claimed.add(renderer)
  // Rendu logiciel (ou environnement explicitement désactivé) : pas de PMREM du tout. Les scènes
  // concernées renforcent leurs lumières directes pour garder un rendu lisible et contrasté.
  if (skip || isLowPower()) {
    return {
      get source() {
        return 'none'
      },
      ready: Promise.resolve(),
      setIntensity() {},
      dispose() {},
    }
  }
  let disposed = false
  let envTexture = null
  let envTarget = null
  let source = 'none'
  let currentIntensity = intensity
  let pmrem = null
  const getPmrem = () => {
    if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer)
    return pmrem
  }
  let resolveReady
  const ready = new Promise((resolve) => {
    resolveReady = resolve
  })
  let settled = false
  const settle = () => {
    if (settled) return
    settled = true
    resolveReady()
  }

  // Environnement déjà converti et compilé à l'avance sur ce renderer : on l'adopte tel quel.
  const warmEntry = warmed.get(renderer)
  if (warmEntry) {
    warmed.delete(renderer)
    if (warmEntry.hdr === hdrTexture) {
      pmrem = warmEntry.pmrem
      envTarget = warmEntry.target
      envTexture = warmEntry.target.texture
      source = 'hdri'
      scene.environment = envTexture
      scene.environmentIntensity = currentIntensity
      settle()
    } else {
      try {
        warmEntry.target.dispose()
        warmEntry.pmrem.dispose()
      } catch {
        /* ignoré */
      }
    }
  }

  const applyHdr = (hdr) => {
    if (disposed || !hdr) return false
    try {
      const target = getPmrem().fromEquirectangular(hdr)
      if (disposed) {
        target.dispose()
        return false
      }
      const previousTarget = envTarget
      const previousTexture = envTexture
      envTarget = target
      envTexture = target.texture
      source = 'hdri'
      scene.environment = envTexture
      scene.environmentIntensity = currentIntensity
      if (previousTarget) previousTarget.dispose()
      if (previousTexture && previousTexture !== envTexture) previousTexture.dispose()
      return true
    } catch {
      return false
    }
  }

  // Repli : pièce d'environnement de three.js (aucun fichier). Construit uniquement si le HDR manque.
  const applyRoom = () => {
    if (disposed || envTexture) return
    try {
      const target = getPmrem().fromScene(new RoomEnvironment(), 0.04)
      if (disposed) {
        target.dispose()
        return
      }
      envTarget = target
      envTexture = target.texture
      source = 'room'
      scene.environment = envTexture
      scene.environmentIntensity = currentIntensity
    } catch {
      /* environnement facultatif */
    }
  }

  if (!settled) {
    if (hdrTexture) {
      // HDRI déjà décodé (préchargé) : conversion directe, sans RoomEnvironment ni double PMREM.
      if (!applyHdr(hdrTexture)) applyRoom()
      settle()
    } else {
      // HDRI en cours de chargement : la scène attend `ready` avant de compiler ses shaders.
      loadStudioHdr().then((hdr) => {
        if (disposed) {
          settle()
          return
        }
        if (hdr && applyHdr(hdr)) settle()
        else {
          applyRoom()
          settle()
        }
      })
    }
  }

  return {
    get source() {
      return source
    },
    ready,
    setIntensity(value) {
      currentIntensity = value
      if (!disposed) scene.environmentIntensity = value
    },
    dispose() {
      settle()
      if (disposed) return
      disposed = true
      try {
        if (pmrem) pmrem.dispose()
      } catch {
        /* ignoré */
      }
      if (envTarget) {
        try {
          envTarget.dispose()
        } catch {
          /* ignoré */
        }
        envTarget = null
      }
      if (envTexture) {
        if (scene.environment === envTexture) scene.environment = null
        try {
          envTexture.dispose()
        } catch {
          /* ignoré */
        }
        envTexture = null
      }
    },
  }
}
