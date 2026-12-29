// Connecteur Dupont 1P réaliste noir mat (profil fin 2,54 × 2,54 × 14 mm fidèle aux vrais câbles)
// avec languette/fenêtre métallique latérale et broche fine (metalness: 0.85, roughness: 0.25),
// et câble USB-B + alimentation 5 V via les modèles Blender GLB (avec repli procédural immédiat).
// Partagé par toutes les scènes 3D (userData.shared = true : jamais libéré par disposeLocal).
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grainRough, disposeLocal } from './parts3d-common.js'
import { loadModel } from './modelcache.js'

let housingGeo = null
let contactGeo = null
let strainGeo = null
let winGeo = null
let housingMat = null
let contactMat = null

let dupontTemplate = null
let dupontPromise = null
const pendingDuponts = new Set()

let usbPowerTemplate = null
let usbPowerPromise = null
const pendingUsbCables = new Set()

let battery9vTemplate = null
let battery9vPromise = null
const pendingBatteryCables = new Set()

function prepareSharedTemplate(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    if (o.geometry) o.geometry.userData.shared = true
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      m.userData.shared = true
      if (m.name === 'M_Tin' || m.name === 'M_Silver' || m.name === 'M_Bat9V_Collar' || m.name === 'M_Bat9V_Tip' || (typeof m.metalness === 'number' && m.metalness > 0.6)) {
        m.metalness = 0.85
        m.roughness = Math.max(m.roughness ?? 0.25, 0.24)
        if ('envMapIntensity' in m) m.envMapIntensity = 0.72
      } else if (m.name === 'M_Cyan_LED') {
        m.emissiveIntensity = Math.max(m.emissiveIntensity ?? 1, 1.2)
      } else {
        if ('envMapIntensity' in m) m.envMapIntensity = 0.45
      }
      m.needsUpdate = true
    }
  })
  return root
}

function cloneTemplate(template, castShadow = true, wireframe = false) {
  const clone = template.clone(true)
  clone.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = castShadow
    o.receiveShadow = true
    if (wireframe) {
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
    }
  })
  return clone
}

function groupHasWireframe(group) {
  let wf = false
  group.traverse((o) => {
    if (wf || !o.isMesh || !o.material) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) if (m && m.wireframe) { wf = true; break }
  })
  return wf
}

function ensureDupont() {
  if (dupontTemplate) return Promise.resolve(dupontTemplate)
  if (!dupontPromise) {
    dupontPromise = loadModel('dupont')
      .then((model) => {
        dupontTemplate = prepareSharedTemplate(model)
        for (const entry of pendingDuponts) {
          const group = entry.ref.deref()
          if (group && group.parent) {
            const wf = groupHasWireframe(group)
            while (group.children.length) group.remove(group.children[0])
            group.add(cloneTemplate(dupontTemplate, entry.castShadow, wf))
          }
        }
        pendingDuponts.clear()
        return dupontTemplate
      })
      .catch(() => {
        dupontPromise = null
        return null
      })
  }
  return dupontPromise
}

function ensureUsbPower() {
  if (usbPowerTemplate) return Promise.resolve(usbPowerTemplate)
  if (!usbPowerPromise) {
    usbPowerPromise = loadModel('usb-power')
      .then((model) => {
        usbPowerTemplate = prepareSharedTemplate(model)
        for (const ref of pendingUsbCables) {
          const group = ref.deref()
          if (group && group.parent) {
            const wf = groupHasWireframe(group)
            while (group.children.length) {
              const old = group.children[0]
              group.remove(old)
              disposeLocal(old)
            }
            group.add(cloneTemplate(usbPowerTemplate, true, wf))
          }
        }
        pendingUsbCables.clear()
        return usbPowerTemplate
      })
      .catch(() => {
        usbPowerPromise = null
        return null
      })
  }
  return usbPowerPromise
}

function ensureBattery9v() {
  if (battery9vTemplate) return Promise.resolve(battery9vTemplate)
  if (!battery9vPromise) {
    battery9vPromise = loadModel('battery-9v')
      .then((model) => {
        battery9vTemplate = prepareSharedTemplate(model)
        for (const ref of pendingBatteryCables) {
          const group = ref.deref()
          if (group && group.parent) {
            const wf = groupHasWireframe(group)
            while (group.children.length) {
              const old = group.children[0]
              group.remove(old)
              disposeLocal(old)
            }
            group.add(cloneTemplate(battery9vTemplate, true, wf))
          }
        }
        pendingBatteryCables.clear()
        return battery9vTemplate
      })
      .catch(() => {
        battery9vPromise = null
        return null
      })
  }
  return battery9vPromise
}

