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
import { buildDht, buildHcsr, buildLed, buildPot, resistorLayers } from './parts3d.js'
import { rng, grainRough, brushedRough, sharedGeo, sharedMat, sharedTex, disposeLocal, xform, instanced, mergeGeo } from './parts3d-common.js'
import { createOrbitZoom } from './orbit-zoom.js'
import { tableTexture, tableTextureDark, tableBumpTexture } from './table-texture.js'
import { createDupontEnd, buildBatteryPowerCable, preloadWireModels } from './wire-geo.js'
import { createSceneQuality } from './scene-quality.js'
import { isLowPower } from './low-power.js'
import { ISO_BASE_ASPECT, PAPER } from './iso-style.js'
import { createDemo, drawStationLcd, DEMO_FRAME_MS, DEMO_MIN_DT } from './scene-demo.js'
import { createPostFx } from './postfx.js'
import { createAnimFx } from './anim-fx.js'
import { playPlug, playPartSeat } from './sound-fx.js'

const BB = { x: 1.4, z: 0.2 }
const BB_TOP = 0.22 // surface haute de la breadboard (épaisseur 0,22)
// Grille des trous : pas réel de 2,54 mm (0,125 unité) en x ; les colonnes des fils (colX, pas
// 0,25) sont une colonne sur deux. Sans ce pas fin, les 16 broches du LCD (2,54 mm) ne peuvent
// pas entrer dans 16 trous consécutifs d'une même rangée.
const BB_HOLE_PITCH = 0.125
const BB_HOLES = 59
const BB_HOLE_X = (k) => -2.2 + k * BB_HOLE_PITCH
const ARDUINO = { x: -4.55, z: 0.2 }
// LCD 1602 (modèle GLB large de 80 mm) : 1 mm = LCD_MM unité, pour que le pas de ses 16 broches
// (2,54 mm) égale celui des trous de la breadboard (0,125).
const LCD_MM = BB_HOLE_PITCH / 2.54
const LCD_W = 80 * LCD_MM
const LCD_PIN_PITCH = 2.54 * LCD_MM // = 0,125
const LCD_PIN1_X = 1.425 // broche 1 (VSS) à droite, sur le trou k = 29
const LCD_PIN16_X = LCD_PIN1_X - 15 * LCD_PIN_PITCH // = −0,45, trou k = 14
const LCD_PIN_Z = -0.7 // rangée a (ROWS[0]) : les 16 broches entrent dans les trous de cette rangée
const LCD_HDR = { w: 2.0, h: 0.13, d: 0.13 } // barrette noire 1x16 sous le bord inférieur du PCB
const LCD_PIN_TIP = 0.172 // pointe de la broche au fond du trou (surface de la plaque : 0,22)
const LCD_PIN_TOP = 0.4 // haut de la tige, au-dessus du header
// Le bas du PCB (raw z = −18 mm) entre de 0,015 dans le haut du header, lui-même posé à ras de la
// breadboard : aucun jour entre PCB, header et plaque. Centre déduit pour que la broche 1 tombe
// sur LCD_PIN1_X (et la broche 16 sur LCD_PIN16_X).
const LCD_CENTER = { x: LCD_PIN16_X + 7.37 * LCD_MM, y: BB_TOP + LCD_HDR.h - 0.015 + 18 * LCD_MM, z: -0.5 }
// Plan de l'écran dynamique : juste devant la vitre du module (raw y = 13,1 mm → face avant).
const LCD_SCREEN_Z = LCD_CENTER.z + 6.55 * LCD_MM + 0.021
const RAIL = { topPlus: -1.04, topMinus: -0.88, botPlus: 1.28, botMinus: 1.44 }
const ROWS = [-0.7, -0.54, -0.38, -0.22, -0.06, 0.42, 0.58, 0.74, 0.9, 1.06]
const WIRE = { red: 0xc82828, black: 0x1c1f26, yellow: 0xd8a018, orange: 0xd95a16, blue: 0x2258b8, green: 0x1c8444, white: 0xdce2ea }

// Matériaux partagés : PBR établi réaliste (PCB satiné, broches métalliques 0.85/0.25, ABS mat).
const MAT = {
  gold: new THREE.MeshStandardMaterial({ color: 0xd8b254, metalness: 0.85, roughness: 0.25, envMapIntensity: 0.72 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xc8cfd6, metalness: 0.85, roughness: 0.25, roughnessMap: brushedRough(), envMapIntensity: 0.72 }),
  solder: new THREE.MeshStandardMaterial({ color: 0xdde3ea, metalness: 0.85, roughness: 0.25, envMapIntensity: 0.72 }),
  dark: new THREE.MeshPhysicalMaterial({ color: 0x161920, roughness: 0.74, metalness: 0, roughnessMap: grainRough(), clearcoat: 0.04, clearcoatRoughness: 0.55 }),
  lcdBlue: new THREE.MeshPhysicalMaterial({ color: 0x154a96, roughness: 0.46, metalness: 0.04, clearcoat: 0.22, clearcoatRoughness: 0.3 }),
  pcbTeal: new THREE.MeshPhysicalMaterial({ color: 0x0e5e7a, roughness: 0.46, metalness: 0.04, roughnessMap: grainRough(), clearcoat: 0.22, clearcoatRoughness: 0.3 }),
  capDark: new THREE.MeshPhysicalMaterial({ color: 0x1d2129, roughness: 0.72, metalness: 0, clearcoat: 0.04, clearcoatRoughness: 0.5 }),
  reset: new THREE.MeshPhysicalMaterial({ color: 0xd2cec4, roughness: 0.58, metalness: 0, clearcoat: 0.06, clearcoatRoughness: 0.45 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x0c2444, roughness: 0.75 }),
  lcdBezel: new THREE.MeshPhysicalMaterial({ color: 0x111824, roughness: 0.48, metalness: 0.2, clearcoat: 0.16, clearcoatRoughness: 0.36 }),
  breadboardBase: new THREE.MeshStandardMaterial({ color: 0xd8d1c2, roughness: 0.8, metalness: 0, roughnessMap: grainRough(), envMapIntensity: 0.35 }),
  table: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.25 }),
  ledOn: new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.95 }),
  ledL: new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 0.9 }),
}

// Matériaux de la scène : partagés (jamais libérés par disposeLocal), comme ceux de parts3d-common.
for (const m of Object.values(MAT)) m.userData.shared = true

