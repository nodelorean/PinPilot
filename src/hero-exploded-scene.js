// Scène 3D interactive d'entrée (Scrollytelling + Vue éclatée PBR).
// Autonome : charge les GLB réels de public/models/ avec repli procédural PBR immédiat.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODEL_BASE = `${import.meta.env.BASE_URL}models/`

export const HERO_PARTS = [
  {
    id: 'arduino',
    num: '01',
    name: 'Carte Arduino Uno R3',
    spec: 'ATmega328P · PCB verni & headers',
    side: 'left',
    slot: 0,
    winStart: 0.16,
    winEnd: 0.44,
    anchor: [-1.45, 0.32, 0.15],
  },
  {
    id: 'breadboard',
    num: '02',
    name: 'Breadboard 830 Points',
    spec: 'Plaque sans soudure · Pas 2,54 mm',
    side: 'right',
    slot: 2,
    winStart: 0.22,
    winEnd: 0.48,
    anchor: [3.65, 0.18, 0.35],
  },
  {
    id: 'lcd',
    num: '03',
    name: 'Écran LCD 1602 HD44780',
    spec: 'Afficheur rétroéclairé cobalt · 16 broches',
    side: 'right',
    slot: 0,
    winStart: 0.28,
    winEnd: 0.56,
    anchor: [1.72, 0.92, 0.12],
  },
  {
    id: 'sensors',
    num: '04',
    name: 'Capteurs HC-SR04 & DHT11',
    spec: 'Ultrasons double transducteur & climat',
    side: 'right',
    slot: 1,
    winStart: 0.34,
    winEnd: 0.62,
    anchor: [1.18, 0.62, 0.15],
  },
  {
    id: 'wires',
    num: '05',
    name: 'Câbles Dupont Souples',
    spec: 'Faisceau silicone & connecteurs 1P noirs',
    side: 'left',
    slot: 1,
    winStart: 0.40,
    winEnd: 0.68,
    anchor: [-1.45, 0.42, 0.52],
  },
  {
    id: 'chassis',
    num: '06',
    name: 'Boîtier Modulaire & Visserie M3',
    spec: 'Châssis atelier & entretoises métal',
    side: 'left',
    slot: 2,
    winStart: 0.10,
    winEnd: 0.38,
    anchor: [-4.35, 0.08, 1.35],
  },
]

// Helpers mathématiques d'animation.
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const damp = (curr, target, lambda, dt) => lerp(curr, target, 1 - Math.exp(-lambda * dt))

function rangeWeight(p, start, end) {
  return smoothstep(start, end, p)
}

// Création utilitaire de texture canvas sRGB nette.
function makeCanvasTexture(width, height, draw, { colorSpace = THREE.SRGBColorSpace, anisotropy = 4 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = colorSpace
  tex.anisotropy = anisotropy
  tex.needsUpdate = true
  return tex
}

function disposeObjectTree(root) {
  if (!root) return
  const seenGeo = new Set()
  const seenMat = new Set()
  root.traverse((obj) => {
    if (obj.geometry && !seenGeo.has(obj.geometry)) {
      seenGeo.add(obj.geometry)
      obj.geometry.dispose()
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
    for (const m of mats) {
      if (!seenMat.has(m)) {
        seenMat.add(m)
        if (m.map) m.map.dispose()
        if (m.bumpMap) m.bumpMap.dispose()
        if (m.roughnessMap) m.roughnessMap.dispose()
        if (m.emissiveMap) m.emissiveMap.dispose()
        m.dispose()
      }
    }
  })
}

function normalizeToGroup(object, { target, mode = 'width', center = true, sitOnGround = false } = {}) {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z) || 1
  let sx = 1
  let sy = 1
  let sz = 1
  if (target && typeof target === 'object') {
    const base = target.width
      ? target.width / (size.x || maxDim)
      : target.height
        ? target.height / (size.y || maxDim)
        : target.depth
          ? target.depth / (size.z || maxDim)
          : 1
    sx = sy = sz = base
    if (target.width) sx = target.width / (size.x || maxDim)
    if (target.height) sy = target.height / (size.y || maxDim)
    if (target.depth) sz = target.depth / (size.z || maxDim)
  } else if (target) {
    const ref = (mode === 'height' ? size.y : mode === 'max' ? maxDim : size.x) || maxDim
    sx = sy = sz = target / ref
  }

  const wrapper = new THREE.Group()
  object.scale.multiply(new THREE.Vector3(sx, sy, sz))
  const c = box.getCenter(new THREE.Vector3())
  if (center) {
    object.position.x -= c.x * sx
    object.position.z -= c.z * sz
    if (!sitOnGround) object.position.y -= c.y * sy
  }
  if (sitOnGround) {
    object.position.y -= box.min.y * sy
  }
  wrapper.add(object)
  wrapper.userData.fittedSize = new THREE.Vector3(size.x * sx, size.y * sy, size.z * sz)
  return wrapper
}

function setShadowFlags(root, cast = true, receive = true) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = cast
      obj.receiveShadow = receive
    }
  })
}

function applyMaxAniso(root, aniso) {
  root.traverse((obj) => {
    if (!obj.isMesh) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const m of mats) {
      if (!m) continue
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap']) {
        if (m[k]) m[k].anisotropy = Math.max(m[k].anisotropy || 1, aniso)
      }
    }
  })
}

function upgradeMaterials(root, table) {
  const replaced = new Map()
  const cloneProps = (src, overrides) => {
    const next = src.isMeshPhysicalMaterial
      ? src.clone()
      : new THREE.MeshPhysicalMaterial({
          name: src.name,
          color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
          map: src.map || null,
          normalMap: src.normalMap || null,
          roughnessMap: src.roughnessMap || null,
          metalnessMap: src.metalnessMap || null,
          emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: src.emissiveIntensity ?? 1,
          roughness: src.roughness ?? 0.5,
          metalness: src.metalness ?? 0,
          side: src.side,
        })
    Object.assign(next, overrides)
    next.needsUpdate = true
    return next
  }

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return
    const isArr = Array.isArray(obj.material)
    const list = isArr ? obj.material : [obj.material]
    const updated = list.map((mat) => {
      const spec = mat && table[mat.name]
      if (!spec) return mat
      if (replaced.has(mat)) return replaced.get(mat)
      let next = mat
      if (spec.physical) {
        const { physical: _p, ...rest } = spec
        next = cloneProps(mat, rest)
        mat.dispose()
      } else {
        Object.assign(mat, spec)
        mat.needsUpdate = true
      }
      replaced.set(mat, next)
      return next
    })
    obj.material = isArr ? updated : updated[0]
  })
}

// =========================================================================
// Textures procédurales haute résolution (LCD 1602, Breadboard, Aluminium, PCB)
// =========================================================================

