// Scène 3D du guide : Arduino Uno, breadboard 830, LCD 1602, DHT11, HC-SR04, LED et fils.
// Modèles réels (CC BY 4.0, vinish.dev) pour l'Arduino, la breadboard et le LCD ; le reste est procédural.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const BB = { x: 1.4, z: 0.2 }
const ARDUINO = { x: -4.55, z: 0.2 }
const LCD_CENTER = { x: -0.1, y: 1.35, z: -0.5 }
const LCD_SCREEN_Z = -0.15
const RAIL = { topPlus: -1.04, topMinus: -0.88, botPlus: 1.28, botMinus: 1.44 }
const ROWS = [-0.7, -0.54, -0.38, -0.22, -0.06, 0.42, 0.58, 0.74, 0.9, 1.06]
const WIRE = { red: 0xd94f3d, black: 0x2c2c30, yellow: 0xe8c23a, orange: 0xe58a3a, blue: 0x3f7fd0, green: 0x4f9a5a, white: 0xf2efe8 }

// Modèles 3D réels : fichiers GLB servis avec le site, chargés à l'ouverture du guide et mis en cache.
const MODEL_BASE = `${import.meta.env.BASE_URL}models/`
const MODELS = {
  arduino: 'microcontroller-dev-board.glb',
  lcd: 'lcd-display-module.glb',
  breadboard: 'breadboard-with-jumper-wires.glb',
}
const MODEL_CACHE = 'pinpilot-models-v1'
const modelBuffers = new Map()

// Matériaux partagés : moins de mémoire et de changements d'état au rendu.
const MAT = {
  gold: new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.3 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.85, roughness: 0.3 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.78, roughness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.55 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.5 }),
  lcdBlue: new THREE.MeshStandardMaterial({ color: 0x1f5fa8, roughness: 0.5 }),
  pcbTeal: new THREE.MeshStandardMaterial({ color: 0x1b7889, roughness: 0.55 }),
  black: new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.5 }),
  resistorBody: new THREE.MeshStandardMaterial({ color: 0xd9c39a, roughness: 0.6 }),
  bandRed: new THREE.MeshStandardMaterial({ color: 0xd94f3d, roughness: 0.5 }),
  bandBrown: new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.5 }),
  bandGold: new THREE.MeshStandardMaterial({ color: 0xc9a25a, roughness: 0.5 }),
  ledRim: new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.4 }),
  capDark: new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5 }),
  reset: new THREE.MeshStandardMaterial({ color: 0xdcd8d0, roughness: 0.5 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x0f3a66, roughness: 0.6 }),
  potScrew: new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 0.8, roughness: 0.35 }),
  potSlot: new THREE.MeshStandardMaterial({ color: 0x3a2c18, roughness: 0.6 }),
  dhtBody: new THREE.MeshStandardMaterial({ color: 0x5aa7d6, roughness: 0.5 }),
  hcsrFace: new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.5 }),
  lcdBezel: new THREE.MeshStandardMaterial({ color: 0x141d28, roughness: 0.42 }),
  breadboardBase: new THREE.MeshStandardMaterial({ color: 0xefe9dd, roughness: 0.72 }),
  table: new THREE.MeshStandardMaterial({ color: 0xe8dccb, roughness: 0.95 }),
  ledOn: new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff9a1f, emissiveIntensity: 1.2 }),
  ledL: new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xffc233, emissiveIntensity: 0.9 }),
}

// Détecte un WebGL logiciel (SwiftShader, llvmpipe…) pour alléger la scène.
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

function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    return
  }
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const colX = (c) => -2.2 + c * 0.25
// Broches alignées sur les modèles réels (1 unité = 2 cm).
const dPin = (n) => [-4.78 + n * 0.125, 0.68, -1.0]
const P5V = [-4.48, 0.73, 1.15]
const PGND = [-4.355, 0.73, 1.15]
const lcdPin = (n) => [1.4375 - (n - 1) * 0.1275, 0.575, -0.17]

function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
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

/* ---------- Textures dessinées ---------- */