// Appelé pendant un temps mort : les modèles GLB sont déjà en cache à l'ouverture du guide.
let warmScheduled = false
export function preloadScene() {
  preloadModels(['uno', 'breadboard', 'lcd', 'led-red', 'led-green', 'led-yellow', 'dupont', 'battery-9v'])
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
  // 2048 × 664 dans tous les modes (trous et repères nets même de près, y compris en rendu logiciel).
  const K = 2
  return canvasTexture(1024 * K, 332 * K, (ctx, W, H) => {
    // Mappage UV réel du GLB : u = (x + 4,13) / 8,26 et v = (z + 1,37) / 2,74, inversé sur le canevas.
    // Les trous dessinés coïncident ainsi avec les points d'arrivée des fils (colX, RAIL, ROWS).
    const X = (wx) => ((wx - BB.x + 4.13) / 8.26) * W
    const Y = (wz) => ((1.37 - (wz - BB.z)) / 2.74) * H
    ctx.fillStyle = '#ddd6c5'
    ctx.fillRect(0, 0, W, H)
    // grain du plastique ABS
    const rnd = rng(17)
    for (let i = 0; i < 9000; i++) {
      const light = rnd() > 0.5
      ctx.fillStyle = light ? `rgba(255,255,255,${0.018 + rnd() * 0.025})` : `rgba(80,68,50,${0.018 + rnd() * 0.028})`
      ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 1 + rnd() * 2.5)
    }

    // Gorge centrale
    const gy0 = Math.min(Y(0.06), Y(0.34))
    const gy1 = Math.max(Y(0.06), Y(0.34))
    ctx.fillStyle = '#c4bba8'
    ctx.fillRect(0, gy0, W, gy1 - gy0)
    ctx.strokeStyle = '#a39986'
    ctx.lineWidth = 2 * K
    ctx.beginPath()
    ctx.moveTo(0, gy0)
    ctx.lineTo(W, gy0)
    ctx.moveTo(0, gy1)
    ctx.lineTo(W, gy1)
    ctx.stroke()
    ctx.strokeStyle = '#b3a996'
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
      [RAIL.topPlus, '#b83229', '+'],
      [RAIL.topMinus, '#1f53a8', '−'],
      [RAIL.botPlus, '#b83229', '+'],
      [RAIL.botMinus, '#1f53a8', '−'],
    ]
    for (const [z, color, sign] of rails) {
      const y = Y(z)
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.92
      ctx.lineWidth = 4.0 * K
      ctx.beginPath()
      ctx.moveTo(X(-2.42), y)
      ctx.lineTo(X(5.28), y)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillStyle = color
      text(sign, -2.56, z, `bold ${14 * K}px monospace`)
      text(sign, 5.34, z, `bold ${14 * K}px monospace`)
    }

    // Trous : cuvette sombre nette et chanfrein moulé haute lisibilité
    const hole = (x, y, r) => {
      const R = r * K
      ctx.fillStyle = '#928774'
      ctx.beginPath()
      ctx.arc(x, y, R, 0, Math.PI * 2)
      ctx.fill()
      const g = ctx.createRadialGradient(x - R * 0.22, y - R * 0.22, R * 0.08, x, y, R * 0.72)
      g.addColorStop(0, '#1e1a14')
      g.addColorStop(0.65, '#342e24')
      g.addColorStop(1, '#584f40')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, R * 0.68, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'
      ctx.lineWidth = 1.0 * K
      ctx.beginPath()
      ctx.arc(x, y, R * 0.84, Math.PI * 0.1, Math.PI * 0.55)
      ctx.stroke()
    }
    // Trous au pas réel de 2,54 mm (0,125) : les colonnes des fils (colX) sont une sur deux.
    for (let k = 0; k < BB_HOLES; k++) {
      const x = X(BB_HOLE_X(k))
      for (const z of [RAIL.topPlus, RAIL.topMinus, RAIL.botPlus, RAIL.botMinus]) hole(x, Y(z), 2.35)
      for (const z of ROWS) hole(x, Y(z), 2.55)
    }

    // Repères : numérotation par 5 trous, comme sur une breadboard 830 points.
    ctx.fillStyle = '#5c5344'
    for (const [k, n] of [[0, '1'], [4, '5'], [9, '10'], [14, '15'], [19, '20'], [24, '25'], [29, '30'], [34, '35'], [39, '40'], [44, '45'], [49, '50'], [54, '55']]) {
      text(n, BB_HOLE_X(k), -0.82, `bold ${8.5 * K}px monospace`)
      text(n, BB_HOLE_X(k), 1.2, `bold ${8.5 * K}px monospace`)
    }
    const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
    ROWS.forEach((z, i) => {
      text(letters[i], -2.44, z, `bold ${9.5 * K}px monospace`)
      text(letters[i], 5.24, z, `bold ${9.5 * K}px monospace`)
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

// Carte de relief de la breadboard : trous creusés, rebord moulé, gorge centrale et grain.
// Utilisée comme bumpMap (niveaux de gris) pour que les trous accrochent la lumière rasante.
function breadboardBumpTexture() {
  // Carte de relief douce (pas de sérigraphie) : 1024 × 332 suffit — 4× moins de mémoire GPU
  // que la carte de couleur 2048 × 664, sans différence visible sur les trous et la gorge.
  const K = 1
  const canvas = document.createElement('canvas')
  canvas.width = 1024 * K
  canvas.height = 332 * K
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height
  const X = (wx) => ((wx - BB.x + 4.13) / 8.26) * W
  const Y = (wz) => ((1.37 - (wz - BB.z)) / 2.74) * H
  ctx.fillStyle = '#8a8a8a'
  ctx.fillRect(0, 0, W, H)
  const rnd = rng(29)
  for (let i = 0; i < 7000; i++) {
    const v = 120 + Math.floor(rnd() * 40)
    ctx.fillStyle = `rgba(${v},${v},${v},0.25)`
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 1 + rnd() * 2.5)
  }
  // Gorge centrale : dépression à bords adoucis.
  const gy0 = Math.min(Y(0.06), Y(0.34))
  const gy1 = Math.max(Y(0.06), Y(0.34))
  const gg = ctx.createLinearGradient(0, gy0 - 6 * K, 0, gy1 + 6 * K)
  gg.addColorStop(0, 'rgba(60,60,60,0)')
  gg.addColorStop(0.06, 'rgba(60,60,60,0.85)')
  gg.addColorStop(0.94, 'rgba(60,60,60,0.85)')
  gg.addColorStop(1, 'rgba(60,60,60,0)')
  ctx.fillStyle = gg
  ctx.fillRect(0, gy0 - 6 * K, W, gy1 - gy0 + 12 * K)
  // Trous : rebord clair (plastique moulé) puis cuvette sombre.
  const hole = (x, y, r) => {
    const R = r * K
    const rim = ctx.createRadialGradient(x, y, R * 0.82, x, y, R * 1.4)
    rim.addColorStop(0, 'rgba(220,220,220,0.9)')
    rim.addColorStop(1, 'rgba(200,200,200,0)')
    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.arc(x, y, R * 1.4, 0, Math.PI * 2)
    ctx.fill()
    const g = ctx.createRadialGradient(x, y, R * 0.1, x, y, R * 0.9)
    g.addColorStop(0, '#0c0c0c')
    g.addColorStop(0.72, '#1c1c1c')
    g.addColorStop(0.9, '#3c3c3c')
    g.addColorStop(1, 'rgba(120,120,120,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, R * 0.96, 0, Math.PI * 2)
    ctx.fill()
  }
  // Même grille fine que la texture de couleur (pas 0,125) : les trous sous les 16 broches du
  // LCD et sous les fils existent aussi en relief.
  for (let k = 0; k < BB_HOLES; k++) {
    const x = X(BB_HOLE_X(k))
    for (const z of [RAIL.topPlus, RAIL.topMinus, RAIL.botPlus, RAIL.botMinus]) hole(x, Y(z), 2.3)
    for (const z of ROWS) hole(x, Y(z), 2.5)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  return tex
}

// Surface ABS mate de la breadboard : zéro vernis spéculaire excessif, relief net des trous.
function breadboardSurfaceMaterial(tex, bumpTex) {
  return new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xdad3c4,
    roughness: 0.8,
    metalness: 0,
    bumpMap: bumpTex || null,
    bumpScale: bumpTex ? 0.024 : 0,
    envMapIntensity: 0.35,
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

const STATION_LCD_DEFAULT = ['T:22.5C H:48%', 'Presence detectee']
function lcdTexture() {
  return canvasTexture(1024, 288, (ctx, W, H) => drawStationLcd(ctx, W, H, STATION_LCD_DEFAULT[0], STATION_LCD_DEFAULT[1]))
}

/* ---------- Pièces ---------- */

// Géométries de repli (remplacées par les GLB au chargement) : créées une seule fois et
// partagées entre scènes. Les barrettes, broches, pointes et perçages sont instanciés.
function buildBreadboard(tex, bumpTex) {
  const g = new THREE.Group()
  g.position.set(BB.x, 0, BB.z)
  g.add(mesh(sharedGeo('fb.bb.slab', () => new RoundedBoxGeometry(8.3, 0.22, 2.8, 3, 0.07)), MAT.breadboardBase, 0, 0.11, 0))
  const topMat = sharedMat('fb.bb.top', () => breadboardSurfaceMaterial(tex, bumpTex))
  const top = new THREE.Mesh(sharedGeo('fb.bb.topPlane', () => new THREE.PlaneGeometry(8.14, 2.64)), topMat)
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
  g.add(mesh(sharedGeo('fb.uno.pcb', () => new RoundedBoxGeometry(3.2, 0.12, 2.4, 3, 0.05)), MAT.pcbTeal, 0, 0.06, 0))
  // Face vernie (vernis époxy du masque de soudure) : reflet spéculaire et relief de la sérigraphie.
  const topMat = sharedMat(
    'fb.uno.top',
    () => new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.42, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.2 }),
  )
  const top = new THREE.Mesh(sharedGeo('fb.uno.topPlane', () => new THREE.PlaneGeometry(3.16, 2.36)), topMat)
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.122
  top.receiveShadow = true
  top.userData.noWireframe = true
  g.add(top)

  const { metal, dark, gold } = MAT

  // Connecteur USB-B et jack d'alimentation
  g.add(mesh(sharedGeo('fb.uno.usb', () => new RoundedBoxGeometry(0.62, 0.42, 0.56, 2, 0.04)), metal, -1.42, 0.27, -0.55))
  g.add(mesh(sharedGeo('fb.uno.usbSlot', () => new THREE.BoxGeometry(0.02, 0.2, 0.34)), dark, -1.735, 0.27, -0.55))
  const jack = mesh(sharedGeo('fb.uno.jack', () => new THREE.CylinderGeometry(0.3, 0.3, 0.42, 20)), dark, -1.5, 0.24, 0.72)
  jack.rotation.z = Math.PI / 2
  g.add(jack)

  // Microcontrôleur, bouton reset, condensateurs (les deux condensateurs sont instanciés)
  g.add(mesh(sharedGeo('fb.uno.chip', () => new RoundedBoxGeometry(1.25, 0.1, 0.36, 2, 0.02)), dark, 0.15, 0.17, 0.35))
  g.add(mesh(sharedGeo('fb.uno.reset', () => new RoundedBoxGeometry(0.22, 0.12, 0.22, 2, 0.03)), MAT.reset, -0.95, 0.18, -0.72))
  instanced(g, sharedGeo('fb.uno.cap', () => new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16)), MAT.capDark, [-0.55, -0.28].map((x) => xform(x, 0.23, 0.78)))

  // Barrettes de broches, aux mêmes emplacements et hauteurs que le modèle réel.
  // Chaque barrette : socle + picots dorés instanciés + pointes pyramidales instanciées.
  const pinGeo = sharedGeo('fb.uno.pin', () => new THREE.BoxGeometry(0.05, 0.06, 0.05))
  const tipGeo = sharedGeo('fb.uno.pinTip', () => new THREE.ConeGeometry(0.034, 0.045, 4))
  const header = (key, x0, z, count, topY) => {
    const w = count * 0.125 + 0.1
    const cx = x0 + ((count - 1) * 0.125) / 2
    const h = topY - 0.12
    g.add(mesh(sharedGeo(`fb.uno.hdr:${key}`, () => new RoundedBoxGeometry(w, h, 0.16, 2, 0.02)), dark, cx, 0.12 + h / 2, z))
    const xs = Array.from({ length: count }, (_, i) => x0 + i * 0.125)
    // Broche dorée à pointe pyramidale chanfreinée (comme les vraies barrettes à picots).
    instanced(g, pinGeo, gold, xs.map((x) => xform(x, topY + 0.01, z)))
    instanced(g, tipGeo, gold, xs.map((x) => xform(x, topY + 0.062, z, 0, Math.PI / 4, 0)))
  }
  header('dig', -0.23, -1.2, 14, 0.68)
  header('pwr', -0.43, 0.95, 16, 0.73)

  // LED ON et L
  g.add(mesh(sharedGeo('fb.uno.ledBox', () => new THREE.BoxGeometry(0.08, 0.04, 0.05)), MAT.ledOn, 0.95, 0.15, 0.62))
  g.add(mesh(sharedGeo('fb.uno.ledBox', () => new THREE.BoxGeometry(0.08, 0.04, 0.05)), MAT.ledL, 1.12, 0.15, 0.62))
  return g
}

// Header 1x16 du LCD (commun au repli procédural et au modèle GLB) : barrette plastique noire
// posée à ras de la breadboard sous le bord inférieur du PCB, et 16 broches dorées parfaitement
// verticales qui descendent dans 16 trous consécutifs de la rangée a (z = −0,70). Coordonnées
// monde : le groupe appelant l'ajoute décalé de −LCD_CENTER pour qu'il suive le module.
function buildLcdHeader() {
  const g = new THREE.Group()
  const cx = (LCD_PIN1_X + LCD_PIN16_X) / 2
  const lcdScale = LCD_W / 4.0
  const yBridge = LCD_CENTER.y - 0.76 * lcdScale
  const zPcb = LCD_CENTER.z + 0.04 * lcdScale
  const bridgeLen = Math.abs(zPcb - LCD_PIN_Z) + 0.032
  // Barrette noire : bas à ras de la surface de la plaque (y = 0,22), broches verticales en rangée a.
  g.add(mesh(sharedGeo('lcdHdr.body', () => new RoundedBoxGeometry(LCD_HDR.w, LCD_HDR.h, LCD_HDR.d, 2, 0.018)), MAT.dark, cx, BB_TOP + LCD_HDR.h / 2, LCD_PIN_Z))
  const xs = Array.from({ length: 16 }, (_, i) => LCD_PIN1_X - i * LCD_PIN_PITCH)
  // Tiges verticales (perpendiculaires à la plaque) : du fond du trou jusqu'au coude à 90°.
  instanced(
    g,
    sharedGeo('lcdHdr.rod', () => new THREE.BoxGeometry(0.032, yBridge + 0.016 - LCD_PIN_TIP, 0.032)),
    MAT.gold,
    xs.map((x) => xform(x, (yBridge + 0.016 + LCD_PIN_TIP) / 2, LCD_PIN_Z)),
  )
  // Ponts horizontaux à 90° reliant chaque broche verticale aux 16 pastilles du PCB LCD.
  instanced(
    g,
    sharedGeo('lcdHdr.bridge', () => new THREE.BoxGeometry(0.032, 0.032, bridgeLen)),
    MAT.gold,
    xs.map((x) => xform(x, yBridge, (LCD_PIN_Z + zPcb) / 2)),
  )
  // Pointes de soudure dorées sur la face avant des pastilles du PCB.
  instanced(
    g,
    sharedGeo('lcdHdr.tip', () => new THREE.ConeGeometry(0.0226, 0.04, 4)),
    MAT.gold,
    xs.map((x) => xform(x, yBridge, zPcb + 0.02, Math.PI / 2, Math.PI / 4, 0)),
  )
  return g
}

// Écran de repli : mêmes proportions que le module réel (le modèle GLB le remplace au chargement).
// Le bas du PCB repose sur le header ; le header est à ras de la breadboard.
function buildLCD() {
  const g = new THREE.Group()
  g.position.set(LCD_CENTER.x, 0, LCD_CENTER.z)
  g.add(mesh(sharedGeo('fb.lcd.body', () => new RoundedBoxGeometry(LCD_W, 1.8, 0.6, 3, 0.04)), MAT.lcdBlue, 0, LCD_CENTER.y, 0))
  // Cadre en retrait de 0,02 derrière le plan de l'écran dynamique (z = LCD_SCREEN_Z) pour ne pas le masquer dans le repli.
  g.add(mesh(sharedGeo('fb.lcd.bezel', () => new RoundedBoxGeometry(LCD_W - 0.5, 1.2, 0.05, 2, 0.02)), MAT.lcdBezel, 0, LCD_CENTER.y, 0.3))
  instanced(
    g,
    sharedGeo('fb.lcd.hole', () => new THREE.CylinderGeometry(0.06, 0.06, 0.13, 12)),
    MAT.hole,
    [[-1.83, 0.5], [1.83, 0.5], [-1.83, 2.0], [1.83, 2.0]].map(([x, y]) => xform(x, y, 0.3, Math.PI / 2, 0, 0)),
  )
  const hdr = buildLcdHeader()
  hdr.position.set(-LCD_CENTER.x, -LCD_CENTER.y, -LCD_CENTER.z)
  g.add(hdr)
  return g
}

/* ---------- Modèles 3D réels (GLB) ---------- */

// Recopie des réglages PBR sur un matériau (couleurs copiées, cartes et scalaires affectés).
function applyMaterialProps(mat, props) {
  for (const [k, v] of Object.entries(props)) {
    if (k === 'physical' || v === undefined) continue
    if (v && v.isColor && mat[k] && mat[k].isColor) mat[k].copy(v)
    else if (typeof v === 'number' && mat[k] && mat[k].isColor) mat[k].setHex(v)
    else if (v && v.isVector2 && mat[k] && mat[k].isVector2) mat[k].copy(v)
    else if (k in mat) mat[k] = v
  }
  mat.needsUpdate = true
}

// Crée un MeshPhysicalMaterial à partir d'un MeshStandardMaterial (mêmes cartes et couleurs)
// pour ajouter vernis époxy (clearcoat) ou transmission sans perdre la texture du GLB.
function physicalFrom(old, overrides = {}) {
  const next = new THREE.MeshPhysicalMaterial({
    name: old.name,
    color: old.color ? old.color.clone() : new THREE.Color(0xffffff),
    map: old.map || null,
    normalMap: old.normalMap || null,
    roughnessMap: old.roughnessMap || null,
    metalnessMap: old.metalnessMap || null,
    aoMap: old.aoMap || null,
    aoMapIntensity: old.aoMapIntensity ?? 1,
    emissive: old.emissive ? old.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: old.emissiveMap || null,
    emissiveIntensity: old.emissiveIntensity ?? 1,
    alphaMap: old.alphaMap || null,
    transparent: old.transparent || false,
    opacity: old.opacity ?? 1,
    side: old.side,
    flatShading: old.flatShading || false,
    vertexColors: old.vertexColors || false,
    roughness: old.roughness ?? 0.5,
    metalness: old.metalness ?? 0,
    envMapIntensity: old.envMapIntensity ?? MODEL_ENV_INTENSITY,
  })
  if (old.normalScale) next.normalScale.copy(old.normalScale)
  applyMaterialProps(next, overrides)
  return next
}

// Réglages PBR communs aux composants des modèles GLB (Arduino et LCD) : broches dorées et
// étamées, blindage métallique.
const MODEL_METAL_MATS = {
  Pin_Gold: { metalness: 0.85, roughness: 0.25, envMapIntensity: 0.72 },
  Pin_Tin: { metalness: 0.85, roughness: 0.25, envMapIntensity: 0.72 },
  Metal_Shell: { metalness: 0.85, roughness: 0.25, envMapIntensity: 0.72 },
}

// Applique une table de réglages par nom de matériau aux maillages d'un modèle GLB.
// `physical: true` remplace le matériau d'origine par un MeshPhysicalMaterial (l'ancien est libéré).
function upgradeModel(root, table) {
  const replaced = new Map()
  const swap = (m) => {
    const spec = m && table[m.name]
    if (!spec) return m
    if (replaced.has(m)) return replaced.get(m)
    let next = m
    if (spec.physical && !m.isMeshPhysicalMaterial) {
      const { physical: _p, ...overrides } = spec
      next = physicalFrom(m, overrides)
      m.dispose()
    } else {
      const { physical: _p, ...rest } = spec
      applyMaterialProps(next, rest)
    }
    replaced.set(m, next)
    return next
  }
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material)
  })
}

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
  const model = await loadModel('uno')
  model.position.set(ARDUINO.x, 0, ARDUINO.z)
  prepareModel(model, maxAniso)
  upgradeModel(model, {
    M_PCB_Blue: { physical: true, roughness: 0.46, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.3 },
    M_Uno_Top: { physical: true, roughness: 0.46, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.3 },
    M_Gold: MODEL_METAL_MATS.Pin_Gold,
    M_Tin: MODEL_METAL_MATS.Pin_Tin,
    M_Silver: MODEL_METAL_MATS.Metal_Shell,
    M_IC_Epoxy: { physical: true, roughness: 0.68, clearcoat: 0.08, clearcoatRoughness: 0.5 },
    M_Dark: { physical: true, roughness: 0.72, clearcoat: 0.06, clearcoatRoughness: 0.48 },
    M_Black: { physical: true, roughness: 0.74, clearcoat: 0.04, clearcoatRoughness: 0.5 },
  })
  return model
}