function createLcdBacklightTexture(anisotropy) {
  return makeCanvasTexture(
    1024,
    384,
    (ctx, W, H) => {
      // Fond rétroéclairé cobalt / saphir profond type LCD 1602 bleu industriel.
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.62)
      grad.addColorStop(0, '#1d56d8')
      grad.addColorStop(0.55, '#1239a0')
      grad.addColorStop(1, '#081b56')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      // Grille subtile 16x2 cellules caractère HD44780 (matrice 5x8 simulée).
      const padX = 56
      const padY = 58
      const cols = 16
      const rows = 2
      const cellW = (W - padX * 2) / cols
      const cellH = (H - padY * 2 - 22) / rows
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)'
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * cellW + 4
          const y = padY + r * (cellH + 22) + 4
          ctx.fillRect(x, y, cellW - 8, cellH - 8)
        }
      }

      // Micro trame de pixels horizontaux.
      ctx.fillStyle = 'rgba(4, 12, 38, 0.12)'
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1)

      // Texte net rétroéclairé blanc-glace.
      const drawRow = (text, rowIdx) => {
        const yCenter = padY + rowIdx * (cellH + 22) + cellH / 2 + 4
        ctx.save()
        ctx.font = '700 66px "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace'
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'center'
        // Lueur douce bleutée
        ctx.shadowColor = 'rgba(191, 219, 254, 0.85)'
        ctx.shadowBlur = 18
        ctx.fillStyle = '#eaf4ff'
        ctx.fillText(text, W / 2, yCenter)
        ctx.shadowBlur = 0
        ctx.fillStyle = '#f8fbff'
        ctx.fillText(text, W / 2, yCenter)
        ctx.restore()
      }

      drawRow('PINPILOT v2.0', 0)
      drawRow('Build it.', 1)

      // Ombre interne du bezel LCD.
      const insetShadow = ctx.createLinearGradient(0, 0, 0, 34)
      insetShadow.addColorStop(0, 'rgba(2, 6, 20, 0.62)')
      insetShadow.addColorStop(1, 'rgba(2, 6, 20, 0)')
      ctx.fillStyle = insetShadow
      ctx.fillRect(0, 0, W, 34)

      const sideL = ctx.createLinearGradient(0, 0, 26, 0)
      sideL.addColorStop(0, 'rgba(2, 6, 20, 0.45)')
      sideL.addColorStop(1, 'rgba(2, 6, 20, 0)')
      ctx.fillStyle = sideL
      ctx.fillRect(0, 0, 26, H)

      const sideR = ctx.createLinearGradient(W, 0, W - 26, 0)
      sideR.addColorStop(0, 'rgba(2, 6, 20, 0.45)')
      sideR.addColorStop(1, 'rgba(2, 6, 20, 0)')
      ctx.fillStyle = sideR
      ctx.fillRect(W - 26, 0, 26, H)
    },
    { anisotropy },
  )
}

function createBreadboardTextures(anisotropy) {
  const W = 1600
  const H = 540
  const colorTex = makeCanvasTexture(
    W,
    H,
    (ctx) => {
      // Base ABS blanc chaud très légèrement bleuté (lumineux sur Obsidian).
      ctx.fillStyle = '#eef2f6'
      ctx.fillRect(0, 0, W, H)

      // Légère vignette de moulage périphérique.
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
      ctx.lineWidth = 10
      ctx.strokeRect(5, 5, W - 10, H - 10)

      // Gorge centrale isolante (DIP groove).
      const trenchGrad = ctx.createLinearGradient(0, H * 0.46, 0, H * 0.54)
      trenchGrad.addColorStop(0, '#cfd6df')
      trenchGrad.addColorStop(0.5, '#e2e8f0')
      trenchGrad.addColorStop(1, '#c3ccd8')
      ctx.fillStyle = trenchGrad
      ctx.fillRect(36, H * 0.465, W - 72, H * 0.07)

      // Lignes rails d'alimentation haut et bas (rouge + / bleu −).
      const railLine = (y, color) => {
        ctx.fillStyle = color
        ctx.fillRect(66, y, W - 132, 6)
      }
      railLine(24, '#2563eb')
      railLine(86, '#dc2626')
      railLine(H - 92, '#dc2626')
      railLine(H - 30, '#2563eb')

      // Signes + / −
      ctx.font = '700 22px "JetBrains Mono Variable", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#2563eb'
      ctx.fillText('−', 44, 27)
      ctx.fillText('−', W - 44, 27)
      ctx.fillText('−', 44, H - 27)
      ctx.fillText('−', W - 44, H - 27)
      ctx.fillStyle = '#dc2626'
      ctx.fillText('+', 44, 89)
      ctx.fillText('+', W - 44, 89)
      ctx.fillText('+', 44, H - 89)
      ctx.fillText('+', W - 44, H - 89)

      // Trous rails d'alimentation (10 groupes de 5).
      const drawHole = (x, y) => {
        ctx.fillStyle = '#9aa4b2'
        ctx.fillRect(x - 6, y - 6, 12, 12)
        ctx.fillStyle = '#181c24'
        ctx.fillRect(x - 4, y - 4, 8, 8)
      }

      const railYs = [44, 68, H - 68, H - 44]
      for (let grp = 0; grp < 10; grp++) {
        for (let k = 0; k < 5; k++) {
          const x = 104 + grp * 144 + k * 23.5
          for (const y of railYs) drawHole(x, y)
        }
      }

      // Matrice centrale 63 colonnes × 10 rangées (a-e, f-j).
      const cols = 63
      const xStart = 74
      const xStep = (W - 148) / (cols - 1)
      const topRowsY = [138, 162, 186, 210, 234]
      const botRowsY = [306, 330, 354, 378, 402]

      for (let c = 0; c < cols; c++) {
        const x = xStart + c * xStep
        for (const y of topRowsY) drawHole(x, y)
        for (const y of botRowsY) drawHole(x, y)
      }

      // Numérotation colonnes par pas de 5.
      ctx.fillStyle = '#334155'
      ctx.font = '600 17px "JetBrains Mono Variable", monospace'
      for (let c = 0; c < cols; c++) {
        const n = c + 1
        if (n === 1 || n % 5 === 0) {
          const x = xStart + c * xStep
          ctx.fillText(String(n), x, 114)
          ctx.fillText(String(n), x, H - 114)
        }
      }

      // Repères lettres a..j aux deux extrémités.
      const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
      const allYs = [...topRowsY, ...botRowsY]
      ctx.font = '600 16px "JetBrains Mono Variable", monospace'
      ctx.fillStyle = '#475569'
      for (let i = 0; i < 10; i++) {
        ctx.fillText(letters[i], 38, allYs[i])
        ctx.fillText(letters[i], W - 38, allYs[i])
      }
    },
    { anisotropy },
  )

  const bumpTex = makeCanvasTexture(
    W,
    H,
    (ctx) => {
      ctx.fillStyle = '#e6e6e6'
      ctx.fillRect(0, 0, W, H)
      // Gorge centrale creusée
      ctx.fillStyle = '#808080'
      ctx.fillRect(36, H * 0.465, W - 72, H * 0.07)

      const holeBump = (x, y) => {
        ctx.fillStyle = '#202020'
        ctx.fillRect(x - 5, y - 5, 10, 10)
      }
      const railYs = [44, 68, H - 68, H - 44]
      for (let grp = 0; grp < 10; grp++) {
        for (let k = 0; k < 5; k++) {
          const x = 104 + grp * 144 + k * 23.5
          for (const y of railYs) holeBump(x, y)
        }
      }
      const cols = 63
      const xStart = 74
      const xStep = (W - 148) / (cols - 1)
      for (let c = 0; c < cols; c++) {
        const x = xStart + c * xStep
        for (const y of [138, 162, 186, 210, 234, 306, 330, 354, 378, 402]) holeBump(x, y)
      }
    },
    { colorSpace: THREE.NoColorSpace, anisotropy },
  )

  return { colorTex, bumpTex }
}

