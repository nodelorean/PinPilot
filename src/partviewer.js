// Studio 3D des pièces : visionneuse interactive de l'inventaire et génération des vignettes.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildPart } from './parts3d.js'
import { loadModel, normalizeModel } from './modelcache.js'
import { createStudioEnvironment, MODEL_ENV_INTENSITY, ENV_INTENSITY } from './env-hdri.js'

const CAM_DIR = new THREE.Vector3(0.8, 0.6, 1.25).normalize()
const CAM_DIST = 4.55

function probeGPU() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return { ok: false, lowPower: true }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    const lowPower = /swiftshader|llvmpipe|software|basic render/i.test(name)
    const lose = gl.getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
    return { ok: true, lowPower }
  } catch {
    return { ok: false, lowPower: true }
  }
}

function screenTexture() {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 180
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, c.height)
  g.addColorStop(0, '#2f6cb0')
  g.addColorStop(1, '#2a62a3')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (let y = 0; y < c.height; y += 5) ctx.fillRect(0, y, c.width, 1)
  ctx.fillStyle = '#f4faff'
  ctx.shadowColor = 'rgba(190,225,255,0.6)'
  ctx.shadowBlur = 5
  ctx.font = 'bold 40px monospace'
  ctx.textBaseline = 'middle'
  ctx.fillText('T:22.5C H:48%', 26, 56)
  ctx.fillText('Presence detectee', 26, 124)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Texture de breadboard lisible en vignette (trous, rails, gorge centrale).
function breadboardThumbTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const ctx = c.getContext('2d')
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

// Version « studio » des modèles réels : même géométrie que dans le guide, centrée sur l'origine.
async function buildRealDisplayPart(id) {
  if (id === 'uno' || id === 'pi') {
    const model = await loadModel(id === 'pi' ? 'pi' : 'arduino')
    // Normalisation Box3 : largeur 3,43 unités, centre ramené sur l'origine (le cadrage sphérique de la visionneuse s'occupe du reste).
    return normalizeModel(model, { target: 3.43, mode: 'width', center: true })
  }
  if (id === 'breadboard') {
    const model = await loadModel('breadboard')
    const g = new THREE.Group()
    const tex = breadboardThumbTexture()
    // On collecte d'abord : déplacer un mesh pendant traverse() fausse la boucle.
    const plates = []
    model.traverse((o) => {
      if (o.isMesh && o.material && o.material.name === 'Breadboard') plates.push(o)
    })
    for (const o of plates) {
      o.material.map = tex
      o.material.color.setHex(0xcdc0a6) // compense la lumière du studio pour garder trous et rails lisibles
      o.material.roughness = 0.9
      o.material.metalness = 0
      o.material.needsUpdate = true
      g.add(o)
    }
    if (!g.children.length) throw new Error('Plaque introuvable')
    // Normalisation Box3 : largeur 8,25 unités (échelle 50 du modèle), centre ramené sur l'origine.
    return normalizeModel(g, { target: 8.25, mode: 'width', center: true })
  }
  // LCD 1602 : écran vers +Z, broches en bas, écran dynamique devant la vitre.
  const model = await loadModel('lcd')
  const inner = new THREE.Group()
  inner.add(model)
  inner.rotation.x = Math.PI / 2
  const pivot = new THREE.Group()
  pivot.add(inner)
  pivot.rotation.z = Math.PI
  // Normalisation par Box3 : l'écran fait 4 unités de large et son centre est ramené sur l'origine.
  const normalized = normalizeModel(pivot, { target: 4.0, mode: 'width', center: true })
  const g = new THREE.Group()
  g.add(normalized)
  const tex = screenTexture()
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.38, roughness: 0.35 }),
  )
  const fittedSize = new THREE.Vector3(4.0, 0, 0)
  new THREE.Box3().setFromObject(normalized).getSize(fittedSize)
  screen.position.set(0, 0, fittedSize.z / 2 + 0.008)
  screen.userData.noWireframe = true
  g.add(screen)
  return g
}