async function buildRealLCD(maxAniso, lcdTex, lcdScreen, lcdGlass) {
  const model = await loadModel('lcd')
  model.scale.setScalar(LCD_W / 4.0)
  const hdrObj = model.getObjectByName('lcd_header')
  if (hdrObj) hdrObj.visible = false
  const scrObj = model.getObjectByName('lcd_screen')
  if (scrObj) {
    lcdTex.flipY = false
    lcdTex.needsUpdate = true
    scrObj.traverse((o) => {
      if (!o.isMesh) return
      o.userData.noWireframe = true
      const oldMat = o.material
      o.material = new THREE.MeshStandardMaterial({
        name: oldMat?.name || 'M_LCD_Screen',
        map: lcdTex,
        emissive: 0xffffff,
        emissiveMap: lcdTex,
        emissiveIntensity: 0.42,
        roughness: 0.2,
        metalness: 0.0,
      })
      oldMat?.dispose?.()
    })
    if (lcdScreen) {
      lcdScreen.userData.replacedByGlb = true
      lcdScreen.visible = false
    }
    if (lcdGlass) {
      lcdGlass.userData.replacedByGlb = true
      lcdGlass.visible = false
    }
  }
  const g = new THREE.Group()
  g.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z)
  g.add(model)
  const hdr = buildLcdHeader()
  hdr.position.set(-LCD_CENTER.x, -LCD_CENTER.y, -LCD_CENTER.z)
  g.add(hdr)
  prepareModel(g, maxAniso)
  upgradeModel(g, {
    M_PCB_Green: { physical: true, roughness: 0.46, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.3 },
    M_Gold: MODEL_METAL_MATS.Pin_Gold,
    M_Tin: MODEL_METAL_MATS.Pin_Tin,
    M_Silver: MODEL_METAL_MATS.Metal_Shell,
    M_Solder: MODEL_METAL_MATS.Pin_Tin,
    M_LCD_Bezel: { roughness: 0.42, metalness: 0.3, envMapIntensity: 0.68 },
  })
  return g
}

