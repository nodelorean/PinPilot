// Chargement et cache des modèles GLB réels (servis avec le site, aucun téléchargement manuel).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODEL_BASE = `${import.meta.env.BASE_URL}models/`
const MODEL_CACHE = 'pinpilot-models-v1'
const buffers = new Map()

export const MODELS = {
  arduino: 'microcontroller-dev-board.glb',
  lcd: 'lcd-display-module.glb',
  breadboard: 'breadboard-with-jumper-wires.glb',
  leds: 'through-hole-leds.glb',
  pi: 'single-board-computer.glb',
}

async function fetchModelBuffer(file) {
  const url = MODEL_BASE + file
  if (buffers.has(url)) return buffers.get(url)
  const promise = (async () => {
    const key = new URL(url, window.location.href).href
    let buf = null
    try {
      if (typeof caches !== 'undefined') {
        const cache = await caches.open(MODEL_CACHE)
        let res = await cache.match(key)
        if (!res) {
          res = await fetch(url)
          if (res.ok) await cache.put(key, res.clone())
        }
        if (res && res.ok) buf = await res.arrayBuffer()
      }
    } catch {
      /* Cache API indisponible : on passe par le réseau */
    }
    if (!buf) {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Modèle introuvable : ${url}`)
      buf = await res.arrayBuffer()
    }
    return buf
  })()
  buffers.set(url, promise)
  promise.catch(() => buffers.delete(url))
  return promise
}

export async function loadModel(name) {
  const file = MODELS[name] || name
  const buf = await fetchModelBuffer(file)
  const gltf = await new GLTFLoader().parseAsync(buf, MODEL_BASE)
  return gltf.scene
}

// Préchargement (temps mort ou survol) : télécharge et met en cache les modèles sans bloquer l'affichage.
export function preloadModels(names = ['arduino', 'breadboard', 'lcd', 'leds']) {
  for (const name of names) {
    fetchModelBuffer(MODELS[name] || name).catch(() => null)
  }
}
