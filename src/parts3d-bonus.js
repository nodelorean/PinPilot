// Pièces bonus (hors kit ELEGOO) : modèles 3D procéduraux pour la bibliothèque de l'inventaire.
// Mêmes conventions que parts3d.js : 1 unité = 2 cm, +Y vers le haut, face avant vers +Z.
import * as THREE from 'three'
import {
  M,
  add,
  ball,
  box,
  canvasTex,
  cyl,
  extrude,
  gloss,
  label,
  lathe,
  metal,
  miniCapacitor,
  miniResistor,
  mountingHoles,
  pcbBoard,
  pcbTex,
  pinHeader,
  pinLabels,
  plastic,
  rbox,
  wire,
} from './parts3d-common.js'

function linesTex(lines, { w = 256, h = 128, size = 40, color = '#f4f1e8', bg = null, font = 'sans-serif', weight = 'bold', gap = 1.15 } = {}) {
  return canvasTex(w, h, (ctx, W, H) => {
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)
    } else ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px ${font}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const total = lines.length
    lines.forEach((line, i) => {
      const y = H / 2 + (i - (total - 1) / 2) * size * gap
      ctx.fillText(line, W / 2, y + 2)
    })
  })
}

/* ---------- Écran OLED 0,96" I2C ---------- */

export function buildOled() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 480,
    color: '#1f4f9c',
    seed: 101,
    traces: 10,
    pads: [[0.35, 0.86, 8], [0.45, 0.86, 8], [0.55, 0.86, 8], [0.65, 0.86, 8]],
    holes: [[0.056, 0.116, 12], [0.944, 0.116, 12], [0.056, 0.964, 12], [0.944, 0.964, 12]],
    texts: [['OLED 0.96"', 0.5, 0.12, 24], ['GND VCC SCL SDA', 0.5, 0.93, 14]],
  })
  pcbBoard(g, 1.35, 1.25, 0.3, 0.06, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.6, -0.48], [0.6, -0.48], [-0.6, 0.58], [0.6, 0.58]], 0.33)
  // vitre noire et zone active
  rbox(g, 1.18, 0.07, 0.72, 0.03, gloss(0x0b0d12, { rough: 0.12, clear: 1, clearRough: 0.04 }), 0, 0.365, -0.02)
  const screenTex = canvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#04070c'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#8be9ff'
    ctx.shadowColor = 'rgba(110,220,255,0.85)'
    ctx.shadowBlur = 12
    ctx.font = 'bold 50px monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText('T:22.5C H:48%', 36, 86)
    ctx.fillText('Presence !', 36, 176)
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(139,233,255,0.45)'
    ctx.lineWidth = 3
    ctx.strokeRect(12, 12, W - 24, H - 24)
  })
  const screen = add(
    g,
    new THREE.PlaneGeometry(0.64, 0.32),
    new THREE.MeshPhysicalMaterial({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.95, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }),
    0,
    0.402,
    -0.02,
  )
  screen.rotation.x = -Math.PI / 2
  screen.castShadow = false
  // nappe souple entre l'écran et la carte
  const flex = canvasTex(128, 32, (ctx, W, H) => {
    ctx.fillStyle = '#d98f2b'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#f0c060'
    ctx.lineWidth = 2
    for (let x = 8; x < W; x += 10) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
  })
  label(g, flex, 0.46, 0.1, 0, 0.336, 0.345, { rx: -Math.PI / 2 })
  miniCapacitor(g, -0.48, 0.33, 0.44, { r: 0.045, h: 0.08 })
  miniResistor(g, 0.48, 0.35, 0.44, { len: 0.14, r: 0.025 })
  pinHeader(g, [-0.3, -0.1, 0.1, 0.3], { z: 0.46, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['GND', 'VCC', 'SCL', 'SDA'], -0.3, 0.2, 0.333, 0.6, { w: 512, h: 80, size: 44 })
  return g
}

/* ---------- Capteur de mouvement PIR HC-SR501 ---------- */