export async function buildDisplayPart(part, maxAniso = 8) {
  const id = typeof part === 'string' ? part : part.id
  let group = null
  let isReal = false
  if (id === 'uno' || id === 'breadboard' || id === 'lcd' || id === 'pi') {
    try {
      group = await buildRealDisplayPart(id)
      isReal = Boolean(group)
    } catch {
      group = null
    }
  }
  // Repli discret : la pièce procédurale prend le relais si le GLB manque ou est illisible.
  if (!group) group = buildPart(id)
  if (!group) return null
  group.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      if (isReal) {
        // Matériaux créés pour ce chargement : libérables quand la pièce est démontée.
        if (m.userData) m.userData.local = true
        if ('envMapIntensity' in m) m.envMapIntensity = MODEL_ENV_INTENSITY
      }
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        const t = m[k]
        if (t && 'anisotropy' in t) t.anisotropy = maxAniso
      }
    }
  })
  return group
}

// Libère la mémoire GPU d'une pièce démontée : géométries et matériaux locaux (GLB) uniquement.
function disposePart(root) {
  if (!root) return
  root.traverse((o) => {
    if (!o.isMesh) return
    o.geometry?.dispose?.()
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m || !m.userData?.local) continue
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        m[k]?.dispose?.()
      }
      m.dispose?.()
    }
  })
}

// Ombre de contact douce (halo sombre) sous la pièce, en plus de l'ombre portée.
function contactShadowTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126)
  g.addColorStop(0, 'rgba(0,0,0,0.62)')
  g.addColorStop(0.45, 'rgba(0,0,0,0.3)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

function setupScene(renderer) {
  const scene = new THREE.Scene()
  // Environnement PBR : HDRI studio (RGBELoader + PMREMGenerator) avec repli immédiat.
  scene.userData.env = createStudioEnvironment(renderer, scene, { intensity: ENV_INTENSITY.viewer })
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a7a66, 0.85))
  const key = new THREE.DirectionalLight(0xfff1dd, 2.6)
  key.position.set(3.4, 5.6, 4.4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -2.4
  key.shadow.camera.right = 2.4
  key.shadow.camera.top = 2.4
  key.shadow.camera.bottom = -2.4
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 16
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xd6e4ff, 0.8)
  fill.position.set(-4.5, 2.6, 3.2)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xffffff, 1.0)
  rim.position.set(-1.6, 3.6, -4.2)
  scene.add(rim)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.2 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false }),
  )
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.001
  scene.add(contact)
  scene.userData.ground = ground
  scene.userData.contact = contact
  return scene
}

// Centre la pièce sur l'origine et la ramène dans une sphère de rayon 1 : cadrage identique pour toutes les pièces.
function normalizePart(group, scene) {
  const box = new THREE.Box3().setFromObject(group)
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  const s = 1 / Math.max(sphere.radius, 0.0001)
  const root = new THREE.Group()
  group.scale.multiplyScalar(s)
  group.position.copy(sphere.center).multiplyScalar(-s)
  root.add(group)
  scene.userData.ground.position.y = (box.min.y - sphere.center.y) * s - 0.004
  if (scene.userData.contact) scene.userData.contact.position.y = scene.userData.ground.position.y + 0.002
  return root
}

/* ---------- Visionneuse interactive (inventaire) ---------- */

