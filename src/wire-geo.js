// Connecteur Dupont 1P réaliste noir mat (basé sur le profil réel 2,54 × 2,54 × 14 mm de sculta)
// avec contact métallique doré/étain et collier de maintien côté câble.
// Partagé par toutes les scènes 3D (userData.shared = true : jamais libéré par disposeLocal).
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

let housingGeo = null
let contactGeo = null
let ferruleGeo = null
let housingMat = null
let contactMat = null
let ferruleMat = null

// Géométrie du corps Dupont 1P chanfreiné (base y = 0 au point de contact broche/trou, remonte vers +Y).
export function wireEndGeometry() {
  if (!housingGeo) {
    housingGeo = new RoundedBoxGeometry(0.118, 0.28, 0.118, 2, 0.014)
    housingGeo.translate(0, 0.155, 0)
    housingGeo.userData.shared = true
  }
  return housingGeo
}

export function wireEndMaterials() {
  if (!housingMat) {
    housingMat = new THREE.MeshPhysicalMaterial({
      color: 0x14161b,
      roughness: 0.68,
      metalness: 0.05,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
    })
    housingMat.userData.shared = true
  }
  if (!contactMat) {
    contactMat = new THREE.MeshStandardMaterial({
      color: 0xe6be5c,
      metalness: 1.0,
      roughness: 0.18,
      envMapIntensity: 1.35,
    })
    contactMat.userData.shared = true
  }
  if (!ferruleMat) {
    ferruleMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 1.0,
      roughness: 0.24,
      envMapIntensity: 1.25,
    })
    ferruleMat.userData.shared = true
  }
  return { housingMat, contactMat, ferruleMat }
}

export function createDupontEnd(pos, dir, castShadow = true) {
  const { housingMat: hMat, contactMat: cMat, ferruleMat: fMat } = wireEndMaterials()
  const hGeo = wireEndGeometry()
  if (!contactGeo) {
    contactGeo = new THREE.BoxGeometry(0.036, 0.095, 0.036)
    contactGeo.translate(0, 0.025, 0)
    contactGeo.userData.shared = true
  }
  if (!ferruleGeo) {
    ferruleGeo = new THREE.CylinderGeometry(0.062, 0.068, 0.05, 12)
    ferruleGeo.translate(0, 0.31, 0)
    ferruleGeo.userData.shared = true
  }
  const group = new THREE.Group()
  const body = new THREE.Mesh(hGeo, hMat)
  body.castShadow = castShadow
  body.receiveShadow = true
  const pin = new THREE.Mesh(contactGeo, cMat)
  pin.castShadow = false
  const collar = new THREE.Mesh(ferruleGeo, fMat)
  collar.castShadow = castShadow
  // Petite fenêtre latérale dorée caractéristique des connecteurs Dupont 1P.
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.055, 0.012),
    cMat,
  )
  win.position.set(0, 0.19, 0.057)
  win.userData.noWireframe = true
  group.add(body, pin, collar, win)

  const up = new THREE.Vector3(0, 1, 0)
  const n = dir.clone().normalize()
  if (n.lengthSq() > 1e-6) group.quaternion.setFromUnitVectors(up, n)
  group.position.set(pos[0], pos[1], pos[2])
  return group
}