export function buildPir() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 560,
    color: '#1f7a4a',
    seed: 111,
    traces: 12,
    pads: [[0.269, 0.87, 8], [0.5, 0.87, 8], [0.731, 0.87, 8]],
    holes: [[0.077, 0.087, 12], [0.923, 0.087, 12], [0.077, 0.96, 12], [0.923, 0.96, 12]],
    texts: [['HC-SR501', 0.5, 0.12, 24], ['VCC OUT GND', 0.5, 0.93, 14]],
  })
  pcbBoard(g, 1.3, 1.5, 0.3, 0.06, { color: 0x1f7a4a, tex })
  mountingHoles(g, [[-0.55, -0.62], [0.55, -0.62], [-0.55, 0.74], [0.55, 0.74]], 0.33)
  // lentille de Fresnel facettée
  cyl(g, 0.49, 0.5, 0.05, plastic(0xf4f1ea, { rough: 0.4, clear: 0.5 }), 0, 0.355, -0.04, 36)
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f1ea,
    roughness: 0.32,
    metalness: 0,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
    flatShading: true,
    transparent: true,
    opacity: 0.94,
  })
  const dome = add(g, new THREE.SphereGeometry(0.48, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, 0, 0.37, -0.04)
  dome.scale.set(1, 0.72, 1)
  // potentiomètres de réglage (sensibilité et temporisation)
  for (const x of [-0.4, 0.4]) {
    rbox(g, 0.22, 0.14, 0.22, 0.03, M.blue, x, 0.4, -0.52)
    cyl(g, 0.06, 0.06, 0.03, M.silver, x, 0.48, -0.52, 16)
    box(g, 0.08, 0.012, 0.016, M.dark, x, 0.497, -0.52)
  }
  // cavalier de sélection (3 picots)
  for (const x of [-0.08, 0, 0.08]) box(g, 0.03, 0.16, 0.03, M.gold, x, 0.41, -0.6)
  rbox(g, 0.14, 0.12, 0.1, 0.02, M.black, 0.04, 0.47, -0.6)
  pinHeader(g, [-0.3, 0, 0.3], { z: 0.56, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.3 })
  pinLabels(g, ['VCC', 'OUT', 'GND'], -0.3, 0.3, 0.332, 0.69, { w: 512, h: 64, size: 44 })
  return g
}

/* ---------- Capteur DHT22 (AM2302) ---------- */

export function buildDht22() {
  const g = new THREE.Group()
  const white = plastic(0xf2efe8, { rough: 0.4, clear: 0.45 })
  const whiteDark = plastic(0xe9e5dc, { rough: 0.45, clear: 0.35 })
  const tex = pcbTex({
    w: 512,
    h: 440,
    color: '#1f4f9c',
    seed: 121,
    traces: 8,
    pads: [[0.28, 0.814, 9], [0.5, 0.814, 9], [0.72, 0.814, 9]],
    holes: [[0.07, 0.151, 12], [0.93, 0.151, 12]],
    texts: [['DHT22', 0.5, 0.78, 28], ['VCC DATA GND', 0.5, 0.9, 14]],
  })
  pcbBoard(g, 1.0, 0.86, 0.28, 0.08, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.43, -0.3], [0.43, -0.3]], 0.32)
  // boîtier blanc ajouré
  rbox(g, 0.86, 1.0, 0.32, 0.06, white, 0, 0.82, -0.06)
  rbox(g, 0.7, 0.06, 0.3, 0.025, whiteDark, 0, 1.34, -0.06)
  // grille : cavité sombre + barreaux blancs en relief
  const cavity = add(g, new THREE.PlaneGeometry(0.68, 0.8), new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.85 }), 0, 0.86, 0.101)
  cavity.castShadow = false
  for (let i = 0; i < 5; i++) box(g, 0.024, 0.8, 0.012, white, -0.34 + i * 0.17, 0.86, 0.106)
  for (let j = 0; j < 7; j++) box(g, 0.68, 0.024, 0.012, white, 0, 0.46 + j * 0.1333, 0.106)
  // patte de fixation percée
  rbox(g, 0.2, 0.5, 0.3, 0.05, white, -0.48, 0.62, -0.06)
  const hole = cyl(g, 0.055, 0.055, 0.32, M.dark, -0.48, 0.72, -0.06, 16)
  hole.rotation.x = Math.PI / 2
  hole.castShadow = false
  label(g, linesTex(['DHT22'], { w: 192, h: 48, size: 30, color: '#3c4046' }), 0.22, 0.055, 0, 0.37, 0.102, { transparent: true })
  pinHeader(g, [-0.22, 0, 0.22], { z: 0.27, yPcb: 0.32, top: 0.11, up: 0.1, down: 0.26 })
  pinLabels(g, ['VCC', 'DATA', 'GND'], -0.22, 0.22, 0.322, 0.39, { w: 384, h: 64, size: 40 })
  return g
}

