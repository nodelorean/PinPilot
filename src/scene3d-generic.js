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
import { isLowPower } from './low-power.js'
import { buildPart } from './parts3d.js'
import { rng, grainRough, sharedTex, disposeLocal } from './parts3d-common.js'
import { createOrbitZoom } from './orbit-zoom.js'
import { PAPER } from './iso-style.js'
import { tableTexture, tableTextureDark, tableBumpTexture } from './table-texture.js'
import { createDupontEnd, buildUsbPowerCable } from './wire-geo.js'
import { createSceneQuality } from './scene-quality.js'
import { buildProjectScene, ARDUINO, LCD_CENTER, LCD_STAND } from './guide-scenes.js'
import { createDemo, drawGenericLcd, DEMO_FRAME_MS, DEMO_MIN_DT } from './scene-demo.js'
import { createPostFx } from './postfx.js'
import { createAnimFx } from './anim-fx.js'
import { playPlug, playPartSeat } from './sound-fx.js'

const BB = { x: 1.4, z: 0.2 }
const WIRE_HEX = { red: 0xc82828, black: 0x1c1f26, yellow: 0xd8a018, orange: 0xd95a16, blue: 0x2258b8, green: 0x1c8444, white: 0xdce2ea }
const FOV = 34
const BASE_ASPECT = 1.6
// Caméra orthographique reculée le long de sa direction de visée : en projection parallèle, la
// distance ne change pas l'image des objets, mais elle garde tout le cadre au-dessus du tapis
// (sinon le bas du cadre passe sous le plan et laisse apparaître le fond papier uni).
const ORTHO_CAM_DIST = 110
// Grand tapis : l'établi couvre tout le cadre, même dézoomé ou à angle rasant.
const TABLE_W = 300
const TABLE_H = 300

// Place la caméra orthographique à distance fixe de sa cible, sur la direction pos → target.
function orthoPos(pos, target) {
  const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos.clone()
  const t = Array.isArray(target) ? new THREE.Vector3(...target) : target
  return p.sub(t).setLength(ORTHO_CAM_DIST).add(t)
}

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

