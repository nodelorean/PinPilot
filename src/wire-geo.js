// Embout de fil unique (manchon moulé d'un fil jumper) partagé par les deux scènes 3D.
// Un seul maillage par extrémité : nez arrondi au point de contact, puis manchon légèrement
// conique qui rejoint l'isolant du fil (rayon 0,056) sans marche visible.
import * as THREE from 'three'

const cache = {}

export function wireEndGeometry(software) {
  const key = software ? 'low' : 'hi'
  if (!cache[key]) {
    // Profil de révolution [rayon, hauteur] : base (y = 0) au point de branchement, sommet
    // fondu dans le tube du fil.
    const profile = [
      [0.0, 0.0],
      [0.021, 0.002],
      [0.039, 0.012],
      [0.05, 0.028],
      [0.061, 0.042],
      [0.071, 0.06],
      [0.07, 0.1],
      [0.065, 0.14],
      [0.059, 0.168],
      [0.056, 0.19],
    ]
    const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), software ? 8 : 14)
    geo.userData.shared = true
    cache[key] = geo
  }
  return cache[key]
}