/* ---------- Encodeur rotatif KY-040 ---------- */

export function buildRotary() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 420,
    h: 560,
    color: '#1f4f9c',
    seed: 131,
    traces: 10,
    pads: [[0.195, 0.833, 7], [0.348, 0.833, 7], [0.5, 0.833, 7], [0.652, 0.833, 7], [0.805, 0.833, 7]],
    holes: [[0.081, 0.087, 12], [0.919, 0.087, 12]],
    texts: [['KY-040', 0.5, 0.12, 24], ['CLK DT SW + GND', 0.5, 0.93, 13]],
  })
  pcbBoard(g, 1.05, 1.5, 0.3, 0.06, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.44, -0.62], [0.44, -0.62]], 0.33)
  // corps de l'encodeur
  rbox(g, 0.52, 0.42, 0.44, 0.04, metal(0x8f949c, 0.34), 0, 0.54, -0.2)
  rbox(g, 0.58, 0.05, 0.5, 0.02, M.silver, 0, 0.765, -0.2)
  // écrou hexagonal et bague filetée
  cyl(g, 0.15, 0.15, 0.05, M.silver, 0, 0.815, -0.2, 6)
  cyl(g, 0.12, 0.12, 0.14, M.silver, 0, 0.86, -0.2, 24)
  cyl(g, 0.06, 0.06, 0.16, M.steel, 0, 0.98, -0.2, 16)
  // bouton poussoir
  rbox(g, 0.26, 0.14, 0.26, 0.03, M.dark, 0, 0.4, 0.18)
  cyl(g, 0.085, 0.085, 0.08, plastic(0x2a2c31, { rough: 0.45, clear: 0.3 }), 0, 0.5, 0.18, 18)
  // deux résistances de tirage
  miniResistor(g, -0.32, 0.36, 0.16, { len: 0.18, r: 0.035 })
  miniResistor(g, 0.32, 0.36, 0.16, { len: 0.18, r: 0.035 })
  // bouton rotatif noir cranté, avec repère blanc
  const knob = new THREE.Group()
  knob.position.set(0, 1.06, -0.2)
  const knobMat = plastic(0x1a1b1f, { rough: 0.5, clear: 0.35 })
  lathe(knob, [[0, -0.14], [0.25, -0.14], [0.27, -0.1], [0.27, 0.1], [0.25, 0.14], [0.2, 0.15], [0, 0.145]], knobMat, 0, 0, 0, 32)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const rib = box(knob, 0.035, 0.24, 0.035, knobMat, Math.cos(a) * 0.265, 0, Math.sin(a) * 0.265)
    rib.rotation.y = -a
  }
  box(knob, 0.035, 0.02, 0.2, M.white, 0, 0.155, 0.07)
  g.add(knob)
  pinHeader(g, [-0.32, -0.16, 0, 0.16, 0.32], { z: 0.5, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['CLK', 'DT', 'SW', '+', 'GND'], -0.32, 0.16, 0.333, 0.65, { w: 640, h: 80, size: 44 })
  return g
}

/* ---------- Capteur d'humidité du sol ---------- */