function createArduinoFallbackTex(anisotropy) {
  return makeCanvasTexture(
    1024,
    780,
    (ctx, W, H) => {
      ctx.fillStyle = '#0e5c82'
      ctx.fillRect(0, 0, W, H)

      // Pistes de cuivre sous masque verni.
      ctx.strokeStyle = 'rgba(110, 200, 240, 0.24)'
      ctx.lineWidth = 4
      const traces = [
        [[180, 140], [340, 140], [420, 220], [640, 220]],
        [[210, 320], [440, 320], [500, 380], [720, 380]],
        [[160, 560], [380, 560], [480, 480], [760, 480]],
        [[640, 120], [640, 280], [780, 280]],
        [[780, 590], [880, 590], [920, 420]],
      ]
      for (const path of traces) {
        ctx.beginPath()
        path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
        ctx.stroke()
      }

      // Sérigraphie Arduino Uno.
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)'
      ctx.font = '700 44px "Outfit Variable", sans-serif'
      ctx.fillText('UNO', 560, 300)
      ctx.font = '600 22px "JetBrains Mono Variable", monospace'
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)'
      ctx.fillText('R3 · ATmega328P', 560, 336)
      ctx.font = '600 18px "JetBrains Mono Variable", monospace'
      ctx.fillText('DIGITAL (PWM~)', 460, 92)
      ctx.fillText('POWER   ANALOG IN', 430, 704)
      ctx.fillText('PINPILOT', 230, 246)
    },
    { anisotropy },
  )
}

function createSensorPcbTex(title, subtitle, anisotropy) {
  return makeCanvasTexture(
    512,
    300,
    (ctx, W, H) => {
      ctx.fillStyle = '#123e8c'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.25)'
      ctx.lineWidth = 3
      ctx.strokeRect(18, 18, W - 36, H - 36)
      ctx.beginPath()
      ctx.moveTo(54, 150)
      ctx.lineTo(190, 150)
      ctx.lineTo(230, 210)
      ctx.lineTo(440, 210)
      ctx.stroke()

      ctx.fillStyle = '#f8fafc'
      ctx.font = '700 32px "JetBrains Mono Variable", monospace'
      ctx.textAlign = 'center'
      ctx.fillText(title, W / 2, 52)
      ctx.font = '600 19px "JetBrains Mono Variable", monospace'
      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)'
      ctx.fillText(subtitle, W / 2, H - 28)
    },
    { anisotropy },
  )
}

function createUltrasonicMeshTex(anisotropy) {
  return makeCanvasTexture(
    256,
    256,
    (ctx, W, H) => {
      ctx.fillStyle = '#11161f'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)'
      ctx.lineWidth = 2
      for (let i = 6; i < 256; i += 9) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, H)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(W, i)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.56)'
      ctx.lineWidth = 4
      for (const r of [28, 56, 84, 110]) {
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(2, 6, 18, 0.5)'
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, 22, 0, Math.PI * 2)
      ctx.fill()
    },
    { anisotropy },
  )
}

function createChassisNameplateTex(anisotropy) {
  return makeCanvasTexture(
    512,
    96,
    (ctx, W, H) => {
      ctx.fillStyle = '#111827'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)'
      ctx.lineWidth = 2
      ctx.strokeRect(4, 4, W - 8, H - 8)
      ctx.fillStyle = '#e2e8f0'
      ctx.font = '600 28px "JetBrains Mono Variable", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('PINPILOT  ·  UNO R3 STUDIO', W / 2, H / 2 + 1)
    },
    { anisotropy },
  )
}

function createBrushedMetalRoughness(anisotropy) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, W, H) => {
      ctx.fillStyle = '#686868'
      ctx.fillRect(0, 0, W, H)
      for (let y = 0; y < H; y += 2) {
        const v = 86 + Math.floor(Math.sin(y * 12.9898) * 18 + Math.cos(y * 4.31) * 14)
        ctx.fillStyle = `rgb(${v},${v},${v})`
        ctx.fillRect(0, y, W, 1)
      }
    },
    { colorSpace: THREE.NoColorSpace, anisotropy },
  )
}

// =========================================================================
// Constructeurs procéduraux haute précision (affichés immédiatement + pièces propres)
// =========================================================================

function buildArduinoFallback(aniso) {
  const g = new THREE.Group()
  const pcbMat = new THREE.MeshPhysicalMaterial({
    map: createArduinoFallbackTex(aniso),
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  })
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 1, roughness: 0.2 })
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 1, roughness: 0.22 })
  const darkMat = new THREE.MeshPhysicalMaterial({ color: 0x16181f, roughness: 0.48, metalness: 0.05, clearcoat: 0.22 })
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.56, metalness: 0.12 })

  const board = new THREE.Mesh(new RoundedBoxGeometry(3.32, 0.09, 2.58, 3, 0.03), pcbMat)
  board.position.y = 0.045
  g.add(board)

  // Port USB-B métallique
  const usb = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.5, 0.56, 3, 0.03), metalMat)
  usb.position.set(-1.38, 0.34, -0.58)
  g.add(usb)
  const usbHole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.36), chipMat)
  usbHole.position.set(-1.74, 0.34, -0.58)
  g.add(usbHole)

  // Jack alimentation DC
  const jack = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.48, 0.44, 3, 0.03), darkMat)
  jack.position.set(-1.4, 0.33, 0.78)
  g.add(jack)

  // Microcontrôleur ATmega328P DIP-28 + support
  const socket = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.42), darkMat)
  socket.position.set(0.35, 0.16, 0.54)
  g.add(socket)
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.32), chipMat)
  mcu.position.set(0.35, 0.25, 0.54)
  g.add(mcu)

  // Quartz oscillateur argenté
  const xtal = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, 0.18, 3, 0.05), metalMat)
  xtal.position.set(-0.28, 0.15, -0.05)
  g.add(xtal)

  // Condensateurs électrolytiques
  for (const x of [-0.72, -0.44]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 20), darkMat)
    cap.position.set(x, 0.24, 0.86)
    g.add(cap)
    const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.1, 18), metalMat)
    capTop.rotation.x = -Math.PI / 2
    capTop.position.set(x, 0.392, 0.86)
    g.add(capTop)
  }

  // Bouton reset tactile
  const rstBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.22), metalMat)
  rstBase.position.set(-1.26, 0.145, -1.04)
  g.add(rstBase)
  const rstCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }))
  rstCap.position.set(-1.26, 0.22, -1.04)
  g.add(rstCap)

  // Barrettes headers femelles noires (Digital + Power/Analog + ICSP)
  const headers = [
    [0.42, -1.11, 1.98, 0.14],
    [0.46, 1.11, 1.72, 0.14],
  ]
  for (const [x, z, w, d] of headers) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), darkMat)
    h.position.set(x, 0.22, z)
    g.add(h)
  }

  // Broches ICSP dorées
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.036), goldMat)
      pin.position.set(1.38 + j * 0.11, 0.2, -0.14 + i * 0.11)
      g.add(pin)
    }
  }

  // LEDs témoins PWR + L
  const ledOn = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.04, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.8 }),
  )
  ledOn.position.set(0.95, 0.11, -0.18)
  g.add(ledOn)

  const ledL = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.04, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x60a5fa, emissiveIntensity: 1.6 }),
  )
  ledL.name = 'HeroPulseLed'
  ledL.position.set(0.35, 0.11, -0.68)
  g.add(ledL)

  setShadowFlags(g, true, true)
  return g
}

function buildBreadboardTopDecal(width, depth, yTop, bbTex) {
  const mat = new THREE.MeshPhysicalMaterial({
    map: bbTex.colorTex,
    bumpMap: bbTex.bumpTex,
    bumpScale: 0.018,
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.34,
    clearcoatRoughness: 0.36,
  })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = yTop
  plane.castShadow = false
  plane.receiveShadow = true
  return plane
}

