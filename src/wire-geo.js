// Embout de fil unique (pastille + manchon soudés) partagé par les deux scènes 3D.
// Un seul maillage par extrémité au lieu de deux : moins d'appels de rendu à chaque image.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const cache = {}

export function wireEndGeometry(software) {
  const key = software ? 'low' : 'hi'
  if (!cache[key]) {
    const cap = new THREE.SphereGeometry(0.062, software ? 8 : 10, software ? 6 : 8)
    const sleeve = new THREE.CylinderGeometry(0.068, 0.068, 0.19, software ? 8 : 10, 1)
    sleeve.translate(0, 0.095, 0)
    const merged = mergeGeometries([cap, sleeve])
    merged.userData.shared = true
    cap.dispose()
    sleeve.dispose()
    cache[key] = merged
  }
  return cache[key]
}