export function buildSoil() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 420,
    h: 360,
    color: '#1f4f9c',
    seed: 141,
    traces: 8,
    pads: [[0.2, 0.1, 7], [0.4, 0.1, 7], [0.6, 0.1, 7], [0.8, 0.1, 7]],
    holes: [[0.1, 0.147, 11], [0.9, 0.147, 11]],
    texts: [['SOIL', 0.5, 0.14, 24], ['VCC GND DO AO', 0.5, 0.94, 13]],
  })
  const board = new THREE.Group()
  board.position.z = -0.65
  g.add(board)
  pcbBoard(board, 1.0, 0.85, 0.3, 0.06, { color: 0x1f4f9c, tex })
  mountingHoles(board, [[-0.4, -0.3], [0.4, -0.3]], 0.33)
  // fourche : deux lames PCB prolongées par des pistes cuivre
  const shape = new THREE.Shape()
  shape.moveTo(-0.3, -0.25)
  shape.lineTo(0.3, -0.25)
  shape.lineTo(0.3, 1.15)
  shape.lineTo(0.19, 1.27)
  shape.lineTo(0.08, 1.15)
  shape.lineTo(0.08, -0.05)
  shape.lineTo(-0.08, -0.05)
  shape.lineTo(-0.08, 1.15)
  shape.lineTo(-0.19, 1.27)
  shape.lineTo(-0.3, 1.15)
  shape.closePath()
  const fork = extrude(g, shape, 0.06, M.pcbBlue, 0, 0.3, 0, { bevel: 0.008, bevelSegments: 2 })
  fork.rotation.x = Math.PI / 2
  // pistes cuivre exposées sur les deux lames
  for (const x of [-0.19, 0.19]) {
    const strip = box(g, 0.12, 0.006, 1.26, M.copper, x, 0.334, 0.5)
    strip.castShadow = false
    const tip = add(g, new THREE.ConeGeometry(0.085, 0.14, 4), M.copper, x, 0.334, 1.2)
    tip.rotation.x = Math.PI / 2
    tip.rotation.y = Math.PI / 4
    tip.scale.set(1, 1, 0.06)
  }
  // comparateur (DIP-8) et potentiomètre de seuil
  rbox(board, 0.36, 0.13, 0.24, 0.03, M.black, -0.1, 0.395, 0.05)
  const notch = cyl(board, 0.06, 0.06, 0.135, M.dark, -0.26, 0.395, 0.05, 14)
  notch.castShadow = false
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(board, 0.035, 0.04, 0.06, M.tin, -0.22 + i * 0.08, 0.36, 0.05 + s * 0.15)
  rbox(board, 0.3, 0.22, 0.3, 0.04, M.blue, 0.26, 0.44, -0.01)
  cyl(board, 0.07, 0.07, 0.03, M.silver, 0.26, 0.56, -0.01, 16)
  box(board, 0.1, 0.012, 0.02, M.dark, 0.26, 0.578, -0.01)
  // LED témoins et résistances
  for (const [x, c] of [[-0.32, 0xd83a2e], [-0.12, 0x3fd06a]]) {
    const led = rbox(board, 0.1, 0.06, 0.07, 0.02, gloss(c, { emissive: c, emissiveIntensity: 0.35 }), x, 0.36, 0.23, 2)
    led.castShadow = false
  }
  miniResistor(board, 0.08, 0.36, 0.23, { len: 0.16, r: 0.03 })
  miniResistor(board, 0.24, 0.36, 0.23, { len: 0.16, r: 0.03 })
  pinLabels(board, ['VCC', 'GND', 'DO', 'AO'], -0.3, 0.2, 0.333, -0.21, { w: 512, h: 72, size: 42 })
  pinHeader(board, [-0.3, -0.1, 0.1, 0.3], { z: -0.34, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  return g
}

/* ---------- Moteur pas-à-pas 28BYJ-48 ---------- */

export function buildStepper() {
  const g = new THREE.Group()
  const blueMetal = metal(0x2c5f96, 0.36)
  const drum = lathe(g, [[0, -0.39], [0.48, -0.39], [0.52, -0.35], [0.52, 0.35], [0.5, 0.39], [0, 0.39]], blueMetal, 0, 0.56, -0.12, 40)
  drum.rotation.x = Math.PI / 2
  const seam = cyl(g, 0.53, 0.53, 0.035, plastic(0x234c7a, { rough: 0.4, clear: 0.4 }), 0, 0.56, 0.02, 40)
  seam.rotation.x = Math.PI / 2
  // boîtier réducteur blanc
  const gearbox = cyl(g, 0.47, 0.47, 0.14, M.white, 0, 0.56, 0.34, 36)
  gearbox.rotation.x = Math.PI / 2
  const cap = cyl(g, 0.25, 0.27, 0.16, M.white, 0, 0.56, 0.46, 28)
  cap.rotation.x = Math.PI / 2
  // oreilles de fixation
  for (const s of [-1, 1]) {
    rbox(g, 0.2, 0.15, 0.1, 0.03, M.white, s * 0.6, 0.56, 0.35)
    const hole = cyl(g, 0.045, 0.045, 0.11, M.dark, s * 0.63, 0.56, 0.35, 12)
    hole.rotation.x = Math.PI / 2
    hole.castShadow = false
  }
  // vis du carter
  const screw = cyl(g, 0.035, 0.035, 0.02, M.silver, 0.16, 0.56, 0.545, 12)
  screw.rotation.x = Math.PI / 2
  // axe et pignon
  const shaft = cyl(g, 0.055, 0.055, 0.3, M.steel, 0, 0.56, 0.66, 16)
  shaft.rotation.x = Math.PI / 2
  const pinion = cyl(g, 0.09, 0.09, 0.14, M.white, 0, 0.56, 0.84, 16)
  pinion.rotation.x = Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    box(g, 0.03, 0.045, 0.12, M.white, Math.cos(a) * 0.095, 0.56 + Math.sin(a) * 0.095, 0.84)
  }
  // 5 fils de commande vers la prise blanche
  const cols = [0x2f7fe6, 0xd85a9a, 0xe8c23a, 0xe07a28, 0xd83a2e]
  cols.forEach((c, i) => {
    wire(g, [[0.28, 0.2, -0.24], [0.34 + i * 0.02, 0.1, -0.52], [0.2 + i * 0.045, 0.055, -0.74], [0.12 + i * 0.045, 0.07, -0.95]], 0.024, plastic(c, { rough: 0.4, clear: 0.4 }), 18)
  })
  rbox(g, 0.42, 0.13, 0.22, 0.03, M.white, 0.21, 0.085, -1.04)
  for (let i = 0; i < 5; i++) {
    box(g, 0.045, 0.03, 0.06, M.dark, 0.045 + i * 0.0825, 0.153, -1.04)
    box(g, 0.025, 0.02, 0.05, M.gold, 0.045 + i * 0.0825, 0.15, -1.04)
  }
  return g
}

