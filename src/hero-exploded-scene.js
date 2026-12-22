// Scène 3D d'entrée haute performance (60 FPS) : NASA Robonaut 2 en vue éclatée au scroll.
// Rendu à la demande (zéro coût GPU au repos), 0 shadow-map dynamique, matériaux PBR studio.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { isLowPower } from './low-power.js'

const MODEL_URL = `${import.meta.env.BASE_URL}models/robonaut2.glb`

export const HERO_PARTS = [
  {
    id: 'head',
    num: '01',
    name: 'Casque & Optique Stéréo',
    spec: 'Visière saphir · Caméras HD & cou 3 axes',
    side: 'left',
    slot: 0,
    winStart: 0.09,
    winEnd: 0.34,
  },
  {
    id: 'chest',
    num: '02',
    name: 'Plastron & Télémétrie LED',
    spec: 'Bouclier composite · Balises cobalt',
    side: 'right',
    slot: 0,
    winStart: 0.16,
    winEnd: 0.42,
  },
  {
    id: 'core',
    num: '03',
    name: 'Cœur Électronique & MCU',
    spec: 'Contrôleur temps réel · Bus capteurs',
    side: 'right',
    slot: 1,
    winStart: 0.23,
    winEnd: 0.49,
  },
  {
    id: 'arms',
    num: '04',
    name: 'Bras Articulés & Actionneurs',
    spec: 'Épaules 7 DDL · Servomoteurs & coudes',
    side: 'left',
    slot: 1,
    winStart: 0.30,
    winEnd: 0.56,
  },
  {
    id: 'hands',
    num: '05',
    name: 'Mains Dextres & Effecteurs',
    spec: 'Préhension 12 DDL · Capteurs tactiles',
    side: 'right',
    slot: 2,
    winStart: 0.37,
    winEnd: 0.63,
  },
  {
    id: 'chassis',
    num: '06',
    name: 'Dorsale & Châssis Articulé',
    spec: 'Module énergie · Hanches & jambes',
    side: 'left',
    slot: 2,
    winStart: 0.43,
    winEnd: 0.69,
  },
]

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const damp = (curr, target, lambda, dt) => lerp(curr, target, 1 - Math.exp(-lambda * dt))

function disposeTree(root) {
  if (!root) return
  const geos = new Set()
  const mats = new Set()
  root.traverse((obj) => {
    if (obj.geometry && !geos.has(obj.geometry)) {
      geos.add(obj.geometry)
      obj.geometry.dispose()
    }
    const list = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
    for (const m of list) {
      if (!m || mats.has(m)) continue
      mats.add(m)
      if (m.map) m.map.dispose()
      if (m.emissiveMap) m.emissiveMap.dispose()
      m.dispose()
    }
  })
}

