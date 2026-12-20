// Scène 3D générique des guides pas à pas du catalogue (hors station météo).
// Même principe que scene3d.js : Arduino Uno et breadboard réels (GLB) + pièces procédurales
// de parts3d.js, fils par étape, montage progressif, animation de branchement et caméras.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadModel, normalizeModel, preloadModels } from './modelcache.js'
import { createStudioEnvironment, preloadStudioEnvironment, releaseWarmEnvironment, MODEL_ENV_INTENSITY, ENV_INTENSITY } from './env-hdri.js'
import { precompileScene } from './scene-precompile.js'
import { waitForIdlePaint } from './paint-wait.js'
import { warmUpGpu } from './gpu-warmup.js'
import { takeWarmRenderer, createRendererWithFallback, noteSceneStart, scheduleReplenish, getRendererCaps } from './warm-renderer.js'
import { applyLowPowerRenderer, simplifyMaterials, isLowPower } from './low-power.js'
import { buildPart } from './parts3d.js'
import { rng } from './parts3d-common.js'
import { tableTexture, tableTextureDark } from './table-texture.js'
import { wireEndGeometry } from './wire-geo.js'
import { createSceneQuality } from './scene-quality.js'
import { buildProjectScene, ARDUINO, LCD_CENTER, LCD_STAND } from './guide-scenes.js'

const BB = { x: 1.4, z: 0.2 }
const WIRE_HEX = { red: 0xe23b2e, black: 0x26262b, yellow: 0xf5c21e, orange: 0xf08a24, blue: 0x2c74d6, green: 0x2f9e4f, white: 0xfbf7ee }
const FOV = 34
const BASE_ASPECT = 1.6

// Appelé pendant un temps mort : les modèles et le HDRI sont déjà en cache à l'ouverture d'un guide.
export function preloadScene() {
  preloadModels(['arduino', 'breadboard', 'lcd'])
  // Rendu logiciel : pas de téléchargement ni de conversion PMREM du HDRI au repos.
  if (isLowPower()) return
  preloadStudioEnvironment()
}

const easeOutCubic = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  const x = Math.min(1, Math.max(0, t)) - 1
  return 1 + c3 * x * x * x + c1 * x * x
}
const easeInOut = (t) => {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Textures dessinées : générées une seule fois, puis réutilisées par les scènes suivantes.
const SHARED_TEXTURES = new Map()
const SHARED_TEXTURE_SET = new Set()
function sharedTexture(key, make) {
  let tex = SHARED_TEXTURES.get(key)
  if (!tex) {
    tex = make()
    SHARED_TEXTURES.set(key, tex)
    SHARED_TEXTURE_SET.add(tex)
  }
  return tex
}

// Texture de breadboard du modèle réel (mêmes trous et rails que l'inventaire).
function breadboardTexture(software = false) {
  const c = document.createElement('canvas')
  // Rendu logiciel : texture dessinée à moitié résolution (mêmes coordonnées via ctx.scale).
  c.width = software ? 512 : 1024
  c.height = software ? 256 : 512
  const ctx = c.getContext('2d')
  if (software) ctx.scale(0.5, 0.5)
  ctx.fillStyle = '#e3d9c5'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.fillStyle = '#c9bfa8'
  ctx.fillRect(0, 236, 1024, 40)
  ctx.strokeStyle = '#a99e88'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(0, 236)
  ctx.lineTo(1024, 236)
  ctx.moveTo(0, 276)
  ctx.lineTo(1024, 276)
  ctx.stroke()
  const rail = (y, color) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 12
    ctx.globalAlpha = 0.95
    ctx.beginPath()
    ctx.moveTo(12, y)
    ctx.lineTo(1012, y)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  rail(40, '#c93a30')
  rail(76, '#2259b4')
  rail(436, '#c93a30')
  rail(472, '#2259b4')
  const hole = (x, y, r) => {
    ctx.fillStyle = '#8b8069'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#564e3f'
    ctx.beginPath()
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 63; i++) {
    const x = 22 + i * 15.8
    for (const y of [40, 76, 436, 472]) hole(x, y, 5.6)
    for (const y of [120, 144, 168, 192, 214, 298, 320, 344, 368, 392]) hole(x, y, 6.4)
  }
  ctx.fillStyle = '#655c4b'
  ctx.font = 'bold 16px monospace'
  ctx.textAlign = 'center'
  for (let i = 0; i < 63; i += 5) {
    ctx.fillText(String(i + 1), 22 + i * 15.8, 104)
    ctx.fillText(String(i + 1), 22 + i * 15.8, 420)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function lcdTexture(lines) {
  return canvasTexture(1024, 288, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#2a66ad')
    g.addColorStop(0.55, '#2f6cb0')
    g.addColorStop(1, '#245a9b')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,0.045)'
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1.3)
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1.2, H)
    ctx.fillStyle = '#f6fbff'
    ctx.shadowColor = 'rgba(190,225,255,0.75)'
    ctx.shadowBlur = 9
    ctx.font = 'bold 62px monospace'
    ctx.textBaseline = 'middle'
    const list = Array.isArray(lines) && lines.length ? lines : ['PinPilot', 'Montage prêt']
    ctx.fillText(String(list[0] || ''), 42, 92)
    ctx.fillText(String(list[1] || ''), 42, 198)
    ctx.shadowBlur = 0
  })
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
}

// Libère un modèle GLB arrivé après la fermeture de la scène (course au démontage).
function disposeModel(model) {
  model.traverse((o) => {
    if (!o.isMesh) return
    o.geometry?.dispose?.()
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) m[k]?.dispose?.()
      m.dispose?.()
    }
  })
}

// Matériaux des modèles GLB (créés à chaque chargement) : libérables à la fermeture de la scène.
function markLocalMaterials(group) {
  group.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) if (m && m.userData) m.userData.local = true
  })
}

function prepareModel(root, maxAniso) {
  root.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      if ('envMapIntensity' in m) m.envMapIntensity = MODEL_ENV_INTENSITY
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        const t = m[k]
        if (t && 'anisotropy' in t) t.anisotropy = maxAniso
      }
    }
  })
}

const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