/* ---------- Module driver ULN2003 ---------- */

export function buildUln2003() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 512,
    color: '#1f4f9c',
    seed: 151,
    traces: 12,
    pads: [[0.25, 0.82, 7], [0.35, 0.82, 7], [0.45, 0.82, 7], [0.55, 0.82, 7], [0.65, 0.82, 7], [0.75, 0.82, 7]],
    holes: [[0.067, 0.067, 12], [0.933, 0.933, 12]],
    texts: [['ULN2003', 0.5, 0.12, 26], ['IN1 IN2 IN3 IN4 VCC GND', 0.5, 0.93, 13]],
  })
  pcbBoard(g, 1.5, 1.5, 0.3, 0.06, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.65, -0.65], [0.65, 0.65]], 0.33)
  // circuit ULN2003 (DIP-16)
  rbox(g, 0.88, 0.14, 0.34, 0.03, M.black, 0, 0.4, -0.05)
  const notch = cyl(g, 0.08, 0.08, 0.145, M.dark, -0.42, 0.4, -0.05, 16)
  notch.castShadow = false
  for (let i = 0; i < 8; i++) {
    const x = -0.37 + i * 0.106
    for (const s of [-1, 1]) {
      box(g, 0.04, 0.05, 0.07, M.tin, x, 0.355, -0.05 + s * 0.2)
      box(g, 0.035, 0.12, 0.025, M.tin, x, 0.29, -0.05 + s * 0.24)
    }
  }
  label(g, linesTex(['ULN2003A'], { w: 256, h: 48, size: 26 }), 0.6, 0.11, 0, 0.472, -0.05, { rx: -Math.PI / 2, transparent: true })
  // 4 LED témoins + résistances
  for (let i = 0; i < 4; i++) {
    const x = -0.42 + i * 0.28
    const led = rbox(g, 0.12, 0.07, 0.08, 0.02, gloss(0xd83a2e, { emissive: 0xd83a2e, emissiveIntensity: 0.45 }), x, 0.365, -0.34, 2)
    led.castShadow = false
    miniResistor(g, x, 0.35, -0.46, { len: 0.16, r: 0.03 })
  }
  // prise blanche 5 broches pour le moteur
  rbox(g, 0.62, 0.22, 0.2, 0.03, M.white, 0, 0.44, -0.62)
  for (let i = 0; i < 5; i++) {
    box(g, 0.07, 0.03, 0.1, M.dark, -0.2 + i * 0.1, 0.555, -0.62)
    box(g, 0.04, 0.02, 0.07, M.gold, -0.2 + i * 0.1, 0.552, -0.62)
  }
  pinHeader(g, [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375], { z: 0.48, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['IN1', 'IN2', 'IN3', 'IN4', 'VCC', 'GND'], -0.375, 0.15, 0.332, 0.64, { w: 768, h: 64, size: 40 })
  return g
}

