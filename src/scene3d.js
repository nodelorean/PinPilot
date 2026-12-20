// Scène 3D du guide : Arduino Uno, breadboard 830, LCD 1602, DHT11, HC-SR04, LED et fils.
// Modèles réels vinish.dev (voir public/models/CREDITS.md) : Arduino, breadboard, LCD et LED.
// Capteurs et potentiomètre : pièces détaillées de parts3d.js. Repli procédural si un GLB ne charge pas.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loadModel, normalizeModel, preloadModels } from './modelcache.js'
import { createStudioEnvironment, preloadStudioEnvironment, warmStudioEnvironment, releaseWarmEnvironment, MODEL_ENV_INTENSITY, ENV_INTENSITY } from './env-hdri.js'
import { precompileScene } from './scene-precompile.js'
import { waitForIdlePaint } from './paint-wait.js'
import { warmUpGpu } from './gpu-warmup.js'
import { prewarmRenderer, peekWarmRenderer, takeWarmRenderer, createRendererWithFallback, noteSceneStart, warmNeeded, isUserBusy, scheduleReplenish, getRendererCaps } from './warm-renderer.js'
import { buildDht, buildHcsr, buildLed, buildPot, buildResistor } from './parts3d.js'
import { rng } from './parts3d-common.js'
import { tableTexture, tableTextureDark } from './table-texture.js'
import { wireEndGeometry } from './wire-geo.js'
import { createSceneQuality } from './scene-quality.js'
import { isLowPower, applyLowPowerRenderer, simplifyMaterials } from './low-power.js'

const BB = { x: 1.4, z: 0.2 }
const ARDUINO = { x: -4.55, z: 0.2 }
const LCD_CENTER = { x: -0.1, y: 1.35, z: -0.5 }
const LCD_SCREEN_Z = -0.15
const RAIL = { topPlus: -1.04, topMinus: -0.88, botPlus: 1.28, botMinus: 1.44 }
const ROWS = [-0.7, -0.54, -0.38, -0.22, -0.06, 0.42, 0.58, 0.74, 0.9, 1.06]
const WIRE = { red: 0xe23b2e, black: 0x26262b, yellow: 0xf5c21e, orange: 0xf08a24, blue: 0x2c74d6, green: 0x2f9e4f, white: 0xfbf7ee }

// Matériaux partagés : moins de mémoire et de changements d'état au rendu.
const MAT = {
  gold: new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.3 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.85, roughness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.55 }),
  lcdBlue: new THREE.MeshStandardMaterial({ color: 0x1f5fa8, roughness: 0.5 }),
  pcbTeal: new THREE.MeshStandardMaterial({ color: 0x1b7889, roughness: 0.55 }),
  capDark: new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5 }),
  reset: new THREE.MeshStandardMaterial({ color: 0xdcd8d0, roughness: 0.5 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x0f3a66, roughness: 0.6 }),
  lcdBezel: new THREE.MeshStandardMaterial({ color: 0x141d28, roughness: 0.42 }),
  breadboardBase: new THREE.MeshStandardMaterial({ color: 0xefe9dd, roughness: 0.72 }),
  table: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }),
  ledOn: new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff9a1f, emissiveIntensity: 1.2 }),
  ledL: new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xffc233, emissiveIntensity: 0.9 }),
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

// Appelé pendant un temps mort : les modèles GLB sont déjà en cache à l'ouverture du guide.
let warmScheduled = false
export function preloadScene() {
  preloadModels(['arduino', 'breadboard', 'lcd', 'leds'])
  // Rendu logiciel : ni HDRI, ni renderer d'avance, ni PMREM au repos.
  if (isLowPower()) return
  preloadStudioEnvironment()
  if (warmScheduled) return
  warmScheduled = true
  // Une fois le processus GPU amorcé (Web Worker), prépare un renderer et convertit le HDRI
  // pendant un temps mort : au clic sur la 3D, contexte et environnement sont déjà prêts.
  warmUpGpu().then(() => {
    // Si une scène vient d'être ouverte (clic précoce), ne pas créer un second contexte en parallèle.
    if (!warmNeeded()) return
    // Le préchauffage (surtout la conversion PMREM du HDRI, ~200 ms) attend un vrai temps calme :
    // pendant un défilement ou une interaction, il est repoussé pour ne pas créer d'à-coup.
    const startWarm = () => {
      if (!warmNeeded()) return
      if (isUserBusy(350)) {
        window.setTimeout(startWarm, 200)
        return
      }
      const renderer = prewarmRenderer() || peekWarmRenderer()
      if (renderer) warmStudioEnvironment(renderer)
    }
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(startWarm, { timeout: 700 })
    else window.setTimeout(startWarm, 400)
  })
}

const colX = (c) => -2.2 + c * 0.25
// Prises des barrettes relevées sur le modèle réel de l'Arduino : les fils entrent dans les trous.
const DIG_X = [-4.845, -4.715, -4.585, -4.465, -4.335, -4.205, -4.075, -3.955, -3.895, -3.765, -3.645, -3.515, -3.385, -3.265] // D0 → D13
const PWR_X = [-5.335, -5.205, -5.075, -4.955, -4.825, -4.695, -4.565, -4.445, -4.315, -4.185, -4.065, -3.945, -3.815, -3.695, -3.565, -3.435, -3.305, -3.185]
const PWR_LABELS = ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND', 'VIN', 'NC', 'NC', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'SDA', 'SCL']
const SOCK_IN = 0.585 // le bout du fil descend dans la prise (haut des barrettes : 0,66)
const dPin = (n) => [DIG_X[n], SOCK_IN, -1.005]
const P5V = [PWR_X[4], SOCK_IN, 1.405]
const PGND = [PWR_X[5], SOCK_IN, 1.405]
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