// Vues de caméra calculées à partir de l'emprise du montage.
function computeViews(bounds) {
  const min = new THREE.Vector3(...bounds.min)
  const max = new THREE.Vector3(...bounds.max)
  const center = min.clone().add(max).multiplyScalar(0.5)
  const corners = []
  for (let i = 0; i < 8; i++) {
    corners.push(new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z))
  }
  const vTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const hTan = vTan * BASE_ASPECT
  const UP = new THREE.Vector3(0, 1, 0)
  const fit = (dirArr) => {
    const dir = new THREE.Vector3(...dirArr).normalize()
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize()
    const up = new THREE.Vector3().crossVectors(dir, right).normalize()
    let dist = 0
    const v = new THREE.Vector3()
    for (const c of corners) {
      v.copy(c).sub(center)
      const x = Math.abs(v.dot(right))
      const y = Math.abs(v.dot(up))
      const z = v.dot(dir)
      dist = Math.max(dist, z + x / hTan, z + y / vTan)
    }
    dist *= 1.07
    const pos = center.clone().addScaledVector(dir, dist)
    return { pos: [pos.x, pos.y, pos.z], target: [center.x, center.y, center.z] }
  }
  return {
    hero: fit([0.38, 0.56, 1]),
    top: fit([0, 1, 0.12]),
    side: fit([-1, 0.42, 0.18]),
    iso: fit([0.65, 0.72, 0.65]),
  }
}

function themeIsDark() {
  return typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'
}

// Fond de scène et tapis de travail selon le thème clair / sombre (atelier de nuit).
const THEME_BG = { light: 0xefebe4, dark: 0x0b1411 }
const THEME_LIGHTS = {
  light: { hemi: 0.56, key: 2.42, fill: 0.45, rim: 0.55, rimColor: 0xdfe9ff, env: 0.82, exposure: 1.03 },
  dark: { hemi: 0.44, key: 2.15, fill: 0.3, rim: 0.85, rimColor: 0xbfe0ff, env: 0.62, exposure: 0.96 },
}

// Cède le fil principal entre deux étapes de construction : l'interface reste réactive
// (onglets, défilement, clic sur une autre vue) pendant que la scène 3D se prépare.
const yieldToMain = () => new Promise((resolve) => setTimeout(resolve, 0))