/* ---------- Transistor NPN 2N2222 ---------- */

export function buildTransistor() {
  const g = new THREE.Group()
  const bodyMat = plastic(0x17181b, { rough: 0.45, clear: 0.3 })
  // boîtier TO-92 : section en D (face plate vers l'avant)
  const shape = new THREE.Shape()
  const a0 = Math.atan2(0.14, 0.195)
  shape.moveTo(-0.195, 0.14)
  shape.lineTo(0.195, 0.14)
  shape.absarc(0, 0, 0.24, a0, -(Math.PI + a0), true)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 16, steps: 1 })
  geo.translate(0, 0, -0.17)
  geo.rotateX(Math.PI / 2)
  add(g, geo, bodyMat, 0, 0.62, 0)
  // marquage laser + repère des pattes (E, B, C)
  const tag = linesTex(['2N2222', 'NPN', 'E   B   C'], { w: 256, h: 160, size: 34, gap: 1.3, color: 'rgba(232,232,226,0.88)' })
  label(g, tag, 0.32, 0.2, 0, 0.63, 0.158, { transparent: true })
  // 3 pattes : émetteur, base, collecteur
  for (const x of [-0.12, 0, 0.12]) {
    box(g, 0.04, 0.42, 0.02, M.tin, x, 0.24, 0.02)
    box(g, 0.06, 0.07, 0.03, M.tin, x, 0.42, 0.02)
  }
  return g
}

/* ---------- Condensateur électrolytique 470 µF ---------- */

export function buildCapacitor() {
  const g = new THREE.Group()
  const sleeve = canvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#1b1c21'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#c3c8cf'
    ctx.fillRect(180, 0, 48, H)
    ctx.fillStyle = '#26272c'
    ctx.font = 'bold 38px monospace'
    ctx.textAlign = 'center'
    for (const y of [64, 136, 208]) ctx.fillText('−', 204, y)
    ctx.fillStyle = '#eceff3'
    ctx.font = 'bold 54px sans-serif'
    ctx.fillText('470µF', 290, 104)
    ctx.font = 'bold 42px monospace'
    ctx.fillText('16V', 290, 178)
  })
  // corps : bas arrondi, manchon, dessus aluminium
  lathe(g, [[0, 0.17], [0.24, 0.17], [0.27, 0.19], [0.28, 0.22], [0.28, 0.74], [0.27, 0.77], [0.25, 0.785], [0, 0.785]], plastic(0x1b1c21, { rough: 0.4, clear: 0.4 }), 0, 0, 0, 36)
  const can = cyl(g, 0.281, 0.281, 0.56, new THREE.MeshPhysicalMaterial({ map: sleeve, roughness: 0.36, clearcoat: 0.5 }), 0, 0.49, 0, 36)
  can.rotation.y = Math.PI
  cyl(g, 0.26, 0.26, 0.03, M.silver, 0, 0.785, 0, 32)
  box(g, 0.26, 0.008, 0.02, plastic(0x8d9299, { rough: 0.4, clear: 0.2 }), 0, 0.803, 0)
  box(g, 0.02, 0.008, 0.26, plastic(0x8d9299, { rough: 0.4, clear: 0.2 }), 0, 0.803, 0)
  // bouchon caoutchouc et pattes (la plus longue est le +)
  cyl(g, 0.24, 0.24, 0.04, M.rubber, 0, 0.15, 0, 28)
  cyl(g, 0.035, 0.035, 0.34, M.tin, -0.1, 0.17, 0, 12)
  cyl(g, 0.035, 0.035, 0.3, M.tin, 0.1, 0.15, 0, 12)
  return g
}

/* ---------- Diode 1N4007 ---------- */