function breadboardTexture(software = false) {
  // 2048 × 664 sur GPU (trous et repères nets même de près) ; 1024 × 332 en rendu logiciel.
  const K = software ? 1 : 2
  return canvasTexture(1024 * K, 332 * K, (ctx, W, H) => {
    // Mappage UV réel du GLB : u = (x + 4,13) / 8,26 et v = (z + 1,37) / 2,74, inversé sur le canevas.
    // Les trous dessinés coïncident ainsi avec les points d'arrivée des fils (colX, RAIL, ROWS).
    const X = (wx) => ((wx - BB.x + 4.13) / 8.26) * W
    const Y = (wz) => ((1.37 - (wz - BB.z)) / 2.74) * H
    ctx.fillStyle = '#f4efe4'
    ctx.fillRect(0, 0, W, H)
    // grain du plastique ABS
    const rnd = rng(17)
    for (let i = 0; i < 9000; i++) {
      const light = rnd() > 0.5
      ctx.fillStyle = light ? `rgba(255,255,255,${0.02 + rnd() * 0.03})` : `rgba(90,75,55,${0.015 + rnd() * 0.025})`
      ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 1 + rnd() * 2.5)
    }

    // Gorge centrale
    const gy0 = Math.min(Y(0.06), Y(0.34))
    const gy1 = Math.max(Y(0.06), Y(0.34))
    ctx.fillStyle = '#e2dbcd'
    ctx.fillRect(0, gy0, W, gy1 - gy0)
    ctx.strokeStyle = '#c4bbaa'
    ctx.lineWidth = 2 * K
    ctx.beginPath()
    ctx.moveTo(0, gy0)
    ctx.lineTo(W, gy0)
    ctx.moveTo(0, gy1)
    ctx.lineTo(W, gy1)
    ctx.stroke()
    ctx.strokeStyle = '#cfc7b7'
    ctx.lineWidth = K
    ctx.beginPath()
    ctx.moveTo(0, (gy0 + gy1) / 2)
    ctx.lineTo(W, (gy0 + gy1) / 2)
    ctx.stroke()

    // Texte lisible depuis la caméra du guide (le canevas est vu à l'envers par rapport à la plaque).
    const text = (str, px, py, font, align = 'center') => {
      ctx.save()
      ctx.translate(X(px), Y(py))
      ctx.scale(1, -1)
      ctx.font = font
      ctx.textAlign = align
      ctx.textBaseline = 'middle'
      ctx.fillText(str, 0, 0)
      ctx.restore()
    }
    // Rails d'alimentation
    const rails = [
      [RAIL.topPlus, '#d24a40', '+'],
      [RAIL.topMinus, '#3a78c8', '−'],
      [RAIL.botPlus, '#d24a40', '+'],
      [RAIL.botMinus, '#3a78c8', '−'],
    ]
    for (const [z, color, sign] of rails) {
      const y = Y(z)
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 4.2 * K
      ctx.beginPath()
      ctx.moveTo(X(-2.42), y)
      ctx.lineTo(X(5.28), y)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillStyle = color
      text(sign, -2.56, z, `bold ${14 * K}px monospace`)
      text(sign, 5.34, z, `bold ${14 * K}px monospace`)
    }

    // Trous : cuvette sombre, rebord clair et léger reflet (effet de profondeur)
    const hole = (x, y, r) => {
      const R = r * K
      ctx.fillStyle = '#b5aa95'
      ctx.beginPath()
      ctx.arc(x, y, R, 0, Math.PI * 2)
      ctx.fill()
      const g = ctx.createRadialGradient(x - R * 0.28, y - R * 0.28, R * 0.08, x, y, R * 0.72)
      g.addColorStop(0, '#4a4337')
      g.addColorStop(0.65, '#6b6252')
      g.addColorStop(1, '#8d8370')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, R * 0.66, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.2 * K
      ctx.beginPath()
      ctx.arc(x, y, R * 0.82, Math.PI * 0.1, Math.PI * 0.55)
      ctx.stroke()
    }
    for (let c = 0; c < 30; c++) {
      const x = X(colX(c))
      // Trous légèrement plus larges que le fil (rayon 0,03) pour qu'on le voie entrer dedans.
      for (const z of [RAIL.topPlus, RAIL.topMinus, RAIL.botPlus, RAIL.botMinus]) hole(x, Y(z), 4.6)
      for (const z of ROWS) hole(x, Y(z), 4.8)
    }

    // Repères
    ctx.fillStyle = '#9a8f7c'
    for (const c of [0, 4, 9, 14, 19, 24, 29]) {
      text(String(c + 1), colX(c), -0.82, `bold ${9 * K}px monospace`)
      text(String(c + 1), colX(c), 1.2, `bold ${9 * K}px monospace`)
    }
    const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
    ROWS.forEach((z, i) => {
      text(letters[i], -2.44, z, `bold ${9 * K}px monospace`)
      text(letters[i], 5.24, z, `bold ${9 * K}px monospace`)
    })
    // Bords légèrement assombris pour donner du volume à la plaque
    const edge = ctx.createLinearGradient(0, 0, 0, H)
    edge.addColorStop(0, 'rgba(60,45,25,0.16)')
    edge.addColorStop(0.04, 'rgba(60,45,25,0)')
    edge.addColorStop(0.96, 'rgba(60,45,25,0)')
    edge.addColorStop(1, 'rgba(60,45,25,0.16)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, W, H)
    const edgeX = ctx.createLinearGradient(0, 0, W, 0)
    edgeX.addColorStop(0, 'rgba(60,45,25,0.12)')
    edgeX.addColorStop(0.015, 'rgba(60,45,25,0)')
    edgeX.addColorStop(0.985, 'rgba(60,45,25,0)')
    edgeX.addColorStop(1, 'rgba(60,45,25,0.12)')
    ctx.fillStyle = edgeX
    ctx.fillRect(0, 0, W, H)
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

// PCB de l'Arduino réel : redessiné en 2048 px sur le mappage UV du GLB.
// L'original du modèle (JPEG 1024 px) devient flou dès qu'on zoome sur la carte.
function arduinoPcbTexture() {
  return canvasTexture(2048, 2048, (ctx, W, H) => {
    // Coordonnées locales de la carte (origine au centre du circuit imprimé).
    const X = (lx) => ((lx + 1.72) / 3.44) * W
    const Y = (lz) => ((1.33 - lz) / 2.66) * H
    const TRACE = '#3c77d0'
    const TRACE2 = '#3366bd'
    const SILK = '#eef4ff'
    const GOLD = '#d9ae52'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#1f4a99'
    ctx.fillRect(0, 0, W, H)

    const line = (pts, width = 7, color = TRACE, alpha = 0.9) => {
      ctx.globalAlpha = alpha
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      pts.forEach(([lx, lz], i) => (i ? ctx.lineTo(X(lx), Y(lz)) : ctx.moveTo(X(lx), Y(lz))))
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    const gold = (lx, lz, r) => {
      ctx.fillStyle = GOLD
      ctx.beginPath()
      ctx.arc(X(lx), Y(lz), r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#123a7e'
      ctx.beginPath()
      ctx.arc(X(lx), Y(lz), r * 0.42, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.beginPath()
      ctx.arc(X(lx) - r * 0.25, Y(lz) - r * 0.3, r * 0.3, 0, Math.PI * 2)
      ctx.fill()
    }
    const outline = (x0, z0, x1, z1, r = 0.03) => {
      ctx.globalAlpha = 0.85
      ctx.strokeStyle = SILK
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.roundRect(X(x0), Y(z1), X(x1) - X(x0), Y(z0) - Y(z1), r * W / 3.44)
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    // Pistes : bus numérique des prises D0–D13 vers le boîtier DIP.
    DIG_X.forEach((wx, i) => {
      const lx = wx - ARDUINO.x
      const tx = -0.84 + i * 0.132
      line([[lx, -1.17], [lx, -0.95], [tx, -0.7], [tx, -0.24]], 7, TRACE, 0.88)
      gold(tx, -0.2, 9)
    })
    // Bus du bas du boîtier vers la zone d'alimentation et l'ICSP.
    for (let j = 0; j < 10; j++) {
      const sx = -0.72 + j * 0.128
      const ex = 0.18 + j * 0.15
      const ez = 0.86 - (j % 3) * 0.07
      line([[sx, 0.24], [sx, 0.44], [ex, ez - (ex - sx) * 0.25], [ex, ez]], 6, TRACE2, 0.82)
      gold(ex, ez, 8)
    }
    // Bus analogique (A0–A5, SDA, SCL) vers le bord droit.
    PWR_X.slice(10).forEach((wx, i) => {
      const lx = wx - ARDUINO.x
      const ex = 1.58 - (i % 2) * 0.08
      const ez = 0.86 - i * 0.07
      line([[lx, 1.15], [lx, 0.98], [ex, ez]], 6, TRACE, 0.8)
      gold(ex, ez, 8)
    })
    // Zone USB / alimentation à gauche.
    line([[-1.45, -0.58], [-1.15, -0.58], [-0.96, -0.39], [-0.96, -0.24]], 6, TRACE2, 0.8)
    line([[-1.45, -0.45], [-1.22, -0.45], [-0.9, -0.13], [-0.78, 0.22]], 6, TRACE2, 0.8)
    line([[-1.45, 0.6], [-1.2, 0.6], [-1.04, 0.46], [-0.92, 0.46]], 6, TRACE2, 0.8)
    gold(-0.78, 0.22, 8)
    line([[1.375, 0.14], [1.375, 0.34], [1.36, 0.52], [1.2, 0.68]], 6, TRACE, 0.8)
    line([[1.505, -0.14], [1.58, -0.22], [1.58, -0.52], [1.3, -0.8]], 6, TRACE, 0.8)

    // Pastilles dorées des prises (visibles entre les blocs de barrettes).
    DIG_X.forEach((wx) => gold(wx - ARDUINO.x, -1.005 - ARDUINO.z, 14))
    PWR_X.forEach((wx) => gold(wx - ARDUINO.x, 1.405 - ARDUINO.z, 14))
    for (const cx of [1.375, 1.505]) for (const cz of [-0.135, -0.01, 0.115]) gold(cx, cz, 13)
    for (const cx of [-0.665, -0.535]) for (const cz of [-1.0, -0.885]) gold(cx, cz, 13)

    // Sérigraphie blanche : contours, logo, repères de broches.
    outline(-0.94, -0.24, 0.99, 0.24, 0.06)
    outline(-1.17, 0.61, -0.42, 1.09, 0.05)
    outline(-1.56, -0.9, -0.26, 0.74, 0.05)
    ctx.globalAlpha = 0.85
    ctx.strokeStyle = SILK
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(X(-0.705), Y(0.545), 0.2 * (W / 3.44), 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = SILK
    // Le canevas est vu à l'envers par rapport à la carte (la caméra du guide regarde depuis +z) :
    // le texte est dessiné dans le repère « carte vue de dessus » (x vers la droite, z vers le bas)
    // pour être lisible à l'écran.
    const text = (str, px, py, font, align = 'left', angle = 0) => {
      ctx.save()
      ctx.translate(X(px), Y(py))
      ctx.scale(1, -1)
      ctx.rotate(angle)
      ctx.font = font
      ctx.textAlign = align
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(str, 0, 0)
      ctx.restore()
    }
    text('ARDUINO', 0.95, 0.93, 'bold 38px sans-serif')
    text('UNO', 0.93, 0.65, '900 112px sans-serif')
    text('R3', 1.4, 0.65, 'bold 28px monospace')
    text('DIGITAL (PWM~)', -1.66, -1.06, 'bold 30px sans-serif')
    const pwm = new Set([3, 5, 6, 9, 10, 11])
    DIG_X.forEach((wx, i) => text((pwm.has(i) ? '~' : '') + i, wx - ARDUINO.x, -1.06, 'bold 32px sans-serif', 'center'))
    PWR_LABELS.forEach((label, i) => text(label, PWR_X[i] - ARDUINO.x - 0.045, 0.32, 'bold 30px monospace', 'left', Math.PI / 2))
    text('ICSP', 1.43, 0.25, 'bold 28px monospace', 'left', Math.PI / 2)
  })
}

function lcdTexture() {
  return canvasTexture(1024, 288, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#2a66ad')
    g.addColorStop(0.55, '#2f6cb0')
    g.addColorStop(1, '#245a9b')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    // grille de pixels discrète
    ctx.fillStyle = 'rgba(255,255,255,0.045)'
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1.3)
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1.2, H)
    // reflet de vitre en diagonale
    const glare = ctx.createLinearGradient(0, 0, W, H)
    glare.addColorStop(0, 'rgba(255,255,255,0.16)')
    glare.addColorStop(0.22, 'rgba(255,255,255,0.03)')
    glare.addColorStop(0.5, 'rgba(255,255,255,0)')
    glare.addColorStop(1, 'rgba(0,0,0,0.08)')
    ctx.fillStyle = glare
    ctx.fillRect(0, 0, W, H)
    // texte rétroéclairé
    ctx.fillStyle = '#f6fbff'
    ctx.shadowColor = 'rgba(190,225,255,0.75)'
    ctx.shadowBlur = 9
    ctx.font = 'bold 66px monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText('T:22.5C H:48%', 42, 92)
    ctx.fillText('Presence detectee', 42, 198)
    ctx.shadowBlur = 0
  })
}

/* ---------- Pièces ---------- */

function buildBreadboard(tex) {
  const g = new THREE.Group()
  g.position.set(BB.x, 0, BB.z)
  g.add(mesh(new RoundedBoxGeometry(8.3, 0.22, 2.8, 3, 0.07), MAT.breadboardBase, 0, 0.11, 0))
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8.14, 2.64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }))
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

// Barrette porteuse noire sous la rangée de broches du LCD : elle relie le module à la
// breadboard (sans elle, l'écran semble flotter au-dessus de la plaque).
function buildLcdStand() {
  const g = new THREE.Group()
  g.position.set(LCD_CENTER.x, 0, LCD_CENTER.z)
  // De la surface de la breadboard (y = 0,22) au bas des broches (0,47), sous les 16 broches.
  g.add(mesh(new RoundedBoxGeometry(2.12, 0.25, 0.27, 2, 0.035), MAT.dark, 0.48, 0.345, 0.33))
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.5, metalness: 0.1 })
  for (let n = 1; n <= 16; n++) {
    g.add(mesh(new THREE.BoxGeometry(0.055, 0.02, 0.08), slotMat, 1.4375 - (n - 1) * 0.1275, 0.475, 0.33))
  }
  return g
}

/* ---------- Modèles 3D réels (GLB) ---------- */

function prepareModel(group, maxAniso) {
  group.traverse((o) => {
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

async function buildRealArduino(maxAniso) {
  const model = await loadModel('arduino')
  // Normalisation Box3 : largeur 3,43 unités (modèle en mètres : 1 unité = 2 cm), centre XZ sur ARDUINO, base à y = 0.
  const g = normalizeModel(model, { target: 3.43, mode: 'width', center: true, sitOnGround: true })
  g.position.set(ARDUINO.x, 0, ARDUINO.z)
  prepareModel(g, maxAniso)
  // PCB redessiné en 2048 px (l'original 1024 du GLB est flou quand on zoome sur la carte).
  const pcbTex = sharedTexture('arduinoPcb', arduinoPcbTexture)
  pcbTex.anisotropy = maxAniso
  g.traverse((o) => {
    if (o.isMesh && o.material && o.material.name === 'PCB_Blue') {
      o.material.map = pcbTex
      o.material.color.set(0xffffff)
      o.material.roughness = 0.42
      o.material.metalness = 0
      o.material.needsUpdate = true
    }
  })
  return g
}

async function buildRealLCD(maxAniso) {
  const model = await loadModel('lcd')
  const inner = new THREE.Group()
  inner.add(model)
  inner.rotation.x = Math.PI / 2
  const pivot = new THREE.Group()
  pivot.add(inner)
  pivot.rotation.z = Math.PI
  // Rotation combinée : (x, y, z) → (−x, z, y). L'écran regarde vers +Z, les broches sont en bas.
  // Normalisation par Box3 : l'écran fait 4 unités de large, son centre est placé sur LCD_CENTER.
  const normalized = normalizeModel(pivot, { target: 4.0, mode: 'width', center: true })
  const g = new THREE.Group()
  g.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z)
  g.add(normalized)
  prepareModel(g, maxAniso)
  return g
}

async function buildRealBreadboard(bbTex, maxAniso) {
  const model = await loadModel('breadboard')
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
    mat.roughness = 0.8
    mat.metalness = 0
    mat.needsUpdate = true
    g.add(m)
  }
  // Normalisation Box3 : même emprise que la plaque procédurale (8,25 × 2,75) ; épaisseur 0,22 pour garder les fils alignés.
  const fitted = normalizeModel(g, { target: { width: 8.25, height: 0.22, depth: 2.75 }, sitOnGround: true })
  fitted.position.set(BB.x, 0, BB.z)
  prepareModel(fitted, maxAniso)
  return fitted
}

// LED réelles (through-hole-leds.glb) : la lentille de chaque couleur est recentrée, puis posée sur deux pattes en étain.
const LED_SCENE = [
  [0.3, 'LED_Green', null],
  [1.05, 'LED_Off_Yellow', { color: 0xffd23a, emissive: 0xe0a008, emissiveIntensity: 0.85 }],
  [2.05, 'LED_Red', null],
]
async function buildRealLeds(maxAniso) {
  const model = await loadModel('leds')
  const lens = {}
  model.traverse((o) => {
    if (o.isMesh && o.material && /^LED_/.test(o.material.name) && !lens[o.material.name]) lens[o.material.name] = o
  })
  const g = new THREE.Group()
  for (const [x, matName, tweak] of LED_SCENE) {
    const src = lens[matName]
    if (!src) throw new Error(`LED introuvable : ${matName}`)
    const geo = src.geometry.clone()
    geo.computeBoundingBox()
    const bb = geo.boundingBox
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2)
    geo.scale(50, 50, 50) // 1 unité = 2 cm
    const mat = src.material.clone()
    mat.roughness = 0.22
    mat.emissiveIntensity = tweak ? tweak.emissiveIntensity : 0.62
    if (tweak) {
      mat.color.setHex(tweak.color)
      mat.emissive.setHex(tweak.emissive)
    }
    // Un groupe par LED, posé à la même origine que la LED procédurale (x, 0, 0.82).
    const led = new THREE.Group()
    led.position.set(x, 0, 0.82)
    led.add(mesh(geo, mat, 0, 0.34, 0))
    for (const s of [-1, 1]) {
      led.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 10), MAT.metal, s * 0.0635, 0.22, 0))
    }
    g.add(led)
  }
  prepareModel(g, maxAniso)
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