// Texture radiale légère (256px) pour l'ombre de contact studio au sol (0 shadow-map pass).
function createStudioStageTextures() {
  const mk = (draw) => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    draw(c.getContext('2d'), 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }

  const glowTex = mk((ctx, S) => {
    const half = S / 2
    const g = ctx.createRadialGradient(half, half, 4, half, half, half)
    g.addColorStop(0, 'rgba(37, 99, 235, 0.38)')
    g.addColorStop(0.36, 'rgba(29, 78, 216, 0.16)')
    g.addColorStop(0.7, 'rgba(15, 23, 42, 0.04)')
    g.addColorStop(1, 'rgba(5, 8, 17, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)

    // Anneau fin optique CAD
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.28)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(half, half, half * 0.62, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.12)'
    ctx.lineWidth = 1
    ctx.setLineDash([5, 7])
    ctx.beginPath()
    ctx.arc(half, half, half * 0.84, 0, Math.PI * 2)
    ctx.stroke()
  })

  const backdropTex = mk((ctx, S) => {
    const g = ctx.createRadialGradient(S * 0.5, S * 0.46, 12, S * 0.5, S * 0.5, S * 0.52)
    g.addColorStop(0, 'rgba(29, 78, 216, 0.34)')
    g.addColorStop(0.45, 'rgba(15, 36, 92, 0.14)')
    g.addColorStop(1, 'rgba(5, 8, 17, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
  })

  return { glowTex, backdropTex }
}

// Palette PBR aérospatiale sculptée (fort contraste studio entre blindage titane-perle,
// articulations carbone-graphite, or NASA brossé, visière saphir et LEDs cobalt).
function createRobonautMaterials() {
  const mat = (opts) => new THREE.MeshStandardMaterial(opts)

  const whiteComposite = mat({
    color: 0xbec9db,
    roughness: 0.34,
    metalness: 0.24,
    envMapIntensity: 1.05,
  })
  const tacticalJoints = mat({
    color: 0x3b485e,
    roughness: 0.62,
    metalness: 0.14,
    envMapIntensity: 0.72,
  })
  const chestShell = mat({
    color: 0xcbd6e8,
    roughness: 0.26,
    metalness: 0.3,
    envMapIntensity: 1.18,
  })
  const backpackGraphite = mat({
    color: 0x162033,
    roughness: 0.44,
    metalness: 0.45,
    envMapIntensity: 1.0,
  })
  const blackTitanium = mat({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.86,
    envMapIntensity: 1.25,
  })
  const greyAlloy = mat({
    color: 0x526178,
    roughness: 0.3,
    metalness: 0.86,
    envMapIntensity: 1.2,
  })
  const satinChrome = mat({
    color: 0xd8e2f0,
    roughness: 0.18,
    metalness: 0.95,
    envMapIntensity: 1.45,
  })
  const nasaGold = mat({
    color: 0xd4a03c,
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 1.48,
  })
  const headGold = mat({
    color: 0xdeb04a,
    roughness: 0.19,
    metalness: 0.95,
    envMapIntensity: 1.55,
  })
  const sapphireVisor = mat({
    color: 0x06142e,
    roughness: 0.06,
    metalness: 0.98,
    envMapIntensity: 2.1,
  })
  const blueLed = mat({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 2.4,
    roughness: 0.16,
    metalness: 0.1,
  })

  return {
    'R2.WhiteCloth.Generic': tacticalJoints,
    'R2.WhiteCloth.Generic.001': tacticalJoints,
    'R2.WhiteCloth.Arm': tacticalJoints,
    WhitePlastic: whiteComposite,
    'R2.ChestCover': chestShell,
    'R2.Backpack': backpackGraphite,
    BlackMetal: blackTitanium,
    GreyMetal: greyAlloy,
    'Chrome.Rough': satinChrome,
    'R2.GoldMetal': nasaGold,
    'R2.GoldMetal.Head': headGold,
    'Visor.001': sapphireVisor,
    BlueLights: blueLed,
  }
}

// Cœur électronique interne (PCB + MCU + anneau cobalt lumineux) révélé à l'ouverture du plastron.
function buildNeuralCoreModule() {
  const group = new THREE.Group()
  group.name = 'PinPilotNeuralCore'

  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x091c3e,
    emissive: 0x0b2a66,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.32,
  })
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.88,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a648,
    roughness: 0.22,
    metalness: 0.94,
  })
  const chipMat = new THREE.MeshStandardMaterial({
    color: 0x090f1a,
    roughness: 0.38,
    metalness: 0.4,
  })
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xbfdbfe,
    emissive: 0x3b82f6,
    emissiveIntensity: 2.8,
    roughness: 0.15,
    metalness: 0.1,
  })

  // Châssis PCB principal
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.032), pcbMat)
  group.add(board)

  // Cadre dissipateur usiné
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.47, 0.02), frameMat)
  bezel.position.z = -0.018
  group.add(bezel)

  // Puce MCU centrale + double anneau d'énergie cobalt
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.026), chipMat)
  mcu.position.set(0, 0.04, 0.024)
  group.add(mcu)

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 14, 36), glowMat)
  ring.position.set(0, 0.04, 0.03)
  group.add(ring)

  const dieCore = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.034), glowMat)
  dieCore.position.set(0, 0.04, 0.03)
  group.add(dieCore)

  // Barrette de broches dorées en bas (signature PinPilot)
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.034, 0.03), chipMat)
  headerBar.position.set(0, -0.155, 0.024)
  group.add(headerBar)

  const pinGeo = new THREE.BoxGeometry(0.012, 0.028, 0.04)
  for (let i = -4; i <= 4; i++) {
    const pin = new THREE.Mesh(pinGeo, goldMat)
    pin.position.set(i * 0.028, -0.155, 0.03)
    group.add(pin)
  }

  // Deux barres télémétrie latérales lumineuses
  const railGeo = new THREE.BoxGeometry(0.018, 0.28, 0.018)
  const railL = new THREE.Mesh(railGeo, glowMat)
  railL.position.set(-0.155, 0.02, 0.024)
  const railR = new THREE.Mesh(railGeo, glowMat)
  railR.position.set(0.155, 0.02, 0.024)
  group.add(railL, railR)

  return { group, glowMat }
}