// Texture 2048×1024 de breadboard ABS mate haute netteté (trous sombres nets, rails +/-, lettres et numéros).
function breadboardTexture() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const ctx = c.getContext('2d')
  ctx.scale(2, 2)
  ctx.fillStyle = '#ddd6c5'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.fillStyle = '#c4baa4'
  ctx.fillRect(0, 236, 1024, 40)
  ctx.strokeStyle = '#9e937d'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, 236)
  ctx.lineTo(1024, 236)
  ctx.moveTo(0, 276)
  ctx.lineTo(1024, 276)
  ctx.stroke()
  const rail = (y, color) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 8
    ctx.globalAlpha = 0.94
    ctx.beginPath()
    ctx.moveTo(14, y)
    ctx.lineTo(1010, y)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  rail(24, '#b83229')
  rail(92, '#1f53a8')
  rail(420, '#b83229')
  rail(488, '#1f53a8')
  const hole = (x, y, r) => {
    ctx.fillStyle = '#827762'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#201b15'
    ctx.beginPath()
    ctx.arc(x, y, r * 0.64, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 63; i++) {
    const x = 22 + i * 15.8
    for (const y of [44, 74, 438, 468]) hole(x, y, 5.2)
    for (const y of [122, 145, 168, 191, 214, 298, 321, 344, 367, 390]) hole(x, y, 5.8)
  }
  ctx.fillStyle = '#52493b'
  ctx.font = 'bold 14px monospace'
  ctx.textAlign = 'center'
  for (let i = 0; i < 63; i += 5) {
    ctx.fillText(String(i + 1), 22 + i * 15.8, 108)
    ctx.fillText(String(i + 1), 22 + i * 15.8, 412)
  }
  const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
  const rowYs = [122, 145, 168, 191, 214, 298, 321, 344, 367, 390]
  ctx.font = 'bold 13px monospace'
  for (let r = 0; r < 10; r++) {
    ctx.fillText(letters[r], 10, rowYs[r] + 4)
    ctx.fillText(letters[r], 1014, rowYs[r] + 4)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function breadboardBumpTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e0e0e0'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.fillStyle = '#9a9a9a'
  ctx.fillRect(0, 236, 1024, 40)
  ctx.fillStyle = '#181818'
  const hole = (x, y, r) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 63; i++) {
    const x = 22 + i * 15.8
    for (const y of [44, 74, 438, 468]) hole(x, y, 5.2)
    for (const y of [122, 145, 168, 191, 214, 298, 321, 344, 367, 390]) hole(x, y, 5.8)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 8
  return t
}

function lcdTexture(lines) {
  return canvasTexture(1024, 288, (ctx, W, H) => drawGenericLcd(ctx, W, H, lines))
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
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
      if (typeof m.metalness === 'number' && m.metalness > 0.6) {
        m.metalness = 0.85
        m.roughness = Math.max(m.roughness ?? 0.25, 0.24)
        if ('envMapIntensity' in m) m.envMapIntensity = 0.72
      } else if (m.name === 'PCB_Blue' || m.name === 'PCB_Green' || m.name === 'M_PcbBlue') {
        m.roughness = Math.max(m.roughness ?? 0.46, 0.45)
      }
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

// Vues de caméra calculées à partir de l'emprise du montage (caméra orthographique isométrique).
// `half` = demi-hauteur visible au rapport de référence pour que tout le montage tienne dans le cadre.
function computeViews(bounds) {
  const min = new THREE.Vector3(...bounds.min)
  const max = new THREE.Vector3(...bounds.max)
  const center = min.clone().add(max).multiplyScalar(0.5)
  const corners = []
  for (let i = 0; i < 8; i++) {
    corners.push(new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z))
  }
  const UP = new THREE.Vector3(0, 1, 0)
  const fit = (dirArr) => {
    const dir = new THREE.Vector3(...dirArr).normalize()
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize()
    const up = new THREE.Vector3().crossVectors(dir, right).normalize()
    let half = 0
    const v = new THREE.Vector3()
    for (const c of corners) {
      v.copy(c).sub(center)
      const x = Math.abs(v.dot(right))
      const y = Math.abs(v.dot(up))
      half = Math.max(half, y, x / BASE_ASPECT)
    }
    half = half * 1.04 + 0.15
    const pos = center.clone().addScaledVector(dir, 18)
    return { pos: [pos.x, pos.y, pos.z], target: [center.x, center.y, center.z], half }
  }
  return {
    // 3/4 classique, dessus, côté, et isométrique vrai (azimut 45°, élévation 35,26°).
    hero: fit([0.42, 0.62, 1]),
    top: fit([0, 1, 0.12]),
    side: fit([-1, 0.42, 0.18]),
    iso: fit([1, 1, 1]),
  }
}

function themeIsDark() {
  return true
}

const THEME_BG = { light: PAPER, dark: 0x0c0e12 }
const THEME_LIGHTS = {
  light: { hemi: 0.95, key: 1.25, fill: 0.34, rim: 0.0, rimColor: 0xf2f6ff, env: 0.5, exposure: 1.0 },
  dark: { hemi: 0.38, key: 1.25, fill: 0.34, rim: 0.48, rimColor: 0x94a3b8, env: ENV_INTENSITY.guide, exposure: 0.88 },
}

// Cède le fil principal entre deux étapes de construction : l'interface reste réactive
// (onglets, défilement, clic sur une autre vue) pendant que la scène 3D se prépare.
const yieldToMain = () => new Promise((resolve) => setTimeout(resolve, 0))

export async function createScene({ container, calloutLayer, projectId, steps = [], onFirstFrame, onContextLost, onWiringState, showAll = false, isCancelled }) {
  const cancelled = () => (typeof isCancelled === 'function' ? Boolean(isCancelled()) : false)
  const plan = buildProjectScene(projectId, steps)
  if (!plan) return null
  noteSceneStart()
  let renderer = takeWarmRenderer()
  if (!renderer) {
    await warmUpGpu()
    if (cancelled()) return null
    renderer = createRendererWithFallback()
    if (!renderer) return null
    scheduleReplenish()
  }
  if (!renderer) return null
  renderer.debug.checkShaderErrors = false
  const caps = getRendererCaps(renderer)
  const software = caps.software || isLowPower()
  const fullRatio = Math.min(window.devicePixelRatio || 1, 2)

  let disposed = false
  let env = null
  let postfx = null
  const createdCallouts = []
  const abortPartial = () => {
    disposed = true
    if (postfx) postfx.dispose()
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

  const paintReady = waitForIdlePaint()

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.88
  renderer.domElement.setAttribute('aria-hidden', 'true')
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.display = 'block'

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (onContextLost) onContextLost()
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    if (disposed) return
    dirty = true
    if (onFirstFrame) onFirstFrame()
    schedule()
  })

  const scene = new THREE.Scene()
  const startDark = themeIsDark()
  scene.background = new THREE.Color(startDark ? THEME_BG.dark : THEME_BG.light)
  scene.fog = null

  const VIEWS = computeViews(plan.bounds)
  const radius = 0.5 * Math.hypot(plan.bounds.max[0] - plan.bounds.min[0], plan.bounds.max[1] - plan.bounds.min[1], plan.bounds.max[2] - plan.bounds.min[2])

  let viewW = 0
  let viewH = 0
  let orthoHalf = VIEWS.hero.half
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400)
  camera.position.copy(orthoPos(VIEWS.hero.pos, VIEWS.hero.target))
  postfx = createPostFx({ renderer, scene, camera, disabled: software })
  const applyOrtho = () => {
    const a = viewW && viewH ? viewW / viewH : BASE_ASPECT
    const h = orthoHalf * (a >= BASE_ASPECT ? 1 : BASE_ASPECT / a)
    camera.left = -h * a
    camera.right = h * a
    camera.top = h
    camera.bottom = -h
    camera.updateProjectionMatrix()
  }

  const maxAniso = Math.min(8, caps.maxAniso)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minZoom = 0.5
  controls.maxZoom = 9
  controls.minPolarAngle = 0.12
  controls.maxPolarAngle = Math.PI * 0.42
  controls.rotateSpeed = 0.8
  controls.zoomSpeed = 0.9
  controls.autoRotateSpeed = 1.35
  controls.target.set(...VIEWS.hero.target)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Environnement PBR studio (studio.hdr ou repli immédiat RoomEnvironment)
  env = createStudioEnvironment(renderer, scene, { intensity: ENV_INTENSITY.guide, skip: false })
  const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x090b10, 0.38)
  scene.add(hemi)
  const key = new THREE.DirectionalLight(0xfff6eb, 1.25)
  key.position.set(5, 12, 9)
  key.castShadow = !software
  key.shadow.mapSize.set(1024, 1024)
  const shadowSpan = Math.max(9, radius * 1.15)
  key.shadow.camera.left = -shadowSpan
  key.shadow.camera.right = shadowSpan
  key.shadow.camera.top = shadowSpan
  key.shadow.camera.bottom = -shadowSpan
  key.shadow.camera.near = 1
  key.shadow.camera.far = 40
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  key.shadow.radius = 5
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xcbd5e1, 0.34)
  fill.position.set(-8, 6, -7)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0x94a3b8, 0.48)
  rim.position.set(-4, 5, -10)
  scene.add(rim)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Plan d'établi / tapis antistatique mat recevant les ombres douces.
  const tableTexLight = sharedTex('table', tableTexture)
  const tableTexDark = sharedTex('table-dark', tableTextureDark)
  const tableBump = software ? null : sharedTex('table-bump', tableBumpTexture)
  const tableAniso = Math.min(16, caps.maxAniso)
  tableTexLight.anisotropy = tableAniso
  tableTexDark.anisotropy = tableAniso
  if (tableBump) tableBump.anisotropy = tableAniso
  let tableMat = new THREE.MeshStandardMaterial({
    map: startDark ? tableTexDark : tableTexLight,
    bumpMap: startDark ? tableBump : null,
    bumpScale: 0.014,
    roughnessMap: startDark ? tableBump : null,
    roughness: 0.92,
    metalness: 0.0,
    color: 0xffffff,
    envMapIntensity: 0.25,
  })
  const tableGeo = new THREE.PlaneGeometry(TABLE_W, TABLE_H)
  // La texture du tapis est calée sur 48 × 32 (repeat 11 × 7,5) : on étire les UV dans la même
  // proportion pour garder le pas de grille d'origine sur ce grand tapis.
  const tableUv = tableGeo.attributes.uv
  for (let i = 0; i < tableUv.count; i++) tableUv.setXY(i, tableUv.getX(i) * (TABLE_W / 48), tableUv.getY(i) * (TABLE_H / 32))
  tableUv.needsUpdate = true
  const table = new THREE.Mesh(tableGeo, tableMat)
  table.rotation.x = -Math.PI / 2
  table.position.y = -0.004
  table.receiveShadow = true
  table.userData.noWireframe = true
  table.userData.noInk = true
  scene.add(table)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  const animFx = createAnimFx(scene)

  /* ---------- Pièces et montage progressif ---------- */

  const install = []
  function addInstall(id, obj, step, lift, slideX = 0) {
    const guidedLift = lift > 0 ? Math.max(0.68, lift * 1.25) : 0
    install.push({
      id,
      obj,
      step: Math.max(0, step || 0),
      pivot: obj.position.clone(),
      base: obj.position.clone(),
      lift: guidedLift,
      slideX,
      shown: false,
      active: false,
      seated: false,
      t: 0,
      dur: guidedLift >= 0.9 ? 1.05 : 0.86,
    })
  }

  // Arduino : repli procédural immédiat, remplacé par le modèle réel dès qu'il est prêt.
  const arduinoGroup = new THREE.Group()
  arduinoGroup.position.set(ARDUINO.x, 0, ARDUINO.z)
  const unoFallback = buildPart('uno')
  if (unoFallback) arduinoGroup.add(unoFallback)
  scene.add(arduinoGroup)
  addInstall('arduino', arduinoGroup, plan.arduinoStep, 0)

  // Câble d'alimentation USB-B 5 V : se branche à l'étape Code / Téléversement et reste alimenté au test.
  const usbCable = buildUsbPowerCable(ARDUINO.x, ARDUINO.z)
  scene.add(usbCable)
  const codeStepIdx = steps.findIndex((s) => s.id === 'code')
  const usbStep = codeStepIdx >= 0 ? codeStepIdx : Math.max(0, steps.length - 2)
  addInstall('usbCable', usbCable, usbStep, 0.95, -1.15)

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
  let lcdHandle = null
  if (plan.lcd) {
    lcdGroup = new THREE.Group()
    lcdGroup.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z)
    lcdModule = new THREE.Group()
    // Repli procédural : carte 4,0 × 1,8, 16 broches dorées sur le bord avant (broche 1 à droite).
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1c6e50, roughness: 0.5, metalness: 0.05 })
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x141d28, roughness: 0.42 })
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.3 })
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
    screenTex.anisotropy = maxAniso
    lcdHandle = { texture: screenTex, defaultLines: plan.lcd.lines }
    // Écran affiché à plat, sans éclairage : couleurs franches et lisibles.
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex })
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.28, 0.96), screenMat)
    screen.position.set(0, 0, 0.35)
    screen.castShadow = false
    screen.userData.noWireframe = true
    lcdGroup.add(screen)
    // Barrette porteuse : de la surface de la breadboard (y = 0,22) au bas des broches (0,47).
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1d1d21, roughness: 0.6 })
    const stand = new THREE.Mesh(new THREE.BoxGeometry(LCD_STAND.w, LCD_STAND.h, LCD_STAND.d), standMat)
    stand.position.set(LCD_STAND.x, LCD_STAND.y + LCD_STAND.h / 2 - LCD_CENTER.y, LCD_STAND.z)
    stand.castShadow = true
    stand.receiveShadow = true
    stand.userData.noWireframe = true
    lcdGroup.add(stand)
    scene.add(lcdGroup)
    addInstall('lcd', lcdGroup, plan.lcd.step, 0.9)
  }

  // Pièces procédurales du montage (et remplacement par modèles Sculta GLB quand disponibles).
  // `demoEntries` garde les objets montés pour la démonstration de l'étape finale.
  const demoEntries = []
  const servoContainers = []
  const relayContainers = []
  const joystickContainers = []
  const motorContainers = []
  const staticScultaContainers = []
  const STATIC_SCULTA_IDS = new Set(['button', 'buzzer-on', 'buzzer-passive', 'ldr', 'ir', 'chip'])
  for (const part of plan.parts) {
    const obj = buildPart(part.id)
    if (!obj) continue
    obj.position.set(...part.pos)
    obj.rotation.y = part.rot || 0
    prepareModel(obj, maxAniso)
    if (part.id === 'servo') servoContainers.push(obj)
    if (part.id === 'relay') relayContainers.push(obj)
    if (part.id === 'joystick') joystickContainers.push(obj)
    if (part.id === 'motor') motorContainers.push(obj)
    if (STATIC_SCULTA_IDS.has(part.id)) staticScultaContainers.push({ id: part.id, container: obj })
    if (part.id.startsWith('led-')) {
      // Les matériaux des LED procédurales sont partagés entre les scènes et l'inventaire :
      // on les clone avant de changer teinte/émissivité pour ne pas contaminer les autres vues.
      // Le clone reste local (shared: false) et sera libéré avec la scène.
      const local = new Map()
      const localMat = (m) => {
        if (!m || !m.emissive) return m
        let c = local.get(m)
        if (!c) {
          c = m.clone()
          c.userData = { ...(m.userData || {}), shared: false }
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
    demoEntries.push({ id: part.id, obj, label: part.label || '', pos: part.pos, rot: part.rot || 0 })
  }

  // Modèles réels (Arduino et breadboard) en remplacement des replis procéduraux.
  function replaceGroupChildren(group, child) {
    while (group.children.length) {
      const old = group.children[0]
      group.remove(old)
      // Libère la géométrie du repli et ses matériaux propres (les ressources partagées restent).
      disposeLocal(old)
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
          disposeLocal(model)
          return
        }
        // Normalisation Box3 : largeur 3,43 unités, centre XZ et base à y = 0 (même échelle que le guide station).
        const fitted = normalizeModel(model, { target: 3.43, mode: 'width', center: true, sitOnGround: true })
        prepareModel(fitted, maxAniso)
        replaceGroupChildren(arduinoGroup, fitted)
      })
      .catch(() => {}),
    loadModel('breadboard')
      .then((model) => {
        if (disposed) {
          disposeLocal(model)
          return
        }
        const plate = new THREE.Group()
        const bbTex = sharedTex('generic:breadboard', breadboardTexture)
        const bbBump = software ? null : sharedTex('generic:breadboardBump', breadboardBumpTexture)
        bbTex.anisotropy = maxAniso
        if (bbBump) bbBump.anisotropy = maxAniso
        const meshes = []
        // On collecte d'abord : déplacer un mesh pendant traverse() fausse la boucle.
        model.traverse((o) => {
          if (o.isMesh && o.material && o.material.name === 'Breadboard') meshes.push(o)
        })
        const bbMat = new THREE.MeshStandardMaterial({
          name: 'Breadboard',
          map: bbTex,
          bumpMap: bbBump,
          bumpScale: bbBump ? 0.016 : 0,
          color: 0xd8d1c2,
          roughness: 0.8,
          metalness: 0,
          envMapIntensity: 0.35,
        })
        let oldMat = null
        for (const o of meshes) {
          oldMat = o.material
          o.material = bbMat
          plate.add(o)
        }
        if (oldMat) oldMat.dispose?.()
        if (!plate.children.length) return
        // Normalisation Box3 : emprise 8,25 × 2,75 et épaisseur 0,22 (fils alignés sur la surface).
        const fitted = normalizeModel(plate, { target: { width: 8.25, height: 0.22, depth: 2.75 }, sitOnGround: true })
        prepareModel(fitted, maxAniso)
        replaceGroupChildren(breadboardGroup, fitted)
      })
      .catch(() => {}),
    loadModel('lcd')
      .then((model) => {
        if (disposed || !lcdModule) {
          disposeLocal(model)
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
        replaceGroupChildren(lcdModule, fitted)
      })
      .catch(() => {}),
    ...servoContainers.map((container) =>
      loadModel('servo')
        .then((model) => {
          if (disposed) {
            disposeLocal(model)
            return
          }
          // Modèle Sculta SG90 : 1 unité scène = 25 mm (facteur 40×), broches calées sur guide-scenes.js.
          model.scale.setScalar(40)
          model.updateMatrixWorld(true)
          const root = new THREE.Group()
          const hornPivot = new THREE.Group()
          hornPivot.position.set(-1.4 * 0.04, 0, 0)
          root.add(model)
          root.add(hornPivot)
          root.updateMatrixWorld(true)
          const hornParts = []
          model.traverse((o) => {
            if (o.isMesh && (o.name === 'servo_horn' || o.name === 'screw_horn')) hornParts.push(o)
          })
          for (const m of hornParts) hornPivot.attach(m)
          prepareModel(root, maxAniso)
          container.userData.hornPivot = hornPivot
          replaceGroupChildren(container, root)
        })
        .catch(() => {}),
    ),
    ...relayContainers.map((container) =>
      loadModel('relay')
        .then((model) => {
          if (disposed) {
            disposeLocal(model)
            return
          }
          // Modèle Sculta relais 5 V : 1 unité scène = 25 mm (facteur 40×), broches calées sur guide-scenes.js.
          model.scale.setScalar(40)
          model.traverse((o) => {
            if (o.isMesh && o.name === 'status_led' && o.material) {
              const m = o.material.clone()
              m.emissive = new THREE.Color(0x22c55e)
              m.emissiveIntensity = 0.75
              o.material = m
            }
          })
          prepareModel(model, maxAniso)
          replaceGroupChildren(container, model)
        })
        .catch(() => {}),
    ),
    ...joystickContainers.map((container) =>
      loadModel('joystick')
        .then((model) => {
          if (disposed) {
            disposeLocal(model)
            return
          }
          model.scale.setScalar(40)
          model.updateMatrixWorld(true)
          const root = new THREE.Group()
          const stickPivot = new THREE.Group()
          // Centre du cardan : (0, 2.0, 11.2) mm Sculta -> (0, 0.448, -0.08) u Three.js.
          stickPivot.position.set(0, 11.2 * 0.04, -2.0 * 0.04)
          root.add(model)
          root.add(stickPivot)
          root.updateMatrixWorld(true)
          const stickParts = []
          model.traverse((o) => {
            if (o.isMesh && o.name === 'stick_cap') stickParts.push(o)
          })
          for (const m of stickParts) stickPivot.attach(m)
          prepareModel(root, maxAniso)
          container.userData.stickPivot = stickPivot
          replaceGroupChildren(container, root)
        })
        .catch(() => {}),
    ),
    ...motorContainers.map((container) =>
      loadModel('motor')
        .then((model) => {
          if (disposed) {
            disposeLocal(model)
            return
          }
          model.scale.setScalar(40)
          model.updateMatrixWorld(true)
          const root = new THREE.Group()
          const propPivot = new THREE.Group()
          // Axe d'hélice : (0, -11.5, 8.5) mm Sculta -> (0, 0.34, +0.46) u Three.js.
          propPivot.position.set(0, 8.5 * 0.04, 11.5 * 0.04)
          root.add(model)
          root.add(propPivot)
          root.updateMatrixWorld(true)
          const propParts = []
          model.traverse((o) => {
            if (o.isMesh && o.name === 'propeller') propParts.push(o)
          })
          for (const m of propParts) propPivot.attach(m)
          prepareModel(root, maxAniso)
          container.userData.propPivot = propPivot
          replaceGroupChildren(container, root)
        })
        .catch(() => {}),
    ),
    ...staticScultaContainers.map(({ id, container }) =>
      loadModel(id)
        .then((model) => {
          if (disposed) {
            disposeLocal(model)
            return
          }
          model.scale.setScalar(40)
          prepareModel(model, maxAniso)
          replaceGroupChildren(container, model)
        })
        .catch(() => {}),
    ),
  ])

  // Pose guidée en 3 temps : présentation en vol au-dessus des trous (0→0.26), descente verticale
  // précise le long du faisceau cyan (0.26→0.84), puis enclenchement tactile avec anneau + son (0.84→1).
  // Pour le câble USB-B (slideX), l'insertion se fait horizontalement dans le port argenté de l'Arduino.
  function applyPop(it, k) {
    if (it.slideX) {
      const p = easeInOut(Math.min(1, k / 0.84))
      const dx = it.slideX * (1 - p)
      it.obj.scale.setScalar(1)
      it.obj.position.set(it.base.x + dx, it.base.y, it.base.z)
      return
    }
    let s = 1
    let curLift = it.lift
    let guideOpacity = 1
    if (k < 0.26) {
      const p = easeOutCubic(k / 0.26)
      s = 0.82 + 0.18 * p
      curLift = it.lift * (1.12 - 0.12 * p)
      guideOpacity = p
    } else if (k < 0.84) {
      const p = easeInOut((k - 0.26) / 0.58)
      curLift = it.lift * (1 - p)
      guideOpacity = 1 - p * 0.7
    } else {
      const p = (k - 0.84) / 0.16
      curLift = Math.sin(p * Math.PI) * 0.028
      guideOpacity = (1 - p) * 0.3
    }
    const { base, pivot, obj } = it
    obj.scale.setScalar(s)
    obj.position.set(pivot.x + (base.x - pivot.x) * s, pivot.y + (base.y - pivot.y) * s + curLift, pivot.z + (base.z - pivot.z) * s)
    const groundY = it.base.y > 0.18 ? 0.226 : 0.014
    const radius = it.id === 'lcd' ? 0.62 : it.lift >= 0.9 ? 0.4 : 0.24
    animFx.setPartGuide(it.id, { x: pivot.x, y: groundY, z: pivot.z }, curLift, { radius, opacity: guideOpacity })
  }

  function setInstalled(step, animateFrom = -1, forceReplayStep = false) {
    let order = 0
    animFx.clearGuides()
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
        it.seated = false
        it.shown = false
        continue
      }
      const shouldAnim = animatable && ((forceReplayStep && it.step === step) || (!it.shown && animateFrom >= 0 && it.step > animateFrom))
      if (!it.shown) {
        it.obj.visible = true
      }
      if (shouldAnim) {
        it.active = true
        it.seated = false
        it.t = -Math.min(0.28, order * 0.08)
        order++
        applyPop(it, 0)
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
      if (!it.seated && k >= 0.84) {
        it.seated = true
        if (it.id === 'usbCable') {
          animFx.spawnRing([it.base.x + 0.08, 0.34, it.base.z], { color: 0x22d3ee, radius: 0.42, dur: 0.55 })
          playPlug()
        } else {
          const groundY = it.base.y > 0.18 ? 0.228 : 0.016
          const radius = it.id === 'lcd' ? 0.72 : it.lift >= 0.9 ? 0.46 : 0.28
          animFx.spawnRing([it.pivot.x, groundY, it.pivot.z], { color: 0x22d3ee, radius, dur: 0.52 })
          playPartSeat()
        }
      }
      if (k >= 1) {
        it.active = false
        it.obj.scale.setScalar(1)
        it.obj.position.copy(it.base)
        animFx.removePartGuide(it.id)
      } else active = true
    }
    return { active, changed }
  }

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  /* ---------- Fils ---------- */

  const WIRE_RADIUS = 0.028
  const WIRE_COUNT = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count)

  function buildWire(colorHex, points, step) {
    // Centripète : la courbe ne dépasse pas des points de contrôle (pas de ventre qui frôlerait
    // le fil voisin ou la couche inférieure dans les virages).
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5)
    const segs = Math.max(32, Math.round(curve.getLength() * 11))
    const geo = new THREE.TubeGeometry(curve, segs, WIRE_RADIUS, 12, false)
    const baseColor = new THREE.Color(colorHex)
    const grain = grainRough()
    const material = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.74,
      metalness: 0.0,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: 0.0015,
      envMapIntensity: 0.35,
    })
    const group = new THREE.Group()
    const tube = new THREE.Mesh(geo, material)
    tube.castShadow = true
    tube.receiveShadow = true
    tube.renderOrder = 1
    group.add(tube)

    const glowMat = new THREE.MeshBasicMaterial({
      color: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.22),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    })
    const glowGeo = new THREE.TubeGeometry(curve, segs, WIRE_RADIUS + 0.016, 8, false)
    const glow = new THREE.Mesh(glowGeo, glowMat)
    glow.visible = false
    glow.renderOrder = 2
    glow.userData.noWireframe = true
    group.add(glow)

    // Connecteurs Dupont 1P noirs mats orientés selon la tangente aux deux extrémités.
    const endPartsOf = (atStart) => {
      const p = atStart ? points[0] : points[points.length - 1]
      const dir = curve.getTangentAt(atStart ? 0 : 1).normalize()
      if (!atStart) dir.negate()
      const conn = createDupontEnd(p, dir, true)
      conn.userData.restPos = conn.position.clone()
      conn.userData.slideDir = dir.clone()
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
    new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.44, depthWrite: false, toneMapped: false }),
  )
  const tipCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false }))
  tipHalo.renderOrder = 3
  tipCore.renderOrder = 4
  tipHalo.userData.noWireframe = true
  tipCore.userData.noWireframe = true
  const tip = new THREE.Group()
  tip.add(tipHalo, tipCore)
  tip.visible = false
  scene.add(tip)

  // Anneau bleu cobalt qui entoure la broche ou le trou visé pendant l'animation.
  const spotMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })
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
  let zoomBack = null // retour fluide du zoom après interruption d'une animation de branchement
  let wiring = null
  let wireIn = null
  let interacting = false
  // Démonstration de l'étape finale (dernière étape du guide et aperçu 3D « montage fini »).
  let demo = null
  let demoTimer = 0
  let demoTick = 0
  let demoShadowFlip = false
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
      tableMat.bumpMap = dark ? tableBump : null
      tableMat.roughnessMap = dark ? tableBump : null
      tableMat.needsUpdate = true
    }
    // Papier : le tapis garde la teinte crème de sa texture (#f4efe6), identique au fond de scène.
    tableMat.color.setHex(0xffffff)
    // Ombres portées douces sur l'établi.
    key.shadow.intensity = dark ? 0.72 : 0.58
    key.shadow.radius = dark ? 5 : 7
    renderer.shadowMap.needsUpdate = true
    const tune = THEME_LIGHTS[dark ? 'dark' : 'light']
    hemi.intensity = tune.hemi
    hemi.color.setHex(dark ? 0xe2e8f0 : 0xfffaf2)
    hemi.groundColor.setHex(dark ? 0x090b10 : 0xd9cdbb)
    key.intensity = tune.key
    key.color.setHex(dark ? 0xfff6eb : 0xfff6ea)
    fill.intensity = tune.fill
    fill.color.setHex(dark ? 0xcbd5e1 : 0xcfe0ff)
    rim.intensity = tune.rim
    rim.color.setHex(tune.rimColor)
    env.setIntensity(tune.env)
    renderer.toneMappingExposure = tune.exposure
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
      if (postfx && viewW && viewH) postfx.resize(viewW, viewH)
      dirty = true
      schedule()
    },
  })

  // Zoom fluide partagé (molette, pincement ctrl + molette, boutons) ; le pincement tactile à
  // deux doigts reste celui d'OrbitControls.
  const orbitZoom = createOrbitZoom({
    camera,
    controls,
    container,
    onInteract: () => {
      camAnim = null
      if (wiring) cancelWiring()
    },
    noteMotion: () => quality.noteMotion(),
    schedule,
  })

  function animateCamera(view, dur = 0.9) {
    quality.noteMotion()
    orbitZoom.cancel()
    zoomBack = null
    camAnim = {
      fromPos: camera.position.clone(),
      toPos: orthoPos(view.pos, view.target),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...view.target),
      fromHalf: orthoHalf,
      toHalf: view.half ?? VIEWS.hero.half,
      // Recentrer, changer de vue ou d'étape ramène le zoom à 1 (seules les vues qui portent
      // un `zoom` explicite, comme l'aperçu 3D, imposent un autre facteur).
      fromZoom: camera.zoom,
      toZoom: view.zoom ?? 1,
      t: 0,
      dur,
    }
    schedule()
  }
  controls.addEventListener('start', () => {
    interacting = true
    camAnim = null
    if (wiring) cancelWiring()
    quality.noteMotion()
  })
  controls.addEventListener('end', () => {
    interacting = false
    schedule()
  })
  // Un changement de caméra (rotation amortie, zoom…) doit toujours déclencher un rendu : le zoom
  // d'OrbitControls est appliqué immédiatement, donc `controls.update()` dans la boucle ne voit
  // plus de mouvement et ne redessinerait rien sans ce drapeau.
  controls.addEventListener('change', () => {
    dirty = true
    schedule()
  })

  /* ---------- Animation de branchement (même chorégraphie que la scène station-météo) ---------- */

  // Direction du gros plan sur un fil : même recul que la caméra ortho (l'image ne change pas).
  const W_OFFSET = new THREE.Vector3(0.72, 1.58, 1.42).setLength(ORTHO_CAM_DIST)
  // Grossissement orthographique pendant l'animation (la caméra ortho ne rapproche pas en bougeant).
  const WIRE_ZOOM = 2.6
  const tmpPos = new THREE.Vector3()

  function placeSpot(target) {
    tmpPos.copy(camera.position).sub(target)
    if (tmpPos.lengthSq() > 1e-6) tmpPos.normalize()
    spot.position.copy(target).addScaledVector(tmpPos, 0.12)
    spot.quaternion.copy(camera.quaternion)
  }

  // Tous les fils restent mats et lisibles ; ceux de l'étape en cours ont un repère subtil
  // sans faire briller excessivement la gaine PVC.
  function setWireGlow(w, active, boost = 0) {
    const ud = w.userData
    for (const m of ud.materials) {
      m.emissive.copy(ud.baseColor)
      m.emissiveIntensity = active ? 0.06 + boost * 0.32 : 0
    }
    ud.glow.visible = active
    ud.glowMat.opacity = active ? 0.07 + boost * 0.32 : 0
  }

  function setConnectorOffset(list, offset) {
    for (const m of list) {
      if (m.userData.restPos && m.userData.slideDir) {
        m.position.copy(m.userData.restPos).addScaledVector(m.userData.slideDir, offset)
      }
    }
  }

  function tintTip(color) {
    if (tipHalo && tipHalo.material) tipHalo.material.color.copy(color).lerp(new THREE.Color(0xffffff), 0.3)
  }

  function resetWireAnimState(w) {
    const ud = w.userData
    for (const geo of ud.tubes) geo.setDrawRange(0, Infinity)
    for (const m of ud.startParts) {
      m.visible = true
      m.scale.setScalar(1)
      if (m.userData.restPos) m.position.copy(m.userData.restPos)
    }
    for (const m of ud.endParts) {
      m.visible = true
      m.scale.setScalar(1)
      if (m.userData.restPos) m.position.copy(m.userData.restPos)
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

  function hasStepParts() {
    return install.some((it) => it.step === currentStep && it.lift > 0)
  }

  function canPlayWiring() {
    return wires.some((w) => w.userData.step === currentStep) || hasStepParts()
  }

  function getPlayLabel() {
    return wires.some((w) => w.userData.step === currentStep) ? 'Voir le branchement' : 'Voir la pose'
  }

  /* ---------- Arrivée des fils de l'étape : enfichage fluide du connecteur, glisse du fil, enclenchement à l'arrivée ---------- */

  const WIRE_IN = { lead: 0.16, stagger: 0.28, startPlug: 0.2, pop: 0.34 }

  function wireInDuration(w) {
    return Math.min(1.05, Math.max(0.62, 0.44 + w.userData.curve.getLength() * 0.068))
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
      items.push({ w, delay: at, dur: wireInDuration(w), startSounded: false, endSounded: false })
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
    let tipColor = null
    for (const it of a.items) {
      const w = it.w
      const local = a.t - it.delay
      if (local < 0) {
        w.visible = false
        continue
      }
      w.visible = true
      const ud = w.userData
      const sp = Math.min(1, local / WIRE_IN.startPlug)
      const se = easeOutCubic(sp)
      setConnectorOffset(ud.startParts, (1 - se) * 0.24)
      if (!it.startSounded && sp >= 0.85) {
        it.startSounded = true
        const p0 = ud.pts[0]
        animFx.spawnRing([p0.x, Math.max(0.228, p0.y), p0.z], { color: ud.baseColor, radius: 0.22, dur: 0.45 })
        playPlug()
      }
      const k = Math.min(1, local / it.dur)
      const e = easeInOut(k)
      setWiringProgress(w, e)
      const after = local - it.dur
      if (after >= 0) {
        const p = Math.min(1, after / WIRE_IN.pop)
        const pe = easeOutCubic(p)
        setConnectorOffset(ud.endParts, (1 - pe) * 0.26)
        if (!it.endSounded && p >= 0.65) {
          it.endSounded = true
          const p1 = ud.pts[ud.pts.length - 1]
          animFx.spawnRing([p1.x, Math.max(0.228, p1.y), p1.z], { color: ud.baseColor, radius: 0.26, dur: 0.52 })
          playPlug()
        }
        setWireGlow(w, true, 0.28 * (1 - p))
      } else {
        setConnectorOffset(ud.endParts, 0)
        setWireGlow(w, true, 0.14 * Math.sin(k * Math.PI))
      }
      if (k < 1) {
        tipAt = ud.curve.getPointAt(Math.max(0.001, Math.min(0.999, e)))
        tipColor = ud.baseColor
      }
    }
    if (tipAt) {
      if (tipColor) tintTip(tipColor)
      tip.position.copy(tipAt)
      tip.visible = true
    } else {
      tip.visible = false
    }
    if (a.t >= a.total) {
      for (const it of a.items) {
        const w = it.w
        w.visible = true
        resetWireAnimState(w)
        setWiringProgress(w, 1)
        setWireGlow(w, true)
      }
      wireIn = null
      tip.visible = false
      if (!software) renderer.shadowMap.needsUpdate = true
    }
    dirty = true
    schedule()
  }

  /* ---------- Lecture « Voir le branchement » / « Voir la pose » ---------- */

  function cancelWiring() {
    if (!wiring) return
    if (disposed) {
      camera.zoom = wiring.zoomFrom
      orthoHalf = wiring.halfFrom
      applyOrtho()
    } else {
      // Retour fluide vers le cadrage d'origine (pas de saut si l'animation est interrompue).
      zoomBack = {
        fromZoom: camera.zoom,
        toZoom: wiring.zoomFrom,
        fromHalf: orthoHalf,
        toHalf: wiring.halfFrom,
        t: 0,
        dur: 0.28,
      }
    }
    wiring = null
    tip.visible = false
    spot.visible = false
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
    if (!list.length) {
      if (!hasStepParts()) return false
      animateCamera(VIEWS.hero, 0.55)
      setInstalled(currentStep, -1, true)
      return true
    }
    cancelWireIn()
    if (wiring) cancelWiring()
    camAnim = null
    orbitZoom.cancel()
    quality.noteMotion()
    const main = list[0]
    const home = VIEWS.hero
    for (const w of list) {
      w.visible = true
      resetWireAnimState(w)
      setWireGlow(w, true)
      setWiringProgress(w, 0)
    }
    const pts = main.userData.pts
    const focusOf = (p) => (p.y < 0.2 ? new THREE.Vector3(p.x, 0.235, p.z) : p.clone())
    const start = focusOf(pts[0])
    const end = focusOf(pts[pts.length - 1])
    zoomBack = null
    wiring = {
      list,
      main,
      phase: 'zoom',
      t: 0,
      startPlugged: false,
      endPlugged: false,
      timing: { zoom: 0.72, dwell: 0.52, draw: 2.1, hold: 0.85, back: 0.72 },
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      zoomFrom: camera.zoom,
      // Grossit toujours par rapport à la vue de l'utilisateur (jamais de dézoom si déjà zoomé).
      zoomTo: Math.max(camera.zoom, WIRE_ZOOM),
      halfFrom: orthoHalf,
      homeHalf: home.half ?? VIEWS.hero.half,
      start,
      end,
      follow: start.clone(),
      home: { pos: orthoPos(home.pos, home.target), target: new THREE.Vector3(...home.target) },
    }
    tintTip(main.userData.baseColor)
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
      camera.position.lerpVectors(a.fromPos, tmpPos.copy(a.start).add(W_OFFSET), e)
      controls.target.lerpVectors(a.fromTarget, a.start, e)
      // Grossit et recadre sur la vue du montage (caméra orthographique).
      camera.zoom = a.zoomFrom + (a.zoomTo - a.zoomFrom) * e
      orthoHalf = a.halfFrom + (a.homeHalf - a.halfFrom) * e
      applyOrtho()
      placeSpot(a.start)
      if (k >= 1) {
        a.phase = 'dwell'
        a.t = 0
        quality.noteMotion()
      }
    } else if (a.phase === 'dwell') {
      placeSpot(a.start)
      const wave = (a.t / 0.52) % 1
      spot.scale.setScalar(0.82 + 0.62 * wave)
      spot.material.opacity = 0.95 * (1 - wave * 0.85)
      const k = Math.min(1, a.t / tm.dwell)
      const se = easeOutCubic(Math.min(1, k / 0.55))
      const pulse = Math.sin(k * Math.PI)
      for (const w of a.list) {
        setConnectorOffset(w.userData.startParts, (1 - se) * 0.24)
        setWireGlow(w, true, 0.24 * pulse)
      }
      if (!a.startPlugged && k >= 0.45) {
        a.startPlugged = true
        animFx.spawnRing([a.start.x, Math.max(0.228, a.start.y), a.start.z], { color: a.main.userData.baseColor, radius: 0.26, dur: 0.5 })
        playPlug()
      }
      if (a.t >= tm.dwell) {
        for (const w of a.list) {
          setConnectorOffset(w.userData.startParts, 0)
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
      camera.position.copy(p).add(W_OFFSET)
      tip.position.copy(p)
      if (k >= 1) {
        for (const w of a.list) setWiringProgress(w, 1)
        tip.visible = false
        a.phase = 'hold'
        a.t = 0
        a.holdFromPos = camera.position.clone()
        a.holdFromTarget = controls.target.clone()
        a.holdToTarget = a.end.clone()
        a.holdToPos = a.end.clone().add(W_OFFSET)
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
      const wave = (a.t / 0.52) % 1
      spot.scale.setScalar(0.82 + 0.62 * wave)
      spot.material.opacity = 0.95 * (1 - wave * 0.85)
      const se = easeOutCubic(Math.min(1, k / 0.42))
      const pulse = Math.sin(k * Math.PI)
      for (const w of a.list) {
        setConnectorOffset(w.userData.endParts, (1 - se) * 0.26)
        setWireGlow(w, true, 0.28 * pulse)
      }
      if (!a.endPlugged && k >= 0.32) {
        a.endPlugged = true
        animFx.spawnRing([a.end.x, Math.max(0.228, a.end.y), a.end.z], { color: a.main.userData.baseColor, radius: 0.28, dur: 0.54 })
        playPlug()
      }
      if (k >= 1) {
        spot.visible = false
        for (const w of a.list) {
          setConnectorOffset(w.userData.endParts, 0)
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
      camera.zoom = a.zoomTo + (a.zoomFrom - a.zoomTo) * e
      applyOrtho()
      if (k >= 1) {
        finishWiring(true)
        return false
      }
    }
    return true
  }

  /* ---------- Démonstration de l'étape finale ---------- */
  // Affichée sur la dernière étape (test / réglages) et dans l'aperçu 3D « montage fini ».
  // Les images de démo ne comptent jamais dans `busy` : en rendu logiciel, elles restent nettes
  // (pleine résolution du repos) et sont cadencées à DEMO_FRAME_MS.
  function stopDemo() {
    if (demoTimer) {
      window.clearTimeout(demoTimer)
      demoTimer = 0
    }
    demoTick = 0
    if (!demo) return
    demo.stop()
    demo = null
    dirty = true
    if (!software && renderer.shadowMap) renderer.shadowMap.needsUpdate = true
  }

  function syncDemo() {
    const last = steps.length > 0 && currentStep === steps.length - 1
    if (!last) {
      if (demo) {
        stopDemo()
        schedule()
      }
      return
    }
    if (demo || disposed) return
    demo = createDemo({
      projectId,
      scene,
      software,
      lcd: lcdHandle,
      leds: demoEntries.filter((e) => e.id.startsWith('led-')).map((e) => ({ id: e.id, getObj: () => e.obj })),
      parts: demoEntries,
    })
    dirty = true
    if (!software && renderer.shadowMap) renderer.shadowMap.needsUpdate = true
    schedule()
  }

  // Rendu logiciel : la démo (et la rotation automatique de l'aperçu 3D) redessine à cadence
  // réduite, sans jamais déclencher la baisse de résolution des mouvements.
  function scheduleDemoFrame() {
    if (demoTimer || disposed) return
    if (!software) {
      dirty = true
      schedule()
      return
    }
    demoTimer = window.setTimeout(() => {
      demoTimer = 0
      if (disposed || !visible || document.hidden) return
      dirty = true
      schedule()
    }, DEMO_FRAME_MS)
  }

  /* ---------- Étapes ---------- */

  function setCalloutVisibility() {
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === currentStep)
  }

  let focusMode = false
  function applyWireFocus() {
    const hasStepWires = wires.some((w) => w.userData.step === currentStep)
    const active = focusMode && !showAll && hasStepWires
    for (const w of wires) {
      const s = w.userData.step
      const dimmed = active && s < currentStep
      const ud = w.userData
      for (const m of ud.materials) {
        if (m.transparent !== dimmed) {
          m.transparent = dimmed
          m.needsUpdate = true
        }
        m.opacity = dimmed ? 0.18 : 1
        m.depthWrite = !dimmed
      }
      if (s < currentStep) {
        if (ud.startParts) for (const p of ud.startParts) p.visible = !dimmed
        if (ud.endParts) for (const p of ud.endParts) p.visible = !dimmed
      } else if (s === currentStep && !showAll && !wiring && !wireIn) {
        setWireGlow(w, true, active ? 0.34 : 0)
      }
    }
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
      // Aperçu 3D (montage fini) : tous les fils sont opaques, sans halo d'étape.
      setWireGlow(w, !showAll && s === currentStep)
    }
    applyWireFocus()
    setCalloutVisibility()
    setInstalled(currentStep, forward ? prev : -1)
    syncDemo()
    if (first) {
      camera.position.copy(orthoPos(VIEWS.hero.pos, VIEWS.hero.target))
      controls.target.set(...VIEWS.hero.target)
      orthoHalf = VIEWS.hero.half
      applyOrtho()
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
    // Animations de caméra et de pose : temps réel (borné à 0,2 s) pour rester à la bonne vitesse
    // même quand les images sont lentes (rendu logiciel).
    const dtVis = Math.min(0.2, rawDt)
    lastTime = now
    let needsRender = dirty
    dirty = false
    let animating = false
    if (zoomBack) {
      zoomBack.t += dtVis / zoomBack.dur
      const kz = easeInOut(Math.min(1, zoomBack.t))
      orthoHalf = zoomBack.fromHalf + (zoomBack.toHalf - zoomBack.fromHalf) * kz
      camera.zoom = zoomBack.fromZoom + (zoomBack.toZoom - zoomBack.fromZoom) * kz
      applyOrtho()
      if (zoomBack.t >= 1) zoomBack = null
      else animating = true
      needsRender = true
    }
    if (camAnim) {
      camAnim.t += dtVis / camAnim.dur
      const k = easeInOut(Math.min(1, camAnim.t))
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, k)
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, k)
      orthoHalf = camAnim.fromHalf + (camAnim.toHalf - camAnim.fromHalf) * k
      camera.zoom = camAnim.fromZoom + (camAnim.toZoom - camAnim.fromZoom) * k
      applyOrtho()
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
    const zooming = orbitZoom.update(dt)
    const moved = controls.update(dtVis)
    if (moved || zooming) needsRender = true
    const pop = updatePops(dtVis)
    if (pop.changed) needsRender = true
    const fxActive = animFx.update(dtVis)
    if (fxActive) needsRender = true
    if (pop.active) popPending = true
    else if (popPending) {
      // Ombres recalculées une seule fois, à la fin de la pose des pièces (au lieu de chaque image).
      popPending = false
      if (!software) renderer.shadowMap.needsUpdate = true
    }
    // Démonstration de l'étape finale : avance en temps réel, sans entrer dans `busy` (en rendu
    // logiciel l'image de démo reste nette à la résolution du repos ; cadence réduite ensuite).
    let demoLive = false
    if (demo && demo.active) {
      demoLive = true
      if (!software) {
        demo.update(rawDt)
        needsRender = true
        // Les acteurs bougent : ombres recalculées une image sur deux (~30 Hz) pour ménager le GPU.
        demoShadowFlip = !demoShadowFlip
        if (renderer.shadowMap && demoShadowFlip) renderer.shadowMap.needsUpdate = true
      } else {
        demoTick += rawDt
        if (demoTick >= DEMO_MIN_DT) {
          demo.update(demoTick)
          demoTick = 0
          needsRender = true
        }
      }
    }
    // `interacting` couvre tout le glisser (sans amorti, OrbitControls applique la rotation
    // dans l'événement pointeur et `controls.update()` ne signale plus de mouvement).
    // En rendu logiciel, la rotation automatique de l'aperçu 3D ne compte pas comme un mouvement :
    // l'image reste nette (comme la démo), cadencée par scheduleDemoFrame.
    const autoSpin = software && controls.autoRotate
    const busy = animating || (moved && !autoSpin) || zooming || pop.active || fxActive || interacting
    let renderCost = 0
    if (needsRender) {
      const t0 = performance.now()
      postfx.render()
      renderCost = (performance.now() - t0) / 1000
      updateCallouts()
      if (!firstFrame) {
        firstFrame = true
        if (onFirstFrame) onFirstFrame()
      }
    }
    quality.sample(rawDt, renderCost, busy, needsRender)
    if (busy) schedule()
    else if (demoLive || autoSpin) scheduleDemoFrame()
  }

  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    viewW = w
    viewH = h
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    if (postfx) postfx.resize(w, h)
    // Cadre orthographique : le montage entier reste visible sur les écrans étroits (applyOrtho).
    applyOrtho()
    dirty = true
    schedule()
  }
  if (cancelled()) return abortPartial()
  await env.ready
  if (cancelled()) return abortPartial()
  await Promise.race([realModelsReady, new Promise((resolve) => setTimeout(resolve, 1500))])
  if (cancelled()) return abortPartial()
  tableMat = table.material
  await precompileScene(renderer, scene, camera)
  if (cancelled()) return abortPartial()
  await paintReady
  if (cancelled()) return abortPartial()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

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
    // Caméra orthographique : un `zoom` < 1 rapproche (facteur de zoom = 1 / zoom).
    animateCamera({ ...v, zoom: 1 / zoom })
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
    // Même zoom fluide que la molette : on empile une distance cible au lieu de sauter.
    orbitZoom.zoomBy(delta)
  }
  function toggleFocus() {
    focusMode = !focusMode
    applyWireFocus()
    dirty = true
    schedule()
    return focusMode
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
    stopDemo()
    cancelAnimationFrame(raf)
    quality.dispose()
    ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pinpilot:themechange', onThemeChange)
    orbitZoom.dispose()
    controls.dispose()
    animFx.dispose()
    if (postfx) postfx.dispose()
    env.dispose()
    // Libère les géométries, tampons d'instances, matériaux et textures propres à la scène ;
    // les ressources marquées `userData.shared` restent en cache pour les scènes suivantes.
    disposeLocal(scene)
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

  return { setStep, setCamera, resetCamera, setAutoRotate, zoomBy, playWiring, canPlayWiring, getPlayLabel, toggleFocus, toggleWireframe, toggleCallouts, resize, dispose, lowPower: software }
}
