// Studio 3D des pièces : visionneuse interactive de l'inventaire et génération des vignettes.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildPart } from './parts3d.js'
import { disposeLocal, sharedTex } from './parts3d-common.js'
import { loadModel, MODELS } from './modelcache.js'
import { createStudioEnvironment, MODEL_ENV_INTENSITY, ENV_INTENSITY } from './env-hdri.js'
import { isSoftwareRenderer } from './gpu-warmup.js'
import { isLowPower } from './low-power.js'
import { createViewRenderer } from './warm-renderer.js'
import { createPostFx } from './postfx.js'
import { tableTextureDark, tableBumpTexture } from './table-texture.js'
import { drawSeg } from './scene-demo.js'

const CAM_DIR = new THREE.Vector3(0.8, 0.6, 1.25).normalize()
const CAM_DIST = 4.55

function screenTexture(maxAniso = 8) {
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
  t.flipY = false
  t.anisotropy = maxAniso
  return t
}

function segDisplayTexture(text, width, height = 144, maxAniso = 8) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')
  drawSeg(ctx, width, height, text)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  t.anisotropy = maxAniso
  return t
}

function bindScreenMesh(root, nodeName, tex, emissiveIntensity) {
  const target = root.getObjectByName(nodeName)
  if (!target) return
  target.traverse((o) => {
    if (!o.isMesh) return
    o.userData.noWireframe = true
    const oldMat = o.material
    o.material = new THREE.MeshStandardMaterial({
      name: oldMat?.name || nodeName,
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity,
      roughness: 0.22,
      metalness: 0.0,
    })
    if (Array.isArray(oldMat)) oldMat.forEach((m) => m?.dispose?.())
    else oldMat?.dispose?.()
  })
}

// Modèles Blender GLB chargés à l'échelle 1.0 (repère PinPilot : +Y haut, +Z avant).
async function buildRealDisplayPart(id, maxAniso = 8) {
  const model = await loadModel(id)
  if (id === 'lcd') {
    bindScreenMesh(model, 'lcd_screen', screenTexture(maxAniso), 0.45)
  } else if (id === 'seg1') {
    bindScreenMesh(model, 'seg_display', segDisplayTexture('8', 80, 144, maxAniso), 0.72)
  } else if (id === 'seg4') {
    bindScreenMesh(model, 'seg_display', segDisplayTexture('12:34', 296, 144, maxAniso), 0.72)
  }
  return model
}

export async function buildDisplayPart(part, maxAniso = 8) {
  const id = typeof part === 'string' ? part : part.id
  let group = null
  let isReal = false
  if (MODELS[id]) {
    try {
      group = await buildRealDisplayPart(id, maxAniso)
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
        if ('envMapIntensity' in m) m.envMapIntensity = MODEL_ENV_INTENSITY
        if (typeof m.metalness === 'number' && m.metalness > 0.6) {
          m.metalness = 0.85
          m.roughness = Math.max(m.roughness ?? 0.25, 0.24)
        } else if (m.name === 'M_PCB_Blue' || m.name === 'M_PCB_Green' || m.name === 'M_PCB_Black' || m.name === 'PCB_Blue' || m.name === 'PCB_Green' || m.name === 'M_PcbBlue') {
          m.roughness = Math.max(m.roughness ?? 0.46, 0.45)
        }
      }
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        const t = m[k]
        if (t && 'anisotropy' in t) t.anisotropy = maxAniso
      }
    }
  })
  return group
}