// Associe chaque nœud du GLB Robonaut 2 (après sanitisation GLTFLoader qui retire les '.')
// à son sous-ensemble et à son vecteur d'éclatement.
// Repère brut du GLB (avant rotation Y = Math.PI sur robotRig) :
//   raw -Z = vers la caméra (+Z monde), raw +Z = vers l'arrière (-Z monde)
//   raw -X = droite écran (+X monde), raw +X = gauche écran (-X monde)
function classifyRobonautNode(name) {
  if (!name) return null

  // Doublon orphelin flottant sous les pieds dans l'export NASA d'origine (raw "R2.Hips" -> "R2Hips")
  if (name === 'R2Hips' || name === 'R2.Hips') return { hide: true }

  // Bassin réel connecté au torse (raw "R2_Hips")
  if (name === 'R2_Hips') {
    return { partId: 'chassis', delta: [0, -0.18, 0.02], rot: [0, 0, 0] }
  }

  const clean = name.replace(/[._]/g, '')

  // 01 · Casque & cou 3 axes
  if (clean === 'R2Head' || clean.startsWith('R2Head')) {
    return { partId: 'head', delta: [0, 0.54, -0.12], rot: [0.06, 0, 0] }
  }
  if (clean === 'R2NeckYaw') {
    return { partId: 'head', delta: [0, 0.34, -0.06], rot: [0, 0, 0] }
  }
  if (clean === 'R2NeckPitch' || clean === 'R2NeckBase') {
    return { partId: 'head', delta: [0, 0.18, -0.04], rot: [0, 0, 0] }
  }

  // 02 · Plastron avant & balises LED épaules (glisse franchement vers la caméra pour révéler le cœur)
  if (clean === 'R2ChestCover' || clean.startsWith('TorsoShoulderLight')) {
    return { partId: 'chest', delta: [0, 0.1, -0.82], rot: [0.07, 0, 0] }
  }

  // 03 · Torse central (ancre arrière qui recule légèrement pour dégager le Neural Core)
  if (clean === 'R2Torso') {
    return { partId: 'core', delta: [0, 0.02, 0.14], rot: [0, 0, 0] }
  }

  // 04 · Bras articulés (expansion symétrique en cascade)
  const isLeft = clean.endsWith('L')
  const isRight = clean.endsWith('R')
  const xSign = isLeft ? -1 : isRight ? 1 : 0

  if (clean.startsWith('R2InnerShoulder')) {
    return { partId: 'arms', delta: [xSign * 0.2, 0.12, -0.04], rot: [0, 0, xSign * -0.04] }
  }
  if (clean.startsWith('R2OuterShoulder')) {
    return { partId: 'arms', delta: [xSign * 0.34, 0.16, -0.06], rot: [0, 0, xSign * -0.06] }
  }
  if (clean.startsWith('R2Bicep')) {
    return { partId: 'arms', delta: [xSign * 0.5, 0.12, -0.1], rot: [0, 0, xSign * -0.07] }
  }
  if (clean.startsWith('R2Elbow')) {
    return { partId: 'arms', delta: [xSign * 0.64, 0.08, -0.14], rot: [0, 0, xSign * -0.09] }
  }

  // 05 · Mains dextres & effecteurs
  if (clean.startsWith('R2HandCover')) {
    return { partId: 'hands', delta: [xSign * 0.84, 0.04, -0.18], rot: [0, xSign * 0.08, xSign * -0.07] }
  }
  if (clean.startsWith('R2EndEffector') || /^R20\d+$/.test(clean)) {
    const s = isLeft || clean === 'R2001' || clean === 'R2002' ? -1 : 1
    return { partId: 'chassis', delta: [s * 0.24, -0.5, -0.06], rot: [0, 0, 0] }
  }

  // 06 · Dorsale & châssis jambes
  if (clean.startsWith('R2Backpack')) {
    return { partId: 'chassis', delta: [0, 0.16, 0.64], rot: [-0.08, 0, 0] }
  }
  if (clean.startsWith('R2Knee01')) {
    return { partId: 'chassis', delta: [xSign * 0.1, -0.22, -0.02], rot: [0, 0, 0] }
  }
  if (clean.startsWith('R2Knee02')) {
    return { partId: 'chassis', delta: [xSign * 0.16, -0.34, -0.04], rot: [0, 0, 0] }
  }
  if (clean.startsWith('R2Knee03')) {
    return { partId: 'chassis', delta: [xSign * 0.2, -0.44, -0.05], rot: [0, 0, 0] }
  }
  if (clean.startsWith('R2Foot')) {
    return { partId: 'chassis', delta: [xSign * 0.24, -0.52, -0.06], rot: [0, 0, 0] }
  }

  return null
}