function breadboardTexture() {
  return canvasTexture(1024, 332, (ctx, W, H) => {
    const X = (wx) => ((wx - 1.4 + 4.07) / 8.14) * W
    const Y = (wz) => ((wz + 1.12) / 2.64) * H
    ctx.fillStyle = '#f7f3eb'
    ctx.fillRect(0, 0, W, H)

    // Gorge centrale
    const gy0 = Y(0.06)
    const gy1 = Y(0.34)
    ctx.fillStyle = '#e7e1d4'
    ctx.fillRect(0, gy0, W, gy1 - gy0)
    ctx.strokeStyle = '#cbc3b2'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, gy0)
    ctx.lineTo(W, gy0)
    ctx.moveTo(0, gy1)
    ctx.lineTo(W, gy1)
    ctx.stroke()
    ctx.strokeStyle = '#d8d1c2'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, (gy0 + gy1) / 2)
    ctx.lineTo(W, (gy0 + gy1) / 2)
    ctx.stroke()

    // Rails d'alimentation
    const rails = [
      [RAIL.topPlus, '#d9534a', '+'],
      [RAIL.topMinus, '#3f7fd0', '−'],
      [RAIL.botPlus, '#d9534a', '+'],
      [RAIL.botMinus, '#3f7fd0', '−'],
    ]
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const [z, color, sign] of rails) {
      const y = Y(z)
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.8
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(X(-2.42), y)
      ctx.lineTo(X(5.28), y)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillStyle = color
      ctx.font = 'bold 14px monospace'
      ctx.fillText(sign, 18, y + 0.5)
    }

    // Trous
    const hole = (x, y, r) => {
      ctx.fillStyle = '#b9b09d'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#8b8271'
      ctx.beginPath()
      ctx.arc(x, y, r * 0.52, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let c = 0; c < 30; c++) {
      const x = X(colX(c))
      for (const z of [RAIL.topPlus, RAIL.topMinus, RAIL.botPlus, RAIL.botMinus]) hole(x, Y(z), 3)
      for (const z of ROWS) hole(x, Y(z), 3.4)
    }

    // Repères
    ctx.fillStyle = '#9a8f7c'
    ctx.font = 'bold 9px monospace'
    for (const c of [0, 4, 9, 14, 19, 24, 29]) {
      ctx.fillText(String(c + 1), X(colX(c)), Y(-0.82))
      ctx.fillText(String(c + 1), X(colX(c)), Y(1.2))
    }
    const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
    ROWS.forEach((z, i) => {
      ctx.fillText(letters[i], 38, Y(z) + 0.5)
      ctx.fillText(letters[i], W - 38, Y(z) + 0.5)
    })
  })
}

function arduinoTexture() {
  return canvasTexture(512, 380, (ctx, W, H) => {
    const X = (lx) => ((lx + 1.58) / 3.16) * W
    const Y = (lz) => ((lz + 1.18) / 2.36) * H
    ctx.fillStyle = '#1b7889'
    ctx.fillRect(0, 0, W, H)

    // Pistes
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 2
    const traces = [
      [[-1.3, -0.6], [-0.9, -0.6], [-0.6, -0.3], [-0.6, 0.1]],
      [[-1.3, 0.2], [-1.0, 0.2], [-0.7, 0.5], [0.1, 0.5]],
      [[0.9, 0.5], [1.2, 0.5], [1.4, 0.3], [1.4, -0.4]],
      [[0.2, -0.3], [0.2, -0.7], [0.6, -0.9]],
      [[-0.2, 0.9], [0.4, 0.9], [0.7, 0.7]],
      [[1.0, -0.2], [1.0, -0.6], [1.3, -0.8]],
    ]
    for (const t of traces) {
      ctx.beginPath()
      t.forEach(([lx, lz], i) => (i ? ctx.lineTo(X(lx), Y(lz)) : ctx.moveTo(X(lx), Y(lz))))
      ctx.stroke()
    }

    // Trous de fixation
    for (const [lx, lz] of [[-1.42, -1.02], [1.42, -1.02], [-1.42, 1.02], [1.42, 1.02]]) {
      ctx.fillStyle = '#0e4a56'
      ctx.beginPath()
      ctx.arc(X(lx), Y(lz), 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#c9a25a'
      ctx.lineWidth = 3
      ctx.stroke()
    }

    // Sérigraphie
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('ARDUINO', X(0.42), Y(0.02))
    ctx.font = 'bold 46px sans-serif'
    ctx.fillText('UNO', X(0.42), Y(0.3))
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.font = 'bold 10px monospace'
    ctx.fillText('DIGITAL (PWM~)', X(-0.86), Y(-0.86))
    ctx.fillText('POWER', X(-1.2), Y(0.84))
    ctx.fillText('ANALOG IN', X(0.35), Y(0.84))
    ctx.font = 'bold 9px monospace'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (let n = 0; n <= 13; n++) ctx.fillText(String(n), X(-0.8 + n * 0.16), Y(-0.78))
    ctx.font = 'bold 8px monospace'
    for (const [label, lx] of [['RESET', -0.88], ['3V3', -0.72], ['5V', -0.56], ['GND', -0.4], ['GND', -0.24], ['VIN', -0.08]]) {
      ctx.fillText(label, X(lx), Y(0.86))
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 2
    ctx.strokeRect(X(-0.5), Y(0.12), X(0.8) - X(-0.5), Y(0.62) - Y(0.12))
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = 'bold 9px monospace'
    ctx.textAlign = 'left'
    ctx.fillText('PinPilot · UNO R3', X(-1.35), Y(0.62))
  })
}

function lcdTexture() {
  return canvasTexture(640, 180, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#2f6cb0')
    g.addColorStop(1, '#2a62a3')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1)
    ctx.fillStyle = '#f4faff'
    ctx.shadowColor = 'rgba(190,225,255,0.6)'
    ctx.shadowBlur = 5
    ctx.font = 'bold 40px monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText('T:22.5C H:48%', 26, 56)
    ctx.fillText('Presence detectee', 26, 124)
  })
}

function dhtTexture() {
  return canvasTexture(128, 192, (ctx, W, H) => {
    ctx.fillStyle = '#7cc0e8'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#1d3f5e'
    const cols = 6
    const rows = 8
    const cw = 13
    const ch = 15
    const gap = 6
    const ox = (W - (cols * cw + (cols - 1) * gap)) / 2
    const oy = (H - (rows * ch + (rows - 1) * gap)) / 2
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        roundRectPath(ctx, ox + c * (cw + gap), oy + r * (ch + gap), cw, ch, 3)
        ctx.fill()
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 3
    ctx.strokeRect(2, 2, W - 4, H - 4)
  })
}