export function buildDiode() {
  const g = new THREE.Group()
  const bodyMat = plastic(0x1c1d22, { rough: 0.4, clear: 0.4 })
  const body = lathe(g, [[0, -0.22], [0.08, -0.22], [0.11, -0.19], [0.11, 0.19], [0.08, 0.22], [0, 0.22]], bodyMat, 0, 0.3, 0, 28)
  body.rotation.z = Math.PI / 2
  // anneau argenté du côté cathode
  const band = cyl(g, 0.114, 0.114, 0.05, M.silver, 0.15, 0.3, 0, 28)
  band.rotation.z = Math.PI / 2
  // marquage sur le dessus
  const tag = linesTex(['1N4007'], { w: 256, h: 64, size: 40, font: 'monospace', color: 'rgba(228,230,232,0.85)' })
  label(g, tag, 0.26, 0.065, -0.06, 0.414, 0, { rx: -Math.PI / 2, transparent: true })
  // pattes axiales coudées vers le bas
  for (const s of [-1, 1]) {
    const hleg = cyl(g, 0.026, 0.026, 0.34, M.tin, s * 0.42, 0.3, 0, 10)
    hleg.rotation.z = Math.PI / 2
    cyl(g, 0.026, 0.026, 0.28, M.tin, s * 0.59, 0.16, 0, 10)
    ball(g, 0.026, M.tin, s * 0.59, 0.3, 0)
  }
  return g
}

/* ---------- Carte type Raspberry Pi (repli si le GLB ne charge pas) ---------- */

export function buildPiFallback() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 768,
    h: 512,
    color: '#1f7a4a',
    seed: 161,
    traces: 22,
    holes: [[0.06, 0.08, 14], [0.94, 0.08, 14], [0.06, 0.92, 14], [0.94, 0.92, 14]],
    texts: [['SBC', 0.5, 0.5, 40], ['GPIO', 0.5, 0.2, 18]],
  })
  pcbBoard(g, 4.25, 2.75, 0.05, 0.09, { color: 0x1f7a4a, tex })
  mountingHoles(g, [[-1.9, -1.15], [1.9, -1.15], [-1.9, 1.15], [1.9, 1.15]], 0.095)
  // connecteur GPIO 2×20
  rbox(g, 2.6, 0.16, 0.24, 0.02, M.black, 0.65, 0.18, -1.15)
  for (let i = 0; i < 20; i++) {
    for (const z of [-1.19, -1.11]) {
      box(g, 0.045, 0.1, 0.045, M.gold, -0.55 + i * 0.127, 0.31, z)
      const cone = add(g, new THREE.ConeGeometry(0.032, 0.05, 4), M.gold, -0.55 + i * 0.127, 0.385, z)
      cone.rotation.y = Math.PI / 4
    }
  }
  // puce et blindage
  rbox(g, 0.6, 0.08, 0.6, 0.03, M.steel, 0, 0.14, -0.25)
  rbox(g, 0.9, 0.05, 0.5, 0.02, M.dark, 0.9, 0.12, 0.25)
  // ports USB et Ethernet
  rbox(g, 0.75, 0.5, 0.62, 0.03, M.silver, -1.3, 0.36, 0.95)
  box(g, 0.55, 0.3, 0.02, M.dark, -1.3, 0.36, 1.265)
  for (const z of [0.2, -0.25]) {
    rbox(g, 0.68, 0.34, 0.56, 0.03, M.silver, -1.9, 0.28, z)
    box(g, 0.5, 0.18, 0.02, M.dark, -1.9, 0.28, z + 0.285)
    box(g, 0.42, 0.03, 0.03, M.steel, -1.9, 0.28, z + 0.29)
  }
  // jack d'alimentation
  rbox(g, 0.4, 0.2, 0.3, 0.03, M.black, 1.75, 0.2, 0.82)
  return g
}

export const BONUS_BUILDERS = {
  oled: buildOled,
  pir: buildPir,
  dht22: buildDht22,
  rotary: buildRotary,
  soil: buildSoil,
  stepper: buildStepper,
  uln2003: buildUln2003,
  transistor: buildTransistor,
  capacitor: buildCapacitor,
  diode: buildDiode,
  pi: buildPiFallback,
}