export function createHeroExplodedScene({ canvas, container, onLoadError, onStateChange } = {}) {
  const lowPower = isLowPower()
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !lowPower,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    })
  } catch (err) {
    if (onLoadError) onLoadError(err)
    return null
  }

  const maxDpr = lowPower ? 1.0 : 1.5
  const initialDpr = Math.min(window.devicePixelRatio || 1, maxDpr)
  renderer.setPixelRatio(initialDpr)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.shadowMap.enabled = false

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x050811)

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60)
  camera.position.set(0, 0.35, 7.6)

  // Environnement HDR studio généré une seule fois puis libéré
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex
  scene.environmentIntensity = 0.92
  pmrem.dispose()

  // Éclairage studio 3 points sculpté (contraste franc sur le blindage + liseré cobalt)
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x070d1f, 0.44)
  scene.add(hemiLight)

  const keyLight = new THREE.DirectionalLight(0xf8fbff, 2.35)
  keyLight.position.set(5.4, 5.4, 3.8)
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0x3b82f6, 2.75)
  rimLight.position.set(-5.6, 3.4, -4.0)
  scene.add(rimLight)

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65)
  fillLight.position.set(-3.8, -0.8, 3.6)
  scene.add(fillLight)

  // Halo de studio et disque au sol (coût GPU quasi nul)
  const { glowTex, backdropTex } = createStudioStageTextures()

  const backdropPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: backdropTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    }),
  )
  backdropPlane.position.set(0, 0.2, -3.4)
  scene.add(backdropPlane)

  const floorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
  )
  floorGlow.rotation.x = -Math.PI / 2
  floorGlow.position.set(0, -1.62, 0)
  scene.add(floorGlow)

  // Racine animée du robot (pivot centré)
  const showcaseRoot = new THREE.Group()
  scene.add(showcaseRoot)

  // Conteneur normalisé du Robonaut 2 (centré et mis à l'échelle à hauteur ~3.2 unités)
  const robotRig = new THREE.Group()
  robotRig.rotation.y = Math.PI // Face vers la caméra (+Z)
  showcaseRoot.add(robotRig)

  // Cœur électronique PinPilot niché dans le torse
  const { group: neuralCore, glowMat: coreGlowMat } = buildNeuralCoreModule()
  const CORE_BASE_POS = new THREE.Vector3(0, 1.74, -0.06)
  neuralCore.position.copy(CORE_BASE_POS)
  neuralCore.rotation.y = Math.PI // Face vers l'avant du robot (raw -Z)
  neuralCore.scale.setScalar(1.02)
  neuralCore.visible = false
  robotRig.add(neuralCore)

  // Anneau de chargement minimaliste pendant le fetch (~100 ms)
  const loaderRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.014, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.48 }),
  )
  loaderRing.rotation.x = Math.PI * 0.42
  showcaseRoot.add(loaderRing)

  const animatedNodes = []
  const partAnchorNodes = new Map()
  let modelLoaded = false
  let modelFade = 0

  // État d'animation + rendu à la demande
  let targetProgress = 0
  let currentProgress = 0
  let pointerX = 0
  let pointerY = 0
  let smoothPointerX = 0
  let smoothPointerY = 0
  let reducedMotion = false
  let width = 1
  let height = 1
  let disposed = false
  let needsRender = true
  let lastRenderedStateKey = ''

  const markDirty = () => {
    needsRender = true
    if (onStateChange) onStateChange()
  }

  // Chargement asynchrone du GLB Robonaut 2
  const loader = new GLTFLoader()
  const materialsByName = createRobonautMaterials()

  loader.load(
    MODEL_URL,
    (gltf) => {
      if (disposed) {
        disposeTree(gltf.scene)
        return
      }

      const model = gltf.scene
      const toHide = []

      // 1. Appliquer matériaux PBR studio et préparer l'inventaire des pièces
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = false
          obj.receiveShadow = false
          const applyOne = (m) => (m && materialsByName[m.name]) || materialsByName.WhitePlastic
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map(applyOne)
          } else {
            obj.material = applyOne(obj.material)
          }
        }
      })

      // Recensement des nœuds top-level / sous-pièces nommées à animer
      const topChildren = [...model.children]
      const walkForAnim = (node) => {
        const spec = classifyRobonautNode(node.name)
        if (spec?.hide) {
          toHide.push(node)
          return
        }
        if (spec) {
          animatedNodes.push({
            obj: node,
            partId: spec.partId,
            basePos: node.position.clone(),
            baseRot: node.rotation.clone(),
            delta: new THREE.Vector3(...spec.delta),
            rot: new THREE.Euler(...spec.rot),
          })
          return
        }
        for (const c of node.children) walkForAnim(c)
      }
      for (const child of topChildren) walkForAnim(child)
      for (const h of toHide) h.visible = false

      // 2. Normaliser l'échelle & centrer Robonaut 2 dans le cadre studio
      robotRig.add(model)
      robotRig.updateMatrixWorld(true)
      const box = new THREE.Box3()
      model.traverse((obj) => {
        if (obj.isMesh && obj.visible) {
          let p = obj
          let vis = true
          while (p) {
            if (!p.visible) { vis = false; break }
            p = p.parent
          }
          if (vis) box.expandByObject(obj)
        }
      })

      // Calcul exact du centre géométrique de chaque sous-ensemble dans le repère de model
      // (match insensible aux points/underscores supprimés par GLTFLoader)
      const invModel = new THREE.Matrix4().copy(model.matrixWorld).invert()
      const anchorTargets = [
        ['head', 'R2Head'],
        ['chest', 'R2ChestCover'],
        ['arms', 'R2BicepR'],
        ['hands', 'R2HandCoverL'],
        ['chassis', 'R2Knee02LowerR'],
      ]
      for (const [partId, cleanTarget] of anchorTargets) {
        const animItem = animatedNodes.find(
          (item) => item.obj.name.replace(/[._]/g, '') === cleanTarget,
        )
        if (!animItem) continue
        const nb = new THREE.Box3().setFromObject(animItem.obj)
        const centerLocal = nb.getCenter(new THREE.Vector3()).applyMatrix4(invModel)
        partAnchorNodes.set(partId, {
          baseCenter: centerLocal,
          delta: animItem.delta,
          partId,
        })
      }

      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      const targetH = 3.16
      const s = targetH / (size.y || 2.4)

      robotRig.scale.setScalar(s)
      robotRig.position.set(-center.x * s, -center.y * s + 0.04, -center.z * s)
      floorGlow.position.y = -targetH * 0.5 - 0.08

      neuralCore.visible = true
      partAnchorNodes.set('core', {
        baseCenter: CORE_BASE_POS.clone(),
        delta: new THREE.Vector3(0, 0, -0.34),
        partId: 'core',
      })

      loaderRing.visible = false
      modelLoaded = true
      modelFade = 0
      markDirty()
    },
    undefined,
    (err) => {
      if (onLoadError) onLoadError(err)
    },
  )

  // ResizeObserver dynamique haute netteté
  function resize() {
    if (disposed) return
    const rect = container.getBoundingClientRect()
    const w = Math.max(1, Math.round(rect.width || window.innerWidth))
    const h = Math.max(1, Math.round(rect.height || window.innerHeight))
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
    if (w === width && h === height && Math.abs(renderer.getPixelRatio() - dpr) < 0.01) return
    width = w
    height = h
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    markDirty()
  }

  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

  const onPointerMove = (e) => {
    if (reducedMotion || lowPower) return
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1
    if (Math.abs(nx - pointerX) > 0.008 || Math.abs(ny - pointerY) > 0.008) {
      pointerX = nx
      pointerY = ny
      markDirty()
    }
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  // Vecteurs de travail réutilisés (0 allocation GC par frame)
  const tmpWorld = new THREE.Vector3()
  const tmpProj = new THREE.Vector3()
  const lookAtTarget = new THREE.Vector3(0, 0.06, 0)
  const partMap = new Map(HERO_PARTS.map((p) => [p.id, p]))
  const anchorResults = HERO_PARTS.map((p) => ({
    id: p.id,
    x: 0,
    y: 0,
    visible: false,
    opacity: 0,
  }))

  function applyPose(p) {
    const isNarrow = width < 768
    const explode = smoothstep(0.08, 0.72, p)
    const finale = smoothstep(0.75, 0.96, p)
    const fadeScale = modelLoaded ? lerp(0.94, 1, modelFade) : 1

    // Rotation fluide du robot au scroll (présentation face → 3/4 dynamique → profil ouvert)
    const scrollYaw = lerp(-0.22, 0.62, smoothstep(0.0, 0.78, p)) + finale * 0.22
    const pointerYaw = reducedMotion ? 0 : smoothPointerX * 0.14
    const pointerPitch = reducedMotion ? 0 : smoothPointerY * -0.055

    showcaseRoot.rotation.set(pointerPitch, scrollYaw + pointerYaw, 0)
    showcaseRoot.position.set(0, lerp(0, 0.12, explode) - finale * 0.18, -finale * 1.1)
    showcaseRoot.scale.setScalar((isNarrow ? 0.76 : 1) * fadeScale * lerp(1, 0.92, finale))

    // Recul progressif de la caméra pour garder toute la vue éclatée parfaitement cadrée
    const camZ = (isNarrow ? 9.4 : 6.7) + explode * (isNarrow ? 2.6 : 2.1) + finale * 1.5
    const camY = lerp(0.28, 0.56, explode) + finale * 0.15
    camera.position.set(smoothPointerX * 0.22, camY, camZ)
    lookAtTarget.set(0, lerp(0.08, 0.02, explode), 0)
    camera.lookAt(lookAtTarget)

    // Décomposition séquentielle pièce par pièce
    for (let i = 0; i < animatedNodes.length; i++) {
      const item = animatedNodes[i]
      const part = partMap.get(item.partId)
      const w = part ? smoothstep(part.winStart, part.winEnd, p) : explode
      item.obj.position.set(
        item.basePos.x + item.delta.x * w,
        item.basePos.y + item.delta.y * w,
        item.basePos.z + item.delta.z * w,
      )
      item.obj.rotation.set(
        item.baseRot.x + item.rot.x * w,
        item.baseRot.y + item.rot.y * w,
        item.baseRot.z + item.rot.z * w,
      )
    }

    // Cœur électronique PinPilot : émerge à l'avant du torse dès que le plastron s'ouvre
    const coreW = smoothstep(0.18, 0.46, p)
    neuralCore.position.set(CORE_BASE_POS.x, CORE_BASE_POS.y, CORE_BASE_POS.z - coreW * 0.36)
    coreGlowMat.emissiveIntensity = lerp(0.8, 3.2, coreW) * (1 - finale * 0.72)

    // Atténuation cinéma de l'éclairage pendant la révélation finale « Build it, don't buy it. »
    keyLight.intensity = lerp(2.35, 0.38, finale)
    rimLight.intensity = lerp(2.75, 0.95, finale)
    fillLight.intensity = lerp(0.65, 0.12, finale)
    hemiLight.intensity = lerp(0.44, 0.12, finale)
    scene.environmentIntensity = lerp(0.92, 0.22, finale)

    // Halo studio & sol atténués à l'arrivée du slogan
    floorGlow.material.opacity = lerp(0.92, 0.24, finale)
    backdropPlane.material.opacity = lerp(0.95, 0.42, finale)
  }

  function updateAnchors(p) {
    showcaseRoot.updateMatrixWorld(true)
    const finaleFade = 1 - smoothstep(0.69, 0.78, p)

    for (let i = 0; i < HERO_PARTS.length; i++) {
      const part = HERO_PARTS[i]
      const out = anchorResults[i]
      const reveal = smoothstep(part.winStart + 0.05, part.winStart + 0.2, p)
      const alpha = modelLoaded ? reveal * finaleFade * modelFade : 0

      if (alpha < 0.02) {
        out.visible = false
        out.opacity = 0
        continue
      }

      const ref = partAnchorNodes.get(part.id)
      if (!ref) {
        out.visible = false
        out.opacity = 0
        continue
      }

      const w = part.id === 'core' ? smoothstep(0.2, 0.48, p) : smoothstep(part.winStart, part.winEnd, p)
      tmpWorld.set(
        ref.baseCenter.x + ref.delta.x * w,
        ref.baseCenter.y + ref.delta.y * w,
        ref.baseCenter.z + ref.delta.z * w,
      )
      tmpWorld.applyMatrix4(robotRig.matrixWorld)
      tmpProj.copy(tmpWorld).project(camera)

      out.x = (tmpProj.x * 0.5 + 0.5) * width
      out.y = (-tmpProj.y * 0.5 + 0.5) * height
      out.visible = tmpProj.z >= -1 && tmpProj.z <= 1
      out.opacity = alpha
    }
    return anchorResults
  }

  function tick(dt) {
    if (disposed) return { progress: currentProgress, anchors: anchorResults, width, height, rendered: false }

    const clampedDt = Math.min(0.05, Math.max(0.001, dt))
    let stillMoving = false

    if (modelLoaded && modelFade < 1) {
      modelFade = Math.min(1, modelFade + clampedDt * 4.5)
      stillMoving = true
      needsRender = true
    } else if (!modelLoaded) {
      loaderRing.rotation.z += clampedDt * 1.4
      stillMoving = true
      needsRender = true
    }

    const diffP = Math.abs(targetProgress - currentProgress)
    if (diffP > 0.0004) {
      currentProgress = reducedMotion ? targetProgress : damp(currentProgress, targetProgress, 10.5, clampedDt)
      if (Math.abs(targetProgress - currentProgress) <= 0.0004) currentProgress = targetProgress
      stillMoving = true
      needsRender = true
    }

    const diffPtr = Math.abs(pointerX - smoothPointerX) + Math.abs(pointerY - smoothPointerY)
    if (diffPtr > 0.0015) {
      smoothPointerX = damp(smoothPointerX, pointerX, 7, clampedDt)
      smoothPointerY = damp(smoothPointerY, pointerY, 7, clampedDt)
      stillMoving = true
      needsRender = true
    }

    if (!needsRender) {
      return {
        progress: currentProgress,
        anchors: anchorResults,
        width,
        height,
        rendered: false,
        needsMoreFrames: false,
      }
    }

    applyPose(currentProgress)
    renderer.render(scene, camera)
    const anchors = updateAnchors(currentProgress)
    needsRender = stillMoving

    const stateKey = `${currentProgress.toFixed(4)}|${width}x${height}|${modelFade.toFixed(2)}`
    const changed = stateKey !== lastRenderedStateKey
    lastRenderedStateKey = stateKey

    return {
      progress: currentProgress,
      anchors,
      width,
      height,
      rendered: true,
      changed,
      needsMoreFrames: stillMoving,
    }
  }

  return {
    setProgress(p) {
      const next = clamp01(p)
      if (Math.abs(next - targetProgress) > 0.0002) {
        targetProgress = next
        markDirty()
      }
    },
    setReducedMotion(flag) {
      reducedMotion = Boolean(flag)
      markDirty()
    },
    tick,
    dispose() {
      disposed = true
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      disposeTree(scene)
      glowTex.dispose()
      backdropTex.dispose()
      if (envTex) envTex.dispose()
      renderer.dispose()
    },
  }
}