export async function createScene({ container, calloutLayer, projectId, steps = [], onFirstFrame, onContextLost, onWiringState, showAll = false, isCancelled }) {
  const cancelled = () => (typeof isCancelled === 'function' ? Boolean(isCancelled()) : false)
  const plan = buildProjectScene(projectId, steps)
  if (!plan) return null
  noteSceneStart()
  // Renderer préchauffé pendant un temps mort si possible ; sinon on attend la fin de l'amorçage GPU.
  let renderer = takeWarmRenderer()
  if (!renderer) {
    await warmUpGpu()
    if (cancelled()) return null
    renderer = createRendererWithFallback()
    if (!renderer) return null
    // Création à froid (lien direct, clic très précoce) : prépare une réserve pour les
    // prochains changements de guide.
    scheduleReplenish()
  }
  if (!renderer) return null
  renderer.debug.checkShaderErrors = false
  // Capacités lues au préchauffage (ou ici une seule fois) : aucun contexte WebGL jetable n'est créé.
  const caps = getRendererCaps(renderer)
  const software = caps.software || isLowPower()

  const dpr = window.devicePixelRatio || 1
  // Légère super-résolution pour des bords nets (1,4 à 2×). En rendu logiciel : 1× fixe.
  const fullRatio = software ? 1 : Math.min(2, Math.max(1.4, dpr * 1.3))

  let disposed = false
  let env = null
  const createdCallouts = []
  // Abandon en cours de construction (changement d'onglet, de guide ou fermeture de la vue 3D) :
  // libère le contexte et les ressources déjà créées.
  const abortPartial = () => {
    disposed = true
    if (env) env.dispose()
    releaseWarmEnvironment(renderer)
    for (const el of createdCallouts) el.remove()
    try {
      renderer.dispose()
      renderer.forceContextLoss()
    } catch {
      /* contexte déjà perdu */
    }
    renderer.domElement.remove()
    return null
  }

  // Compte à rebours lancé dès le début : laisse la vue finir sa première peinture pendant que la
  // scène se construit et compile ses shaders, sans temps mort supplémentaire.
  const paintReady = waitForIdlePaint()

  if (software) {
    // Rendu logiciel : pas de passe d'ombres, résolution 1× (voir low-power.js).
    applyLowPowerRenderer(renderer)
  } else {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.domElement.setAttribute('aria-hidden', 'true')
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.display = 'block'

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (onContextLost) onContextLost()
  })

  const scene = new THREE.Scene()
  const startDark = themeIsDark()
  scene.background = new THREE.Color(startDark ? THEME_BG.dark : THEME_BG.light)
  scene.fog = new THREE.Fog(startDark ? THEME_BG.dark : THEME_BG.light, 26, 48)

  const VIEWS = computeViews(plan.bounds)
  const radius = 0.5 * Math.hypot(plan.bounds.max[0] - plan.bounds.min[0], plan.bounds.max[1] - plan.bounds.min[1], plan.bounds.max[2] - plan.bounds.min[2])

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 140)
  camera.position.set(...VIEWS.hero.pos)

  const maxAniso = Math.min(software ? 1 : 8, caps.maxAniso)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minDistance = Math.max(1.8, Math.min(4, radius * 0.35))
  controls.maxDistance = Math.max(32, radius * 5.5)
  controls.minPolarAngle = 0.12
  controls.maxPolarAngle = Math.PI * 0.49
  controls.rotateSpeed = 0.8
  controls.zoomSpeed = 0.9
  controls.autoRotateSpeed = 1.35
  controls.target.set(...VIEWS.hero.target)

  // Environnement PBR : HDRI studio (RGBELoader + PMREMGenerator) avec repli immédiat, mêmes réglages que la scène station-météo.
  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Environnement PBR : HDRI déjà décodé (préchargé) → conversion directe, sans repli coûteux.
  // HDRI déjà décodé (préchargé) → conversion directe. En rendu logiciel, aucun PMREM :
  // les lumières directes sont renforcées à la place.
  env = createStudioEnvironment(renderer, scene, { intensity: ENV_INTENSITY.guide, skip: software })
  const hemi = new THREE.HemisphereLight(0xfff6e8, 0x9a8a76, 0.62)
  scene.add(hemi)
  const key = new THREE.DirectionalLight(0xfff0dc, 2.5)
  key.position.set(5, 12, 9)
  key.castShadow = !software
  key.shadow.mapSize.set(software ? 512 : 2048, software ? 512 : 2048)
  const shadowSpan = Math.max(9, radius * 1.15)
  key.shadow.camera.left = -shadowSpan
  key.shadow.camera.right = shadowSpan
  key.shadow.camera.top = shadowSpan
  key.shadow.camera.bottom = -shadowSpan
  key.shadow.camera.near = 1
  key.shadow.camera.far = 40
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.45)
  fill.position.set(-8, 6, -7)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xdfe9ff, 0.55)
  rim.position.set(-4, 5, -10)
  scene.add(rim)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Tapis de travail : version papier claire et version nuit quadrillée, prêtes toutes les deux.
  const tableTexLight = sharedTexture('table', tableTexture)
  const tableTexDark = sharedTexture('table-dark', tableTextureDark)
  tableTexLight.anisotropy = maxAniso
  tableTexDark.anisotropy = maxAniso
  let tableMat = new THREE.MeshStandardMaterial({ map: startDark ? tableTexDark : tableTexLight, roughness: 0.9, metalness: 0.02, color: 0xffffff })
  tableMat.userData.local = true
  const table = new THREE.Mesh(new THREE.PlaneGeometry(48, 32), tableMat)
  table.rotation.x = -Math.PI / 2
  table.position.y = -0.004
  table.receiveShadow = true
  table.userData.noWireframe = true
  scene.add(table)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  /* ---------- Pièces et montage progressif ---------- */

  const install = []
  function addInstall(id, obj, step, lift) {
    install.push({
      id,
      obj,
      step: Math.max(0, step || 0),
      pivot: obj.position.clone(),
      base: obj.position.clone(),
      lift,
      shown: false,
      active: false,
      t: 0,
      dur: 0.5,
    })
  }

  // Arduino : repli procédural immédiat, remplacé par le modèle réel dès qu'il est prêt.
  const arduinoGroup = new THREE.Group()
  arduinoGroup.position.set(ARDUINO.x, 0, ARDUINO.z)
  const unoFallback = buildPart('uno')
  if (unoFallback) arduinoGroup.add(unoFallback)
  scene.add(arduinoGroup)
  addInstall('arduino', arduinoGroup, plan.arduinoStep, 0)

  const breadboardGroup = new THREE.Group()
  breadboardGroup.position.set(BB.x, 0, BB.z)
  const bbFallback = buildPart('breadboard')
  if (bbFallback) breadboardGroup.add(bbFallback)
  scene.add(breadboardGroup)
  addInstall('breadboard', breadboardGroup, plan.breadboardStep, 0)

  // LCD : module réel (ou repli) centré sur LCD_CENTER, écran personnalisé aux couleurs du
  // projet, et barrette porteuse noire entre la breadboard et la rangée de broches.
  let lcdGroup = null
  let lcdModule = null
  if (plan.lcd) {
    lcdGroup = new THREE.Group()
    lcdGroup.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z)
    lcdModule = new THREE.Group()
    // Repli procédural : carte 4,0 × 1,8, 16 broches dorées sur le bord avant (broche 1 à droite).
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1c6e50, roughness: 0.5, metalness: 0.05 })
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x141d28, roughness: 0.42 })
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.3 })
    for (const m of [pcbMat, bezelMat, goldMat]) m.userData.local = true
    lcdModule.add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.8, 0.6), pcbMat))
    const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.22, 0.05), bezelMat)
    lcdBezel.position.set(0, 0.02, 0.31)
    lcdModule.add(lcdBezel)
    for (let n = 1; n <= 16; n++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), goldMat)
      pin.position.set(1.5375 - (n - 1) * 0.1275, -0.775, 0.33)
      lcdModule.add(pin)
    }
    lcdGroup.add(lcdModule)
    const screenTex = lcdTexture(plan.lcd.lines)
    const screenMat = new THREE.MeshPhysicalMaterial({
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.38,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    })
    screenMat.userData.local = true
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.28, 0.96), screenMat)
    screen.position.set(0, 0, 0.35)
    screen.castShadow = false
    screen.userData.noWireframe = true
    lcdGroup.add(screen)
    // Barrette porteuse : de la surface de la breadboard (y = 0,22) au bas des broches (0,47).
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1d1d21, roughness: 0.6 })
    standMat.userData.local = true
    const stand = new THREE.Mesh(new THREE.BoxGeometry(LCD_STAND.w, LCD_STAND.h, LCD_STAND.d), standMat)
    stand.position.set(LCD_STAND.x, LCD_STAND.y + LCD_STAND.h / 2 - LCD_CENTER.y, LCD_STAND.z)
    stand.castShadow = true
    stand.receiveShadow = true
    stand.userData.noWireframe = true
    lcdGroup.add(stand)
    scene.add(lcdGroup)
    addInstall('lcd', lcdGroup, plan.lcd.step, 0.9)
  }

  // Pièces procédurales du montage.
  for (const part of plan.parts) {
    const obj = buildPart(part.id)
    if (!obj) continue
    obj.position.set(...part.pos)
    obj.rotation.y = part.rot || 0
    prepareModel(obj, maxAniso)
    if (part.id === 'led-rgb' || part.id.startsWith('led-')) {
      // Les matériaux des LED procédurales sont partagés entre les scènes et l'inventaire :
      // on les clone avant de changer teinte/émissivité pour ne pas contaminer les autres vues.
      // Le clone est marqué local pour être libéré avec la scène.
      const local = new Map()
      const localMat = (m) => {
        if (!m || !m.emissive) return m
        let c = local.get(m)
        if (!c) {
          c = m.clone()
          c.userData = { ...(m.userData || {}), shared: false, local: true }
          local.set(m, c)
        }
        return c
      }
      obj.traverse((o) => {
        if (!o.isMesh || !o.material) return
        o.material = Array.isArray(o.material) ? o.material.map(localMat) : localMat(o.material)
        const m = Array.isArray(o.material) ? null : o.material
        // Les pastilles internes (MeshBasicMaterial sans `emissive`) gardent leur couleur.
        if (!m || !m.emissive) return
        if (part.id === 'led-rgb') {
          m.color.set(0x9a5cff)
          m.emissive.set(0x8a3dff)
          m.emissiveIntensity = 1.6
          m.opacity = 0.92
        } else {
          m.emissiveIntensity = 0.9
        }
        m.needsUpdate = true
      })
    }
    scene.add(obj)
    const lift = part.id.startsWith('led-') ? 0.45 : part.id === 'resistor' ? 0.4 : /button|buzzer/.test(part.id) ? 0.6 : 0.8
    addInstall(part.key, obj, part.step, lift)
  }

  // Modèles réels (Arduino et breadboard) en remplacement des replis procéduraux.
  function replaceGroupChildren(group, child) {
    while (group.children.length) {
      const old = group.children[0]
      group.remove(old)
      // Libère la géométrie du repli et ses matériaux locaux (les matériaux partagés sont conservés).
      old.traverse((o) => {
        if (!o.isMesh) return
        if (!o.geometry?.userData?.shared) o.geometry?.dispose?.()
        if (o.isInstancedMesh) o.dispose?.()
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) {
          if (!m || !m.userData?.local) continue
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
            if (m[k] && !m[k].userData?.shared && !SHARED_TEXTURE_SET.has(m[k])) m[k].dispose?.()
          }
          m.dispose?.()
        }
      })
    }
    group.add(child)
    if (wireframe) {
      child.traverse((o) => {
        if (!o.isMesh || o.userData.noWireframe) return
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
      })
    }
    dirty = true
    if (!software) renderer.shadowMap.needsUpdate = true
    schedule()
  }

  // Modèles réels : chargés en parallèle, puis attendus (au plus 1,5 s) avant la compilation
  // des shaders pour que la première image montre déjà les modèles définitifs.
  const realModelsReady = Promise.allSettled([
    loadModel('arduino')
      .then((model) => {
        if (disposed) {
          disposeModel(model)
          return
        }
        // Normalisation Box3 : largeur 3,43 unités, centre XZ et base à y = 0 (même échelle que le guide station).
        const fitted = normalizeModel(model, { target: 3.43, mode: 'width', center: true, sitOnGround: true })
        prepareModel(fitted, maxAniso)
        if (software) simplifyMaterials(fitted, THREE, { lambert: true })
        markLocalMaterials(fitted)
        replaceGroupChildren(arduinoGroup, fitted)
      })
      .catch(() => {}),
    loadModel('breadboard')
      .then((model) => {
        if (disposed) {
          disposeModel(model)
          return
        }
        const plate = new THREE.Group()
        const bbTex = sharedTexture(software ? 'breadboard-low' : 'breadboard', () => breadboardTexture(software))
        bbTex.anisotropy = maxAniso
        const meshes = []
        // On collecte d'abord : déplacer un mesh pendant traverse() fausse la boucle.
        model.traverse((o) => {
          if (o.isMesh && o.material && o.material.name === 'Breadboard') meshes.push(o)
        })
        for (const o of meshes) {
          o.material.map = bbTex
          o.material.color.setHex(0xcdc0a6)
          o.material.roughness = 0.9
          o.material.metalness = 0
          o.material.needsUpdate = true
          plate.add(o)
        }
        if (!plate.children.length) return
        // Normalisation Box3 : emprise 8,25 × 2,75 et épaisseur 0,22 (fils alignés sur la surface).
        const fitted = normalizeModel(plate, { target: { width: 8.25, height: 0.22, depth: 2.75 }, sitOnGround: true })
        prepareModel(fitted, maxAniso)
        if (software) simplifyMaterials(fitted, THREE, { lambert: true })
        markLocalMaterials(fitted)
        replaceGroupChildren(breadboardGroup, fitted)
      })
      .catch(() => {}),
    loadModel('lcd')
      .then((model) => {
        if (disposed || !lcdModule) {
          disposeModel(model)
          return
        }
        // Même orientation que la station météo : l'écran regarde vers +Z, broche 1 à droite;
        // normalisation par Box3 (largeur 4,0) et centre sur LCD_CENTER.
        const inner = new THREE.Group()
        inner.add(model)
        inner.rotation.x = Math.PI / 2
        const pivot = new THREE.Group()
        pivot.add(inner)
        pivot.rotation.z = Math.PI
        const fitted = normalizeModel(pivot, { target: 4.0, mode: 'width', center: true })
        prepareModel(fitted, maxAniso)
        if (software) simplifyMaterials(fitted, THREE, { lambert: true })
        markLocalMaterials(fitted)
        replaceGroupChildren(lcdModule, fitted)
      })
      .catch(() => {}),
  ])

  // Pose d'une pièce en cours d'apparition : elle descend du dessus et grossit jusqu'à sa place.
  function applyPop(it, k) {
    const s = 0.001 + 0.999 * easeOutBack(k)
    const lift = it.lift * (1 - easeOutCubic(k))
    const { base, pivot, obj } = it
    obj.scale.setScalar(s)
    obj.position.set(pivot.x + (base.x - pivot.x) * s, pivot.y + (base.y - pivot.y) * s + lift, pivot.z + (base.z - pivot.z) * s)
  }

  function setInstalled(step, animateFrom = -1) {
    let order = 0
    for (const it of install) {
      const show = it.step <= step
      const animatable = it.lift > 0
      if (!show) {
        if (it.shown && animatable) {
          it.obj.scale.setScalar(1)
          it.obj.position.copy(it.base)
        }
        it.obj.visible = false
        it.active = false
        it.shown = false
        continue
      }
      if (!it.shown) {
        it.obj.visible = true
        if (animateFrom >= 0 && it.step > animateFrom && animatable) {
          it.active = true
          it.t = -Math.min(0.3, order * 0.06)
          order++
          applyPop(it, 0)
        }
      }
      it.shown = true
    }
    dirty = true
    if (!software) renderer.shadowMap.needsUpdate = true
  }

  function updatePops(dt) {
    let active = false
    let changed = false
    for (const it of install) {
      if (!it.active) continue
      it.t += dt
      if (it.t <= 0) {
        active = true
        continue
      }
      const k = Math.min(1, it.t / it.dur)
      applyPop(it, k)
      changed = true
      if (k >= 1) {
        it.active = false
        it.obj.scale.setScalar(1)
        it.obj.position.copy(it.base)
      } else active = true
    }
    return { active, changed }
  }

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  /* ---------- Fils ---------- */

  const WIRE_RADIUS = 0.055
  const WIRE_COUNT = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count)

  function buildWire(colorHex, points, step) {
    // Centripète : la courbe ne dépasse pas des points de contrôle (pas de ventre qui frôlerait
    // le fil voisin ou la couche inférieure dans les virages).
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5)
    const segs = Math.max(software ? 12 : 26, Math.round(curve.getLength() * (software ? 5 : 8)))
    const geo = new THREE.TubeGeometry(curve, segs, WIRE_RADIUS, software ? 6 : 10, false)
    // Rendu logiciel : matériau Lambert créé d'emblée pour que userData.materials reste la
    // référence utilisée par setWireGlow (opacité 0,22 pour les fils hors étape).
    const material = software
      ? new THREE.MeshLambertMaterial({ color: colorHex, transparent: true, opacity: 1 })
      : new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 1 })
    material.userData.local = true
    const group = new THREE.Group()
    const tube = new THREE.Mesh(geo, material)
    tube.castShadow = !software
    tube.renderOrder = 1
    group.add(tube)

    const baseColor = new THREE.Color(colorHex)
    const glowMat = new THREE.MeshBasicMaterial({
      color: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.3),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    })
    glowMat.userData.local = true
    const glowGeo = new THREE.TubeGeometry(curve, software ? Math.max(8, Math.round(segs * 0.65)) : segs, WIRE_RADIUS + 0.042, software ? 4 : 7, false)
    const glow = new THREE.Mesh(glowGeo, glowMat)
    glow.visible = false
    glow.renderOrder = 2
    glow.userData.noWireframe = true
    group.add(glow)

    // Embout unique (pastille + manchon soudés) partagé par tous les fils de la scène.
    const endGeo = wireEndGeometry(software)
    const up = new THREE.Vector3(0, 1, 0)
    const endPartsOf = (atStart) => {
      const p = atStart ? points[0] : points[points.length - 1]
      const dir = curve.getTangentAt(atStart ? 0 : 1).normalize()
      if (!atStart) dir.negate()
      const conn = new THREE.Mesh(endGeo, material)
      conn.position.set(p[0], p[1], p[2])
      conn.quaternion.setFromUnitVectors(up, dir)
      conn.castShadow = !software
      group.add(conn)
      return [conn]
    }
    const startParts = endPartsOf(true)
    const endParts = endPartsOf(false)

    group.userData = {
      step,
      materials: [material],
      baseColor,
      curve,
      pts: points.map((p) => new THREE.Vector3(...p)),
      tubes: [geo, glowGeo],
      glow,
      glowMat,
      startParts,
      endParts,
    }
    return group
  }

  const wires = plan.wires.map((w) => {
    const g = buildWire(WIRE_HEX[w.color] ?? WIRE_HEX.yellow, w.points, w.step)
    g.visible = false
    scene.add(g)
    return g
  })

  // Pointe lumineuse qui parcourt le fil pendant l'animation.
  const tipHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe7a3, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }),
  )
  const tipCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff8e2, toneMapped: false }))
  tipHalo.material.userData.local = true
  tipCore.material.userData.local = true
  tipHalo.renderOrder = 3
  tipCore.renderOrder = 4
  tipHalo.userData.noWireframe = true
  tipCore.userData.noWireframe = true
  const tip = new THREE.Group()
  tip.add(tipHalo, tipCore)
  tip.visible = false
  scene.add(tip)

  // Anneau orange qui entoure la broche ou le trou visé pendant l'animation.
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xe8552c, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })
  spotMat.userData.local = true
  const spot = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 10, 40), spotMat)
  spot.renderOrder = 5
  spot.visible = false
  spot.userData.noWireframe = true
  scene.add(spot)

  // Légendes HTML projetées sur la scène (une étape à la fois).
  const calloutEls = []
  const callouts = (plan.labels || []).map((l) => {
    const el = document.createElement('div')
    el.className = 'cad-callout'
    el.innerHTML = `<span class="cad-callout__label">${escapeHtml(l.text)}</span><span class="cad-callout__line"></span><span class="cad-callout__dot"></span>`
    if (calloutLayer) {
      calloutLayer.appendChild(el)
      calloutEls.push(el)
      createdCallouts.push(el)
    }
    return { step: l.step, pos: new THREE.Vector3(...l.pos), el }
  })

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  /* ---------- État et animation ---------- */

  let currentStep = 0
  let stepInit = false
  let wireframe = false
  let calloutsVisible = true
  let camAnim = null
  let wiring = null
  let wireIn = null
  let visible = true
  let raf = 0
  let dirty = true
  let popPending = false
  let firstFrame = false
  let lastTime = performance.now()
  let canRender = false

  function schedule() {
    if (!raf && !disposed && canRender) raf = requestAnimationFrame(loop)
  }

  function applyThemeColors() {
    const dark = themeIsDark()
    const bg = dark ? THEME_BG.dark : THEME_BG.light
    scene.background.setHex(bg)
    if (scene.fog) scene.fog.color.setHex(bg)
    // Textures déjà dessinées : on échange la carte du tapis, sans rien reconstruire.
    const nextTex = dark ? tableTexDark : tableTexLight
    if (tableMat.map !== nextTex) {
      tableMat.map = nextTex
      tableMat.needsUpdate = true
    }
    tableMat.color.setHex(0xffffff)
    const tune = THEME_LIGHTS[dark ? 'dark' : 'light']
    // Sans environnement PMREM (rendu logiciel), les lumières directes prennent le relais.
    hemi.intensity = tune.hemi + (software ? 0.5 : 0)
    hemi.color.setHex(dark ? 0xb6ccda : 0xfff6e8)
    hemi.groundColor.setHex(dark ? 0x22342c : 0x9a8a76)
    key.intensity = tune.key + (software ? 0.35 : 0)
    key.color.setHex(dark ? 0xffe2c2 : 0xfff0dc)
    fill.intensity = tune.fill + (software ? 0.3 : 0)
    rim.intensity = tune.rim + (software ? 0.15 : 0)
    rim.color.setHex(tune.rimColor)
    env.setIntensity(tune.env)
    renderer.toneMappingExposure = tune.exposure + (software ? 0.06 : 0)
    dirty = true
    schedule()
  }
  const onThemeChange = () => applyThemeColors()
  window.addEventListener('pinpilot:themechange', onThemeChange)
  applyThemeColors()

  // Qualité adaptative partagée : pleine netteté à l'arrêt, baisse pendant les mouvements lents.
  const quality = createSceneQuality({
    renderer,
    container,
    fullRatio,
    isDisposed: () => disposed,
    onChange: () => {
      dirty = true
      schedule()
    },
  })

  // Distance cible du zoom fluide (molette / pincement / boutons) ; 0 = aucun zoom en cours.
  let zoomTarget = 0
  const zoomDir = new THREE.Vector3()

  function animateCamera(view, dur = 0.9) {
    quality.noteMotion()
    zoomTarget = 0
    camAnim = {
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...view.pos),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...view.target),
      t: 0,
      dur,
    }
    schedule()
  }
  controls.addEventListener('start', () => {
    camAnim = null
    if (wiring) cancelWiring()
    quality.noteMotion()
  })
  // Un changement de caméra (rotation amortie, zoom…) doit toujours déclencher un rendu : le zoom
  // d'OrbitControls est appliqué immédiatement, donc `controls.update()` dans la boucle ne voit
  // plus de mouvement et ne redessinerait rien sans ce drapeau.
  controls.addEventListener('change', () => {
    dirty = true
    schedule()
  })

  // Zoom fluide à la molette / au pincement : la molette fixe une distance cible, la caméra la
  // rejoint en quelques images. Le pincement (ctrl + molette) est traité ici aussi pour rester
  // fluide et ne pas zoomer la page.
  function onZoomWheel(event) {
    if (disposed) return
    event.preventDefault()
    event.stopPropagation()
    if (camAnim) camAnim = null
    if (wiring) cancelWiring()
    const raw = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1) * (event.ctrlKey ? 10 : 1)
    const delta = Math.max(-320, Math.min(320, raw))
    if (!delta) return
    const dist = camera.position.distanceTo(controls.target)
    // ~11 % par cran de molette (deltaY = 100), borné par minDistance / maxDistance.
    zoomTarget = Math.max(controls.minDistance, Math.min(controls.maxDistance, (zoomTarget || dist) * Math.exp(delta * 0.0011)))
    quality.noteMotion()
    schedule()
  }
  container.addEventListener('wheel', onZoomWheel, { passive: false, capture: true })

  /* ---------- Animation de branchement (même chorégraphie que la scène station-météo) ---------- */

  const W_CLOSE = new THREE.Vector3(0.72, 1.58, 1.42)
  const WIRE_MIN_DISTANCE = controls.minDistance
  const tmpPos = new THREE.Vector3()

  function placeSpot(target) {
    tmpPos.copy(camera.position).sub(target)
    if (tmpPos.lengthSq() > 1e-6) tmpPos.normalize()
    spot.position.copy(target).addScaledVector(tmpPos, 0.12)
    spot.quaternion.copy(camera.quaternion)
  }

  function setWireGlow(w, active, boost = 0) {
    const ud = w.userData
    for (const m of ud.materials) {
      m.opacity = active ? 1 : 0.22
      m.depthWrite = active
      m.emissive.copy(ud.baseColor)
      m.emissiveIntensity = active ? 0.36 + boost : 0
    }
    ud.glow.visible = active
    ud.glowMat.opacity = active ? 0.2 + boost : 0
  }

  function resetWireAnimState(w) {
    const ud = w.userData
    for (const geo of ud.tubes) geo.setDrawRange(0, Infinity)
    for (const m of ud.startParts) {
      m.visible = true
      m.scale.setScalar(1)
    }
    for (const m of ud.endParts) {
      m.visible = true
      m.scale.setScalar(1)
    }
  }

  function setWiringProgress(w, k) {
    const frac = Math.max(0, Math.min(1, k))
    for (const geo of w.userData.tubes) geo.setDrawRange(0, Math.floor((WIRE_COUNT(geo) * frac) / 3) * 3)
    const done = frac >= 0.999
    for (const m of w.userData.endParts) m.visible = done
  }

  function notifyWiring(playing, completed = false) {
    if (onWiringState) onWiringState(playing, completed)
  }

  function canPlayWiring() {
    return wires.some((w) => w.userData.step === currentStep)
  }

  /* ---------- Arrivée des fils de l'étape : le fil sort du départ puis vient se brancher ---------- */

  const WIRE_IN = { lead: 0.16, stagger: 0.26, pop: 0.32 }

  function wireInDuration(w) {
    return Math.min(0.95, Math.max(0.55, 0.4 + w.userData.curve.getLength() * 0.065))
  }

  function cancelWireIn() {
    if (!wireIn) return
    wireIn = null
    tip.visible = false
  }

  function startWireIn(list) {
    if (!list.length) return
    cancelWireIn()
    const items = []
    let at = WIRE_IN.lead
    for (const w of list) {
      items.push({ w, delay: at, dur: wireInDuration(w) })
      at += WIRE_IN.stagger
    }
    let total = 0
    for (const it of items) {
      total = Math.max(total, it.delay + it.dur + WIRE_IN.pop)
      const w = it.w
      w.visible = false
      resetWireAnimState(w)
      setWireGlow(w, true)
      setWiringProgress(w, 0)
    }
    wireIn = { items, t: 0, total }
    dirty = true
    schedule()
  }

  function updateWireIn(dt) {
    const a = wireIn
    if (!a) return
    a.t += dt
    let tipAt = null
    for (const it of a.items) {
      const w = it.w
      const local = a.t - it.delay
      if (local < 0) {
        w.visible = false
        continue
      }
      w.visible = true
      const ud = w.userData
      const k = Math.min(1, local / it.dur)
      const e = easeInOut(k)
      setWiringProgress(w, e)
      const born = Math.min(1, local / 0.1)
      const startPulse = 1 + 0.22 * Math.sin(Math.min(1, local / 0.36) * Math.PI)
      const startScale = Math.max(0.001, born) * startPulse
      for (const m of ud.startParts) m.scale.setScalar(startScale)
      const after = local - it.dur
      if (after >= 0) {
        const p = Math.min(1, after / WIRE_IN.pop)
        const endScale = after >= WIRE_IN.pop ? 1 : 0.55 + 0.45 * easeOutBack(p)
        for (const m of ud.endParts) m.scale.setScalar(endScale)
        setWireGlow(w, true, 0.34 * (1 - p))
      } else {
        for (const m of ud.endParts) m.scale.setScalar(1)
        setWireGlow(w, true, 0.14 * Math.sin(k * Math.PI))
      }
      if (k < 1) tipAt = ud.curve.getPointAt(Math.max(0.001, Math.min(0.999, e)))
    }
    if (tipAt) {
      tip.position.copy(tipAt)
      tip.visible = true
    } else {
      tip.visible = false
    }
    if (a.t >= a.total) {
      wireIn = null
      tip.visible = false
      if (!software) renderer.shadowMap.needsUpdate = true
    }
    dirty = true
    schedule()
  }

  /* ---------- Lecture « Voir le branchement » ---------- */

  function cancelWiring() {
    if (!wiring) return
    wiring = null
    tip.visible = false
    spot.visible = false
    controls.minDistance = WIRE_MIN_DISTANCE
    for (const w of wires) {
      resetWireAnimState(w)
      setWireGlow(w, w.userData.step === currentStep)
    }
    notifyWiring(false)
    dirty = true
    schedule()
  }

  function finishWiring(completed) {
    wiring = null
    tip.visible = false
    spot.visible = false
    controls.minDistance = WIRE_MIN_DISTANCE
    for (const w of wires) {
      resetWireAnimState(w)
      setWireGlow(w, w.userData.step === currentStep)
    }
    notifyWiring(false, completed)
    dirty = true
    schedule()
  }

  function playWiring() {
    const list = wires.filter((w) => w.userData.step === currentStep)
    if (!list.length) return false
    cancelWireIn()
    if (wiring) cancelWiring()
    camAnim = null
    zoomTarget = 0
    quality.noteMotion()
    const main = list[0]
    const home = VIEWS.hero
    for (const w of list) {
      w.visible = true
      resetWireAnimState(w)
      setWireGlow(w, true)
      setWiringProgress(w, 0)
    }
    controls.minDistance = 0.7
    const pts = main.userData.pts
    const focusOf = (p) => (p.y < 0.2 ? new THREE.Vector3(p.x, 0.235, p.z) : p.clone())
    const start = focusOf(pts[0])
    const end = focusOf(pts[pts.length - 1])
    wiring = {
      list,
      main,
      phase: 'zoom',
      t: 0,
      timing: { zoom: 0.8, dwell: 0.55, draw: 2.3, hold: 0.85, back: 0.8 },
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      start,
      end,
      follow: start.clone(),
      home: { pos: new THREE.Vector3(...home.pos), target: new THREE.Vector3(...home.target) },
    }
    tip.position.copy(start)
    tip.visible = true
    spot.position.copy(start)
    spot.scale.setScalar(1)
    spot.material.opacity = 0.9
    spot.visible = true
    notifyWiring(true)
    dirty = true
    schedule()
    return true
  }

  function updateWiring(dt) {
    const a = wiring
    if (!a) return false
    a.t += dt
    const tm = a.timing
    if (a.phase === 'zoom') {
      const k = Math.min(1, a.t / tm.zoom)
      const e = easeInOut(k)
      camera.position.lerpVectors(a.fromPos, tmpPos.copy(a.start).add(W_CLOSE), e)
      controls.target.lerpVectors(a.fromTarget, a.start, e)
      placeSpot(a.start)
      if (k >= 1) {
        a.phase = 'dwell'
        a.t = 0
        quality.noteMotion()
      }
    } else if (a.phase === 'dwell') {
      placeSpot(a.start)
      const wave = (a.t / 0.55) % 1
      spot.scale.setScalar(0.82 + 0.62 * wave)
      spot.material.opacity = 0.95 * (1 - wave * 0.85)
      const pulse = Math.sin(Math.min(1, a.t / tm.dwell) * Math.PI)
      for (const w of a.list) {
        for (const m of w.userData.startParts) m.scale.setScalar(1 + 0.4 * pulse)
        setWireGlow(w, true, 0.3 * pulse)
      }
      if (a.t >= tm.dwell) {
        for (const w of a.list) {
          for (const m of w.userData.startParts) m.scale.setScalar(1)
          setWireGlow(w, true)
        }
        spot.visible = false
        a.phase = 'draw'
        a.t = 0
        a.follow.copy(a.start)
      }
    } else if (a.phase === 'draw') {
      const k = Math.min(1, a.t / tm.draw)
      const e = easeInOut(k)
      for (const w of a.list) setWiringProgress(w, e)
      const p = a.main.userData.curve.getPointAt(Math.max(0.001, Math.min(0.999, e)))
      a.follow.copy(p)
      controls.target.copy(p)
      camera.position.copy(p).add(W_CLOSE)
      tip.position.copy(p)
      if (k >= 1) {
        for (const w of a.list) setWiringProgress(w, 1)
        tip.visible = false
        a.phase = 'hold'
        a.t = 0
        a.holdFromPos = camera.position.clone()
        a.holdFromTarget = controls.target.clone()
        a.holdToTarget = a.end.clone()
        a.holdToPos = a.end.clone().add(W_CLOSE)
        spot.position.copy(a.end)
        spot.scale.setScalar(1)
        spot.material.opacity = 0.9
        spot.visible = true
      }
    } else if (a.phase === 'hold') {
      const k = Math.min(1, a.t / tm.hold)
      const e = easeInOut(k)
      camera.position.lerpVectors(a.holdFromPos, a.holdToPos, e)
      controls.target.lerpVectors(a.holdFromTarget, a.holdToTarget, e)
      placeSpot(a.end)
      const wave = (a.t / 0.55) % 1
      spot.scale.setScalar(0.82 + 0.62 * wave)
      spot.material.opacity = 0.95 * (1 - wave * 0.85)
      const pulse = Math.sin(k * Math.PI)
      for (const w of a.list) {
        for (const m of w.userData.endParts) m.scale.setScalar(1 + 0.45 * pulse)
        setWireGlow(w, true, 0.38 * pulse)
      }
      if (k >= 1) {
        spot.visible = false
        for (const w of a.list) {
          for (const m of w.userData.endParts) m.scale.setScalar(1)
          setWireGlow(w, true)
        }
        a.phase = 'back'
        a.t = 0
        a.backFromPos = camera.position.clone()
        a.backFromTarget = controls.target.clone()
      }
    } else if (a.phase === 'back') {
      const k = Math.min(1, a.t / tm.back)
      const e = easeInOut(k)
      camera.position.lerpVectors(a.backFromPos, a.home.pos, e)
      controls.target.lerpVectors(a.backFromTarget, a.home.target, e)
      if (k >= 1) {
        finishWiring(true)
        return false
      }
    }
    return true
  }

  /* ---------- Étapes ---------- */

  function setCalloutVisibility() {
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === currentStep)
  }

  function setStep(index) {
    const next = Math.max(0, Math.min(Math.max(0, steps.length - 1), index))
    const prev = currentStep
    const first = !stepInit
    const forward = stepInit && next > prev
    cancelWireIn()
    if (wiring) cancelWiring()
    currentStep = next
    stepInit = true
    for (const w of wires) {
      const s = w.userData.step
      w.visible = showAll || s <= currentStep
      resetWireAnimState(w)
      setWireGlow(w, showAll || s === currentStep)
    }
    setCalloutVisibility()
    setInstalled(currentStep, forward ? prev : -1)
    if (first) {
      camera.position.set(...VIEWS.hero.pos)
      controls.target.set(...VIEWS.hero.target)
      controls.update()
      dirty = true
    } else {
      animateCamera(VIEWS.hero)
    }
    const incoming = wires.filter((w) => w.userData.step === currentStep)
    if (incoming.length) startWireIn(incoming)
    if (!software) renderer.shadowMap.needsUpdate = true
    dirty = true
    schedule()
  }

  const proj = new THREE.Vector3()
  let viewW = 0
  let viewH = 0
  function updateCallouts() {
    if (!calloutsVisible || !calloutLayer) return
    const w = viewW || container.clientWidth
    const h = viewH || container.clientHeight
    for (const c of callouts) {
      if (c.step !== currentStep) continue
      proj.copy(c.pos).project(camera)
      const onScreen = proj.z < 1 && proj.x > -1.05 && proj.x < 1.05 && proj.y > -1.05 && proj.y < 1.05
      c.el.style.left = `${(proj.x * 0.5 + 0.5) * w}px`
      c.el.style.top = `${(-proj.y * 0.5 + 0.5) * h}px`
      c.el.style.visibility = onScreen ? 'visible' : 'hidden'
    }
  }

  function loop(now) {
    raf = 0
    if (disposed || !visible || document.hidden) return
    const rawDt = (now - lastTime) / 1000
    const dt = Math.min(0.05, rawDt)
    lastTime = now
    let needsRender = dirty
    dirty = false
    let animating = false
    if (camAnim) {
      camAnim.t += dt / camAnim.dur
      const k = easeInOut(Math.min(1, camAnim.t))
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, k)
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, k)
      if (camAnim.t >= 1) camAnim = null
      else animating = true
      needsRender = true
    }
    if (wiring) {
      updateWiring(Math.min(0.25, rawDt))
      needsRender = true
      animating = true
    }
    if (wireIn) {
      updateWireIn(Math.min(0.25, rawDt))
      needsRender = true
      animating = true
    }
    let zooming = false
    if (zoomTarget) {
      zoomDir.copy(camera.position).sub(controls.target)
      const dist = zoomDir.length()
      if (dist > 1e-4) {
        // Lissage exponentiel : rapide au début, sans à-coup à l'arrivée.
        let next = dist + (zoomTarget - dist) * (1 - Math.exp(-dt * 14))
        if (Math.abs(next - zoomTarget) < 0.01) {
          next = zoomTarget
          zoomTarget = 0
        }
        camera.position.copy(controls.target).addScaledVector(zoomDir, next / dist)
        zooming = true
      } else {
        zoomTarget = 0
      }
    }
    const moved = controls.update()
    if (moved || zooming) needsRender = true
    const pop = updatePops(dt)
    if (pop.changed) needsRender = true
    if (pop.active) popPending = true
    else if (popPending) {
      // Ombres recalculées une seule fois, à la fin de la pose des pièces (au lieu de chaque image).
      popPending = false
      if (!software) renderer.shadowMap.needsUpdate = true
    }
    const busy = animating || moved || zooming || pop.active
    let renderCost = 0
    if (needsRender) {
      quality.noteMotion()
      const t0 = performance.now()
      renderer.render(scene, camera)
      renderCost = (performance.now() - t0) / 1000
      updateCallouts()
      if (!firstFrame) {
        firstFrame = true
        if (onFirstFrame) onFirstFrame()
      }
    }
    quality.sample(rawDt, renderCost, busy, needsRender)
    if (busy) schedule()
  }

  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    viewW = w
    viewH = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const baseHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    camera.fov = camera.aspect >= BASE_ASPECT ? FOV : Math.min(68, THREE.MathUtils.radToDeg(2 * Math.atan((baseHalf * BASE_ASPECT) / camera.aspect)))
    camera.updateProjectionMatrix()
    dirty = true
    schedule()
  }
  // Prépare l'environnement et compile les shaders pendant que la vue se peint : les liaisons
  // de programmes se font en parallèle (KHR_parallel_shader_compile) sans bloquer l'interface.
  if (software) {
    simplifyMaterials(scene, THREE, { lambert: true })
    // Le tapis a été converti en Lambert : applyThemeColors doit piloter le matériau réellement rendu.
    tableMat = table.material
  }
  if (cancelled()) return abortPartial()
  await env.ready
  if (cancelled()) return abortPartial()
  // En rendu logiciel, on n'attend pas les GLB : la scène s'affiche tout de suite avec les replis
  // (déjà détaillés), puis les modèles réels arrivent et sont simplifiés à leur tour.
  if (!software) await Promise.race([realModelsReady, new Promise((resolve) => setTimeout(resolve, 1500))])
  if (cancelled()) return abortPartial()
  await precompileScene(renderer, scene, camera)
  if (cancelled()) return abortPartial()
  // La vue a eu le temps de se peindre : dimensionner le canvas WebGL n'attend plus le GPU.
  await paintReady
  if (cancelled()) return abortPartial()
  renderer.setPixelRatio(fullRatio)

  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()
  // Le canvas n'est inséré qu'une fois dimensionné : aucun redimensionnement de calque déjà composé.
  container.appendChild(renderer.domElement)

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0] ? entries[0].isIntersecting : true
      if (visible) {
        lastTime = performance.now()
        dirty = true
        schedule()
      }
    },
    { threshold: 0.02 },
  )
  io.observe(container)

  const onVisibility = () => {
    if (!document.hidden) {
      lastTime = performance.now()
      dirty = true
      schedule()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  /* ---------- API publique ---------- */

  function setCamera(mode, zoom = 1) {
    if (wiring) cancelWiring()
    const v = VIEWS[mode]
    if (!v) return
    if (zoom === 1) {
      animateCamera(v)
      return
    }
    const target = new THREE.Vector3(...v.target)
    const pos = new THREE.Vector3(...v.pos).sub(target).multiplyScalar(zoom).add(target)
    animateCamera({ pos: [pos.x, pos.y, pos.z], target: v.target })
  }
  function resetCamera() {
    if (wiring) cancelWiring()
    animateCamera(VIEWS.hero)
  }
  function setAutoRotate(on) {
    controls.autoRotate = Boolean(on)
    dirty = true
    schedule()
    return controls.autoRotate
  }
  function zoomBy(delta) {
    if (wiring) cancelWiring()
    camAnim = null
    const dist = camera.position.distanceTo(controls.target)
    // Même zoom fluide que la molette : on empile une distance cible au lieu de sauter.
    zoomTarget = Math.max(controls.minDistance, Math.min(controls.maxDistance, (zoomTarget || dist) + delta))
    quality.noteMotion()
    schedule()
  }
  function toggleWireframe() {
    wireframe = !wireframe
    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData.noWireframe) return
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) if (m && 'wireframe' in m) m.wireframe = wireframe
    })
    dirty = true
    schedule()
    return wireframe
  }
  function toggleCallouts() {
    calloutsVisible = !calloutsVisible
    if (calloutLayer) calloutLayer.style.display = calloutsVisible ? '' : 'none'
    setCalloutVisibility()
    dirty = true
    schedule()
    return calloutsVisible
  }
  function dispose() {
    disposed = true
    cancelAnimationFrame(raf)
    quality.dispose()
    ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pinpilot:themechange', onThemeChange)
    container.removeEventListener('wheel', onZoomWheel, { capture: true })
    controls.dispose()
    env.dispose()
    scene.traverse((obj) => {
      if (!obj.isMesh) return
      if (!obj.geometry?.userData?.shared) obj.geometry?.dispose?.()
      // InstancedMesh : libère le tampon d'instances (instanceMatrix), propre au maillage.
      if (obj.isInstancedMesh) obj.dispose?.()
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) {
        if (!m) continue
        if (m.userData && m.userData.local) {
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
            if (m[k] && !m[k].userData?.shared && !SHARED_TEXTURE_SET.has(m[k])) m[k].dispose()
          }
          m.dispose()
        }
      }
    })
    for (const el of calloutEls) el.remove()
    if (calloutLayer) calloutLayer.style.display = ''
    try {
      renderer.dispose()
      // Libère tout de suite la mémoire GPU et le contexte WebGL de cette scène.
      renderer.forceContextLoss()
    } catch {
      /* contexte déjà perdu */
    }
    renderer.domElement.remove()
  }

  if (!software) renderer.shadowMap.needsUpdate = true
  canRender = true
  schedule()

  return { setStep, setCamera, resetCamera, setAutoRotate, zoomBy, playWiring, canPlayWiring, toggleWireframe, toggleCallouts, resize, dispose, lowPower: software }
}