/* ---------- Pièces ---------- */

function buildBreadboard(tex) {
  const g = new THREE.Group()
  g.position.set(BB.x, 0, BB.z)
  g.add(mesh(new RoundedBoxGeometry(8.3, 0.22, 2.8, 3, 0.07), MAT.breadboardBase, 0, 0.11, 0))
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8.14, 2.64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 }))
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.222
  top.receiveShadow = true
  top.userData.noWireframe = true
  g.add(top)
  return g
}

function buildArduino(tex) {
  const g = new THREE.Group()
  g.position.set(ARDUINO.x, 0, ARDUINO.z)
  g.add(mesh(new RoundedBoxGeometry(3.2, 0.12, 2.4, 3, 0.05), MAT.pcbTeal, 0, 0.06, 0))
  const top = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 2.36), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }))
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.122
  top.receiveShadow = true
  top.userData.noWireframe = true
  g.add(top)

  const { metal, dark, gold } = MAT

  // Connecteur USB-B et jack d'alimentation
  g.add(mesh(new RoundedBoxGeometry(0.62, 0.42, 0.56, 2, 0.04), metal, -1.42, 0.27, -0.55))
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.2, 0.34), dark, -1.735, 0.27, -0.55))
  const jack = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 20), dark, -1.5, 0.24, 0.72)
  jack.rotation.z = Math.PI / 2
  g.add(jack)

  // Microcontrôleur, bouton reset, condensateurs
  g.add(mesh(new RoundedBoxGeometry(1.25, 0.1, 0.36, 2, 0.02), dark, 0.15, 0.17, 0.35))
  g.add(mesh(new RoundedBoxGeometry(0.22, 0.12, 0.22, 2, 0.03), MAT.reset, -0.95, 0.18, -0.72))
  for (const x of [-0.55, -0.28]) {
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16), MAT.capDark, x, 0.23, 0.78))
  }

  // Barrettes de broches, aux mêmes emplacements et hauteurs que le modèle réel
  const header = (x0, z, count, top) => {
    const w = count * 0.125 + 0.1
    const cx = x0 + ((count - 1) * 0.125) / 2
    const h = top - 0.12
    g.add(mesh(new RoundedBoxGeometry(w, h, 0.16, 2, 0.02), dark, cx, 0.12 + h / 2, z))
    for (let i = 0; i < count; i++) {
      g.add(mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), gold, x0 + i * 0.125, top + 0.01, z))
    }
  }
  header(-0.23, -1.2, 14, 0.68)
  header(-0.43, 0.95, 16, 0.73)

  // LED ON et L
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), MAT.ledOn, 0.95, 0.15, 0.62))
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), MAT.ledL, 1.12, 0.15, 0.62))
  return g
}

// Écran de repli : mêmes proportions que le module réel (le modèle GLB le remplace au chargement).
function buildLCD() {
  const g = new THREE.Group()
  g.position.set(LCD_CENTER.x, 0, LCD_CENTER.z)
  g.add(mesh(new RoundedBoxGeometry(4.0, 1.8, 0.6, 3, 0.04), MAT.lcdBlue, 0, LCD_CENTER.y, 0))
  g.add(mesh(new RoundedBoxGeometry(3.5, 1.2, 0.05, 2, 0.02), MAT.lcdBezel, 0, LCD_CENTER.y, 0.32))
  // 16 broches en bas à droite, comme le module réel
  for (let n = 1; n <= 16; n++) {
    const p = lcdPin(n)
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), MAT.gold, p[0] - LCD_CENTER.x, 0.42, p[2] - LCD_CENTER.z))
  }
  for (const [x, y] of [[-1.86, 0.56], [1.86, 0.56], [-1.86, 2.14], [1.86, 2.14]]) {
    const hole = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 12), MAT.hole, x, y, 0.3)
    hole.rotation.x = Math.PI / 2
    g.add(hole)
  }
  return g
}

function buildPot() {
  const g = new THREE.Group()
  g.position.set(-1.95, 0, 0.74)
  g.add(mesh(new RoundedBoxGeometry(0.62, 0.42, 0.5, 2, 0.04), MAT.blue, 0, 0.43, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20), MAT.potScrew, 0, 0.665, 0))
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.035), MAT.potSlot, 0, 0.695, 0))
  for (const x of [-0.25, 0, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), MAT.gold, x, 0.12, 0))
  return g
}

function buildDHT(gridTex) {
  const g = new THREE.Group()
  g.position.set(2.55, 0, -0.35)
  g.add(mesh(new RoundedBoxGeometry(0.95, 0.1, 0.75, 2, 0.03), MAT.blue, 0, 0.27, 0))
  g.add(mesh(new RoundedBoxGeometry(0.56, 0.78, 0.26, 3, 0.04), MAT.dhtBody, 0, 0.72, 0.02))
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.55 }))
  grid.position.set(0, 0.72, 0.152)
  grid.userData.noWireframe = true
  g.add(grid)
  for (const x of [-0.25, 0, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), MAT.gold, x, 0.31, 0.33))
  return g
}

