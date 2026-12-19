// Éclairage d'environnement HDRI du studio (reflets crédibles sur le métal, le verre et le PCB).
// Chaîne : RGBELoader → PMREMGenerator.fromEquirectangular → scene.environment.
// Un repli immédiat (RoomEnvironment) couvre le premier rendu ; le HDRI le remplace dès qu'il est prêt.
// Si le fichier .hdr est absent ou illisible, le repli reste actif sans erreur visible.
import * as THREE from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const ENV_URL = `${import.meta.env.BASE_URL}env/studio.hdr`

// Intensité des reflets sur les matériaux PBR des modèles GLB (multipliée par scene.environmentIntensity).
export const MODEL_ENV_INTENSITY = 1.15

// Intensité de l'environnement par scène (réglage centralisé, modulé ensuite par le thème).
export const ENV_INTENSITY = { guide: 0.85, viewer: 0.95 }

let hdrPromise = null

// Préchargement (temps mort) : décode le HDRI avant l'ouverture du guide pour que l'environnement soit prêt.
export function preloadStudioEnvironment() {
  loadStudioHdr()
}

// Le fichier HDRI est chargé une seule fois puis partagé par toutes les scènes (même données sources).
function loadStudioHdr() {
  if (!hdrPromise) {
    hdrPromise = new RGBELoader()
      .setDataType(THREE.HalfFloatType)
      .loadAsync(ENV_URL)
      .catch(() => {
        hdrPromise = null
        return null
      })
  }
  return hdrPromise
}

/**
 * Installe l'environnement PBR de la scène.
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {{ intensity?: number }} [options]
 * @returns {{ setIntensity(v:number):void, dispose():void, readonly source: 'hdri'|'room'|'none' }}
 */
export function createStudioEnvironment(renderer, scene, { intensity = 0.85 } = {}) {
  let disposed = false
  let envTexture = null
  let source = 'none'
  let currentIntensity = intensity
  const pmrem = new THREE.PMREMGenerator(renderer)

  // 1. Repli synchrone : pièce d'environnement de three.js (aucune attente, aucun fichier).
  try {
    envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTexture
    scene.environmentIntensity = currentIntensity
    source = 'room'
  } catch {
    /* environnement facultatif */
  }

  // 2. HDRI studio (RGBELoader + PMREMGenerator) : remplace le repli dès qu'il est décodé.
  loadStudioHdr().then((hdr) => {
    if (disposed || !hdr) return
    try {
      const texture = pmrem.fromEquirectangular(hdr).texture
      if (disposed) {
        texture.dispose()
        return
      }
      const previous = envTexture
      envTexture = texture
      source = 'hdri'
      scene.environment = texture
      scene.environmentIntensity = currentIntensity
      if (previous && previous !== texture) previous.dispose()
    } catch {
      /* HDRI illisible : le repli RoomEnvironment reste en place */
    }
  })

  return {
    get source() {
      return source
    },
    setIntensity(value) {
      currentIntensity = value
      if (!disposed) scene.environmentIntensity = value
    },
    dispose() {
      if (disposed) return
      disposed = true
      try {
        pmrem.dispose()
      } catch {
        /* ignoré */
      }
      if (envTexture) {
        if (scene.environment === envTexture) scene.environment = null
        envTexture.dispose()
        envTexture = null
      }
    },
  }
}