function buildBreadboardFallback(bbTex) {
  const g = new THREE.Group()
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef2f6,
    roughness: 0.62,
    metalness: 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
  })
  const slab = new THREE.Mesh(new RoundedBoxGeometry(7.9, 0.34, 2.62, 3, 0.055), bodyMat)
  slab.position.y = 0.17
  slab.castShadow = true
  slab.receiveShadow = true
  g.add(slab)
  g.add(buildBreadboardTopDecal(7.72, 2.46, 0.342, bbTex))
  return g
}

function buildLcdBottomHeader(width = 2.02, yTop = 0) {
  const g = new THREE.Group()
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.52 })
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf1c243, metalness: 1, roughness: 0.22 })
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 0.12), darkMat)
  shroud.position.set(-0.62, yTop - 0.06, 0.02)
  g.add(shroud)

  const pinGeo = new THREE.BoxGeometry(0.036, 0.34, 0.036)
  const pins = new THREE.InstancedMesh(pinGeo, goldMat, 16)
  const dummy = new THREE.Object3D()
  const step = width / 16
  for (let i = 0; i < 16; i++) {
    dummy.position.set(-0.62 - (width - step) / 2 + i * step, yTop - 0.2, 0.02)
    dummy.updateMatrix()
    pins.setMatrixAt(i, dummy.matrix)
  }
  pins.instanceMatrix.needsUpdate = true
  pins.castShadow = true
  g.add(pins)
  return g
}

function buildLcdFallback(lcdTex) {
  const g = new THREE.Group()
  const pcbMat = new THREE.MeshPhysicalMaterial({
    color: 0x14532d,
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  })
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x181c24, metalness: 0.65, roughness: 0.28 })
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 1, roughness: 0.24 })

  const pcb = new THREE.Mesh(new RoundedBoxGeometry(3.72, 1.68, 0.09, 3, 0.03), pcbMat)
  g.add(pcb)

  // Cadre métallique écran noir anodisé
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(3.26, 1.18, 0.34, 3, 0.04), frameMat)
  bezel.position.set(0, 0.04, 0.18)
  g.add(bezel)

  // Écran rétroéclairé cobalt
  const screenMat = new THREE.MeshBasicMaterial({ map: lcdTex })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.94, 0.88), screenMat)
  screen.position.set(0, 0.04, 0.354)
  g.add(screen)

  // Reflet verre saphir
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.98, 0.92),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  )
  glass.position.set(0, 0.04, 0.36)
  g.add(glass)

  // 4 pastilles de montage dorées
  for (const [x, y] of [[-1.68, 0.68], [1.68, 0.68], [-1.68, -0.68], [1.68, -0.68]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.1, 20), goldMat)
    ring.position.set(x, y, 0.048)
    g.add(ring)
  }

  // Barrette 16 broches vers le bas
  g.add(buildLcdBottomHeader(2.04, -0.82))
  setShadowFlags(g, true, true)
  return g
}

function buildSensorsSubAssembly(aniso) {
  const root = new THREE.Group()

  const pcbBlue = new THREE.MeshPhysicalMaterial({
    color: 0x164491,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  })
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 1, roughness: 0.19 })
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf1c243, metalness: 1, roughness: 0.22 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.55 })

  // --- HC-SR04 (ultrasons double transducteur) ---
  const hcsr = new THREE.Group()
  const hcsrFaceMat = new THREE.MeshPhysicalMaterial({
    map: createSensorPcbTex('HC-SR04', 'VCC  TRIG  ECHO  GND', aniso),
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.18,
  })
  const hcsrPcb = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.98, 0.09, 3, 0.03), pcbBlue)
  hcsrPcb.position.y = 0.72
  hcsr.add(hcsrPcb)
  const hcsrFace = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.92), hcsrFaceMat)
  hcsrFace.position.set(0, 0.72, 0.047)
  hcsr.add(hcsrFace)

  // Deux transducteurs usinés LatheGeometry + grille acoustique
  const meshMat = new THREE.MeshStandardMaterial({
    map: createUltrasonicMeshTex(aniso),
    roughness: 0.52,
    metalness: 0.42,
  })
  const canProfile = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.32, 0.04),
    new THREE.Vector2(0.32, 0.29),
    new THREE.Vector2(0.34, 0.31),
    new THREE.Vector2(0.34, 0.36),
    new THREE.Vector2(0.315, 0.375),
    new THREE.Vector2(0.285, 0.375),
    new THREE.Vector2(0.275, 0.34),
  ]
  const canGeo = new THREE.LatheGeometry(canProfile, 36)
  for (const x of [-0.47, 0.47]) {
    const can = new THREE.Mesh(canGeo, silverMat)
    can.rotation.x = Math.PI / 2
    can.position.set(x, 0.77, 0.01)
    hcsr.add(can)
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 36), meshMat)
    face.position.set(x, 0.77, 0.352)
    hcsr.add(face)
  }

  // Quartz central
  const xtal = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.14, 0.16, 3, 0.05), silverMat)
  xtal.position.set(0, 0.56, 0.09)
  hcsr.add(xtal)

  // 4 broches verticales vers le bas
  const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.11), darkMat)
  hdr.position.set(0, 0.22, 0)
  hcsr.add(hdr)
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.04), goldMat)
    p.position.set(-0.345 + i * 0.23, 0.1, 0)
    hcsr.add(p)
  }
  hcsr.position.set(0.84, 0, 0)
  root.add(hcsr)

  // --- DHT11 (capteur température & humidité) ---
  const dht = new THREE.Group()
  const dhtPcb = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.84, 0.08, 3, 0.025), pcbBlue)
  dhtPcb.position.y = 0.62
  dht.add(dhtPcb)

  const dhtBlue = new THREE.MeshPhysicalMaterial({
    color: 0x2b84d6,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
  })
  const dhtBody = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.8, 0.26, 3, 0.055), dhtBlue)
  dhtBody.position.set(0, 0.68, 0.12)
  dht.add(dhtBody)

  const cavity = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.6), darkMat)
  cavity.position.set(0, 0.68, 0.252)
  dht.add(cavity)

  for (let i = 0; i < 6; i++) {
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.015), dhtBlue)
    barV.position.set(-0.2 + i * 0.08, 0.68, 0.258)
    dht.add(barV)
  }
  for (let j = 0; j < 7; j++) {
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.015), dhtBlue)
    barH.position.set(0, 0.44 + j * 0.08, 0.258)
    dht.add(barH)
  }

  // 3 broches dorées DHT11
  for (const x of [-0.22, 0, 0.22]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.04), goldMat)
    pin.position.set(x, 0.11, 0.02)
    dht.add(pin)
  }
  dht.position.set(-0.92, 0.0, 0.02)
  root.add(dht)

  setShadowFlags(root, true, true)
  return { root, hcsr, dht }
}