async function buildRealBreadboard(maxAniso) {
  const model = await loadModel('breadboard')
  model.position.set(BB.x, 0, BB.z)
  prepareModel(model, maxAniso)
  return model
}

const LED_SLOTS = [
  [0.3, 'led-green'],
  [1.05, 'led-yellow'],
  [2.05, 'led-red'],
]
async function buildRealLeds(maxAniso) {
  const models = await Promise.all(LED_SLOTS.map(([, id]) => loadModel(id)))
  const g = new THREE.Group()
  for (let i = 0; i < LED_SLOTS.length; i++) {
    const [x] = LED_SLOTS[i]
    const led = models[i]
    led.position.set(x, 0, 0.82)
    const lensObj = led.getObjectByName('led_lens')
    if (lensObj) {
      lensObj.traverse((o) => {
        if (!o.isMesh || !o.material) return
        const cloneMat = (m) => {
          const next = m.clone()
          next.userData = { ...(m.userData || {}), shared: false }
          if (next.color && next.emissive && next.color.r + next.color.g + next.color.b > 0.01) {
            next.emissive.copy(next.color)
            next.emissiveIntensity = 0.45
          }
          next.needsUpdate = true
          return next
        }
        o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material)
      })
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
  // Emprise du module LCD au-dessus de la plaque (rangées a à c) : sous le PCB, un fil ne remonte
  // pas à 0,42 comme en plein jour, sinon il traverserait la carte de l'écran.
  const underLcd = (x, z) => x > -2.12 && x < 1.94 && z > -0.82 && z < -0.2
  const plug = (idx, at) => {
    const p = pts[idx]
    // Seuls les points d'arrivée des fils dans la breadboard sont à y = 0,24 (trous des rails).
    if (!(p[1] > 0.12 && p[1] <= 0.26)) return
    p[1] = 0.155 // sous la surface de la plaque (0,22) : le fil entre dans le trou
    pts.splice(at, 0, [p[0], underLcd(p[0], p[2]) ? 0.278 : 0.42, p[2]])
  }
  plug(pts.length - 1, pts.length - 1)
  plug(0, 1)
  return pts
}

const WIRE_RADIUS = 0.028
const WIRE_COUNT = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count)

