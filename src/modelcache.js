// Chargement et cache des modèles GLB réels (servis avec le site, aucun téléchargement manuel).
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODEL_BASE = `${import.meta.env.BASE_URL}models/`
const MODEL_CACHE = 'pinpilot-models-v9'
const buffers = new Map()
let dracoLoader = null

export const MODELS = {
  // 27 pièces du kit
  uno: 'blender/uno.glb',
  breadboard: 'blender/breadboard.glb',
  power: 'blender/power.glb',
  'wires-mm': 'blender/wires-mm.glb',
  'wires-fm': 'blender/wires-fm.glb',
  lcd: 'blender/lcd.glb',
  seg1: 'blender/seg1.glb',
  seg4: 'blender/seg4.glb',
  dht: 'blender/dht.glb',
  hcsr: 'blender/hcsr.glb',
  ldr: 'blender/ldr.glb',
  joystick: 'blender/joystick.glb',
  ir: 'blender/ir.glb',
  button: 'blender/button.glb',
  pot: 'blender/pot.glb',
  servo: 'blender/servo.glb',
  relay: 'blender/relay.glb',
  motor: 'blender/motor.glb',
  'led-red': 'blender/led-red.glb',
  'led-green': 'blender/led-green.glb',
  'led-yellow': 'blender/led-yellow.glb',
  'led-blue': 'blender/led-blue.glb',
  'led-rgb': 'blender/led-rgb.glb',
  resistor: 'blender/resistor.glb',
  'buzzer-on': 'blender/buzzer-on.glb',
  'buzzer-passive': 'blender/buzzer-passive.glb',
  chip: 'blender/chip.glb',
  // 11 pièces bonus hors kit
  oled: 'blender/oled.glb',
  pir: 'blender/pir.glb',
  dht22: 'blender/dht22.glb',
  rotary: 'blender/rotary.glb',
  soil: 'blender/soil.glb',
  stepper: 'blender/stepper.glb',
  uln2003: 'blender/uln2003.glb',
  transistor: 'blender/transistor.glb',
  capacitor: 'blender/capacitor.glb',
  diode: 'blender/diode.glb',
  pi: 'blender/pi.glb',
  // Auxiliaires de câblage & alimentation
  dupont: 'blender/dupont-housing.glb',
  'usb-power': 'blender/usb-power-cable.glb',
  'battery-9v': 'blender/battery-9v.glb',
  // Alias rétrocompatibilité
  arduino: 'blender/uno.glb',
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
export function preloadModels(names = ['uno', 'breadboard', 'lcd', 'led-red', 'led-green', 'led-yellow']) {
  for (const name of names) {
    fetchModelBuffer(MODELS[name] || name).catch(() => null)
  }
}