function buildDupontHarness() {
  const root = new THREE.Group()
  const housingMat = new THREE.MeshPhysicalMaterial({ color: 0x111318, roughness: 0.62, metalness: 0.05 })
  const ferruleMat = new THREE.MeshStandardMaterial({ color: 0xe2c063, metalness: 1, roughness: 0.24 })
  const housingGeo = new THREE.BoxGeometry(0.115, 0.24, 0.115)
  const ferruleGeo = new THREE.BoxGeometry(0.036, 0.11, 0.036)

  // Courbes souples silicone reliant headers Arduino ↔ Breadboard ↔ capteurs/LCD.
  const specs = [
    // Rouge : 5V
    {
      color: 0xdc2626,
      pts: [[-2.05, 0.48, -0.36], [-2.18, 1.38, -0.02], [-2.55, 1.18, 0.65], [-3.05, 0.56, 0.54]],
    },
    // Noir : GND
    {
      color: 0x181a20,
      pts: [[-1.78, 0.48, -0.36], [-1.92, 1.54, 0.12], [-2.15, 1.32, 0.92], [-2.68, 0.56, 0.42]],
    },
    // Bleu : TRIG
    {
      color: 0x2563eb,
      pts: [[-1.42, 0.48, -2.26], [-1.2, 1.72, -1.6], [-0.45, 1.55, -0.25], [1.45, 0.98, 0.98], [2.25, 0.56, 1.18]],
    },
    // Jaune : ECHO
    {
      color: 0xeab308,
      pts: [[-1.16, 0.48, -2.26], [-0.88, 1.88, -1.48], [-0.08, 1.66, -0.14], [1.85, 1.04, 1.16], [2.52, 0.56, 1.24]],
    },
    // Vert : DHT11 DATA
    {
      color: 0x16a34a,
      pts: [[-0.92, 0.48, -2.26], [-0.72, 1.48, -1.3], [-0.15, 1.32, 0.12], [0.58, 0.56, 1.22]],
    },
    // Orange : LCD RS
    {
      color: 0xea580c,
      pts: [[-2.32, 0.48, -2.26], [-1.62, 1.82, -2.22], [-0.3, 1.65, -2.05], [0.78, 0.62, -1.56]],
    },
    // Pont bleu cobalt court sur la breadboard
    {
      color: 0x2563eb,
      pts: [[-1.65, 0.56, 1.72], [-1.42, 1.06, 1.9], [-0.88, 1.08, 1.92], [-0.62, 0.56, 1.72]],
    },
  ]

  const wireGroups = []
  specs.forEach((s, idx) => {
    const wg = new THREE.Group()
    const curve = new THREE.CatmullRomCurve3(
      s.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'centripetal',
      0.5,
    )
    const tubeGeo = new THREE.TubeGeometry(curve, 38, 0.044, 12, false)
    const wireMat = new THREE.MeshPhysicalMaterial({
      color: s.color,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
    })
    const tube = new THREE.Mesh(tubeGeo, wireMat)
    wg.add(tube)

    // Embouts Dupont 1P noirs mats aux deux extrémités + broches dorées.
    for (const endPt of [s.pts[0], s.pts[s.pts.length - 1]]) {
      const cap = new THREE.Mesh(housingGeo, housingMat)
      cap.position.set(endPt[0], endPt[1] - 0.08, endPt[2])
      wg.add(cap)
      const tip = new THREE.Mesh(ferruleGeo, ferruleMat)
      tip.position.set(endPt[0], endPt[1] - 0.22, endPt[2])
      wg.add(tip)
    }

    wg.userData.spreadY = 0.06 * (idx - 3)
    wg.userData.spreadZ = 0.08 * ((idx % 3) - 1)
    wireGroups.push(wg)
    root.add(wg)
  })

  setShadowFlags(root, true, true)
  return { root, wireGroups }
}

function buildChassisSubAssembly(aniso) {
  const root = new THREE.Group()
  const metalRough = createBrushedMetalRoughness(aniso)

  const anodMat = new THREE.MeshPhysicalMaterial({
    color: 0x171f2d,
    metalness: 0.72,
    roughness: 0.36,
    roughnessMap: metalRough,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  })
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    metalness: 0.35,
    roughness: 0.68,
  })
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    roughness: 0.88,
    metalness: 0,
  })
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b35f,
    metalness: 1,
    roughness: 0.24,
  })
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 1,
    roughness: 0.18,
  })
  const glowStripMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })

  // Socle principal usiné anodisé anthracite avec chanfreins
  const base = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.28, 6.4, 4, 0.14), anodMat)
  base.position.y = -0.18
  root.add(base)

  // Fond usiné intérieur mat
  const bed = new THREE.Mesh(new RoundedBoxGeometry(8.92, 0.08, 5.72, 2, 0.04), bedMat)
  bed.position.y = -0.02
  root.add(bed)

  // Rails périphériques surélevés chanfreinés
  const rimLongGeo = new RoundedBoxGeometry(9.4, 0.14, 0.24, 3, 0.05)
  const rimShortGeo = new RoundedBoxGeometry(0.24, 0.14, 6.2, 3, 0.05)
  for (const z of [-3.04, 3.04]) {
    const r = new THREE.Mesh(rimLongGeo, anodMat)
    r.position.set(0, 0.0, z)
    root.add(r)
  }
  for (const x of [-4.64, 4.64]) {
    const r = new THREE.Mesh(rimShortGeo, anodMat)
    r.position.set(x, 0.0, 0)
    root.add(r)
  }

  // Bande lumineuse cobalt discrète en façade
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.032, 0.03), glowStripMat)
  ledStrip.position.set(0, -0.16, 3.205)
  root.add(ledStrip)

  // Plaque signalétique aluminium gravée laser
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.22),
    new THREE.MeshPhysicalMaterial({
      map: createChassisNameplateTex(aniso),
      roughness: 0.32,
      metalness: 0.5,
    }),
  )
  plate.position.set(-2.4, -0.16, 3.206)
  root.add(plate)

  // 4 pieds élastomère antidérapants
  const footGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.14, 24)
  const corners = [
    [-4.18, -2.58],
    [4.18, -2.58],
    [-4.18, 2.58],
    [4.18, 2.58],
  ]
  for (const [x, z] of corners) {
    const foot = new THREE.Mesh(footGeo, rubberMat)
    foot.position.set(x, -0.39, z)
    root.add(foot)
  }

  // 4 entretoises laiton hexagonales + 4 vis M3 acier inoxydable (animées au scroll !)
  const standoffGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 6)
  const screwHeadGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.095, 24)
  const screwSocketGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.05, 6)
  const screwShaftGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.24, 16)
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x0f141e, roughness: 0.6, metalness: 0.4 })

  const standoffs = []
  const screws = []
  for (const [x, z] of corners) {
    const st = new THREE.Mesh(standoffGeo, brassMat)
    st.position.set(x, 0.04, z)
    root.add(st)
    standoffs.push(st)

    const screw = new THREE.Group()
    const head = new THREE.Mesh(screwHeadGeo, steelMat)
    head.position.y = 0.047
    screw.add(head)
    const sock = new THREE.Mesh(screwSocketGeo, socketMat)
    sock.position.y = 0.075
    screw.add(sock)
    const shaft = new THREE.Mesh(screwShaftGeo, steelMat)
    shaft.position.y = -0.11
    screw.add(shaft)
    screw.position.set(x, 0.16, z)
    root.add(screw)
    screws.push(screw)
  }

  setShadowFlags(root, true, true)
  return { root, standoffs, screws }
}

// =========================================================================
// Création de la scène complète Scrollytelling
// =========================================================================

