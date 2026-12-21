// Contrôleur de zoom orbital partagé par les deux scènes 3D (station météo et guides génériques).
// Molette, pincement du pavé tactile (ctrl + molette) et boutons − / + lissent le zoom vers une cible
// en quelques images. Caméra en perspective : on rapproche / éloigne la caméra ; caméra
// orthographique (style isométrique) : on change son facteur `zoom`. Le pincement tactile à deux
// doigts reste celui d'OrbitControls : son `start` remet la cible à zéro pour ne pas lutter.
import * as THREE from 'three'

const ZOOM_STEP = 0.0011 // ~11 % par cran de molette (deltaY = 100)
const ZOOM_PINCH = 10 // pincement du pavé tactile (ctrl + molette) : plus sensible
const ZOOM_RATE = 14 // lissage exponentiel (1/s) : rapide au début, sans à-coup à l'arrivée
const ZOOM_SNAP = 0.01 // distance sous laquelle la caméra est posée sur la cible
const ZOOM_SNAP_ORTHO = 0.004 // même seuil, en facteur de zoom orthographique
const ZOOM_MAX_DELTA = 320
const ZOOM_BTN_ORTHO = 0.22 // un clic − / + multiplie le zoom par exp(±0,22) ≈ ±25 %

export function createOrbitZoom({ camera, controls, container, onInteract, noteMotion, schedule }) {
  const ortho = Boolean(camera.isOrthographicCamera)
  let target = 0
  const dir = new THREE.Vector3()
  let disposed = false

  const clampDist = (dist) => Math.max(controls.minDistance, Math.min(controls.maxDistance, dist))
  const clampZoom = (z) => {
    const lo = controls.minZoom ?? 0.1
    const hi = controls.maxZoom ?? 20
    return Math.max(lo, Math.min(hi, z))
  }

  function onWheel(event) {
    if (disposed) return
    event.preventDefault()
    event.stopPropagation()
    onInteract?.()
    const raw = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1) * (event.ctrlKey ? ZOOM_PINCH : 1)
    const delta = Math.max(-ZOOM_MAX_DELTA, Math.min(ZOOM_MAX_DELTA, raw))
    if (!delta) return
    if (ortho) {
      // Molette vers le bas (delta > 0) : dézoom (facteur plus petit).
      target = clampZoom((target || camera.zoom) * Math.exp(-delta * ZOOM_STEP))
    } else {
      const dist = camera.position.distanceTo(controls.target)
      target = clampDist((target || dist) * Math.exp(delta * ZOOM_STEP))
    }
    noteMotion?.()
    schedule()
  }
  container.addEventListener('wheel', onWheel, { passive: false, capture: true })

  // Rotation, pincement tactile ou déplacement : la main de l'utilisateur reprend la priorité.
  function onControlStart() {
    target = 0
  }
  controls.addEventListener('start', onControlStart)

  return {
    get active() {
      return target !== 0
    },
    cancel() {
      target = 0
    },
    zoomBy(delta) {
      if (disposed) return
      onInteract?.()
      if (ortho) {
        target = clampZoom((target || camera.zoom) * Math.exp(-delta * ZOOM_BTN_ORTHO))
      } else {
        const dist = camera.position.distanceTo(controls.target)
        target = clampDist((target || dist) + delta)
      }
      noteMotion?.()
      schedule()
    },
    // Avance le glissement d'une image. Renvoie true tant que le zoom change.
    update(dt) {
      if (!target) return false
      if (ortho) {
        const z = camera.zoom
        let next = z + (target - z) * (1 - Math.exp(-dt * ZOOM_RATE))
        if (Math.abs(next - target) < ZOOM_SNAP_ORTHO) {
          next = target
          target = 0
        }
        camera.zoom = clampZoom(next)
        camera.updateProjectionMatrix()
        return true
      }
      dir.copy(camera.position).sub(controls.target)
      const dist = dir.length()
      if (dist <= 1e-4) {
        target = 0
        return false
      }
      let next = dist + (target - dist) * (1 - Math.exp(-dt * ZOOM_RATE))
      if (Math.abs(next - target) < ZOOM_SNAP) {
        next = target
        target = 0
      }
      camera.position.copy(controls.target).addScaledVector(dir, next / dist)
      return true
    },
    dispose() {
      disposed = true
      target = 0
      container.removeEventListener('wheel', onWheel, { capture: true })
      controls.removeEventListener('start', onControlStart)
    },
  }
}