function buildHCSR() {
  const g = new THREE.Group()
  g.position.set(4.175, 0, 0.34)
  const { silver } = MAT
  g.add(mesh(new RoundedBoxGeometry(1.55, 0.85, 0.1, 3, 0.03), MAT.blue, 0, 1.1, 0))
  for (const x of [-0.42, 0.42]) {
    const cyl = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 24), silver, x, 1.12, 0.18)
    cyl.rotation.x = Math.PI / 2
    g.add(cyl)
    const face = mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 24), MAT.hcsrFace, x, 1.12, 0.315)
    face.rotation.x = Math.PI / 2
    g.add(face)
  }
  const xtal = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16), silver, 0, 1.12, 0.11)
  xtal.rotation.x = Math.PI / 2
  g.add(xtal)
  for (const x of [-0.375, -0.125, 0.125, 0.375]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), MAT.gold, x, 0.45, 0))
  return g
}

function buildLED(x, colorHex) {
  const g = new THREE.Group()
  g.position.set(x, 0, 0.82)
  const ledMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.05 })
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 20), ledMat, 0, 0.38, 0))
  g.add(mesh(new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ledMat, 0, 0.46, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 20), MAT.ledRim, 0, 0.3, 0))
  for (const lx of [-0.08, 0.08]) g.add(mesh(new THREE.BoxGeometry(0.035, 0.2, 0.035), MAT.metal, lx, 0.21, 0))
  return g
}

function buildResistor(x, z, alongZ = false) {
  const g = new THREE.Group()
  g.position.set(x, 0.3, z)
  if (alongZ) g.rotation.y = Math.PI / 2
  const body = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 12), MAT.resistorBody, 0, 0, 0)
  body.rotation.z = Math.PI / 2
  g.add(body)
  for (const [bx, material] of [[-0.11, MAT.bandRed], [-0.03, MAT.bandRed], [0.05, MAT.bandBrown], [0.12, MAT.bandGold]]) {
    const band = mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.03, 12), material, bx, 0, 0)
    band.rotation.z = Math.PI / 2
    g.add(band)
  }
  for (const lx of [-0.23, 0.23]) {
    const leg = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), MAT.metal, lx, 0, 0)
    leg.rotation.z = Math.PI / 2
    g.add(leg)
  }
  return g
}

/* ---------- Modèles 3D réels (GLB) ---------- */