export function createHeroExplodedScene({ canvas, container, onLoadError } = {}) {
  if (!canvas || !container) return null

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true })
    } catch (err) {
      if (onLoadError) onLoadError(err)
      return null
    }
  }

  let disposed = false
  let reducedMotion = false
  let width = container.clientWidth || window.innerWidth || 1280
  let height = container.clientHeight || window.innerHeight || 720
  let maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4)

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  // Three.js r187 : PCFShadowMap évite l'avertissement de dépréciation de PCFSoftShadowMap.
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100)
  camera.position.set(0.3, 4.8, 12.2)

  // Environnement studio PMREM
  const pmrem = new THREE.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  const envTarget = pmrem.fromScene(roomEnv, 0.04)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 1.0
  roomEnv.dispose()

  // Éclairage studio 3 points (Key chaude + Rim bleu saphir + Fill douce + Hemi)
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b1224, 0.62)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.7)
  keyLight.position.set(6.8, 11.2, 8.4)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.radius = 5
  keyLight.shadow.camera.near = 2
  keyLight.shadow.camera.far = 32
  keyLight.shadow.camera.left = -8.5
  keyLight.shadow.camera.right = 8.5
  keyLight.shadow.camera.top = 7.5
  keyLight.shadow.camera.bottom = -7.5
  keyLight.shadow.bias = -0.0004
  keyLight.shadow.normalBias = 0.025
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0x3b82f6, 3.2)
  rimLight.position.set(-8.5, 6.2, -9.2)
  scene.add(rimLight)

  const rimRight = new THREE.DirectionalLight(0x60a5fa, 1.35)
  rimRight.position.set(8.2, 4.4, -7.8)
  scene.add(rimRight)

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.05)
  fillLight.position.set(-5.8, 2.8, 8.8)
  scene.add(fillLight)

  // Plan d'ombre portée sous le boîtier
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.35 })
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), shadowMat)
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.position.y = -0.47
  shadowPlane.receiveShadow = true
  scene.add(shadowPlane)

  // Groupe maître du kit
  const kitRoot = new THREE.Group()
  scene.add(kitRoot)

  // Textures partagées créées une fois
  const bbTex = createBreadboardTextures(maxAniso)
  const lcdTex = createLcdBacklightTexture(maxAniso)

  // Construction immédiate des 6 sous-ensembles (affichage instantané au frame 0)
  const subGroups = {}
  const baseStates = {
    arduino: {
      pos: new THREE.Vector3(-2.22, 0.0, -1.35),
      rot: new THREE.Euler(0, 0, 0),
      expPos: new THREE.Vector3(-1.35, 1.95, -0.35),
      expRot: new THREE.Euler(0.24, 0.28, -0.05),
      crownPos: new THREE.Vector3(-3.35, 2.65, -2.05),
      crownRot: new THREE.Euler(0.32, 0.42, -0.08),
    },
    breadboard: {
      pos: new THREE.Vector3(0.0, 0.0, 1.48),
      rot: new THREE.Euler(0, 0, 0),
      expPos: new THREE.Vector3(0.95, -0.68, 0.52),
      expRot: new THREE.Euler(0.08, -0.14, 0.02),
      crownPos: new THREE.Vector3(3.15, -2.85, -2.45),
      crownRot: new THREE.Euler(0.18, -0.32, 0.05),
    },
    lcd: {
      pos: new THREE.Vector3(1.68, 1.12, -1.55),
      rot: new THREE.Euler(-0.14, 0, 0),
      expPos: new THREE.Vector3(1.55, 1.65, -0.22),
      expRot: new THREE.Euler(0.06, -0.22, 0.03),
      crownPos: new THREE.Vector3(3.75, 2.48, -2.35),
      crownRot: new THREE.Euler(0.08, -0.36, 0.05),
    },
    sensors: {
      pos: new THREE.Vector3(1.65, 0.3, 0.72),
      rot: new THREE.Euler(0, 0, 0),
      expPos: new THREE.Vector3(2.25, 0.65, 0.38),
      expRot: new THREE.Euler(0.04, -0.24, 0.04),
      crownPos: new THREE.Vector3(4.15, -0.35, -1.2),
      crownRot: new THREE.Euler(0.06, -0.32, 0.06),
    },
    wires: {
      pos: new THREE.Vector3(0.0, 0.0, 0.0),
      rot: new THREE.Euler(0, 0, 0),
      expPos: new THREE.Vector3(-2.35, 0.88, 0.55),
      expRot: new THREE.Euler(0.08, 0.16, 0.04),
      crownPos: new THREE.Vector3(-5.15, -0.35, -1.05),
      crownRot: new THREE.Euler(0.14, 0.32, 0.06),
    },
    chassis: {
      pos: new THREE.Vector3(0.0, 0.0, 0.0),
      rot: new THREE.Euler(0, 0, 0),
      expPos: new THREE.Vector3(-0.35, -1.85, -0.25),
      expRot: new THREE.Euler(0.06, 0.08, 0),
      crownPos: new THREE.Vector3(-3.35, -3.15, -2.95),
      crownRot: new THREE.Euler(0.16, 0.24, -0.04),
    },
  }

  for (const part of HERO_PARTS) {
    const grp = new THREE.Group()
    grp.name = `hero-part-${part.id}`
    const st = baseStates[part.id]
    grp.position.copy(st.pos)
    grp.rotation.copy(st.rot)
    kitRoot.add(grp)
    subGroups[part.id] = grp
  }

  // Remplissage initial procédural PBR
  let arduinoHolder = buildArduinoFallback(maxAniso)
  subGroups.arduino.add(arduinoHolder)

  let breadboardHolder = buildBreadboardFallback(bbTex)
  subGroups.breadboard.add(breadboardHolder)

  let lcdHolder = buildLcdFallback(lcdTex)
  subGroups.lcd.add(lcdHolder)

  const sensorsRef = buildSensorsSubAssembly(maxAniso)
  subGroups.sensors.add(sensorsRef.root)

  const wiresRef = buildDupontHarness()
  subGroups.wires.add(wiresRef.root)

  const chassisRef = buildChassisSubAssembly(maxAniso)
  subGroups.chassis.add(chassisRef.root)

  // Chargement asynchrone des vrais GLB (Arduino, Breadboard nue, LCD 1602)
  const gltfLoader = new GLTFLoader()

  const loadGlb = (filename) =>
    new Promise((resolve, reject) => {
      gltfLoader.load(`${MODEL_BASE}${filename}`, (gltf) => resolve(gltf.scene), undefined, reject)
    })

  // 1) Arduino Uno R3 GLB
  loadGlb('microcontroller-dev-board.glb')
    .then((model) => {
      if (disposed) return
      const fitted = normalizeToGroup(model, { target: 3.32, mode: 'width', center: true, sitOnGround: true })
      applyMaxAniso(fitted, maxAniso)
      upgradeMaterials(fitted, {
        PCB_Blue: { physical: true, roughness: 0.36, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.16 },
        Pin_Gold: { metalness: 1, roughness: 0.2, envMapIntensity: 1.3 },
        Pin_Tin: { metalness: 1, roughness: 0.22, envMapIntensity: 1.25 },
        Metal_Shell: { metalness: 1, roughness: 0.2, envMapIntensity: 1.3 },
        Cap_Top: { metalness: 1, roughness: 0.2, envMapIntensity: 1.25 },
        Chip_Black: { physical: true, roughness: 0.5, clearcoat: 0.28, clearcoatRoughness: 0.42 },
        Plastic_Black: { physical: true, roughness: 0.52, clearcoat: 0.26, clearcoatRoughness: 0.42 },
        Cap_Black: { physical: true, roughness: 0.44, clearcoat: 0.45, clearcoatRoughness: 0.32 },
        LED_Green: { emissive: new THREE.Color(0x22c55e), emissiveIntensity: 1.45 },
        LED_Amber: { emissive: new THREE.Color(0x60a5fa), emissiveIntensity: 1.3 },
      })
      setShadowFlags(fitted, true, true)
      subGroups.arduino.remove(arduinoHolder)
      disposeObjectTree(arduinoHolder)
      arduinoHolder = fitted
      subGroups.arduino.add(fitted)
    })
    .catch(() => {
      // Garde le modèle procédural PBR haute précision si GLB inaccessible.
    })

  // 2) Breadboard 830 nue (extrait uniquement la plaque ABS, retire fils/LED/puce d'origine)
  loadGlb('breadboard-with-jumper-wires.glb')
    .then((model) => {
      if (disposed) return
      const bareMeshes = []
      model.traverse((o) => {
        if (o.isMesh && o.material && o.material.name === 'Breadboard') bareMeshes.push(o)
      })
      if (!bareMeshes.length) return
      const shell = new THREE.Group()
      const absMat = new THREE.MeshPhysicalMaterial({
        name: 'BreadboardShell',
        color: 0xeef2f6,
        roughness: 0.62,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.4,
      })
      for (const m of bareMeshes) {
        if (m.material && m.material.dispose) m.material.dispose()
        m.material = absMat
        shell.add(m)
      }
      const fitted = normalizeToGroup(shell, { target: { width: 7.9, height: 0.34, depth: 2.62 }, sitOnGround: true })
      fitted.add(buildBreadboardTopDecal(7.72, 2.46, 0.343, bbTex))
      setShadowFlags(fitted, true, true)
      // Le décal supérieur ne projette pas d'ombre parasite.
      fitted.children[fitted.children.length - 1].castShadow = false
      subGroups.breadboard.remove(breadboardHolder)
      disposeObjectTree(breadboardHolder)
      breadboardHolder = fitted
      subGroups.breadboard.add(fitted)
    })
    .catch(() => {
      // Garde la plaque procédurale PBR.
    })

  // 3) Écran LCD 1602 GLB redressé + écran rétroéclairé cobalt `PINPILOT v2.0` / `Build it.`
  loadGlb('lcd-display-module.glb')
    .then((model) => {
      if (disposed) return
      const inner = new THREE.Group()
      inner.add(model)
      inner.rotation.x = Math.PI / 2
      const pivot = new THREE.Group()
      pivot.add(inner)
      pivot.rotation.z = Math.PI

      const fitted = normalizeToGroup(pivot, { target: 3.72, mode: 'width', center: true })
      // Masque l'ancien header avant pour le remplacer par un header vertical propre sous la carte.
      let glassMesh = null
      fitted.traverse((o) => {
        if (!o.isMesh) return
        if (o.material?.name === 'Pin_Gold' || o.material?.name === 'Plastic_Black') o.visible = false
        if (o.material?.name === 'LCD_Glass') glassMesh = o
      })

      applyMaxAniso(fitted, maxAniso)
      upgradeMaterials(fitted, {
        PCB_Green: { physical: true, roughness: 0.38, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.16 },
        Pin_Tin: { metalness: 1, roughness: 0.22, envMapIntensity: 1.25 },
        Metal_Shell: { metalness: 0.9, roughness: 0.22, envMapIntensity: 1.3 },
        LCD_Frame: { metalness: 0.45, roughness: 0.3, envMapIntensity: 1.2 },
      })

      fitted.updateMatrixWorld(true)
      const fullBox = new THREE.Box3().setFromObject(fitted)
      if (glassMesh) {
        const gBox = new THREE.Box3().setFromObject(glassMesh)
        const gSize = gBox.getSize(new THREE.Vector3())
        const gCenter = gBox.getCenter(new THREE.Vector3())
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(2.6, gSize.x * 0.96), Math.max(0.76, gSize.y * 0.96)),
          new THREE.MeshBasicMaterial({ map: lcdTex }),
        )
        screen.position.set(gCenter.x, gCenter.y, gBox.max.z + 0.008)
        screen.castShadow = false
        fitted.add(screen)

        const coat = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(2.65, gSize.x * 0.98), Math.max(0.8, gSize.y * 0.98)),
          new THREE.MeshPhysicalMaterial({
            color: 0xdbeafe,
            roughness: 0.06,
            metalness: 0,
            clearcoat: 1,
            transparent: true,
            opacity: 0.14,
            depthWrite: false,
          }),
        )
        coat.position.set(gCenter.x, gCenter.y, gBox.max.z + 0.015)
        coat.castShadow = false
        fitted.add(coat)
      }

      fitted.add(buildLcdBottomHeader(2.04, fullBox.min.y + 0.04))
      setShadowFlags(fitted, true, true)
      // Désactive l'ombre portée sur les plans d'écran superposés
      fitted.traverse((o) => {
        if (o.isMesh && o.geometry?.type === 'PlaneGeometry') o.castShadow = false
      })
      subGroups.lcd.remove(lcdHolder)
      disposeObjectTree(lcdHolder)
      lcdHolder = fitted
      subGroups.lcd.add(fitted)
    })
    .catch(() => {
      // Garde le module LCD procédural PBR.
    })

  // 4) Capteurs étanches sculta (HC-SR04 & DHT11)
  const scultaSensorTable = {
    M_PcbBlue: { physical: true, roughness: 0.34, metalness: 0.04, clearcoat: 0.88, clearcoatRoughness: 0.14 },
    M_PinGold: { metalness: 1, roughness: 0.2, envMapIntensity: 1.35 },
    M_PinTin: { metalness: 1, roughness: 0.22, envMapIntensity: 1.3 },
    M_MetalSilver: { metalness: 1, roughness: 0.18, envMapIntensity: 1.35 },
    M_MetalSteel: { metalness: 1, roughness: 0.22, envMapIntensity: 1.3 },
    M_HousingBlack: { physical: true, roughness: 0.68, metalness: 0.05, clearcoat: 0.06 },
    M_DupontBlack: { physical: true, roughness: 0.68, metalness: 0.05, clearcoat: 0.06 },
    M_DhtBlue: { physical: true, roughness: 0.56, metalness: 0.02, clearcoat: 0.14 },
  }
  loadGlb('sculta/hc-sr04.glb')
    .then((model) => {
      if (disposed) return
      const fitted = normalizeToGroup(model, { target: 1.94, mode: 'width', center: true, sitOnGround: true })
      upgradeMaterials(fitted, scultaSensorTable)
      setShadowFlags(fitted, true, true)
      while (sensorsRef.hcsr.children.length) {
        const old = sensorsRef.hcsr.children[0]
        sensorsRef.hcsr.remove(old)
        disposeObjectTree(old)
      }
      sensorsRef.hcsr.add(fitted)
    })
    .catch(() => {})

  loadGlb('sculta/dht11.glb')
    .then((model) => {
      if (disposed) return
      const fitted = normalizeToGroup(model, { target: 1.02, mode: 'width', center: true, sitOnGround: true })
      upgradeMaterials(fitted, scultaSensorTable)
      setShadowFlags(fitted, true, true)
      while (sensorsRef.dht.children.length) {
        const old = sensorsRef.dht.children[0]
        sensorsRef.dht.remove(old)
        disposeObjectTree(old)
      }
      sensorsRef.dht.add(fitted)
    })
    .catch(() => {})

  // État dynamique amorti
  let targetProgress = 0
  let currentProgress = 0
  let targetPx = 0
  let targetPy = 0
  let currentPx = 0
  let currentPy = 0
  let elapsed = 0
  let pulseLedMesh = arduinoHolder.getObjectByName('HeroPulseLed')

  const tempVec = new THREE.Vector3()

  // Cadrage adaptatif desktop / tablette / mobile portrait
  function computeCameraDistance(aspect, explodeT) {
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))
    const isMobile = width < 768
    const halfW = isMobile ? lerp(5.4, 6.2, explodeT) : lerp(5.6, 8.2, explodeT)
    const halfH = isMobile ? lerp(3.8, 5.2, explodeT) : lerp(3.15, 4.15, explodeT)
    const dY = halfH / tanHalfV
    const dX = halfW / (tanHalfV * Math.max(aspect, 0.45))
    return Math.max(dY, dX) * (isMobile ? 1.18 : 1.04)
  }

  function resize() {
    if (disposed) return
    const nextW = Math.max(container.clientWidth || window.innerWidth || 1, 1)
    const nextH = Math.max(container.clientHeight || window.innerHeight || 1, 1)
    width = nextW
    height = nextH
    maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const ro = new ResizeObserver(resize)
  ro.observe(container)

  // Mise à jour frame par frame
  function updateAndRender(dt = 0.016) {
    if (disposed) return
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.08)
    elapsed += clampedDt

    if (reducedMotion) {
      currentProgress = targetProgress
      currentPx = 0
      currentPy = 0
    } else {
      currentProgress = damp(currentProgress, targetProgress, 7.5, clampedDt)
      currentPx = damp(currentPx, targetPx, 4.5, clampedDt)
      currentPy = damp(currentPy, targetPy, 4.5, clampedDt)
    }

    const p = clamp01(currentProgress)
    const explodeGlobal = smoothstep(0.08, 0.72, p)
    const finaleBlend = smoothstep(0.75, 0.96, p)
    const idleAmp = reducedMotion ? 0 : 1 - finaleBlend * 0.4

    // Rotation studio globale + léger parallaxe souris
    const sweepRotY = lerp(-0.18, 0.24, explodeGlobal) * (1 - finaleBlend) + 0.0 * finaleBlend
    const idleYaw = Math.sin(elapsed * 0.45) * 0.045 * idleAmp * (1 - explodeGlobal * 0.5)
    const idleBob = Math.sin(elapsed * 0.8) * 0.055 * idleAmp

    kitRoot.rotation.y = sweepRotY + idleYaw + currentPx * 0.085
    kitRoot.rotation.x = lerp(0.06, -0.02, explodeGlobal) + currentPy * 0.055
    kitRoot.position.y = idleBob + lerp(0.1, 0.05, explodeGlobal)

    // Mise à jour de la caméra adaptative
    const dist = computeCameraDistance(camera.aspect, explodeGlobal) - finaleBlend * (width < 768 ? 0.5 : 0.85)
    const camY = lerp(5.1, 3.0, explodeGlobal) * (1 - finaleBlend) + 1.35 * finaleBlend + currentPy * -0.45
    const camX = lerp(0.35, 0.0, explodeGlobal) + currentPx * 0.65
    camera.position.set(camX, camY, dist)
    camera.lookAt(0, lerp(0.05, 0.1, explodeGlobal) * (1 - finaleBlend), 0)

    // Ombre portée douce sous le kit assemblé, s'estompe à l'éclatement
    shadowMat.opacity = 0.35 * (1 - smoothstep(0.08, 0.42, p))

    // Animation des 6 sous-ensembles (assemblé → éclaté séquentiel → couronne finale)
    for (const part of HERO_PARTS) {
      const grp = subGroups[part.id]
      const st = baseStates[part.id]
      const e = rangeWeight(p, part.winStart, part.winEnd)

      const pxMid = lerp(st.pos.x, st.pos.x + st.expPos.x, e)
      const pyMid = lerp(st.pos.y, st.pos.y + st.expPos.y, e)
      const pzMid = lerp(st.pos.z, st.pos.z + st.expPos.z, e)

      const rxMid = lerp(st.rot.x, st.expRot.x, e)
      const ryMid = lerp(st.rot.y, st.expRot.y, e)
      const rzMid = lerp(st.rot.z, st.expRot.z, e)

      grp.position.set(
        lerp(pxMid, st.crownPos.x, finaleBlend),
        lerp(pyMid, st.crownPos.y, finaleBlend),
        lerp(pzMid, st.crownPos.z, finaleBlend),
      )
      grp.rotation.set(
        lerp(rxMid, st.crownRot.x, finaleBlend),
        lerp(ryMid, st.crownRot.y, finaleBlend),
        lerp(rzMid, st.crownRot.z, finaleBlend),
      )
    }

    // Détails micro-mécaniques lors de l'éclatement :
    // • Vis M3 et entretoises laiton qui se soulèvent au-dessus du châssis
    const eChassis = rangeWeight(p, 0.1, 0.42)
    chassisRef.standoffs.forEach((st) => {
      st.position.y = 0.04 + eChassis * 0.48 * (1 - finaleBlend * 0.5)
    })
    chassisRef.screws.forEach((sc, i) => {
      sc.position.y = 0.16 + eChassis * 1.18 * (1 - finaleBlend * 0.45)
      sc.rotation.y = eChassis * Math.PI * (i % 2 === 0 ? 1.5 : -1.5)
    })

    // • Capteurs HC-SR04 & DHT11 qui se séparent délicatement en vol
    const eSens = rangeWeight(p, 0.34, 0.64)
    sensorsRef.hcsr.position.set(0.84 + eSens * 0.28, eSens * 0.22, eSens * 0.12)
    sensorsRef.dht.position.set(-0.92 - eSens * 0.22, -eSens * 0.12, 0.02 - eSens * 0.1)

    // • Faisceau Dupont légèrement éventail pendant l'éclatement
    const eWires = rangeWeight(p, 0.4, 0.7)
    wiresRef.wireGroups.forEach((wg) => {
      wg.position.y = wg.userData.spreadY * eWires
      wg.position.z = wg.userData.spreadZ * eWires
    })

    // • Micro LED bleu saphir qui respire sur la carte fallback
    if (!reducedMotion && pulseLedMesh && pulseLedMesh.material) {
      pulseLedMesh.material.emissiveIntensity = 1.1 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 3.1))
    }

    renderer.render(scene, camera)
    return p
  }

  function getAnchorProjections() {
    kitRoot.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    const out = []
    for (const part of HERO_PARTS) {
      const grp = subGroups[part.id]
      tempVec.set(part.anchor[0], part.anchor[1], part.anchor[2])
      grp.localToWorld(tempVec)
      tempVec.project(camera)

      const x = (tempVec.x * 0.5 + 0.5) * width
      const y = (-tempVec.y * 0.5 + 0.5) * height
      const inView = tempVec.z >= -1 && tempVec.z <= 1
      const appear = smoothstep(part.winStart + 0.06, part.winEnd - 0.04, currentProgress)
      const fadeOut = 1 - smoothstep(0.71, 0.79, currentProgress)
      out.push({
        id: part.id,
        x,
        y,
        visible: inView,
        opacity: appear * fadeOut,
      })
    }
    return out
  }

  function destroy() {
    if (disposed) return
    disposed = true
    ro.disconnect()
    disposeObjectTree(kitRoot)
    bbTex.colorTex.dispose()
    bbTex.bumpTex.dispose()
    lcdTex.dispose()
    shadowMat.dispose()
    shadowPlane.geometry.dispose()
    envTarget.dispose()
    pmrem.dispose()
    renderer.dispose()
  }

  return {
    setTargetProgress(p) {
      targetProgress = clamp01(Number(p) || 0)
    },
    getProgress() {
      return currentProgress
    },
    setPointer(nx, ny) {
      targetPx = Math.max(-1, Math.min(1, Number(nx) || 0))
      targetPy = Math.max(-1, Math.min(1, Number(ny) || 0))
    },
    setReducedMotion(flag) {
      reducedMotion = Boolean(flag)
    },
    render(dt) {
      return updateAndRender(dt)
    },
    getAnchorProjections,
    getViewport() {
      return { width, height }
    },
    resize,
    destroy,
  }
}