// Un fil qui arrive sur un trou de la breadboard y descend à la verticale (au lieu de s'arrêter dessus).
function plugBreadboard(points) {
  const pts = points.map((p) => [p[0], p[1], p[2]])
  const plug = (idx, at) => {
    const p = pts[idx]
    // Seuls les points d'arrivée des fils dans la breadboard sont à y = 0,24 (trous des rails).
    if (!(p[1] > 0.12 && p[1] <= 0.26)) return
    p[1] = 0.155 // sous la surface de la plaque (0,22) : le fil entre dans le trou
    pts.splice(at, 0, [p[0], 0.42, p[2]])
  }
  plug(pts.length - 1, pts.length - 1)
  plug(0, 1)
  return pts
}

const WIRE_RADIUS = 0.044
const WIRE_COUNT = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count)

function buildWire(colorHex, points, stepIndex, software) {
  const pts = plugBreadboard(points)
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)
  const segs = Math.max(software ? 12 : 26, Math.round(curve.getLength() * (software ? 5 : 8)))
  const geo = new THREE.TubeGeometry(curve, segs, WIRE_RADIUS, software ? 6 : 10, false)
  // Rendu logiciel : matériau Lambert (léger) créé d'emblée pour que userData.materials reste
  // la référence utilisée par setWireGlow (l'opacité des fils hors étape passe à 0,22).
  const material = software
    ? new THREE.MeshLambertMaterial({ color: colorHex, transparent: true, opacity: 1 })
    : new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 1 })
  const group = new THREE.Group()
  const tube = new THREE.Mesh(geo, material)
  tube.castShadow = true
  tube.renderOrder = 1
  group.add(tube)

  // Halo lumineux, visible seulement pour les fils de l'étape en cours.
  const baseColor = new THREE.Color(colorHex)
  const glowMat = new THREE.MeshBasicMaterial({
    color: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.3),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  })
  const glowGeo = new THREE.TubeGeometry(curve, software ? Math.max(8, Math.round(segs * 0.7)) : segs, WIRE_RADIUS + 0.042, software ? 4 : 7, false)
  const glow = new THREE.Mesh(glowGeo, glowMat)
  glow.visible = false
  glow.renderOrder = 2
  glow.userData.noWireframe = true
  group.add(glow)

  // Embouts : manchon de connecteur et pastille à chaque bout, pour bien voir où le fil se branche.
  const endGeo = wireEndGeometry(software)
  const up = new THREE.Vector3(0, 1, 0)
  const endPartsOf = (atStart) => {
    const p = atStart ? pts[0] : pts[pts.length - 1]
    const dir = curve.getTangentAt(atStart ? 0 : 1).normalize()
    if (!atStart) dir.negate()
    const conn = new THREE.Mesh(endGeo, material)
    conn.position.set(...p)
    conn.quaternion.setFromUnitVectors(up, dir)
    conn.castShadow = true
    group.add(conn)
    return [conn]
  }
  const startParts = endPartsOf(true)
  const endParts = endPartsOf(false)

  group.userData = {
    step: stepIndex,
    materials: [material],
    baseColor,
    curve,
    pts: pts.map((p) => new THREE.Vector3(...p)),
    tubes: [geo, glowGeo],
    glow,
    glowMat,
    startParts,
    endParts,
  }
  return group
}