async function fetchModelBuffer(file) {
  const url = MODEL_BASE + file
  if (modelBuffers.has(url)) return modelBuffers.get(url)
  const promise = (async () => {
    const key = new URL(url, window.location.href).href
    let buf = null
    try {
      if (typeof caches !== 'undefined') {
        const cache = await caches.open(MODEL_CACHE)
        let res = await cache.match(key)
        if (!res) {
          res = await fetch(url)
          if (res.ok) await cache.put(key, res.clone())
        }
        if (res && res.ok) buf = await res.arrayBuffer()
      }
    } catch {
      /* Cache API indisponible : on passe par le réseau */
    }
    if (!buf) {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Modèle introuvable : ${url}`)
      buf = await res.arrayBuffer()
    }
    return buf
  })()
  modelBuffers.set(url, promise)
  promise.catch(() => modelBuffers.delete(url))
  return promise
}

async function loadModel(file) {
  const buf = await fetchModelBuffer(file)
  const gltf = await new GLTFLoader().parseAsync(buf, MODEL_BASE)
  return gltf.scene
}

function prepareModel(group, maxAniso, lowPower) {
  group.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = !lowPower
    o.receiveShadow = true
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        const t = m[k]
        if (t && 'anisotropy' in t) t.anisotropy = maxAniso
      }
    }
  })
}

async function buildRealArduino(maxAniso, lowPower) {
  const model = await loadModel(MODELS.arduino)
  model.scale.setScalar(50) // modèle en mètres : 1 unité = 2 cm
  model.position.set(ARDUINO.x, 0, ARDUINO.z)
  const g = new THREE.Group()
  g.add(model)
  prepareModel(g, maxAniso, lowPower)
  return g
}

async function buildRealLCD(maxAniso, lowPower) {
  const model = await loadModel(MODELS.lcd)
  const inner = new THREE.Group()
  inner.add(model)
  inner.rotation.x = Math.PI / 2
  const pivot = new THREE.Group()
  pivot.add(inner)
  pivot.rotation.z = Math.PI
  // Rotation combinée : (x, y, z) → (−x, z, y). L'écran regarde vers +Z, les broches sont en bas.
  const box = new THREE.Box3().setFromObject(pivot)
  const size = box.getSize(new THREE.Vector3())
  pivot.scale.setScalar(4.0 / size.x)
  const fitted = new THREE.Box3().setFromObject(pivot)
  const center = fitted.getCenter(new THREE.Vector3())
  pivot.position.set(LCD_CENTER.x - center.x, LCD_CENTER.y - center.y, LCD_CENTER.z - center.z)
  const g = new THREE.Group()
  g.add(pivot)
  prepareModel(g, maxAniso, lowPower)
  return g
}

async function buildRealBreadboard(bbTex, maxAniso, lowPower) {
  const model = await loadModel(MODELS.breadboard)
  // On ne garde que la plaque nue : puce, fils, LED, bouton et résistance du fichier sont retirés.
  const meshes = []
  model.traverse((o) => {
    if (o.isMesh && o.material && o.material.name === 'Breadboard') meshes.push(o)
  })
  if (!meshes.length) throw new Error('Plaque introuvable dans le modèle')
  const g = new THREE.Group()
  for (const m of meshes) {
    const mat = m.material
    mat.map = bbTex // texture dessinée pour la grille de câblage du guide
    mat.color.set(0xffffff)
    mat.roughness = 0.86
    mat.metalness = 0
    mat.needsUpdate = true
    g.add(m)
  }
  // Même emprise que la plaque procédurale ; épaisseur ramenée à 0,22 pour garder les fils alignés.
  g.scale.set(50, 0.22 / 0.009, 50)
  g.position.set(BB.x, 0, BB.z)
  prepareModel(g, maxAniso, lowPower)
  return g
}

/* ---------- Fils ---------- */

function arc(p0, p1, lift) {
  const a = new THREE.Vector3(...p0)
  const b = new THREE.Vector3(...p1)
  const h = lift ?? Math.min(0.85, 0.16 + a.distanceTo(b) * 0.24)
  return [
    p0,
    a.clone().lerp(b, 0.22).add(new THREE.Vector3(0, h * 0.72, 0)).toArray(),
    a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, h, 0)).toArray(),
    a.clone().lerp(b, 0.78).add(new THREE.Vector3(0, h * 0.72, 0)).toArray(),
    p1,
  ]
}

const route = (p0, via, p1) => [p0, ...via, p1]

function buildWire(colorHex, points, stepIndex, lowPower) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)
  const segs = Math.max(lowPower ? 10 : 16, Math.round(curve.getLength() * (lowPower ? 4 : 6)))
  const geo = new THREE.TubeGeometry(curve, segs, 0.032, lowPower ? 5 : 6, false)
  const material = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.05, transparent: true, opacity: 1 })
  const group = new THREE.Group()
  const tube = new THREE.Mesh(geo, material)
  tube.castShadow = !lowPower
  group.add(tube)
  const capGeo = new THREE.SphereGeometry(0.045, 8, 6)
  for (const p of [points[0], points[points.length - 1]]) {
    const cap = new THREE.Mesh(capGeo, material)
    cap.position.set(...p)
    group.add(cap)
  }
  group.userData = { step: stepIndex, materials: [material], baseColor: new THREE.Color(colorHex) }
  return group
}

function buildWires(lowPower) {
  const wires = []
  const add = (step, color, pts) => wires.push(buildWire(WIRE[color], pts, step, lowPower))
  // Arrivée sur une broche Arduino : on passe au-dessus de la barrette, par l'arrière.
  const overPin = (p) => [p[0], 0.76, -1.2]
  // Départ d'une broche du LCD : on descend devant l'écran puis on passe sous la carte (y < 0,45).
  const under = (p, xRail, zRail) => route(p, [[p[0], 0.3, -0.1], [xRail, 0.26, -0.62]], [xRail, 0.24, zRail])

  // Étape 2 : alimentation de la breadboard
  add(1, 'red', route(P5V, [[-4.48, 0.92, 1.45], [-3.3, 0.62, 1.86], [-3.02, 0.56, 0.3], [-3.02, 0.5, -1.32], [-2.2, 0.36, -1.12]], [colX(0), 0.24, RAIL.topPlus]))
  add(1, 'black', route(PGND, [[-4.355, 0.92, 1.4], [-3.46, 0.52, 1.74], [-3.2, 0.46, 0.3], [-3.2, 0.42, -1.24], [-2.2, 0.32, -0.96]], [colX(0), 0.24, RAIL.topMinus]))

  // Étape 3 : alimentation, contraste et rétroéclairage du LCD
  add(2, 'black', under(lcdPin(1), colX(14), RAIL.topMinus))
  add(2, 'red', under(lcdPin(2), colX(13), RAIL.topPlus))
  add(2, 'yellow', route(lcdPin(3), [[lcdPin(3)[0], 0.3, -0.1], [0.3, 0.3, 0.25], [-1.5, 0.45, 0.62]], [-1.95, 0.68, 0.74]))
  add(2, 'red', arc([-2.2, 0.5, 0.74], [colX(0), 0.24, RAIL.topPlus]))
  add(2, 'black', arc([-1.7, 0.5, 0.74], [colX(2), 0.24, RAIL.topMinus]))
  add(2, 'black', under(lcdPin(5), colX(12), RAIL.topMinus))
  add(2, 'red', route(lcdPin(15), [[lcdPin(15)[0], 0.3, -0.1], [0.5, 0.3, -0.2], [1.35, 0.3, -0.42]], [1.55, 0.3, -0.48]))
  add(2, 'red', arc([1.55, 0.3, 0.04], [1.55, 0.24, RAIL.botPlus]))
  add(2, 'black', under(lcdPin(16), colX(7), RAIL.topMinus))

  // Étape 4 : bus de données 4 bits
  const lcdData = [[4, 7, 'yellow'], [6, 8, 'orange'], [11, 9, 'blue'], [12, 10, 'green'], [13, 11, 'white'], [14, 12, 'yellow']]
  lcdData.forEach(([pin, d, color], i) => {
    const p0 = lcdPin(pin)
    const p1 = dPin(d)
    const zBack = -1.42 - i * 0.055
    add(3, color, route(p0, [[p0[0], 0.3, -0.1], [p0[0], 0.3, -0.82], [p0[0], 0.3, zBack], [(p0[0] + p1[0]) / 2, 0.34 + i * 0.012, zBack - 0.1], [p1[0], 0.3, zBack], overPin(p1)], p1))
  })

  // Étape 5 : DHT11
  add(4, 'red', route([2.3, 0.3, -0.02], [[2.05, 0.34, -0.14], [2.05, 0.4, -0.86]], [colX(18), 0.24, RAIL.topPlus]))
  add(4, 'yellow', route([2.55, 0.3, -0.02], [[2.05, 0.3, -0.16], [1.9, 0.32, -1.46], [-1.4, 0.38, -1.64], [-4.3, 0.36, -1.5], overPin(dPin(2))], dPin(2)))
  add(4, 'black', route([2.8, 0.3, -0.02], [[3.08, 0.34, -0.14], [3.08, 0.4, -0.8]], [colX(20), 0.24, RAIL.topMinus]))

  // Étape 6 : HC-SR04
  add(5, 'red', route([3.8, 0.3, 0.34], [[3.5, 0.4, 0.28], [3.5, 0.52, -0.6], [3.8, 0.36, -0.98]], [colX(24), 0.24, RAIL.topPlus]))
  add(5, 'yellow', route([4.05, 0.3, 0.34], [[4.05, 0.32, -0.2], [4.05, 0.34, -1.5], [0, 0.4, -1.72], [-4.1, 0.36, -1.56], overPin(dPin(3))], dPin(3)))
  add(5, 'blue', route([4.3, 0.3, 0.34], [[4.3, 0.3, -0.25], [4.3, 0.3, -1.58], [0, 0.35, -1.8], [-4.0, 0.32, -1.64], overPin(dPin(4))], dPin(4)))
  add(5, 'black', arc([4.55, 0.3, 0.34], [colX(27), 0.24, RAIL.botMinus]))

  // Étape 7 : LED de diagnostic et résistances
  const leds = [[0.3, 5, 'green'], [1.05, 6, 'yellow'], [2.05, 13, 'red']]
  leds.forEach(([x, d, color], i) => {
    const rLeft = [x - 0.29, 0.3, 0.5]
    const rRight = [x + 0.29, 0.3, 0.5]
    const anode = [x - 0.08, 0.3, 0.82]
    const cathode = [x + 0.08, 0.3, 0.82]
    add(6, color, route(dPin(d), [overPin(dPin(d)), [rLeft[0], 0.3, -1.5 - i * 0.05], [rLeft[0], 0.3, -0.9], [rLeft[0], 0.3, 0.1]], rLeft))
    add(6, color, arc(rRight, anode, 0.26))
    add(6, 'black', arc(cathode, [cathode[0], 0.24, RAIL.botMinus]))
  })

  return wires
}

/* ---------- Scène ---------- */

const VIEWS = {
  hero: { pos: [5.4, 5.4, 12.2], target: [0.5, 0.55, 0.1] },
  top: { pos: [0, 13.8, 2.0], target: [0, 0, 0.2] },
  side: { pos: [-15.5, 4.2, 4.6], target: [-0.6, 0.8, 0.1] },
  iso: { pos: [10.5, 9.2, 10.5], target: [0, 0.6, 0.1] },
}

const STEP_VIEWS = [
  VIEWS.hero,
  { pos: [-2.2, 5.0, 10.6], target: [-2.6, 0.5, 0.2] },
  { pos: [0.2, 4.0, 8.6], target: [-0.5, 1.0, -0.2] },
  { pos: [-1.4, 4.2, 9.0], target: [-1.8, 0.8, -0.4] },
  { pos: [4.6, 3.8, 8.2], target: [2.0, 0.6, -0.1] },
  { pos: [7.2, 4.2, 8.6], target: [3.2, 0.8, 0.1] },
  { pos: [1.8, 4.8, 9.8], target: [1.2, 0.4, 0.6] },
  { pos: [-4.2, 4.4, 10.4], target: [-2.8, 0.5, 0.2] },
  VIEWS.hero,
]

const CALLOUTS = [
  [0, 'Arduino Uno', [-4.55, 0.95, 0.2]],
  [0, 'Breadboard 830', [2.9, 0.55, 1.05]],
  [1, '5V', [-4.48, 1.0, 1.15]],
  [1, 'GND', [-4.355, 1.4, 1.15]],
  [1, 'Rails + / −', [-2.2, 0.55, -1.0]],
  [2, 'LCD 1602', [-0.1, 2.45, -0.5]],
  [2, 'Potentiomètre', [-1.95, 0.95, 0.74]],
  [2, 'Résistance 220 Ω', [1.55, 0.62, -0.25]],
  [3, 'Bus 4 bits → D7–D12', [-0.1, 2.45, -0.5]],
  [3, 'Arduino D7 → D12', [-3.6, 1.0, -1.0]],
  [4, 'DHT11', [2.55, 1.3, -0.35]],
  [4, 'DATA → D2', [2.55, 0.6, -0.02]],
  [5, 'HC-SR04', [4.175, 1.9, 0.34]],
  [5, 'TRIG → D3 · ECHO → D4', [4.175, 0.42, 0.85]],
  [6, 'LED verte · D5', [0.3, 0.8, 0.82]],
  [6, 'LED jaune · D6', [1.05, 1.45, 0.82]],
  [6, 'LED rouge · D13', [2.05, 0.8, 0.82]],
  [7, 'USB → PC', [-5.75, 1.0, -0.5]],
  [7, 'Code téléversé', [-4.55, 0.95, 0.2]],
  [8, 'Écran LCD', [-0.1, 2.45, -0.5]],
  [8, 'HC-SR04', [4.175, 1.9, 0.34]],
  [8, 'LEDs', [1.05, 0.9, 0.82]],
]

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function createScene({ container, calloutLayer, steps, onFirstFrame, onContextLost }) {
  const gpu = probeGPU()
  if (!gpu.ok) return null
  const lowPower = gpu.lowPower

  // Plusieurs tentatives : certains pilotes refusent antialias ou high-performance.
  let renderer = null
  const attempts = lowPower
    ? [{ antialias: false, powerPreference: 'default' }]
    : [
        { antialias: true, powerPreference: 'high-performance' },
        { antialias: false, powerPreference: 'default' },
        { antialias: false, powerPreference: 'low-power' },
      ]
  for (const opts of attempts) {
    try {
      renderer = new THREE.WebGLRenderer(opts)
      break
    } catch {
      /* essai suivant */
    }
  }
  if (!renderer) return null

  renderer.setPixelRatio(lowPower ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.shadowMap.enabled = !lowPower
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (onContextLost) onContextLost()
  })

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xece9e2)
  scene.fog = new THREE.Fog(0xece9e2, 22, 42)

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  camera.position.set(...VIEWS.hero.pos)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minDistance = 4.2
  controls.maxDistance = 22
  controls.minPolarAngle = 0.12
  controls.maxPolarAngle = Math.PI * 0.48
  controls.rotateSpeed = 0.8
  controls.zoomSpeed = 0.9
  controls.target.set(...VIEWS.hero.target)

  // Environnement et lumières (le rendu logiciel saute l'environnement, trop coûteux)
  if (!lowPower) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer)
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
      scene.environmentIntensity = 0.45
      pmrem.dispose()
    } catch {
      /* environnement facultatif */
    }
  }
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a76, 1.0))
  const key = new THREE.DirectionalLight(0xfff0dc, 2.3)
  key.position.set(5, 11, 8)
  key.castShadow = !lowPower
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -9
  key.shadow.camera.right = 9
  key.shadow.camera.top = 9
  key.shadow.camera.bottom = -9
  key.shadow.camera.near = 1
  key.shadow.camera.far = 32
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.5)
  fill.position.set(-8, 6, -7)
  scene.add(fill)

  // Table
  const table = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), MAT.table)
  table.rotation.x = -Math.PI / 2
  table.receiveShadow = !lowPower
  table.userData.noWireframe = true
  scene.add(table)

  // Textures et pièces
  const bbTex = breadboardTexture()
  const unoTex = arduinoTexture()
  const lcdTex = lcdTexture()
  const gridTex = dhtTexture()
  const maxAniso = lowPower ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy())
  for (const tex of [bbTex, unoTex, lcdTex, gridTex]) tex.anisotropy = maxAniso

  // Pièces procédurales : affichage immédiat, puis remplacées par les modèles réels dès qu'ils sont prêts.
  const parts = {
    breadboard: buildBreadboard(bbTex),
    arduino: buildArduino(unoTex),
    lcd: buildLCD(),
  }
  for (const p of Object.values(parts)) scene.add(p)

  // Écran LCD dynamique, posé devant le module (procédural ou réel).
  const lcdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshStandardMaterial({ map: lcdTex, emissive: 0xffffff, emissiveMap: lcdTex, emissiveIntensity: 0.38, roughness: 0.35 }),
  )
  lcdScreen.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z)
  lcdScreen.userData.noWireframe = true
  scene.add(lcdScreen)

  scene.add(buildPot())
  scene.add(buildDHT(gridTex))
  scene.add(buildHCSR())
  const ledDefs = [[0.3, 0x3fbf6a], [1.05, 0xf2c230], [2.05, 0xe2483d]]
  for (const [x, color] of ledDefs) scene.add(buildLED(x, color))
  for (const [x] of ledDefs) scene.add(buildResistor(x, 0.5))
  scene.add(buildResistor(1.55, -0.25, true))

  const wires = buildWires(lowPower)
  for (const w of wires) scene.add(w)

  // Légendes HTML projetées sur la scène
  const callouts = CALLOUTS.map(([step, label, pos]) => {
    const el = document.createElement('div')
    el.className = 'cad-callout'
    el.innerHTML = `<span class="cad-callout__label">${label}</span><span class="cad-callout__line"></span><span class="cad-callout__dot"></span>`
    if (calloutLayer) calloutLayer.appendChild(el)
    return { step, pos: new THREE.Vector3(...pos), el }
  })

  // État et animation : rendu à la demande, uniquement quand quelque chose change.
  let currentStep = 0
  let wireframe = false
  let calloutsVisible = true
  let camAnim = null
  let visible = true
  let raf = 0
  let dirty = true
  let firstFrame = false
  let lastTime = performance.now()
  let disposed = false

  // Matériaux partagés à ne jamais libérer lors du remplacement d'une pièce.
  const sharedMats = new Set(Object.values(MAT))
  function disposeObject(obj, withMaterials = false) {
    obj.traverse((o) => {
      if (!o.isMesh) return
      o.geometry?.dispose()
      if (!withMaterials) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        if (!m || sharedMats.has(m)) continue
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) m[k]?.dispose?.()
        m.dispose()
      }
    })
  }

  function swapPart(key, real) {
    if (disposed) {
      disposeObject(real, true)
      return
    }
    const old = parts[key]
    scene.remove(old)
    disposeObject(old)
    parts[key] = real
    scene.add(real)
    if (wireframe) {
      real.traverse((o) => {
        if (!o.isMesh) return
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
      })
    }
    dirty = true
    if (!lowPower) renderer.shadowMap.needsUpdate = true
    schedule()
  }

  // Chargement automatique des modèles réels ; en cas d'échec, la pièce procédurale reste affichée.
  buildRealBreadboard(bbTex, maxAniso, lowPower).then((m) => swapPart('breadboard', m)).catch(() => {})
  buildRealArduino(maxAniso, lowPower).then((m) => swapPart('arduino', m)).catch(() => {})
  buildRealLCD(maxAniso, lowPower).then((m) => swapPart('lcd', m)).catch(() => {})

  function schedule() {
    if (!raf && !disposed) raf = requestAnimationFrame(loop)
  }

  function animateCamera(view, dur = 0.9) {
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
  })
  controls.addEventListener('change', schedule)

  function setStep(index) {
    currentStep = Math.max(0, Math.min(steps.length - 1, index))
    for (const w of wires) {
      const s = w.userData.step
      w.visible = s <= currentStep
      const active = s === currentStep
      for (const m of w.userData.materials) {
        m.opacity = active ? 1 : 0.2
        m.depthWrite = active
        m.emissive.copy(w.userData.baseColor)
        m.emissiveIntensity = active ? 0.24 : 0
      }
    }
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === currentStep)
    animateCamera(STEP_VIEWS[currentStep] || VIEWS.hero)
    dirty = true
    schedule()
  }

  const proj = new THREE.Vector3()
  function updateCallouts() {
    if (!calloutsVisible) return
    const w = container.clientWidth
    const h = container.clientHeight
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
    const dt = Math.min(0.05, (now - lastTime) / 1000)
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
    if (controls.update()) needsRender = true
    if (needsRender) {
      renderer.render(scene, camera)
      updateCallouts()
      if (!firstFrame) {
        firstFrame = true
        if (onFirstFrame) onFirstFrame()
      }
    }
    if (animating) schedule()
  }

  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Garde le montage entier visible sur les écrans étroits
    const baseAspect = 1.3
    const baseHalf = Math.tan(THREE.MathUtils.degToRad(19))
    camera.fov = camera.aspect >= baseAspect ? 38 : Math.min(62, THREE.MathUtils.radToDeg(2 * Math.atan((baseHalf * baseAspect) / camera.aspect)))
    camera.updateProjectionMatrix()
    dirty = true
    schedule()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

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

  // API publique
  function setCamera(mode) {
    const v = VIEWS[mode]
    if (v) animateCamera(v)
  }
  function resetCamera() {
    animateCamera(STEP_VIEWS[currentStep] || VIEWS.hero)
  }
  function zoomBy(delta) {
    camAnim = null
    const dir = camera.position.clone().sub(controls.target)
    const dist = Math.max(controls.minDistance, Math.min(controls.maxDistance, dir.length() + delta))
    camera.position.copy(controls.target).add(dir.setLength(dist))
    controls.update()
    dirty = true
    schedule()
  }
  function toggleWireframe() {
    wireframe = !wireframe
    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData.noWireframe) return
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) if ('wireframe' in m) m.wireframe = wireframe
    })
    dirty = true
    schedule()
    return wireframe
  }
  function toggleCallouts() {
    calloutsVisible = !calloutsVisible
    if (calloutLayer) calloutLayer.style.display = calloutsVisible ? '' : 'none'
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === currentStep)
    dirty = true
    schedule()
    return calloutsVisible
  }
  function dispose() {
    disposed = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    controls.dispose()
    for (const p of Object.values(parts)) disposeObject(p, true)
    disposeObject(lcdScreen, true)
    renderer.dispose()
    renderer.domElement.remove()
  }

  // Les ombres ne sont calculées qu'une fois : la scène et la lumière sont fixes.
  if (!lowPower) renderer.shadowMap.needsUpdate = true
  schedule()

  return { setStep, setCamera, resetCamera, zoomBy, toggleWireframe, toggleCallouts, resize, dispose, lowPower }
}