export async function createPartViewer() {
  const gpu = probeGPU()
  if (!gpu.ok) return null
  // Rendu logiciel : même qualité qu'un GPU, résolution 1× pendant le glisser puis affinée au repos.
  const software = gpu.lowPower
  const dpr = window.devicePixelRatio || 1
  const fullRatio = Math.min(2, Math.max(1.5, dpr * 1.5))
  let renderer = null
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: software ? 'default' : 'high-performance' })
  } catch {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return null
    }
  }
  let ratio = software ? 1 : fullRatio
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const canvas = renderer.domElement
  canvas.className = 'part-viewer__canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const maxAniso = Math.min(software ? 4 : 8, renderer.capabilities.getMaxAnisotropy())
  const scene = setupScene(renderer)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40)
  camera.position.copy(CAM_DIR).multiplyScalar(CAM_DIST)
  camera.lookAt(0, 0, 0)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.rotateSpeed = 0.9
  controls.minPolarAngle = 0.3
  controls.maxPolarAngle = Math.PI / 2 + 0.1
  controls.autoRotate = !software && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  controls.autoRotateSpeed = 1.5

  let current = null
  let stage = null
  let ro = null
  let io = null
  let raf = 0
  let visible = true
  let disposed = false
  let needsRender = true
  let token = 0

  function schedule() {
    if (!raf && !disposed) raf = requestAnimationFrame(loop)
  }
  let hiTimer = 0
  function setRatio(next) {
    if (next === ratio) return
    ratio = next
    renderer.setPixelRatio(ratio)
    resize()
  }
  function loop() {
    raf = 0
    if (disposed || !visible || document.hidden) return
    const moved = controls.update()
    if (moved || needsRender) {
      renderer.render(scene, camera)
      needsRender = false
    }
    if (software && moved && ratio !== 1) setRatio(1)
    if (controls.autoRotate || moved) schedule()
    else if (software && ratio !== fullRatio && !hiTimer) {
      hiTimer = window.setTimeout(() => {
        hiTimer = 0
        if (!disposed) setRatio(fullRatio)
      }, 140)
    }
  }
  controls.addEventListener('start', () => {
    if (!software) return
    if (hiTimer) {
      window.clearTimeout(hiTimer)
      hiTimer = 0
    }
    setRatio(1)
  })
  controls.addEventListener('change', () => {
    needsRender = true
    schedule()
  })

  function resize() {
    if (!stage) return
    const w = stage.clientWidth
    const h = stage.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const baseAspect = 1.5
    camera.fov = camera.aspect >= baseAspect ? 28 : Math.min(44, THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(14)) * baseAspect) / camera.aspect)))
    camera.updateProjectionMatrix()
    needsRender = true
    schedule()
  }

  async function mount(el, part) {
    if (disposed || !el) return
    stage = el
    const my = ++token
    if (!el.contains(canvas)) el.appendChild(canvas)
    el.classList.add('has-3d')
    if (ro) ro.disconnect()
    ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()
    const group = await buildDisplayPart(part, maxAniso)
    if (disposed || my !== token || !group) {
      // Pièce devenue obsolète pendant le chargement (double-clic rapide) : on libère ses ressources.
      if (group) disposePart(group)
      return
    }
    if (current) {
      scene.remove(current)
      disposePart(current)
    }
    current = normalizePart(group, scene)
    scene.add(current)
    needsRender = true
    schedule()
  }

  io = new IntersectionObserver(
    (entries) => {
      visible = entries[0] ? entries[0].isIntersecting : true
      if (visible) {
        needsRender = true
        schedule()
      }
    },
    { threshold: 0.02 },
  )
  io.observe(canvas)
  const onVisibility = () => {
    if (!document.hidden) {
      needsRender = true
      schedule()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  function dispose() {
    disposed = true
    cancelAnimationFrame(raf)
    if (hiTimer) window.clearTimeout(hiTimer)
    if (ro) ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    controls.dispose()
    if (current) {
      scene.remove(current)
      disposePart(current)
      current = null
    }
    scene.userData.env?.dispose()
    scene.userData.ground?.geometry?.dispose?.()
    scene.userData.ground?.material?.dispose?.()
    try {
      renderer.dispose()
      renderer.forceContextLoss()
    } catch {
      /* contexte déjà perdu */
    }
    canvas.remove()
  }

  return { canvas, mount, dispose }
}

/* ---------- Vignettes (générées une fois pour l'inventaire) ---------- */

let thumbStudio = null

async function getThumbStudio(size) {
  if (thumbStudio) return thumbStudio
  const gpu = probeGPU()
  if (!gpu.ok) return null
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(size, size, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const scene = setupScene(renderer)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40)
  camera.position.copy(CAM_DIR).multiplyScalar(CAM_DIST)
  camera.lookAt(0, 0, 0)
  thumbStudio = { renderer, scene, camera, maxAniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }
  return thumbStudio
}

export async function renderPartThumbnail(part, size = 320) {
  const studio = await getThumbStudio(size)
  if (!studio) return null
  const { renderer, scene, camera, maxAniso } = studio
  const group = await buildDisplayPart(part, maxAniso)
  if (!group) return null
  const root = normalizePart(group, scene)
  scene.add(root)
  renderer.render(scene, camera)
  const url = renderer.domElement.toDataURL('image/webp', 0.92)
  scene.remove(root)
  disposePart(root)
  return url
}
