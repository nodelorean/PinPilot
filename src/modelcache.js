// Chargement et cache des modèles GLB réels (servis avec le site, aucun téléchargement manuel).
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODEL_BASE = `${import.meta.env.BASE_URL}models/`
const MODEL_CACHE = 'pinpilot-models-v5'
const buffers = new Map()
let dracoLoader = null

export const MODELS = {
  arduino: 'microcontroller-dev-board.glb',
  lcd: 'lcd-display-module.glb',
  breadboard: 'breadboard-with-jumper-wires.glb',
  leds: 'through-hole-leds.glb',
  pi: 'single-board-computer.glb',
  dupont: 'sculta/dupont-housing.glb',
  hcsr: 'sculta/hc-sr04.glb',
  dht: 'sculta/dht11.glb',
  pot: 'sculta/potentiometer.glb',
  chassis: 'sculta/kit-chassis.glb',
  servo: 'sculta/servo-sg90.glb',
  relay: 'sculta/relay-5v.glb',
  joystick: 'sculta/joystick-ky023.glb',
  motor: 'sculta/motor-dc.glb',
  button: 'sculta/tactile-button.glb',
  'buzzer-on': 'sculta/buzzer-active.glb',
  'buzzer-passive': 'sculta/buzzer-passive.glb',
  ldr: 'sculta/ldr-gl5528.glb',
  ir: 'sculta/ir-vs1838b.glb',
  chip: 'sculta/ic-dip16.glb',
}

// Les GLB actuels ne sont pas compressés : le décodeur Draco n'est téléchargé que si un
// modèle déclare l'extension KHR_draco_mesh_compression dans son en-tête JSON.
function needsDraco(buf) {
  try {
    const view = new DataView(buf)
    if (buf.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) return false
    const jsonLen = view.getUint32(12, true)
    if (jsonLen > 1024 * 1024) return false
    const json = new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen))
    return json.includes('KHR_draco_mesh_compression')
  } catch {
    return false
  }
}

// Chargement différé du décodeur Draco : son code et ses WASM (fournis par Three.js, servis par Vite)
// ne sont téléchargés que si un GLB compressé arrive. Les modèles actuels ne le sont pas.
async function getDracoLoader() {
  if (!dracoLoader) {
    const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js')
    dracoLoader = new DRACOLoader()
  }
  return dracoLoader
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
          res = await fetch(url, { cache: 'no-cache' })
          if (res.ok) await cache.put(key, res.clone())
        }
        if (res && res.ok) buf = await res.arrayBuffer()
      }
    } catch {
      /* Cache API indisponible : on passe par le réseau */
    }
    if (!buf) {
      const res = await fetch(url, { cache: 'no-cache' })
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
  const loader = new GLTFLoader()
  if (needsDraco(buf)) loader.setDRACOLoader(await getDracoLoader())
  const gltf = await loader.parseAsync(buf, MODEL_BASE)
  return gltf.scene
}

/**
 * Normalisation automatique d'un modèle chargé : calcule sa Box3, le centre sur l'origine
 * et le met à l'échelle de cotes cibles, cohérentes avec le reste de la scène.
 * `target` : une cote scalaire (avec `mode`) ou un objet `{ width, height, depth }` par axe.
 * `object` doit être un modèle frais (position à l'origine, sans parent).
 * @param {THREE.Object3D} object
 * @param {{ target?: number|{width?:number,height?:number,depth?:number}, mode?: 'width'|'height'|'max', center?: boolean, sitOnGround?: boolean }} [options]
 * @returns {THREE.Group} groupe enveloppe, dont `userData.fittedSize` donne la taille finale
 */
export function normalizeModel(object, { target, mode = 'width', center = true, sitOnGround = false } = {}) {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z) || 1
  const ref = (mode === 'height' ? size.y : mode === 'max' ? maxDim : size.x) || maxDim
  let sx = 1
  let sy = 1
  let sz = 1
  if (target && typeof target === 'object') {
    const base = target.width
      ? target.width / (size.x || maxDim)
      : target.height
        ? target.height / (size.y || maxDim)
        : target.depth
          ? target.depth / (size.z || maxDim)
          : 1
    sx = sy = sz = base
    if (target.width) sx = target.width / (size.x || maxDim)
    if (target.height) sy = target.height / (size.y || maxDim)
    if (target.depth) sz = target.depth / (size.z || maxDim)
  } else if (target) {
    sx = sy = sz = target / ref
  }
  const wrapper = new THREE.Group()
  object.scale.multiply(new THREE.Vector3(sx, sy, sz))
  if (center || sitOnGround) {
    const c = box.getCenter(new THREE.Vector3())
    if (center) {
      object.position.x -= c.x * sx
      object.position.z -= c.z * sz
      if (!sitOnGround) object.position.y -= c.y * sy
    }
    if (sitOnGround) object.position.y -= box.min.y * sy
  }
  wrapper.add(object)
  wrapper.userData.fittedSize = new THREE.Vector3(size.x * sx, size.y * sy, size.z * sz)
  wrapper.userData.fittedScale = sx
  return wrapper
}

// Préchargement (temps mort ou survol) : télécharge et met en cache les modèles sans bloquer l'affichage.
export function preloadModels(names = ['arduino', 'breadboard', 'lcd', 'leds']) {
  for (const name of names) {
    fetchModelBuffer(MODELS[name] || name).catch(() => null)
  }
}