export function preloadWireModels() {
  return Promise.allSettled([ensureDupont(), ensureBattery9v(), ensureUsbPower()])
}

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
  const group = new THREE.Group()
  if (dupontTemplate) {
    group.add(cloneTemplate(dupontTemplate, castShadow))
  } else {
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
    pendingDuponts.add({ ref: new WeakRef(group), castShadow })
    ensureDupont()
  }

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
  const group = new THREE.Group()
  group.name = 'usb-power-cable'
  // Port USB-B réel de uno.glb :
  // face gauche X = -1.54, centre vertical Y = 0.49, centre Z = -0.55.
  group.position.set(arduinoX - 1.54, 0.49, arduinoZ - 0.55)

  if (usbPowerTemplate) {
    group.add(cloneTemplate(usbPowerTemplate, true))
    return group
  }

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

  pendingUsbCables.add(new WeakRef(group))
  ensureUsbPower()

  return group
}

// Pile 9 V alcaline + connecteur clip + cordon rouge/noir + fiche jack DC 5,5 mm enfichée
// dans la prise d'alimentation noire de l'Arduino Uno (X = -1.56, Y = 0.34, Z = +0.72 relatif à l'Arduino).
export function buildBatteryPowerCable(arduinoX, arduinoZ) {
  const group = new THREE.Group()
  group.name = 'battery-power-cable'
  group.position.set(arduinoX - 1.56, 0.34, arduinoZ + 0.72)

  if (battery9vTemplate) {
    group.add(cloneTemplate(battery9vTemplate, true))
    return group
  }

  const { housingMat: hMat, contactMat: cMat } = wireEndMaterials()
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.84,
    metalness: 0.0,
    roughnessMap: grainRough(),
    envMapIntensity: 0.28,
  })
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc82828, roughness: 0.74, metalness: 0.0 })
  const batBodyMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.42, metalness: 0.25 })
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xd8b254, roughness: 0.28, metalness: 0.82 })

  // Fiche jack DC métallique + corps noir moulé
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16).rotateZ(Math.PI / 2), cMat)
  sleeve.position.set(0.06, 0, 0)
  sleeve.castShadow = true
  group.add(sleeve)

  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.24, 0.24, 3, 0.04), hMat)
  grip.position.set(-0.21, 0, 0)
  grip.castShadow = true
  group.add(grip)

  // Pile 9 V PP3 couchée à plat sur l'établi (bas à y = -0.34 => monde y = 0, centre y = +0.10)
  // Orientée de -22° autour de Y pour que les bornes supérieures (-Z) et le clip pointent vers le jack DC.
  const bx = -2.10
  const by = 0.10
  const bz = 0.90
  const angY = -0.38
  const ca = Math.cos(angY)
  const sa = Math.sin(angY)
  const batPt = (lx, ly, lz) => new THREE.Vector3(bx + lx * ca + lz * sa, by + ly, bz - lx * sa + lz * ca)

  const batGroup = new THREE.Group()
  batGroup.position.set(bx, by, bz)
  batGroup.rotation.y = angY

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.88, 1.68, 4, 0.055), batBodyMat)
  body.position.set(0, 0, 0.34)
  body.castShadow = true
  body.receiveShadow = true
  batGroup.add(body)

  const collar = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.88, 0.72, 3, 0.055), collarMat)
  collar.position.set(0, 0, -0.82)
  collar.castShadow = true
  collar.receiveShadow = true
  batGroup.add(collar)

  const snap = new THREE.Mesh(new RoundedBoxGeometry(1.04, 0.46, 0.16, 2, 0.04), hMat)
  snap.position.set(0, 0, -1.30)
  snap.castShadow = true
  batGroup.add(snap)

  const snapNeck = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.22, 0.18, 2, 0.025), hMat)
  snapNeck.position.set(0, 0, -1.43)
  snapNeck.castShadow = true
  batGroup.add(snapNeck)

  group.add(batGroup)

  // Deux fils (rouge + / noir -) sortant proprement du clip sur les bornes supérieures jusqu'au jack DC
  const redCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, 0.015, -0.026),
    new THREE.Vector3(-0.76, -0.14, -0.12),
    new THREE.Vector3(-0.98, -0.295, -0.36),
    new THREE.Vector3(-1.22, -0.295, -0.66),
    batPt(0.055, -0.08, -1.76),
    batPt(0.055, 0.0, -1.49),
  ])
  const blkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, -0.015, 0.026),
    new THREE.Vector3(-0.78, -0.16, -0.05),
    new THREE.Vector3(-1.04, -0.295, -0.32),
    new THREE.Vector3(-1.32, -0.295, -0.70),
    batPt(-0.055, -0.10, -1.78),
    batPt(-0.055, 0.0, -1.49),
  ])
  for (const [curve, mat] of [[redCurve, redMat], [blkCurve, cableMat]]) {
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.026, 10, false), mat)
    wire.castShadow = true
    group.add(wire)
  }

  pendingBatteryCables.add(new WeakRef(group))
  ensureBattery9v()

  return group
}