// Ombre de contact douce (halo sombre) sous la pièce, en plus de l'ombre portée.
function contactShadowTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126)
  g.addColorStop(0, 'rgba(0,0,0,0.52)')
  g.addColorStop(0.45, 'rgba(0,0,0,0.24)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

function setupScene(renderer, maxAniso = 8) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0c0e12)
  scene.userData.env = createStudioEnvironment(renderer, scene, { intensity: ENV_INTENSITY.viewer, skip: false })
  scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x090b10, 0.42))
  const key = new THREE.DirectionalLight(0xfff6eb, 1.35)
  key.position.set(3.4, 5.6, 4.4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 5
  key.shadow.camera.left = -2.4
  key.shadow.camera.right = 2.4
  key.shadow.camera.top = 2.4
  key.shadow.camera.bottom = -2.4
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 16
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xcbd5e1, 0.36)
  fill.position.set(-4.5, 2.6, 3.2)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0x94a3b8, 0.5)
  rim.position.set(-1.6, 3.6, -4.2)
  scene.add(rim)
  const tableMap = sharedTex('table-dark', tableTextureDark)
  const tableBump = sharedTex('table-bump', tableBumpTexture)
  tableMap.anisotropy = maxAniso
  tableBump.anisotropy = maxAniso
  const groundGeo = new THREE.PlaneGeometry(28, 28)
  const uv = groundGeo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.65, uv.getY(i) * 0.65)
  uv.needsUpdate = true
  const groundMat = new THREE.MeshStandardMaterial({
    map: tableMap,
    bumpMap: tableBump,
    bumpScale: 0.012,
    roughnessMap: tableBump,
    roughness: 0.92,
    metalness: 0.0,
    color: 0xffffff,
    envMapIntensity: 0.25,
  })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }),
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
  const renderer = createViewRenderer({ alpha: false })
  if (!renderer) return null
  const software = isLowPower() || isSoftwareRenderer(renderer)
  const fullRatio = Math.min(window.devicePixelRatio || 1, software ? 1.25 : 2)
  renderer.setPixelRatio(fullRatio)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.88
  const canvas = renderer.domElement
  canvas.className = 'part-viewer__canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const realAniso = renderer.capabilities.getMaxAnisotropy()
  const maxAniso = Math.min(8, Number.isFinite(realAniso) && realAniso >= 1 ? realAniso : 1)
  const scene = setupScene(renderer, maxAniso)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40)
  camera.position.copy(CAM_DIR).multiplyScalar(CAM_DIST)
  camera.lookAt(0, 0, 0)
  const postfx = createPostFx({ renderer, scene, camera, disabled: software })
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.rotateSpeed = 0.9
  controls.minPolarAngle = 0.3
  controls.maxPolarAngle = Math.PI / 2 + 0.1
  controls.autoRotate = !software && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  controls.autoRotateSpeed = 1.2

  let current = null
  let stage = null
  let ro = null
  let io = null
  let raf = 0
  let visible = true
  let disposed = false
  let needsRender = true
  let token = 0
  let interacting = false

  function schedule() {
    if (!raf && !disposed) raf = requestAnimationFrame(loop)
  }
  let hiTimer = 0
  let lastNow = 0
  function loop(now) {
    raf = 0
    if (disposed || !visible || document.hidden) return
    const dtRaw = lastNow ? Math.min(0.2, Math.max(0, (now - lastNow) / 1000)) : 1 / 60
    lastNow = now
    const moved = controls.update(dtRaw)
    const active = moved || interacting
    if (active || needsRender) {
      postfx.render()
      needsRender = false
    }
    if (controls.autoRotate || active) schedule()
  }
  controls.addEventListener('start', () => {
    interacting = true
    schedule()
  })
  controls.addEventListener('end', () => {
    interacting = false
    needsRender = true
    schedule()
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, software ? 1.25 : 2))
    renderer.setSize(w, h, false)
    postfx.resize(w, h)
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
      if (group) disposeLocal(group)
      return
    }
    if (current) {
      scene.remove(current)
      disposeLocal(current)
    }
    current = normalizePart(group, scene)
    scene.add(current)
    if (!software) renderer.shadowMap.needsUpdate = true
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
      disposeLocal(current)
      current = null
    }
    scene.userData.env?.dispose()
    scene.userData.ground?.geometry?.dispose?.()
    scene.userData.ground?.material?.dispose?.()
    postfx.dispose()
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