function buildWire(colorHex, points, stepIndex) {
  const pts = plugBreadboard(points)
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5)
  const segs = Math.max(36, Math.round(curve.getLength() * 12))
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

  // Halo lumineux discret, visible seulement pour les fils de l'étape en cours.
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

  // Connecteurs Dupont 1P noirs mats orientés le long de la tangente aux deux extrémités.
  const endPartsOf = (atStart) => {
    const p = atStart ? pts[0] : pts[pts.length - 1]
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
function buildWires(si) {
  const wires = []
  const add = (stepId, color, pts) => wires.push(buildWire(WIRE[color], pts, si(stepId)))
  // Arrivée sur une broche Arduino : le fil passe au-dessus de la barrette puis entre à la verticale dans la prise.
  const overPin = (p) => [[p[0], 0.86, p[2] - 0.17], [p[0], 0.9, p[2]]]
  // Broche du LCD : elle est plantée dans la rangée a (z = −0,70). Sur une breadboard, les trous
  // a à e d'une même colonne sont reliés : chaque fil du LCD part donc d'un trou de la MÊME
  // colonne, en rangée c (z = −0,38), juste devant le header — aucun fil ne passe devant les
  // 16 broches. Le header occupe x ∈ [−0,51 ; 1,49], z ∈ [−0,765 ; −0,635], et le bas du PCB
  // est à y = 0,335 : pour rester visibles dans le jour sous le PCB, les fils qui vont aux rails
  // contournent le module par ses extrémités (gauche : x ≈ −2,10 ; droite : x ≈ 1,6–1,76,
  // au-delà de la résistance du rétroéclairage) ou par l'extrémité droite du header.

  // Alimentation de la breadboard : 5 V puis GND.
  // Les deux fils sortent par l'avant de l'Arduino, contournent son bord droit sans le toucher,
  // puis longent la marge gauche de la breadboard (entre la carte et le potentiomètre) jusqu'aux rails.
  add('alim-5v', 'red', route(P5V, [[P5V[0], 0.86, P5V[2]], [P5V[0] + 0.05, 0.98, 1.64], [-3.85, 0.94, 2.0], [-3.08, 0.88, 1.96], [-2.74, 0.82, 1.82], [-2.74, 0.72, 1.25], [-2.74, 0.66, 0.15], [-2.74, 0.6, -0.9], [-2.74, 0.56, -1.34], [colX(0), 0.5, -1.26]], [colX(0), 0.24, RAIL.topPlus]))
  add('alim-gnd', 'black', route(PGND, [[PGND[0], 0.86, PGND[2]], [PGND[0] + 0.04, 1.0, 1.62], [-3.9, 1.02, 1.82], [-3.1, 0.94, 1.8], [-2.57, 0.84, 1.7], [-2.57, 0.72, 1.2], [-2.57, 0.66, 0.15], [-2.57, 0.6, -0.85], [-2.57, 0.56, -1.28], [colX(0), 0.5, -1.14]], [colX(0), 0.24, RAIL.topMinus]))

  // Écran LCD : alimentation, contraste et rétroéclairage
  // X de la n-ième broche du LCD (broche 1 à droite) : le fil part du trou de la même colonne, en rangée c.
  const lcdPinX = (n) => LCD_PIN1_X - (n - 1) * LCD_PIN_PITCH
  const lcdTap = (n) => [lcdPinX(n), 0.24, -0.38]
  // Les trois fils qui contournent le bord droit du module ont chacun leur voie pour ne pas se
  // superposer : VSS au plus près du header (x = 1,60), VDD au milieu (x = 1,74), rw à l'extérieur
  // (x = 1,86) ; rw passe au-dessus du fil jaune V0 (petit pont à y = 0,42) devant l'écran.
  // Sous le PCB, tous les fils restent à y = 0,278 (entre la plaque 0,22 et le bas du PCB 0,335).
  add('lcd-alim', 'black', route(lcdTap(1), [[1.50, 0.278, -0.52], [1.60, 0.278, -0.64], [1.60, 0.278, -0.80]], [colX(15), 0.24, RAIL.topMinus]))
  add('lcd-alim', 'red', route(lcdTap(2), [[1.34, 0.278, -0.24], [1.74, 0.278, -0.26], [1.74, 0.278, -1.0], [1.30, 0.278, -1.0], [1.10, 0.27, -1.04]], [colX(13), 0.24, RAIL.topPlus]))
  // Potentiomètre : les fils se plantent dans la même colonne, rangée f, juste devant le boîtier
  // (les trous f à j d'une colonne sont reliés à la patte en rangée h), puis contournent le boîtier
  // et passent sous l'écran sans jamais le toucher.
  const POT_ROW = 0.42 // rangée f, devant le potentiomètre (rangée h)
  add('lcd-v0', 'yellow', route(lcdTap(3), [[1.09, 0.278, -0.24], [0.3, 0.3, 0.25], [-1.5, 0.42, 0.3]], [colX(1), 0.24, POT_ROW]))
  add('lcd-pot-rails', 'red', route([colX(0), 0.24, POT_ROW], [[colX(0), 0.5, 0.3], [colX(0), 0.55, -0.4]], [colX(0), 0.24, RAIL.topPlus]))
  add('lcd-pot-rails', 'black', route([colX(2), 0.24, POT_ROW], [[colX(2), 0.32, 0.2], [colX(2), 0.27, -0.45], [colX(2), 0.27, -0.8]], [colX(2), 0.24, RAIL.topMinus]))
  add('lcd-rw', 'black', route(lcdTap(5), [[0.95, 0.278, -0.28], [1.02, 0.42, -0.2], [1.2, 0.38, -0.12], [1.86, 0.3, -0.12], [1.86, 0.278, -0.44], [1.86, 0.278, -1.18], [1.3, 0.278, -1.18], [0.86, 0.278, -1.16], [0.82, 0.27, -1.0]], [colX(12), 0.24, RAIL.topMinus]))
  // Rétroéclairage A : de la colonne de la broche 15 à la patte de la résistance 220 Ω (rangée b).
  add('lcd-a', 'red', route(lcdTap(15), [[-0.24, 0.34, -0.2], [0.6, 0.3, -0.1], [1.2, 0.33, -0.32]], [1.55, 0.3, -0.5]))
  add('lcd-a', 'red', arc([1.55, 0.3, 0.04], [1.55, 0.24, RAIL.botPlus]))
  // K (broche 16) : longe le bas du module par l'avant, contourne son bord gauche (x = −2,10,
  // visible de face comme de côté) puis revient derrière le header jusqu'au rail − colonne 8.
  // Le fil passe au-dessus du fil noir du potentiomètre (x = −1,70) par un petit pont à y = 0,42, pour que le croisement reste lisible de face.
  add('lcd-k', 'black', route(lcdTap(16), [[-0.55, 0.278, -0.35], [-1.36, 0.278, -0.35], [-1.70, 0.42, -0.35], [-1.93, 0.278, -0.35], [-2.04, 0.278, -0.39], [-2.10, 0.278, -0.52], [-2.10, 0.278, -0.86], [-2.02, 0.278, -0.95], [-1.6, 0.278, -0.97], [-0.7, 0.278, -0.97], [-0.52, 0.27, -0.93]], [colX(7), 0.24, RAIL.topMinus]))

  // Écran LCD : bus de données 4 bits. Chaque fil descend de sa colonne, longe le bas du module
  // (z = −0,44, devant le header), contourne l'extrémité gauche du header, passe sous le PCB,
  // repasse derrière la plaque puis rejoint les broches D7–D12 de l'Arduino.
  const lcdData = [['lcd-rs', 4, 7, 'yellow'], ['lcd-en', 6, 8, 'orange'], ['lcd-d4', 11, 9, 'blue'], ['lcd-d5', 12, 10, 'green'], ['lcd-d6', 13, 11, 'white'], ['lcd-d7', 14, 12, 'yellow']]
  lcdData.forEach(([stepId, pin, d, color], i) => {
    const p0 = lcdTap(pin)
    const p1 = dPin(d)
    const zBack = -1.42 - i * 0.05
    const lane = -0.65 - i * 0.06 // contourne le header par la gauche (header : x ≥ −0,51)
    const yCor = 0.278 // sous le PCB de l'écran : le fil reste dans le jour (0,22–0,335)
    add(
      stepId,
      color,
      route(
        p0,
        [
          [p0[0] - 0.1, yCor, -0.44],
          [lane + 0.08, yCor, -0.44],
          [lane, 0.29, -0.56],
          [lane, 0.27, -0.84],
          [lane, 0.3, -1.06],
          [lane, 0.3, zBack + 0.08],
          [(lane + p1[0]) / 2, 0.34 + i * 0.01, zBack - 0.08],
          [p1[0], 0.3, zBack],
          ...overPin(p1),
        ],
        p1,
      ),
    )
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

// Vues isométriques (caméra orthographique) : lignes parallèles. `half` = demi-hauteur visible
// au cadrage de référence (ISO_BASE_ASPECT) ; les vues rapprochées utilisent un `half` plus petit.
const ORTHO_HOME_HALF = 4.7
// Caméra orthographique reculée le long de sa direction de visée : en projection parallèle, la
// distance ne change pas l'image des objets, mais elle garde tout le cadre au-dessus du tapis
// (sinon le bas du cadre passe sous le plan et laisse apparaître le fond papier uni).
const ORTHO_CAM_DIST = 110
// Grand tapis : la grille couvre tout le cadre, même dézoomé ou à angle rasant.
const TABLE_W = 300
const TABLE_H = 300
// Brouillard calé sur la cible : même fondu vers le papier qu'avec l'ancienne caméra proche.
const FOG_NEAR = ORTHO_CAM_DIST + 7
const FOG_FAR = ORTHO_CAM_DIST + 27

// Place la caméra orthographique à distance fixe de sa cible, sur la direction pos → target.
function orthoPos(pos, target) {
  const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos.clone()
  const t = Array.isArray(target) ? new THREE.Vector3(...target) : target
  return p.sub(t).setLength(ORTHO_CAM_DIST).add(t)
}

const VIEWS = {
  // 3/4 classique : à droite, au-dessus, devant (azimut ~32°, élévation ~29°).
  // Cible décalée à gauche / en bas : le montage se décale à droite de la fiche HUD.
  hero: { pos: [7.2, 7.5, 11.0], target: [-1.15, 0.78, 0.35], half: 5.35 },
  top: { pos: [0.3, 16.0, 1.7], target: [0.3, 0, 0.15], half: 4.6 },
  side: { pos: [-16.5, 6.2, 6.0], target: [-0.6, 0.8, 0.1], half: 4.2 },
  // Isométrique vrai : azimut 45°, élévation 35,26° (direction (1, 1, 1)).
  iso: { pos: [9.8, 9.9, 9.8], target: [0.4, 0.55, 0.1], half: 4.8 },
}

const V_ALIM = { pos: [-2.2, 5.0, 10.6], target: [-2.6, 0.5, 0.2], half: 2.9 }
const V_LCD = { pos: [0.6, 4.2, 8.6], target: [-0.55, 0.9, -0.15], half: 3.6 }
const V_BUS = { pos: [-1.4, 4.2, 9.0], target: [-1.8, 0.8, -0.4], half: 2.6 }
const V_DHT = { pos: [4.6, 3.8, 8.2], target: [2.0, 0.6, -0.1], half: 2.6 }
const V_HCSR = { pos: [7.2, 4.2, 8.6], target: [3.2, 0.8, 0.1], half: 2.3 }
const V_LEDS = { pos: [1.8, 4.8, 9.8], target: [1.2, 0.4, 0.6], half: 2.5 }
const V_CODE = { pos: [-4.2, 4.4, 10.4], target: [-4.8, 0.45, 0.85], half: 3.6 }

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
  ['lcd-poser', 'LCD 1602', [LCD_CENTER.x, 2.3, LCD_CENTER.z]],
  ['lcd-poser', 'Broche 1 · VSS', [LCD_PIN1_X, 0.62, LCD_PIN_Z]],
  ['lcd-poser', 'Broche 16 · K', [LCD_PIN16_X, 0.62, LCD_PIN_Z]],
  ['lcd-pot', 'Potentiomètre', [-1.95, 0.95, 0.74]],
  ['lcd-v0', 'Patte du milieu · V0', [-1.95, 1.05, 0.74]],
  ['lcd-res', 'Résistance 220 Ω', [1.55, 0.62, -0.25]],
  ['lcd-rs', 'Bus 4 bits → D7–D12', [LCD_CENTER.x, 2.3, LCD_CENTER.z]],
  ['lcd-rs', 'Arduino D7 → D12', [-3.6, 1.0, -1.0]],
  ['dht-poser', 'DHT11', [2.55, 1.3, -0.35]],
  ['dht-data', 'DATA → D2', [2.55, 0.6, -0.02]],
  ['hcsr-poser', 'HC-SR04', [4.175, 1.9, 0.34]],
  ['hcsr-trig', 'TRIG → D3', [4.05, 0.7, 0.5]],
  ['hcsr-echo', 'ECHO → D4', [4.3, 0.7, 0.5]],
  ['led-verte', 'LED verte · D5', [0.3, 0.9, 0.82]],
  ['led-jaune', 'LED jaune · D6', [1.05, 0.9, 0.82]],
  ['led-rouge', 'LED rouge · D13', [2.05, 0.9, 0.82]],
  ['code', 'Pile 9 V · Jack DC', [ARDUINO.x - 3.2, 0.65, ARDUINO.z + 1.3]],
  ['code', 'Code téléversé', [-4.55, 0.95, 0.2]],
  ['test', 'Écran LCD', [LCD_CENTER.x, 2.3, LCD_CENTER.z]],
  ['test', 'HC-SR04', [4.175, 1.9, 0.34]],
  ['test', 'LEDs', [1.7, 0.85, 0.82]],
]

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t) => {
  const c = 1.5
  const u = t - 1
  return 1 + (c + 1) * u * u * u + c * u * u
}

// Scène studio sombre PBR harmonisée avec le site Obsidian Midnight & Liquid Glass.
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

  // Caméra orthographique en vue isométrique : lignes parallèles, proportions constantes.
  let viewW = 0
  let viewH = 0
  let orthoHalf = ORTHO_HOME_HALF
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400)
  camera.position.copy(orthoPos(VIEWS.hero.pos, VIEWS.hero.target))
  postfx = createPostFx({ renderer, scene, camera, disabled: software })
  const applyOrtho = () => {
    const a = viewW && viewH ? viewW / viewH : ISO_BASE_ASPECT
    const h = orthoHalf * (a >= ISO_BASE_ASPECT ? 1 : ISO_BASE_ASPECT / a)
    camera.left = -h * a
    camera.right = h * a
    camera.top = h
    camera.bottom = -h
    camera.updateProjectionMatrix()
  }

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
  key.position.set(5, 11, 8)
  key.castShadow = !software
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -6.8
  key.shadow.camera.right = 6.6
  key.shadow.camera.top = 5.7
  key.shadow.camera.bottom = -4.2
  key.shadow.camera.near = 8.5
  key.shadow.camera.far = 18.5
  key.shadow.bias = -0.00035
  key.shadow.normalBias = 0.018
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
  MAT.table.map = startDark ? tableTexDark : tableTexLight
  MAT.table.bumpMap = startDark ? tableBump : null
  MAT.table.bumpScale = 0.014
  MAT.table.roughnessMap = startDark ? tableBump : null
  MAT.table.color.setHex(0xffffff)
  MAT.table.roughness = 0.92
  MAT.table.metalness = 0.0
  MAT.table.envMapIntensity = 0.25
  MAT.table.needsUpdate = true
  const tableGeo = new THREE.PlaneGeometry(TABLE_W, TABLE_H)
  // La texture du tapis est calée sur 44 × 30 (repeat 11 × 7,5) : on étire les UV dans la même
  // proportion pour garder le pas de grille (4 unités par motif) sur ce grand tapis.
  const tableUv = tableGeo.attributes.uv
  for (let i = 0; i < tableUv.count; i++) tableUv.setXY(i, tableUv.getX(i) * (TABLE_W / 44), tableUv.getY(i) * (TABLE_H / 30))
  tableUv.needsUpdate = true
  const table = new THREE.Mesh(tableGeo, MAT.table)
  table.rotation.x = -Math.PI / 2
  table.receiveShadow = true
  table.userData.noWireframe = true
  table.userData.noInk = true
  scene.add(table)

  if (cancelled()) return abortPartial()
  await yieldToMain()
  if (cancelled()) return abortPartial()

  // Textures et pièces
  const bbTex = sharedTex('station:breadboard', breadboardTexture)
  // Relief des trous de la breadboard : inutile en rendu logiciel (Lambert sans bump).
  const bbBump = software ? null : sharedTex('station:breadboardBump', () => breadboardBumpTexture())
  const unoTex = sharedTex('station:arduino', arduinoTexture)
  const lcdTex = sharedTex('station:lcd', lcdTexture)
  const maxAniso = Math.min(16, caps.maxAniso)
  for (const tex of [bbTex, unoTex, lcdTex, bbBump]) if (tex) tex.anisotropy = maxAniso

  // LED procédurales : affichage immédiat, remplacées par les LED réelles au chargement.
  const leds = new THREE.Group()
  for (const [x, color] of [[0.3, 0x3fbf6a], [1.05, 0xf2c230], [2.05, 0xe2483d]]) {
    const led = buildLed(color)
    led.position.set(x, 0, 0.82)
    leds.add(led)
  }

  // Pièces procédurales : affichage immédiat, puis remplacées par les modèles réels dès qu'ils sont prêts.
  const parts = {
    breadboard: buildBreadboard(bbTex, bbBump),
    arduino: buildArduino(unoTex),
    lcd: buildLCD(),
    leds,
  }
  for (const p of Object.values(parts)) scene.add(p)

  // Écran LCD dynamique, posé devant le module : texture affichée à plat, sans éclairage
  // (couleurs franches et lisibles comme sur une illustration), avec un léger reflet de vitre.
  let lcdScreenMat = new THREE.MeshBasicMaterial({ map: lcdTex })
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), lcdScreenMat)
  lcdScreen.position.set(LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z)
  lcdScreen.userData.noWireframe = true
  scene.add(lcdScreen)
  const lcdGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.24, 0.94),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }),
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
  // Banc de résistances : les 4 résistances 220 Ω du montage (3 LED + écran) partagent les mêmes
  // géométries et matériaux → 5 InstancedMesh (5 appels de rendu au lieu de 20). Chaque instance
  // est pilotée par son entrée `install` (pose progressive, visibilité) via un petit proxy.
  const RESISTOR_SLOTS = [
    { x: 0.3, y: 0.3, z: 0.5, rotY: 0 },
    { x: 1.05, y: 0.3, z: 0.5, rotY: 0 },
    { x: 2.05, y: 0.3, z: 0.5, rotY: 0 },
    { x: 1.55, y: 0.3, z: -0.25, rotY: Math.PI / 2 },
  ]
  const resistorBank = new THREE.Group()
  const resistorMeshes = resistorLayers().map(([geo, mat]) => {
    const im = new THREE.InstancedMesh(geo, mat, RESISTOR_SLOTS.length)
    im.castShadow = true
    im.receiveShadow = true
    // Les matrices sont pilotées par la pose : pas de culling sur une sphère calculée à un
    // instant où les instances masquées sont réduites à zéro.
    im.frustumCulled = false
    resistorBank.add(im)
    return im
  })
  scene.add(resistorBank)
  const _resPos = new THREE.Vector3()
  const _resQuat = new THREE.Quaternion()
  const _resScale = new THREE.Vector3()
  const _resMat = new THREE.Matrix4()
  const _upY = new THREE.Vector3(0, 1, 0)
  const syncResistor = (index, slot, obj) => {
    _resPos.copy(obj.position)
    _resQuat.setFromAxisAngle(_upY, slot.rotY)
    _resScale.setScalar(obj.visible ? obj.scale.x : 0)
    _resMat.compose(_resPos, _resQuat, _resScale)
    for (const im of resistorMeshes) {
      im.setMatrixAt(index, _resMat)
      im.instanceMatrix.needsUpdate = true
    }
  }
  const resistorProxy = (index) => {
    const slot = RESISTOR_SLOTS[index]
    const proxy = { position: new THREE.Vector3(slot.x, slot.y, slot.z), scale: new THREE.Vector3(1, 1, 1), visible: true }
    proxy.sync = () => syncResistor(index, slot, proxy)
    return proxy
  }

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

  const wires = buildWires(si)
  for (const w of wires) scene.add(w)

  // Pointe lumineuse qui parcourt le fil pendant l'animation de branchement.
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

  // Anneau bleu cobalt qui entoure la broche ou le trou exact à brancher pendant l'animation.
  const spot = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.016, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }),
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

  const animFx = createAnimFx(scene)

  const usbCable = buildBatteryPowerCable(ARDUINO.x, ARDUINO.z)
  scene.add(usbCable)
  const codeStepIdx = steps.findIndex((s) => s.id === 'code')
  const usbStep = codeStepIdx >= 0 ? codeStepIdx : Math.max(0, steps.length - 2)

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
    ['lcd', parts.lcd, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z], 1.15],
    ['lcdScreen', lcdScreen, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z], 1.15],
    ['lcdGlass', lcdGlass, lcdStep, [LCD_CENTER.x, LCD_CENTER.y, LCD_SCREEN_Z + 0.006], 1.15],
    ['pot', pot, potStep, [-1.95, 0.12, 0.74], 0.95],
    ['rLcd', resistorProxy(3), resStep, [1.55, 0.3, -0.25], 0.72],
    ['dht', dht, dhtStep, [2.55, 0.18, -0.35], 1.05],
    ['hcsr', hcsr, hcsrStep, [4.175, 0.22, 0.34], 1.05],
    ...leds.children.map((led, i) => [`led${i}`, led, ledSteps[i], [led.position.x, 0.42, 0.82], 0.72]),
    ...ledSteps.map((st, i) => [`r${i}`, resistorProxy(i), st, [RESISTOR_SLOTS[i].x, 0.3, 0.5], 0.65]),
    ['usbCable', usbCable, usbStep, [usbCable.position.x, usbCable.position.y, usbCable.position.z], 0.95],
  ].map(([id, obj, step, pivot, lift]) => ({
    id,
    obj,
    step,
    pivot: new THREE.Vector3(...pivot),
    lift,
    slideX: id === 'usbCable' ? -1.15 : 0,
    base: obj.position.clone(),
    shown: true,
    active: false,
    seated: false,
    t: 0,
    dur: lift >= 0.9 ? 1.05 : 0.86,
  }))
  // État initial du banc de résistances (instances visibles à leur place avant le premier setStep).
  for (const it of install) it.obj.sync?.()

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
    obj.sync?.()
    if (it.id !== 'lcdScreen' && it.id !== 'lcdGlass') {
      const groundPos = { x: pivot.x, y: BB_TOP + 0.006, z: pivot.z }
      const radius = it.id === 'lcd' ? 0.62 : it.id === 'hcsr' ? 0.5 : it.id === 'dht' || it.id === 'pot' ? 0.36 : 0.22
      animFx.setPartGuide(it.id, groundPos, curLift, { radius, opacity: guideOpacity })
    }
  }

  function setInstalled(step, animateFrom = -1, forceReplayStep = false) {
    let order = 0
    animFx.clearGuides()
    for (const it of install) {
      const show = !it.obj.userData?.replacedByGlb && it.step <= step
      const animatable = it.lift > 0
      if (!show) {
        if (it.shown && animatable) {
          it.obj.scale.setScalar(1)
          it.obj.position.copy(it.base)
        }
        it.obj.visible = false
        it.obj.sync?.()
        it.active = false
        it.seated = false
        it.shown = false
        continue
      }
      const shouldAnim = animatable && ((forceReplayStep && it.step === step) || (!it.shown && animateFrom >= 0 && it.step > animateFrom))
      if (!it.shown) {
        it.obj.visible = true
        it.obj.sync?.()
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
          animFx.spawnRing([it.base.x + 0.04, 0.34, it.base.z], { color: 0x22d3ee, radius: 0.44, dur: 0.55 })
          playPlug()
        } else if (it.id !== 'lcdScreen' && it.id !== 'lcdGlass') {
          const radius = it.id === 'lcd' ? 0.72 : it.id === 'hcsr' ? 0.56 : it.id === 'dht' || it.id === 'pot' ? 0.4 : 0.26
          animFx.spawnRing([it.pivot.x, BB_TOP + 0.008, it.pivot.z], { color: 0x22d3ee, radius, dur: 0.52 })
          playPartSeat()
        }
      }
      if (k >= 1) {
        it.active = false
        it.obj.scale.setScalar(1)
        it.obj.position.copy(it.base)
        it.obj.sync?.()
        animFx.removePartGuide(it.id)
      } else active = true
    }
    return { active, changed }
  }

  function swapPart(key, real) {
    if (disposed) {
      disposeLocal(real)
      return
    }
    const old = parts[key]
    scene.remove(old)
    disposeLocal(old)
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

  const upgradeBlenderPart = (root) => {
    prepareModel(root, maxAniso)
    root.traverse((o) => {
      if (!o.isMesh || !o.material) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        if (!m) continue
        if (m.name === 'M_PCB_Blue' || m.name === 'M_PCB_Green' || m.name === 'M_PcbBlue') {
          m.roughness = Math.max(m.roughness ?? 0.46, 0.45)
        } else if (m.name === 'M_PinGold' || m.name === 'M_PinTin' || m.name === 'M_Gold' || m.name === 'M_Tin' || m.name === 'M_Silver' || m.name === 'M_Solder') {
          m.metalness = 0.85
          m.roughness = 0.25
          if ('envMapIntensity' in m) m.envMapIntensity = 0.72
        }
        m.needsUpdate = true
      }
    })
  }
  const replaceChildren = (group, nextChild) => {
    if (disposed) {
      disposeLocal(nextChild)
      return
    }
    while (group.children.length) {
      const old = group.children[0]
      group.remove(old)
      disposeLocal(old)
    }
    group.add(nextChild)
    if (wireframe) {
      nextChild.traverse((o) => {
        if (!o.isMesh) return
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
      })
    }
    dirty = true
    renderer.shadowMap.needsUpdate = true
    schedule()
  }

  let resistorRealGroup = null
  const swapResistors = (model) => {
    if (disposed) {
      disposeLocal(model)
      return
    }
    upgradeBlenderPart(model)
    scene.remove(resistorBank)
    disposeLocal(resistorBank)
    resistorRealGroup = new THREE.Group()
    resistorRealGroup.name = 'resistors-real'
    scene.add(resistorRealGroup)
    const ids = ['r0', 'r1', 'r2', 'rLcd']
    for (let i = 0; i < RESISTOR_SLOTS.length; i++) {
      const slot = RESISTOR_SLOTS[i]
      const clone = i === 0 ? model : model.clone()
      clone.position.set(slot.x, slot.y, slot.z)
      clone.rotation.y = slot.rotY
      if (wireframe) {
        clone.traverse((o) => {
          if (!o.isMesh) return
          const mats = Array.isArray(o.material) ? o.material : [o.material]
          for (const m of mats) if (m && 'wireframe' in m) m.wireframe = true
        })
      }
      resistorRealGroup.add(clone)
      const inst = install.find((it) => it.id === ids[i])
      if (inst) {
        inst.obj = clone
        inst.base.copy(clone.position)
        if (inst.active) {
          inst.active = false
          clone.scale.setScalar(1)
          clone.position.copy(inst.base)
        } else if (!inst.shown) {
          clone.visible = false
        }
      }
    }
    dirty = true
    if (!software) renderer.shadowMap.needsUpdate = true
    schedule()
  }

  // Chargement automatique des modèles Blender GLB ; repli procédural PBR immédiat.
  const realModelsReady = Promise.allSettled([
    buildRealBreadboard(maxAniso).then((m) => swapPart('breadboard', m)),
    buildRealArduino(maxAniso).then((m) => swapPart('arduino', m)),
    buildRealLCD(maxAniso, lcdTex, lcdScreen, lcdGlass).then((m) => swapPart('lcd', m)),
    buildRealLeds(maxAniso).then((m) => swapPart('leds', m)),
    loadModel('pot').then((m) => { upgradeBlenderPart(m); replaceChildren(pot, m) }).catch(() => {}),
    loadModel('dht').then((m) => { upgradeBlenderPart(m); replaceChildren(dht, m) }).catch(() => {}),
    loadModel('hcsr').then((m) => { upgradeBlenderPart(m); replaceChildren(hcsr, m) }).catch(() => {}),
    loadModel('resistor').then(swapResistors).catch(() => {}),
    preloadWireModels(),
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
      MAT.table.bumpMap = dark ? tableBump : null
      MAT.table.roughnessMap = dark ? tableBump : null
      MAT.table.needsUpdate = true
    }
    // Papier : le tapis garde la teinte crème de sa texture (#f4efe6), identique au fond de scène.
    MAT.table.color.setHex(0xffffff)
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
    // Écran LCD : matériau non éclairé (MeshBasic), rien à régler ici.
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
      toHalf: view.half ?? ORTHO_HOME_HALF,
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

  /* ---------- Animation de branchement : zoom sur les broches et tracé du fil ---------- */
  // Direction du gros plan sur un fil : même recul que la caméra ortho (l'image ne change pas).
  const W_OFFSET = new THREE.Vector3(0.56, 1.46, 1.3).setLength(ORTHO_CAM_DIST)
  // Grossissement orthographique pendant l'animation (la caméra ortho ne rapproche pas en bougeant).
  const WIRE_ZOOM = 2.6
  const tmpPos = new THREE.Vector3()

  // Place l'anneau-repère face à la caméra, juste devant le point visé.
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

  // Chaque fil de l'étape s'enfiche au départ, glisse le long de sa courbe puis s'enclenche à l'arrivée.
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
      // Enfichage vertical doux du connecteur de départ dans sa broche/trou.
      const sp = Math.min(1, local / WIRE_IN.startPlug)
      const se = easeOutCubic(sp)
      setConnectorOffset(ud.startParts, (1 - se) * 0.24)
      if (!it.startSounded && sp >= 0.85) {
        it.startSounded = true
        const p0 = ud.pts[0]
        animFx.spawnRing([p0.x, Math.max(BB_TOP + 0.008, p0.y), p0.z], { color: ud.baseColor, radius: 0.22, dur: 0.45 })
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
          animFx.spawnRing([p1.x, Math.max(BB_TOP + 0.008, p1.y), p1.z], { color: ud.baseColor, radius: 0.26, dur: 0.52 })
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
      }
      wireIn = null
      tip.visible = false
      applyWireFocus()
    }
  }

  // Arrête l'animation en cours et remet les fils dans l'état de l'étape.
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
    for (const w of wires) resetWireAnimState(w)
    applyWireFocus()
    notifyWiring(false)
    dirty = true
    schedule()
  }

  function finishWiring(completed) {
    wiring = null
    tip.visible = false
    spot.visible = false
    for (const w of wires) resetWireAnimState(w)
    applyWireFocus()
    notifyWiring(false, completed)
    dirty = true
    schedule()
  }

  function playWiring() {
    const list = wires.filter((w) => w.userData.step === currentStep)
    if (!list.length) {
      if (!hasStepParts()) return false
      const stepId = steps[currentStep] ? steps[currentStep].id : ''
      animateCamera(STEP_VIEWS[stepId] || VIEWS.hero, 0.55)
      setInstalled(currentStep, -1, true)
      return true
    }
    cancelWireIn()
    if (wiring) cancelWiring()
    camAnim = null
    orbitZoom.cancel()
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
    const pts = main.userData.pts
    // Pour un trou de breadboard, on vise la surface de la plaque ; sinon le bout de la broche.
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
      homeHalf: home.half ?? ORTHO_HOME_HALF,
      start,
      end,
      follow: start.clone(),
      home: { pos: orthoPos(home.pos, home.target), target: new THREE.Vector3(...home.target) },
    }
    // Dès le début du zoom, la pointe teintée à la couleur du fil et l'anneau montrent le départ exact.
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
      // Grossit et recadre sur la vue de l'étape (caméra orthographique).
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
      // Temps d'arrêt sur la broche de départ : le connecteur s'enfiche proprement + anneau + son.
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
        animFx.spawnRing([a.start.x, Math.max(BB_TOP + 0.008, a.start.y), a.start.z], { color: a.main.userData.baseColor, radius: 0.26, dur: 0.5 })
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
      // La caméra suit exactement la pointe lumineuse le long du fil.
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
        animFx.spawnRing([a.end.x, Math.max(BB_TOP + 0.008, a.end.y), a.end.z], { color: a.main.userData.baseColor, radius: 0.28, dur: 0.54 })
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
  // Affichée sur la dernière étape (test) et dans l'aperçu 3D « montage fini ». Les images de
  // démo ne comptent jamais dans `busy` : en rendu logiciel, elles restent nettes (pleine
  // résolution du repos) et sont cadencées à DEMO_FRAME_MS.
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
      projectId: 'station-meteo',
      scene,
      software,
      lcd: { texture: lcdTex, defaultLines: STATION_LCD_DEFAULT, kind: 'station' },
      leds: [
        { id: 'led-green', getObj: () => install.find((it) => it.id === 'led0')?.obj },
        { id: 'led-yellow', getObj: () => install.find((it) => it.id === 'led1')?.obj },
        { id: 'led-red', getObj: () => install.find((it) => it.id === 'led2')?.obj },
      ],
      parts: [{ id: 'hcsr', obj: hcsr, pos: [4.175, 0, 0.34], rot: 0 }],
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

  let focusMode = false
  let highlightedWireIndex = null

  function applyWireFocus() {
    const stepWires = wires.filter((w) => w.userData.step === currentStep)
    const hasStepWires = stepWires.length > 0
    const active = focusMode && !showAll && hasStepWires
    const targetWire = highlightedWireIndex !== null ? (stepWires[highlightedWireIndex] || null) : null
    const animatingWire = Boolean(wiring || wireIn)

    for (const w of wires) {
      const s = w.userData.step
      const ud = w.userData
      if (targetWire) {
        const isTarget = w === targetWire
        const dimmed = !isTarget
        for (const m of ud.materials) {
          if (m.transparent !== dimmed) {
            m.transparent = dimmed
            m.needsUpdate = true
          }
          m.opacity = isTarget ? 1 : (s < currentStep && active ? 0.14 : 0.25)
          m.depthWrite = isTarget
        }
        if (s < currentStep) {
          if (ud.startParts) for (const p of ud.startParts) p.visible = !dimmed
          if (ud.endParts) for (const p of ud.endParts) p.visible = !dimmed
        } else if (!animatingWire) {
          if (ud.startParts) for (const p of ud.startParts) p.visible = true
          if (ud.endParts) for (const p of ud.endParts) p.visible = true
        }
        if (!animatingWire) {
          setWireGlow(w, isTarget, isTarget ? 0.85 : 0)
        }
      } else {
        const dimmed = active && s < currentStep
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
        } else if (!animatingWire) {
          if (ud.startParts) for (const p of ud.startParts) p.visible = true
          if (ud.endParts) for (const p of ud.endParts) p.visible = true
        }
        if (!animatingWire) {
          if (s === currentStep && !showAll) setWireGlow(w, true, active ? 0.34 : 0)
          else setWireGlow(w, false)
        }
      }
    }
  }

  function highlightWire(stepWireIndex) {
    const next = stepWireIndex === null || stepWireIndex === undefined || !Number.isInteger(stepWireIndex) || stepWireIndex < 0 ? null : stepWireIndex
    if (next === highlightedWireIndex) return
    highlightedWireIndex = next
    applyWireFocus()
    dirty = true
    schedule()
  }

  let stepInit = false
  function setStep(index) {
    const next = Math.max(0, Math.min(steps.length - 1, index))
    const prev = currentStep
    const forward = stepInit && next > prev
    cancelWireIn()
    if (wiring) cancelWiring()
    currentStep = next
    highlightedWireIndex = null
    stepInit = true
    for (const w of wires) {
      const s = w.userData.step
      w.visible = showAll || s <= currentStep
      resetWireAnimState(w)
      // Aperçu 3D (montage fini) : tous les fils sont opaques, sans halo d'étape.
      setWireGlow(w, !showAll && s === currentStep)
    }
    applyWireFocus()
    const stepId = steps[currentStep] ? steps[currentStep].id : ''
    for (const c of callouts) c.el.classList.toggle('is-visible', calloutsVisible && c.step === stepId)
    setInstalled(currentStep, forward ? prev : -1)
    syncDemo()
    animateCamera(STEP_VIEWS[stepId] || VIEWS.hero)
    const incoming = wires.filter((w) => w.userData.step === currentStep)
    if (incoming.length) startWireIn(incoming)
    dirty = true
    schedule()
  }

  const proj = new THREE.Vector3()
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
  MAT.table = table.material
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

  // API publique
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
    // Libère toutes les ressources propres à la scène (pièces, fils, écran, barrette, résistances,
    // pointes et anneaux d'animation, tapis) ; les ressources marquées `userData.shared` sont
    // conservées pour les scènes suivantes.
    for (const p of Object.values(parts)) disposeLocal(p)
    for (const o of [lcdScreen, lcdGlass, pot, dht, hcsr, resistorBank, resistorRealGroup, usbCable, ...wires, tip, spot]) {
      if (o) disposeLocal(o)
    }
    disposeLocal(table)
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

  return { setStep, setCamera, resetCamera, setAutoRotate, zoomBy, playWiring, canPlayWiring, getPlayLabel, toggleFocus, highlightWire, toggleWireframe, toggleCallouts, resize, dispose, lowPower: software }
}