// Chaque fil est rattaché à une étape par son identifiant (data.js) : si les étapes changent, les fils suivent.
function buildWires(software, si) {
  const wires = []
  const add = (stepId, color, pts) => wires.push(buildWire(WIRE[color], pts, si(stepId), software))
  // Arrivée sur une broche Arduino : le fil passe au-dessus de la barrette puis entre à la verticale dans la prise.
  const overPin = (p) => [[p[0], 0.86, p[2] - 0.17], [p[0], 0.9, p[2]]]
  // Départ d'une broche du LCD : on descend devant l'écran puis on passe sous la carte (y < 0,45).
  const under = (p, xRail, zRail) => route(p, [[p[0], 0.3, -0.1], [xRail, 0.26, -0.62]], [xRail, 0.24, zRail])

  // Alimentation de la breadboard : 5 V puis GND.
  // Les deux fils sortent par l'avant de l'Arduino, contournent son bord droit sans le toucher,
  // puis longent la marge gauche de la breadboard (entre la carte et le potentiomètre) jusqu'aux rails.
  add('alim-5v', 'red', route(P5V, [[P5V[0], 0.86, P5V[2]], [P5V[0] + 0.05, 0.98, 1.64], [-3.85, 0.94, 2.0], [-3.08, 0.88, 1.96], [-2.74, 0.82, 1.82], [-2.74, 0.72, 1.25], [-2.74, 0.66, 0.15], [-2.74, 0.6, -0.9], [-2.74, 0.56, -1.34], [colX(0), 0.5, -1.26]], [colX(0), 0.24, RAIL.topPlus]))
  add('alim-gnd', 'black', route(PGND, [[PGND[0], 0.86, PGND[2]], [PGND[0] + 0.04, 1.0, 1.62], [-3.9, 1.02, 1.82], [-3.1, 0.94, 1.8], [-2.57, 0.84, 1.7], [-2.57, 0.72, 1.2], [-2.57, 0.66, 0.15], [-2.57, 0.6, -0.85], [-2.57, 0.56, -1.28], [colX(0), 0.5, -1.14]], [colX(0), 0.24, RAIL.topMinus]))

  // Écran LCD : alimentation, contraste et rétroéclairage
  add('lcd-alim', 'black', under(lcdPin(1), colX(14), RAIL.topMinus))
  add('lcd-alim', 'red', under(lcdPin(2), colX(13), RAIL.topPlus))
  // Potentiomètre : les fils se plantent dans la même colonne, rangée f, juste devant le boîtier
  // (les trous f à j d'une colonne sont reliés à la patte en rangée h), puis contournent le boîtier
  // et passent sous l'écran sans jamais le toucher.
  const POT_ROW = 0.42 // rangée f, devant le potentiomètre (rangée h)
  add('lcd-v0', 'yellow', route(lcdPin(3), [[lcdPin(3)[0], 0.3, -0.1], [0.3, 0.3, 0.25], [-1.5, 0.42, 0.3]], [colX(1), 0.24, POT_ROW]))
  add('lcd-pot-rails', 'red', route([colX(0), 0.24, POT_ROW], [[colX(0), 0.5, 0.3], [colX(0), 0.55, -0.4]], [colX(0), 0.24, RAIL.topPlus]))
  add('lcd-pot-rails', 'black', route([colX(2), 0.24, POT_ROW], [[colX(2), 0.32, 0.2], [colX(2), 0.27, -0.45], [colX(2), 0.27, -0.8]], [colX(2), 0.24, RAIL.topMinus]))
  add('lcd-rw', 'black', under(lcdPin(5), colX(12), RAIL.topMinus))
  add('lcd-a', 'red', route(lcdPin(15), [[lcdPin(15)[0], 0.3, -0.1], [0.5, 0.3, -0.2], [1.35, 0.3, -0.56]], [1.55, 0.3, -0.48]))
  add('lcd-a', 'red', arc([1.55, 0.3, 0.04], [1.55, 0.24, RAIL.botPlus]))
  add('lcd-k', 'black', under(lcdPin(16), colX(7), RAIL.topMinus))

  // Écran LCD : bus de données 4 bits
  const lcdData = [['lcd-rs', 4, 7, 'yellow'], ['lcd-en', 6, 8, 'orange'], ['lcd-d4', 11, 9, 'blue'], ['lcd-d5', 12, 10, 'green'], ['lcd-d6', 13, 11, 'white'], ['lcd-d7', 14, 12, 'yellow']]
  lcdData.forEach(([stepId, pin, d, color], i) => {
    const p0 = lcdPin(pin)
    const p1 = dPin(d)
    const zBack = -1.42 - i * 0.055
    add(stepId, color, route(p0, [[p0[0], 0.3, -0.1], [p0[0], 0.3, -0.82], [p0[0], 0.3, zBack], [(p0[0] + p1[0]) / 2, 0.34 + i * 0.012, zBack - 0.1], [p1[0], 0.3, zBack], ...overPin(p1)], p1))
  })

  // DHT11 : les fils sortent vers l'avant de la carte, puis contournent son bord sans le toucher.
  add('dht-alim', 'red', route([2.3, 0.3, -0.02], [[2.3, 0.3, 0.14], [1.85, 0.3, 0.14], [1.85, 0.34, -0.86]], [colX(18), 0.24, RAIL.topPlus]))
  add('dht-data', 'yellow', route([2.55, 0.3, -0.02], [[2.55, 0.3, 0.14], [1.98, 0.3, 0.14], [1.98, 0.32, -1.46], [-1.4, 0.38, -1.64], [-4.3, 0.36, -1.5], ...overPin(dPin(2))], dPin(2)))
  add('dht-alim', 'black', route([2.8, 0.3, -0.02], [[2.8, 0.3, 0.14], [3.2, 0.3, 0.14], [3.2, 0.34, -0.8]], [colX(20), 0.24, RAIL.topMinus]))

  // HC-SR04
  add('hcsr-alim', 'red', route([3.8, 0.3, 0.34], [[3.5, 0.4, 0.28], [3.5, 0.52, -0.6], [3.8, 0.36, -0.98]], [colX(24), 0.24, RAIL.topPlus]))
  add('hcsr-trig', 'yellow', route([4.05, 0.3, 0.34], [[4.05, 0.32, -0.2], [4.05, 0.34, -1.5], [0, 0.4, -1.72], [-4.1, 0.36, -1.56], ...overPin(dPin(3))], dPin(3)))
  add('hcsr-echo', 'blue', route([4.3, 0.3, 0.34], [[4.3, 0.3, -0.25], [4.3, 0.3, -1.58], [0, 0.35, -1.8], [-4.0, 0.32, -1.64], ...overPin(dPin(4))], dPin(4)))
  add('hcsr-alim', 'black', arc([4.55, 0.3, 0.34], [colX(27), 0.24, RAIL.botMinus]))

  // LED de diagnostic et résistances
  const leds = [[0.3, 5, 'green', 'verte'], [1.05, 6, 'yellow', 'jaune'], [2.05, 13, 'red', 'rouge']]
  leds.forEach(([x, d, color, name], i) => {
    const stepId = `led-${name}-fils`
    const rLeft = [x - 0.29, 0.3, 0.5]
    const rRight = [x + 0.29, 0.3, 0.5]
    const anode = [x - 0.0635, 0.3, 0.82]
    const cathode = [x + 0.0635, 0.3, 0.82]
    add(stepId, color, route(dPin(d), [[dPin(d)[0], 0.88, dPin(d)[2]], [dPin(d)[0], 0.96, -1.22], [rLeft[0], 0.34, -1.5 - i * 0.05], [rLeft[0], 0.3, -0.9], [rLeft[0], 0.3, 0.1]], rLeft))
    // Résistance → anode : le fil reste bas sous la LED, puis remonte sur la patte (la lentille commence à y = 0,34).
    add(stepId, color, route(rRight, [[x + 0.27, 0.27, 0.62], [x + 0.12, 0.26, 0.73], [x - 0.0635, 0.27, 0.79]], anode))
    // Cathode → rail : le fil part vers l'avant sous la lentille, puis remonte une fois dégagé.
    add(stepId, 'black', route(cathode, [[x + 0.0635, 0.28, 0.99], [x + 0.0635, 0.42, 1.16]], [cathode[0], 0.24, RAIL.botMinus]))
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

const V_ALIM = { pos: [-2.2, 5.0, 10.6], target: [-2.6, 0.5, 0.2] }
const V_LCD = { pos: [0.2, 4.0, 8.6], target: [-0.5, 1.0, -0.2] }
const V_BUS = { pos: [-1.4, 4.2, 9.0], target: [-1.8, 0.8, -0.4] }
const V_DHT = { pos: [4.6, 3.8, 8.2], target: [2.0, 0.6, -0.1] }
const V_HCSR = { pos: [7.2, 4.2, 8.6], target: [3.2, 0.8, 0.1] }
const V_LEDS = { pos: [1.8, 4.8, 9.8], target: [1.2, 0.4, 0.6] }
const V_CODE = { pos: [-4.2, 4.4, 10.4], target: [-2.8, 0.5, 0.2] }

// Vue de caméra et légendes par identifiant d'étape (data.js).
const STEP_VIEWS = {
  preparer: VIEWS.hero,
  'alim-5v': V_ALIM,
  'alim-gnd': V_ALIM,
  'lcd-poser': V_LCD,
  'lcd-pot': V_LCD,
  'lcd-alim': V_LCD,
  'lcd-v0': V_LCD,
  'lcd-pot-rails': V_LCD,
  'lcd-rw': V_LCD,
  'lcd-res': V_LCD,
  'lcd-a': V_LCD,
  'lcd-k': V_LCD,
  'lcd-rs': V_BUS,
  'lcd-en': V_BUS,
  'lcd-d4': V_BUS,
  'lcd-d5': V_BUS,
  'lcd-d6': V_BUS,
  'lcd-d7': V_BUS,
  'dht-poser': V_DHT,
  'dht-alim': V_DHT,
  'dht-data': V_DHT,
  'hcsr-poser': V_HCSR,
  'hcsr-alim': V_HCSR,
  'hcsr-trig': V_HCSR,
  'hcsr-echo': V_HCSR,
  'led-verte': V_LEDS,
  'led-verte-fils': V_LEDS,
  'led-jaune': V_LEDS,
  'led-jaune-fils': V_LEDS,
  'led-rouge': V_LEDS,
  'led-rouge-fils': V_LEDS,
  code: V_CODE,
  test: VIEWS.hero,
}

const CALLOUTS = [
  ['preparer', 'Arduino Uno', [-4.55, 0.95, 0.2]],
  ['preparer', 'Breadboard 830', [2.9, 0.55, 1.05]],
  ['alim-5v', '5V', [PWR_X[4], 1.0, 1.405]],
  ['alim-5v', 'Rail + · colonne 1', [-2.2, 0.55, -1.04]],
  ['alim-gnd', 'GND', [PWR_X[5], 1.3, 1.405]],
  ['alim-gnd', 'Rail − · colonne 1', [-2.2, 0.4, -0.88]],
  ['lcd-poser', 'LCD 1602', [-0.1, 2.45, -0.5]],
  ['lcd-poser', 'Broche 1 · VSS', [1.4375, 0.8, -0.17]],
  ['lcd-poser', 'Broche 16 · K', [-0.475, 0.8, -0.17]],
  ['lcd-pot', 'Potentiomètre', [-1.95, 0.95, 0.74]],
  ['lcd-v0', 'Patte du milieu · V0', [-1.95, 1.05, 0.74]],
  ['lcd-res', 'Résistance 220 Ω', [1.55, 0.62, -0.25]],
  ['lcd-rs', 'Bus 4 bits → D7–D12', [-0.1, 2.45, -0.5]],
  ['lcd-rs', 'Arduino D7 → D12', [-3.6, 1.0, -1.0]],
  ['dht-poser', 'DHT11', [2.55, 1.3, -0.35]],
  ['dht-data', 'DATA → D2', [2.55, 0.6, -0.02]],
  ['hcsr-poser', 'HC-SR04', [4.175, 1.9, 0.34]],
  ['hcsr-trig', 'TRIG → D3', [4.05, 0.7, 0.5]],
  ['hcsr-echo', 'ECHO → D4', [4.3, 0.7, 0.5]],
  ['led-verte', 'LED verte · D5', [0.3, 0.9, 0.82]],
  ['led-jaune', 'LED jaune · D6', [1.05, 0.9, 0.82]],
  ['led-rouge', 'LED rouge · D13', [2.05, 0.9, 0.82]],
  ['code', 'USB → PC', [-5.75, 1.0, -0.5]],
  ['code', 'Code téléversé', [-4.55, 0.95, 0.2]],
  ['test', 'Écran LCD', [-0.1, 2.45, -0.5]],
  ['test', 'HC-SR04', [4.175, 1.9, 0.34]],
  ['test', 'LEDs', [1.05, 0.9, 0.82]],
]

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t) => {
  const c = 1.5
  const u = t - 1
  return 1 + (c + 1) * u * u * u + c * u * u
}

function themeIsDark() {
  return typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'
}

// Fond de scène et tapis de travail selon le thème clair / sombre (atelier de nuit).
const THEME_BG = { light: 0xefebe4, dark: 0x0b1411 }
// Éclairage par thème : le clair reste lumineux, la nuit tamise et réchauffe la lampe.
const THEME_LIGHTS = {
  light: { hemi: 0.56, key: 2.42, fill: 0.45, rim: 0.55, rimColor: 0xdfe9ff, env: 0.82, exposure: 1.03 },
  dark: { hemi: 0.44, key: 2.15, fill: 0.3, rim: 0.85, rimColor: 0xbfe0ff, env: 0.62, exposure: 0.96 },
}

// Cède le fil principal entre deux étapes de construction : l'interface reste réactive
// (onglets, défilement, clic sur une autre vue) pendant que la scène 3D se prépare.
const yieldToMain = () => new Promise((resolve) => setTimeout(resolve, 0))

export async function createScene({ container, calloutLayer, steps, onFirstFrame, onContextLost, onWiringState, showAll = false, isCancelled }) {
  const cancelled = () => (typeof isCancelled === 'function' ? Boolean(isCancelled()) : false)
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
  // Rendu logiciel (SwiftShader, WARP, Basic Render Driver…) : même qualité d'image qu'un GPU,
  // mais résolution réduite pendant les mouvements puis affinée dès que la caméra se pose.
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

  // Compte à rebours lancé dès le début : laisse la vue (guide / aperçu) finir sa première peinture
  // pendant que la scène se construit et compile ses shaders, sans temps mort supplémentaire.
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

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (onContextLost) onContextLost()
  })

  const scene = new THREE.Scene()
  const startDark = themeIsDark()
  scene.background = new THREE.Color(startDark ? THEME_BG.dark : THEME_BG.light)
  scene.fog = new THREE.Fog(startDark ? THEME_BG.dark : THEME_BG.light, 22, 42)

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
  controls.autoRotateSpeed = 1.35
  controls.target.set(...VIEWS.hero.target)

  // Environnement PBR : HDRI studio (RGBELoader + PMREMGenerator) avec repli immédiat, identique GPU / rendu logiciel.
  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Environnement PBR : HDRI déjà décodé (préchargé) → conversion directe, sans repli coûteux.
  // En rendu logiciel, aucun PMREM : les lumières directes sont renforcées à la place.
  env = createStudioEnvironment(renderer, scene, { intensity: ENV_INTENSITY.guide, skip: software })
  const hemi = new THREE.HemisphereLight(0xfff6e8, 0x9a8a76, 0.62)
  scene.add(hemi)
  const key = new THREE.DirectionalLight(0xfff0dc, 2.5)
  key.position.set(5, 11, 8)
  key.castShadow = !software
  key.shadow.mapSize.set(software ? 512 : 2048, software ? 512 : 2048)
  key.shadow.camera.left = -9
  key.shadow.camera.right = 9
  key.shadow.camera.top = 9
  key.shadow.camera.bottom = -9
  key.shadow.camera.near = 1
  key.shadow.camera.far = 32
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.45)
  fill.position.set(-8, 6, -7)
  scene.add(fill)
  // Contre-jour : détache les bords des composants du fond clair.
  const rim = new THREE.DirectionalLight(0xdfe9ff, 0.55)
  rim.position.set(-4, 5, -10)
  scene.add(rim)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Tapis de travail : version papier claire et version nuit quadrillée, prêtes toutes les deux.
  const tableTexLight = sharedTexture('table', tableTexture)
  const tableTexDark = sharedTexture('table-dark', tableTextureDark)
  const tableAniso = Math.min(software ? 1 : 8, caps.maxAniso)
  tableTexLight.anisotropy = tableAniso
  tableTexDark.anisotropy = tableAniso
  MAT.table.map = startDark ? tableTexDark : tableTexLight
  MAT.table.color.setHex(0xffffff)
  MAT.table.roughness = 0.9
  MAT.table.metalness = 0.02
  MAT.table.needsUpdate = true
  const table = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), MAT.table)
  table.rotation.x = -Math.PI / 2
  table.receiveShadow = true
  table.userData.noWireframe = true
  scene.add(table)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Textures et pièces
  const bbTex = sharedTexture('breadboard', () => breadboardTexture(software))
  const unoTex = sharedTexture('arduino', arduinoTexture)
  const lcdTex = sharedTexture('lcd', lcdTexture)
  const maxAniso = Math.min(software ? 1 : 16, caps.maxAniso)
  for (const tex of [bbTex, unoTex, lcdTex]) tex.anisotropy = maxAniso

  // LED procédurales : affichage immédiat, remplacées par les LED réelles au chargement.
  const leds = new THREE.Group()
  for (const [x, color] of [[0.3, 0x3fbf6a], [1.05, 0xf2c230], [2.05, 0xe2483d]]) {
    const led = buildLed(color)
    led.position.set(x, 0, 0.82)
    leds.add(led)
  }

  // Pièces procédurales : affichage immédiat, puis remplacées par les modèles réels dès qu'ils sont prêts.
  const parts = {
    breadboard: buildBreadboard(bbTex),
    arduino: buildArduino(unoTex),
    lcd: buildLCD(),
    leds,
  }
  for (const p of Object.values(parts)) scene.add(p)

  // Écran LCD dynamique, posé devant le module (procédural ou réel), avec vitre brillante.
  const lcdScreenMat = software
    ? new THREE.MeshStandardMaterial({ map: lcdTex, emissive: 0xffffff, emissiveMap: lcdTex, emissiveIntensity: 0.5, roughness: 0.32, metalness: 0 })
    : new THREE.MeshPhysicalMaterial({ map: lcdTex, emissive: 0xffffff, emissiveMap: lcdTex, emissiveIntensity: 0.32, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 })
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), lcdScreenMat)
  lcdScreen.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z)
  lcdScreen.userData.noWireframe = true
  scene.add(lcdScreen)
  const lcdGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.24, 0.94),
    software
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false, toneMapped: false })
      : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.07, depthWrite: false }),
  )
  lcdGlass.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z + 0.006)
  lcdGlass.userData.noWireframe = true
  scene.add(lcdGlass)

  const pot = buildPot()
  pot.position.set(-1.95, 0, 0.74)
  scene.add(pot)
  const dht = buildDht()
  dht.position.set(2.55, 0, -0.35)
  scene.add(dht)
  const hcsr = buildHcsr()
  hcsr.position.set(4.175, 0, 0.34)
  scene.add(hcsr)
  const lcdStand = buildLcdStand()
  scene.add(lcdStand)
  const ledResistors = []
  for (const x of [0.3, 1.05, 2.05]) {
    const r = buildResistor()
    r.position.set(x, 0.3, 0.5)
    scene.add(r)
    ledResistors.push(r)
  }
  const rLcd = buildResistor()
  rLcd.position.set(1.55, 0.3, -0.25)
  rLcd.rotation.y = Math.PI / 2
  scene.add(rLcd)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Chaque fil, pièce et légende est rattaché à une étape par son identifiant (data.js).
  const stepIndexById = Object.fromEntries(steps.map((s, i) => [s.id, i]))
  const si = (id) => {
    const i = stepIndexById[id]
    if (i === undefined) console.warn(`Étape inconnue pour le fil : ${id}`)
    return i ?? 0
  }

  const wires = buildWires(software, si)
  for (const w of wires) scene.add(w)

  // Pointe lumineuse qui parcourt le fil pendant l'animation de branchement.
  const tipHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe7a3, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }),
  )
  const tipCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff8e2, toneMapped: false }))
  tipHalo.renderOrder = 3
  tipCore.renderOrder = 4
  tipHalo.userData.noWireframe = true
  tipCore.userData.noWireframe = true
  const tip = new THREE.Group()
  tip.add(tipHalo, tipCore)
  tip.visible = false
  scene.add(tip)

  // Anneau orange qui entoure la broche ou le trou exact à brancher pendant l'animation.
  const spot = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.016, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8552c, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }),
  )
  spot.renderOrder = 5
  spot.visible = false
  spot.userData.noWireframe = true
  scene.add(spot)

  // Légendes HTML projetées sur la scène
  const callouts = CALLOUTS.map(([step, label, pos]) => {
    const el = document.createElement('div')
    el.className = 'cad-callout'
    el.innerHTML = `<span class="cad-callout__label">${label}</span><span class="cad-callout__line"></span><span class="cad-callout__dot"></span>`
    if (calloutLayer) calloutLayer.appendChild(el)
    return { step, pos: new THREE.Vector3(...pos), el }
  })
  createdCallouts.push(...callouts.map((c) => c.el))

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // État et animation : rendu à la demande, uniquement quand quelque chose change.
  let currentStep = 0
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

  // Montage progressif : chaque pièce n'apparaît qu'à partir de l'étape où elle est nécessaire.
  // Les étapes viennent de data.js (step.parts) : si l'ordre change, l'apparition suit.
  const stepOf = (...ids) => {
    for (let i = 0; i < steps.length; i++) if (steps[i].parts && steps[i].parts.some((p) => ids.includes(p.id))) return i
    return 0
  }
  const lcdStep = stepOf('lcd')
  const potStep = stepOf('pot')
  const resStep = stepOf('resistor')
  const dhtStep = stepOf('dht')
  const hcsrStep = stepOf('hcsr')
  // Une LED = un groupe dans parts.leds (verte, jaune, rouge) : chacune a sa propre étape.
  const ledSteps = [stepOf('led-green'), stepOf('led-yellow'), stepOf('led-red')]
  // [id, objet, étape, pivot (centre autour duquel la pièce se pose), levée à l'apparition]
  const install = [
    ['arduino', parts.arduino, stepOf('uno'), [ARDUINO.x, 0, ARDUINO.z], 0],
    ['breadboard', parts.breadboard, stepOf('breadboard'), [BB.x, 0, BB.z], 0],
    ['lcd', parts.lcd, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z], 0.9],
    ['lcdStand', lcdStand, lcdStep, [LCD_CENTER.x + 0.48, 0.34, LCD_CENTER.z + 0.33], 0.9],
    ['lcdScreen', lcdScreen, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z], 0.9],
    ['lcdGlass', lcdGlass, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z + 0.006], 0.9],
    ['pot', pot, potStep, [-1.95, 0.12, 0.74], 0.7],
    ['rLcd', rLcd, resStep, [1.55, 0.3, -0.25], 0.5],
    ['dht', dht, dhtStep, [2.55, 0.18, -0.35], 0.8],
    ['hcsr', hcsr, hcsrStep, [4.175, 0.22, 0.34], 0.8],
    ...leds.children.map((led, i) => [`led${i}`, led, ledSteps[i], [led.position.x, 0.42, 0.82], 0.45]),
    ...ledResistors.map((r, i) => [`r${i}`, r, ledSteps[i], [r.position.x, 0.3, 0.5], 0.4]),
  ].map(([id, obj, step, pivot, lift]) => ({
    id,
    obj,
    step,
    pivot: new THREE.Vector3(...pivot),
    lift,
    base: obj.position.clone(),
    shown: true,
    active: false,
    t: 0,
    dur: 0.5,
  }))

  // Pose une pièce en cours d'apparition : elle descend du dessus et grossit jusqu'à sa place (k = 0 → 1).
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
          // Léger décalage entre les pièces d'une même étape (0,3 s maximum pour finir avant la caméra).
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
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
          if (m[k] && !SHARED_TEXTURE_SET.has(m[k])) m[k].dispose()
        }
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
    if (software) simplifyMaterials(real, THREE, { lambert: true })
    parts[key] = real
    scene.add(real)
    if (wireframe) {
      real.traverse((o) => {
        if (!o.isMesh) return
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
      })
    }
    // La pièce réelle prend le relais dans le montage progressif (même étape, même pivot).
    const bind = (inst, obj) => {
      inst.obj = obj
      inst.base.copy(obj.position)
      if (inst.active) {
        inst.active = false
        obj.scale.setScalar(1)
        obj.position.copy(inst.base)
      } else if (!inst.shown) {
        obj.visible = false
      }
    }
    const inst = install.find((it) => it.id === key)
    if (inst) bind(inst, real)
    else if (key === 'leds' && real.children.length === 3) {
      // Le groupe réel contient trois LED (verte, jaune, rouge), comme le groupe procédural.
      for (let i = 0; i < 3; i++) {
        const ledInst = install.find((it) => it.id === `led${i}`)
        if (ledInst) bind(ledInst, real.children[i])
      }
    }
    dirty = true
    if (!software) renderer.shadowMap.needsUpdate = true
    schedule()
  }

  // Chargement automatique des modèles réels ; en cas d'échec, la pièce procédurale reste affichée.
  const realModelsReady = Promise.allSettled([
    buildRealBreadboard(bbTex, maxAniso).then((m) => swapPart('breadboard', m)),
    buildRealArduino(maxAniso).then((m) => swapPart('arduino', m)),
    buildRealLCD(maxAniso).then((m) => swapPart('lcd', m)),
    buildRealLeds(maxAniso).then((m) => swapPart('leds', m)),
  ])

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
    if (MAT.table.map !== nextTex) {
      MAT.table.map = nextTex
      MAT.table.needsUpdate = true
    }
    MAT.table.color.setHex(0xffffff)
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

  function animateCamera(view, dur = 0.9) {
    quality.noteMotion()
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
  controls.addEventListener('change', schedule)

  /* ---------- Animation de branchement : zoom sur les broches et tracé du fil ---------- */
  const W_CLOSE = new THREE.Vector3(0.56, 1.46, 1.3)
  const WIRE_MIN_DISTANCE = controls.minDistance
  const tmpPos = new THREE.Vector3()

  // Place l'anneau-repère face à la caméra, juste devant le point visé.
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

  // Chaque fil de l'étape est tracé progressivement, l'un après l'autre : on voit d'où il part et où il arrive.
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
      // Le connecteur de départ éclot puis pulse brièvement ; celui d'arrivée se pose quand le fil arrive.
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
      for (const it of a.items) {
        const w = it.w
        w.visible = true
        resetWireAnimState(w)
        setWiringProgress(w, 1)
        setWireGlow(w, true)
      }
      wireIn = null
      tip.visible = false
    }
  }

  // Arrête l'animation en cours et remet les fils dans l'état de l'étape.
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
    quality.noteMotion()
    const main = list[0]
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    const home = STEP_VIEWS[stepId] || VIEWS.hero
    for (const w of list) {
      w.visible = true
      resetWireAnimState(w)
      setWireGlow(w, true)
      setWiringProgress(w, 0)
    }
    controls.minDistance = 0.7
    const pts = main.userData.pts
    // Pour un trou de breadboard, on vise la surface de la plaque ; sinon le bout de la broche.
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
    // Dès le début du zoom, la pointe lumineuse et l'anneau montrent le point exact de départ.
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
      // Temps d'arrêt sur la broche de départ : l'anneau et la pointe pulsent sur le point exact.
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
      // La caméra suit exactement la pointe lumineuse le long du fil.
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

  let stepInit = false
  function setStep(index) {
    const next = Math.max(0, Math.min(steps.length - 1, index))
    const prev = currentStep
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
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === stepId)
    setInstalled(currentStep, forward ? prev : -1)
    animateCamera(STEP_VIEWS[stepId] || VIEWS.hero)
    const incoming = wires.filter((w) => w.userData.step === currentStep)
    if (incoming.length) startWireIn(incoming)
    dirty = true
    schedule()
  }

  const proj = new THREE.Vector3()
  let viewW = 0
  let viewH = 0
  function updateCallouts() {
    if (!calloutsVisible) return
    const w = viewW || container.clientWidth
    const h = viewH || container.clientHeight
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    for (const c of callouts) {
      if (c.step !== stepId) continue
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
      // L'animation de branchement suit le temps réel, même si l'image est lente (rendu logiciel).
      updateWiring(Math.min(0.25, rawDt))
      needsRender = true
      animating = true
    }
    if (wireIn) {
      // Les fils de la nouvelle étape se branchent tout seuls à l'arrivée sur l'étape.
      updateWireIn(Math.min(0.25, rawDt))
      needsRender = true
      animating = true
    }
    const moved = controls.update()
    if (moved) needsRender = true
    const pop = updatePops(dt)
    if (pop.changed) needsRender = true
    if (pop.active) popPending = true
    else if (popPending) {
      // Ombres recalculées une seule fois, à la fin de la pose des pièces (au lieu de chaque image).
      popPending = false
      if (!software) renderer.shadowMap.needsUpdate = true
    }
    const busy = animating || moved || pop.active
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
    // Garde le montage entier visible sur les écrans étroits
    const baseAspect = 1.3
    const baseHalf = Math.tan(THREE.MathUtils.degToRad(19))
    camera.fov = camera.aspect >= baseAspect ? 38 : Math.min(62, THREE.MathUtils.radToDeg(2 * Math.atan((baseHalf * baseAspect) / camera.aspect)))
    camera.updateProjectionMatrix()
    dirty = true
    schedule()
  }
  // Prépare l'environnement et compile les shaders pendant que la vue se peint : les liaisons
  // de programmes se font en parallèle (KHR_parallel_shader_compile) sans bloquer l'interface.
  // Rendu logiciel : matériaux clearcoat/physiques remplacés par des MeshStandardMaterial.
  if (software) {
    simplifyMaterials(scene, THREE, { lambert: true })
    // Le tapis a été converti en Lambert : applyThemeColors doit piloter le matériau réellement rendu.
    MAT.table = table.material
  }
  if (cancelled()) return abortPartial()
  await env.ready
  if (cancelled()) return abortPartial()
  // Les modèles GLB remplacent les replis procéduraux avant la compilation : leurs matériaux
  // sont compilés avec les autres et la première image montre déjà les modèles réels.
  // En rendu logiciel, on n'attend pas les GLB : la scène s'affiche tout de suite avec les replis
  // (déjà détaillés), puis les modèles réels arrivent sans bloquer la première image.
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

  // API publique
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
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    animateCamera(STEP_VIEWS[stepId] || VIEWS.hero)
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
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === stepId)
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
    controls.dispose()
    env.dispose()
    for (const p of Object.values(parts)) disposeObject(p, true)
    disposeObject(lcdScreen, true)
    for (const c of callouts) c.el.remove()
    try {
      renderer.dispose()
      // Libère tout de suite la mémoire GPU et le contexte WebGL (sinon les contextes s'accumulent
      // au fil des changements de guide et des ouvertures de la vue 3D).
      renderer.forceContextLoss()
    } catch {
      /* contexte déjà perdu */
    }
    renderer.domElement.remove()
  }

  // Les ombres ne sont calculées qu'une fois : la scène et la lumière sont fixes.
  canRender = true
  if (!software) renderer.shadowMap.needsUpdate = true
  schedule()

  return { setStep, setCamera, resetCamera, setAutoRotate, zoomBy, playWiring, canPlayWiring, toggleWireframe, toggleCallouts, resize, dispose, lowPower: software }
}
