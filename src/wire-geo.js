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

// Câble d'alimentation & données USB-B réaliste branché dans le port argenté de l'Arduino Uno,
// relié à une batterie externe / alimentation USB 5 V compacte posée sur l'établi.
// Origine du groupe sur la face d'entrée du port USB-B (X = -1.54, Y = 0.49, Z = -0.55 relatif à l'Arduino).
export function buildUsbPowerCable(arduinoX, arduinoZ) {
  const { housingMat: hMat, contactMat: cMat } = wireEndMaterials()
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.84,
    metalness: 0.0,
    roughnessMap: grainRough(),
    envMapIntensity: 0.28,
  })
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0x1f242e,
    roughness: 0.44,
    metalness: 0.38,
    roughnessMap: grainRough(),
    envMapIntensity: 0.55,
  })
  const bankTrimMat = new THREE.MeshStandardMaterial({
    color: 0x12151b,
    roughness: 0.65,
    metalness: 0.15,
    envMapIntensity: 0.35,
  })
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.0,
  })

  const group = new THREE.Group()
  group.name = 'usb-power-cable'
  // Port USB-B réel de microcontroller-dev-board.glb (normalisé largeur 3.43 = échelle 50) :
  // face gauche X = -1.54, centre vertical Y = 0.49, centre Z = -0.55.
  group.position.set(arduinoX - 1.54, 0.49, arduinoZ - 0.55)

  // 1. Connecteur métallique USB-B profondément enfiché dans la prise argentée de l'Arduino (+X dans le port)
  const metalPlug = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.3, 0.36, 2, 0.02), cMat)
  metalPlug.position.set(0.11, 0, 0)
  metalPlug.castShadow = true
  metalPlug.receiveShadow = true
  group.add(metalPlug)

  // Corps surmoulé noir mat du connecteur USB-B, plaqué juste contre la collerette métallique
  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.4, 0.46, 3, 0.045), hMat)
  grip.position.set(-0.33, 0, 0)
  grip.castShadow = true
  grip.receiveShadow = true
  group.add(grip)

  // 3 nervures anti-glisse + manchon anti-pliure côté USB-B
  const ribGeo = new THREE.BoxGeometry(0.032, 0.42, 0.48)
  for (const rx of [-0.48, -0.4, -0.32]) {
    const rib = new THREE.Mesh(ribGeo, cableMat)
    rib.position.set(rx, 0, 0)
    rib.castShadow = true
    group.add(rib)
  }
  const bootB = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.135, 0.24, 14).rotateZ(Math.PI / 2), cableMat)
  bootB.position.set(-0.72, 0, 0)
  bootB.castShadow = true
  bootB.receiveShadow = true
  group.add(bootB)

  // 2. Cordon USB noir mat qui descend naturellement sur l'établi (table à y = -0.49) puis rejoint la prise USB-A
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.82, 0.0, 0.0),
      new THREE.Vector3(-1.12, -0.18, 0.08),
      new THREE.Vector3(-1.38, -0.415, 0.28),
      new THREE.Vector3(-1.66, -0.415, 0.48),
      new THREE.Vector3(-1.92, -0.31, 0.55),
    ],
    false,
    'centripetal',
    0.5,
  )
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.066, 12, false), cableMat)
  cable.castShadow = true
  cable.receiveShadow = true
  group.add(cable)

  // 3. Connecteur USB-A surmoulé enfiché dans le bloc d'alimentation 5 V
  const bootA = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.082, 0.2, 14).rotateZ(Math.PI / 2), cableMat)
  bootA.position.set(-2.0, -0.31, 0.55)
  bootA.castShadow = true
  group.add(bootA)

  const usbAGrip = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.22, 0.34, 3, 0.035), hMat)
  usbAGrip.position.set(-2.28, -0.31, 0.55)
  usbAGrip.castShadow = true
  usbAGrip.receiveShadow = true
  group.add(usbAGrip)

  const usbAMetal = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.14, 0.26, 2, 0.015), cMat)
  usbAMetal.position.set(-2.54, -0.31, 0.55)
  group.add(usbAMetal)

  // 4. Batterie externe / bloc d'alimentation USB 5 V compact posé à plat sur l'établi (y_bas = -0.49 => Y = 0)
  const bank = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.42, 2.16, 4, 0.08), bankMat)
  bank.position.set(-3.28, -0.28, 0.55)
  bank.castShadow = true
  bank.receiveShadow = true
  group.add(bank)

  // Bandeau latéral sombre + collerette métallique du port USB-A sur la tranche +X du bloc
  const portPlate = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.24, 0.44, 2, 0.015), bankTrimMat)
  portPlate.position.set(-2.57, -0.31, 0.55)
  group.add(portPlate)

  const portBezel = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.18, 0.32, 2, 0.01), cMat)
  portBezel.position.set(-2.555, -0.31, 0.55)
  group.add(portBezel)

  // Rainure décorative + 4 micro-LED cyan de niveau de charge sur le dessus du bloc 5 V
  const groove = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 1.82), bankTrimMat)
  groove.position.set(-2.88, -0.068, 0.55)
  group.add(groove)

  const ledGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.018, 12)
  for (let i = 0; i < 4; i++) {
    const dot = new THREE.Mesh(ledGeo, ledMat)
    dot.position.set(-2.73, -0.068, 0.31 + i * 0.16)
    group.add(dot)
  }

  return group
}

