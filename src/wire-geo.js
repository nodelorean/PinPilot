// Connecteur Dupont 1P réaliste noir mat (profil fin 2,54 × 2,54 × 14 mm fidèle aux vrais câbles)
// avec languette/fenêtre métallique latérale et broche fine (metalness: 0.85, roughness: 0.25).
// Partagé par toutes les scènes 3D (userData.shared = true : jamais libéré par disposeLocal).
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grainRough } from './parts3d-common.js'

let housingGeo = null
let contactGeo = null
let strainGeo = null
let winGeo = null
let housingMat = null
let contactMat = null

export function wireEndGeometry() {
  if (!housingGeo) {
    housingGeo = new RoundedBoxGeometry(0.092, 0.26, 0.092, 2, 0.008)
    housingGeo.translate(0, 0.145, 0)
    housingGeo.userData.shared = true
  }
  return housingGeo
}

export function wireEndMaterials() {
  if (!housingMat) {
    housingMat = new THREE.MeshStandardMaterial({
      color: 0x15171c,
      roughness: 0.78,
      metalness: 0.0,
      roughnessMap: grainRough(),
      envMapIntensity: 0.35,
    })
    housingMat.userData.shared = true
  }
  if (!contactMat) {
    contactMat = new THREE.MeshStandardMaterial({
      color: 0xd8dee6,
      metalness: 0.85,
      roughness: 0.25,
      envMapIntensity: 0.75,
    })
    contactMat.userData.shared = true
  }
  return { housingMat, contactMat }
}

export function createDupontEnd(pos, dir, castShadow = true) {
  const { housingMat: hMat, contactMat: cMat } = wireEndMaterials()
  const hGeo = wireEndGeometry()
  if (!contactGeo) {
    // Broche carrée 0,64 mm fine et nette
    contactGeo = new THREE.BoxGeometry(0.024, 0.095, 0.024)
    contactGeo.translate(0, 0.022, 0)
    contactGeo.userData.shared = true
  }
  if (!strainGeo) {
    // Gaine fine côté fil (adaptée au rayon de câble fin 0.028)
    strainGeo = new THREE.CylinderGeometry(0.031, 0.036, 0.038, 10)
    strainGeo.translate(0, 0.292, 0)
    strainGeo.userData.shared = true
  }
  if (!winGeo) {
    winGeo = new THREE.BoxGeometry(0.038, 0.048, 0.01)
    winGeo.translate(0, 0.175, 0.044)
    winGeo.userData.shared = true
  }

  const group = new THREE.Group()
  const body = new THREE.Mesh(hGeo, hMat)
  body.castShadow = castShadow
  body.receiveShadow = true

  const pin = new THREE.Mesh(contactGeo, cMat)
  pin.castShadow = false

  const strain = new THREE.Mesh(strainGeo, hMat)
  strain.castShadow = castShadow

  // Petite fenêtre latérale métallique argentée caractéristique des connecteurs Dupont 1P
  const win = new THREE.Mesh(winGeo, cMat)
  win.userData.noWireframe = true

  group.add(body, pin, strain, win)

  const up = new THREE.Vector3(0, 1, 0)
  const n = dir.clone().normalize()
  if (n.lengthSq() > 1e-6) group.quaternion.setFromUnitVectors(up, n)
  group.position.set(pos[0], pos[1], pos[2])
  return group
}

// Câble d'alimentation & données USB-B réaliste branché sur le port argenté de l'Arduino Uno.
// Origine du groupe sur l'entrée du port USB-B ; +X entre dans la carte, le câble descend sur l'établi.
export function buildUsbPowerCable(arduinoX, arduinoZ) {
  const { housingMat: hMat, contactMat: cMat } = wireEndMaterials()
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.82,
    metalness: 0.0,
    roughnessMap: grainRough(),
    envMapIntensity: 0.3,
  })
  const group = new THREE.Group()
  group.name = 'usb-power-cable'
  group.position.set(arduinoX - 1.72, 0.34, arduinoZ - 0.6)

  // Connecteur métallique USB-B qui s'insère dans la prise argentée de l'Arduino
  const metalPlug = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.3, 0.34, 2, 0.02), cMat)
  metalPlug.position.set(0.06, 0, 0)
  metalPlug.castShadow = true
  metalPlug.receiveShadow = true
  group.add(metalPlug)

  // Corps surmoulé noir mat du connecteur USB-B
  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.42, 0.48, 3, 0.045), hMat)
  grip.position.set(-0.35, 0, 0)
  grip.castShadow = true
  grip.receiveShadow = true
  group.add(grip)

  // 3 nervures de préhension anti-glisse + manchon anti-pliure
  const ribGeo = new THREE.BoxGeometry(0.036, 0.44, 0.5)
  for (const rx of [-0.52, -0.44, -0.36]) {
    const rib = new THREE.Mesh(ribGeo, cableMat)
    rib.position.set(rx, 0, 0)
    rib.castShadow = true
    group.add(rib)
  }
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.28, 14).rotateZ(Math.PI / 2), cableMat)
  boot.position.set(-0.78, 0, 0)
  boot.castShadow = true
  boot.receiveShadow = true
  group.add(boot)

  // Cordon USB rond noir mat qui redescend naturellement sur l'établi
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.9, 0, 0),
      new THREE.Vector3(-1.35, -0.08, -0.04),
      new THREE.Vector3(-1.85, -0.22, -0.14),
      new THREE.Vector3(-2.55, -0.255, -0.28),
      new THREE.Vector3(-3.55, -0.255, -0.46),
      new THREE.Vector3(-4.65, -0.255, -0.62),
    ],
    false,
    'centripetal',
    0.5,
  )
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.082, 12, false), cableMat)
  cable.castShadow = true
  cable.receiveShadow = true
  group.add(cable)

  return group
}

