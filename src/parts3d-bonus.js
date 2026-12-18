// Pièces bonus (hors kit ELEGOO) : modèles 3D procéduraux pour la bibliothèque de l'inventaire.
// Mêmes conventions que parts3d.js : 1 unité = 2 cm, +Y vers le haut, face avant vers +Z.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...opts })

const M = {
  gold: std(0xd9b36a, { metalness: 0.9, roughness: 0.28 }),
  tin: std(0xc6cad0, { metalness: 0.85, roughness: 0.3 }),
  silver: std(0xcfd3d8, { metalness: 0.82, roughness: 0.26 }),
  dark: std(0x1b1c1f, { roughness: 0.5 }),
  black: std(0x111214, { roughness: 0.46 }),
  pcbBlue: std(0x1f4f9c, { roughness: 0.42 }),
  pcbGreen: std(0x1f7a4a, { roughness: 0.46 }),
  white: std(0xf2efe8, { roughness: 0.42 }),
  cream: std(0xe6d7b4, { roughness: 0.55 }),
  steel: std(0xb9bec6, { metalness: 0.75, roughness: 0.34 }),
  copper: std(0xb5824e, { metalness: 0.75, roughness: 0.35 }),
}

function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z)
const rbox = (p, w, h, d, r, m, x, y, z, seg = 3) => add(p, new RoundedBoxGeometry(w, h, d, seg, r), m, x, y, z)
const cyl = (p, rt, rb, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z)

function wire(p, pts, radius, m, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)))
  return add(p, new THREE.TubeGeometry(curve, seg, radius, 7, false), m)
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function label(parent, tex, w, h, x, y, z, { rx = 0, ry = 0, rz = 0, transparent = false, rough = 0.55 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0, transparent, depthWrite: !transparent })
  const m = add(parent, new THREE.PlaneGeometry(w, h), mat, x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = false
  return m
}

// Bande d'étiquettes de broches : une étiquette par cellule, alignée sur l'espacement des picots.
function pinLabelTex(labels, { color = '#f4f1e8', w = 512, h = 96, size = 44 } = {}) {
  return canvasTex(w, h, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    labels.forEach((text, i) => {
      const cw = W / labels.length
      ctx.font = `bold ${Math.min(size, Math.floor(cw / (text.length * 0.62)))}px monospace`
      ctx.fillText(text, cw * (i + 0.5), H / 2 + 3)
    })
  })
}

function pinLabels(g, labels, x0, spacing, y, z, { w = 512, h = 96, size = 44, rx = -Math.PI / 2, color = '#f4f1e8' } = {}) {
  const tex = pinLabelTex(labels, { color, w, h, size })
  const width = spacing * labels.length
  return label(g, tex, width, width * (h / w), x0 + (spacing * (labels.length - 1)) / 2, y, z, { rx, transparent: true })
}

// Barrette de broches : socle plastique noir, picots dorés au-dessus, pattes en étain en dessous.
function pinHeader(g, xs, { z, yPcb, top = 0.11, up = 0.1, down = 0.28, pinW = 0.045, baseD = 0.12 }) {
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  rbox(g, x1 - x0 + 0.13, top, baseD, 0.015, M.black, (x0 + x1) / 2, yPcb + top / 2, z, 2)
  for (const x of xs) {
    box(g, pinW, up, pinW, M.gold, x, yPcb + top + up / 2, z)
    box(g, pinW, down, pinW, M.tin, x, yPcb - down / 2, z)
  }
}

function mountingHoles(g, pts, y) {
  for (const [x, z] of pts) {
    const h = cyl(g, 0.05, 0.05, 0.075, M.dark, x, y, z, 14)
    h.castShadow = false
  }
}

/* ---------- Écran OLED 0,96" I2C ---------- */

export function buildOled() {
  const g = new THREE.Group()
  rbox(g, 1.35, 0.06, 1.25, 0.03, M.pcbBlue, 0, 0.3, 0.05)
  mountingHoles(g, [[-0.6, -0.48], [0.6, -0.48], [-0.6, 0.58], [0.6, 0.58]], 0.3)
  // vitre noire et zone active
  rbox(g, 1.18, 0.07, 0.72, 0.025, std(0x0b0d12, { roughness: 0.18, metalness: 0.15 }), 0, 0.365, -0.02)
  box(g, 1.06, 0.006, 0.6, std(0x05070b, { roughness: 0.2 }), 0, 0.402, -0.02)
  const tex = canvasTex(512, 256, (ctx, W, H) => {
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
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.95, roughness: 0.3 }),
    0,
    0.407,
    -0.02,
  )
  screen.rotation.x = -Math.PI / 2
  screen.castShadow = false
  // nappe souple entre l'écran et la carte
  box(g, 0.46, 0.012, 0.1, std(0xe0a44a, { roughness: 0.4 }), 0, 0.336, 0.345)
  for (const x of [-0.48, 0.48]) box(g, 0.08, 0.05, 0.05, std(0xc8a878, { roughness: 0.5 }), x, 0.355, 0.44)
  pinHeader(g, [-0.3, -0.1, 0.1, 0.3], { z: 0.46, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['GND', 'VCC', 'SCL', 'SDA'], -0.3, 0.2, 0.333, 0.6, { w: 512, h: 80, size: 44 })
  return g
}

/* ---------- Capteur de mouvement PIR HC-SR501 ---------- */

export function buildPir() {
  const g = new THREE.Group()
  rbox(g, 1.3, 0.06, 1.5, 0.26, M.pcbGreen, 0, 0.3, 0.05)
  mountingHoles(g, [[-0.55, -0.62], [0.55, -0.62], [-0.55, 0.74], [0.55, 0.74]], 0.3)
  // lentille de Fresnel facettée
  cyl(g, 0.49, 0.5, 0.05, std(0xf4f1ea, { roughness: 0.55 }), 0, 0.355, -0.04, 32)
  const dome = add(g, new THREE.SphereGeometry(0.48, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2), std(0xf4f1ea, { roughness: 0.5, flatShading: true }), 0, 0.37, -0.04)
  dome.scale.set(1, 0.72, 1)
  // potentiomètres de réglage (sensibilité et temporisation)
  for (const x of [-0.4, 0.4]) {
    rbox(g, 0.22, 0.14, 0.22, 0.03, std(0x2f6fc4, { roughness: 0.4 }), x, 0.4, -0.52)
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
  rbox(g, 1.0, 0.08, 0.86, 0.03, M.pcbBlue, 0, 0.28, 0.05)
  mountingHoles(g, [[-0.43, -0.3], [0.43, -0.3]], 0.28)
  // boîtier blanc et chapeau
  rbox(g, 0.86, 1.0, 0.36, 0.06, M.white, 0, 0.82, -0.06)
  rbox(g, 0.7, 0.06, 0.3, 0.025, std(0xe9e5dc, { roughness: 0.45 }), 0, 1.34, -0.06)
  // patte de fixation percée
  rbox(g, 0.2, 0.5, 0.3, 0.05, M.white, -0.48, 0.62, -0.06)
  const hole = cyl(g, 0.055, 0.055, 0.32, M.dark, -0.48, 0.72, -0.06, 16)
  hole.rotation.x = Math.PI / 2
  hole.castShadow = false
  // grille d'aération sur la face avant
  const grill = canvasTex(240, 280, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#53565c'
    const cols = 4
    const rows = 6
    const cw = 34
    const ch = 22
    const gx = 22
    const gy = 18
    const ox = (W - (cols * cw + (cols - 1) * gx)) / 2
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      roundRect(ctx, ox + c * (cw + gx), 22 + r * (ch + gy), cw, ch, 7)
      ctx.fill()
    }
  })
  label(g, grill, 0.68, 0.8, 0, 0.86, 0.122, { transparent: true })
  const tag = canvasTex(256, 64, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#3c4046'
    ctx.font = 'bold 38px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('DHT22', W / 2, H / 2 + 2)
  })
  label(g, tag, 0.36, 0.09, 0, 0.37, 0.123, { transparent: true })
  pinHeader(g, [-0.22, 0, 0.22], { z: 0.27, yPcb: 0.32, top: 0.11, up: 0.1, down: 0.26 })
  pinLabels(g, ['VCC', 'DATA', 'GND'], -0.22, 0.22, 0.322, 0.39, { w: 384, h: 64, size: 40 })
  return g
}

/* ---------- Encodeur rotatif KY-040 ---------- */

export function buildRotary() {
  const g = new THREE.Group()
  rbox(g, 1.05, 0.06, 1.5, 0.03, M.pcbBlue, 0, 0.3, 0)
  mountingHoles(g, [[-0.44, -0.62], [0.44, -0.62]], 0.3)
  // corps de l'encodeur
  rbox(g, 0.52, 0.42, 0.44, 0.04, std(0x3a3e46, { roughness: 0.4, metalness: 0.35 }), 0, 0.54, -0.2)
  rbox(g, 0.58, 0.05, 0.5, 0.02, M.silver, 0, 0.765, -0.2)
  cyl(g, 0.12, 0.12, 0.14, M.silver, 0, 0.86, -0.2, 20)
  cyl(g, 0.06, 0.06, 0.16, M.steel, 0, 0.98, -0.2, 16)
  // bouton poussoir
  rbox(g, 0.26, 0.14, 0.26, 0.03, M.dark, 0, 0.4, 0.18)
  cyl(g, 0.085, 0.085, 0.08, std(0x2a2c31, { roughness: 0.45 }), 0, 0.5, 0.18, 18)
  // deux résistances de tirage
  for (const x of [-0.32, 0.32]) {
    const r = cyl(g, 0.035, 0.035, 0.18, M.cream, x, 0.36, 0.16, 12)
    r.rotation.z = Math.PI / 2
  }
  // bouton rotatif noir cranté, avec repère blanc
  const knob = new THREE.Group()
  knob.position.set(0, 1.06, -0.2)
  cyl(knob, 0.25, 0.27, 0.28, std(0x1a1b1f, { roughness: 0.55 }), 0, 0, 0, 28)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const rib = box(knob, 0.035, 0.24, 0.035, std(0x1a1b1f, { roughness: 0.55 }), Math.cos(a) * 0.265, 0, Math.sin(a) * 0.265)
    rib.rotation.y = -a
  }
  cyl(knob, 0.2, 0.2, 0.02, std(0x2a2c31, { roughness: 0.5 }), 0, 0.15, 0, 28)
  box(knob, 0.035, 0.02, 0.2, M.white, 0, 0.162, 0.07)
  g.add(knob)
  pinHeader(g, [-0.32, -0.16, 0, 0.16, 0.32], { z: 0.5, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['CLK', 'DT', 'SW', '+', 'GND'], -0.32, 0.16, 0.333, 0.65, { w: 640, h: 80, size: 44 })
  return g
}

/* ---------- Capteur d'humidité du sol ---------- */

export function buildSoil() {
  const g = new THREE.Group()
  rbox(g, 1.0, 0.06, 0.85, 0.03, M.pcbBlue, 0, 0.3, -0.65)
  // deux lames sondes en cuivre, pointées vers l'avant
  for (const x of [-0.2, 0.2]) {
    box(g, 0.16, 0.035, 1.5, M.copper, x, 0.3, 0.4)
    const tip = add(g, new THREE.ConeGeometry(0.105, 0.24, 4), M.copper, x, 0.3, 1.27)
    tip.rotation.set(Math.PI / 2, Math.PI / 4, 0)
  }
  // comparateur (DIP-8) et potentiomètre de seuil
  rbox(g, 0.36, 0.13, 0.24, 0.025, M.black, -0.1, 0.395, -0.6)
  rbox(g, 0.3, 0.22, 0.3, 0.04, std(0x2f6fc4, { roughness: 0.38 }), 0.26, 0.44, -0.66)
  cyl(g, 0.07, 0.07, 0.03, M.silver, 0.26, 0.56, -0.66, 16)
  box(g, 0.1, 0.012, 0.02, M.dark, 0.26, 0.578, -0.66)
  // LED témoins et résistances
  for (const [x, c] of [[-0.32, 0xd83a2e], [-0.12, 0x3fd06a]]) box(g, 0.1, 0.06, 0.07, std(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.35 }), x, 0.36, -0.42)
  for (const x of [0.08, 0.24]) {
    const r = cyl(g, 0.03, 0.03, 0.16, M.cream, x, 0.36, -0.42, 10)
    r.rotation.z = Math.PI / 2
  }
  pinLabels(g, ['VCC', 'GND', 'DO', 'AO'], -0.3, 0.2, 0.333, -0.86, { w: 512, h: 72, size: 42 })
  pinHeader(g, [-0.3, -0.1, 0.1, 0.3], { z: -0.99, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  return g
}

/* ---------- Moteur pas-à-pas 28BYJ-48 ---------- */

export function buildStepper() {
  const g = new THREE.Group()
  const blueMetal = std(0x2c5f96, { metalness: 0.55, roughness: 0.36 })
  const drum = cyl(g, 0.52, 0.52, 0.78, blueMetal, 0, 0.56, -0.12, 36)
  drum.rotation.x = Math.PI / 2
  const seam = cyl(g, 0.53, 0.53, 0.035, std(0x234c7a, { metalness: 0.5, roughness: 0.4 }), 0, 0.56, 0.02, 36)
  seam.rotation.x = Math.PI / 2
  // boîtier réducteur blanc
  const gearbox = cyl(g, 0.47, 0.47, 0.14, M.white, 0, 0.56, 0.34, 32)
  gearbox.rotation.x = Math.PI / 2
  const cap = cyl(g, 0.25, 0.27, 0.16, M.white, 0, 0.56, 0.46, 24)
  cap.rotation.x = Math.PI / 2
  // oreilles de fixation
  for (const s of [-1, 1]) {
    rbox(g, 0.2, 0.15, 0.1, 0.03, M.white, s * 0.6, 0.56, 0.35)
    const hole = cyl(g, 0.045, 0.045, 0.11, M.dark, s * 0.63, 0.56, 0.35, 12)
    hole.rotation.x = Math.PI / 2
    hole.castShadow = false
  }
  // axe et pignon
  const shaft = cyl(g, 0.055, 0.055, 0.3, M.steel, 0, 0.56, 0.66, 16)
  shaft.rotation.x = Math.PI / 2
  const pinion = cyl(g, 0.09, 0.09, 0.14, M.white, 0, 0.56, 0.84, 12)
  pinion.rotation.x = Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    box(g, 0.03, 0.045, 0.12, M.white, Math.cos(a) * 0.095, 0.56 + Math.sin(a) * 0.095, 0.84)
  }
  // 5 fils de commande vers la prise blanche
  const cols = [0x2f7fe6, 0xd85a9a, 0xe8c23a, 0xe07a28, 0xd83a2e]
  cols.forEach((c, i) => {
    wire(g, [[0.28, 0.2, -0.24], [0.34 + i * 0.02, 0.1, -0.52], [0.2 + i * 0.045, 0.055, -0.74], [0.12 + i * 0.045, 0.07, -0.95]], 0.024, std(c, { roughness: 0.45 }), 18)
  })
  rbox(g, 0.42, 0.13, 0.22, 0.03, M.white, 0.21, 0.085, -1.04)
  for (let i = 0; i < 5; i++) box(g, 0.045, 0.03, 0.06, M.dark, 0.045 + i * 0.0825, 0.153, -1.04)
  return g
}

/* ---------- Module driver ULN2003 ---------- */

export function buildUln2003() {
  const g = new THREE.Group()
  rbox(g, 1.5, 0.06, 1.5, 0.03, M.pcbBlue, 0, 0.3, 0)
  mountingHoles(g, [[-0.65, -0.65], [0.65, 0.65]], 0.3)
  // circuit ULN2003 (DIP-16)
  rbox(g, 0.88, 0.14, 0.34, 0.03, M.black, 0, 0.4, -0.05)
  const notch = cyl(g, 0.08, 0.08, 0.145, M.dark, -0.42, 0.4, -0.05, 16)
  notch.castShadow = false
  for (let i = 0; i < 8; i++) {
    const x = -0.37 + i * 0.106
    for (const s of [-1, 1]) box(g, 0.04, 0.05, 0.07, M.tin, x, 0.355, -0.05 + s * 0.2)
  }
  // 4 LED témoins + résistances
  for (let i = 0; i < 4; i++) {
    const x = -0.42 + i * 0.28
    box(g, 0.12, 0.07, 0.08, std(0xd83a2e, { roughness: 0.3, emissive: 0xd83a2e, emissiveIntensity: 0.45 }), x, 0.365, -0.34)
    box(g, 0.12, 0.035, 0.05, std(0xc8a878, { roughness: 0.5 }), x, 0.35, -0.46)
  }
  // prise blanche 5 broches pour le moteur
  rbox(g, 0.62, 0.22, 0.2, 0.03, M.white, 0, 0.44, -0.62)
  for (let i = 0; i < 5; i++) box(g, 0.07, 0.03, 0.1, M.dark, -0.2 + i * 0.1, 0.555, -0.62)
  // 6 broches d'entrée : IN1..IN4, VCC, GND
  pinHeader(g, [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375], { z: 0.48, yPcb: 0.33, top: 0.11, up: 0.1, down: 0.28 })
  pinLabels(g, ['IN1', 'IN2', 'IN3', 'IN4', 'VCC', 'GND'], -0.375, 0.15, 0.332, 0.64, { w: 768, h: 64, size: 40 })
  return g
}

/* ---------- Transistor NPN 2N2222 ---------- */

export function buildTransistor() {
  const g = new THREE.Group()
  // boîtier TO-92 : demi-cylindre noir, face plate vers l'avant
  const body = std(0x17181b, { roughness: 0.48 })
  cyl(g, 0.24, 0.24, 0.34, body, 0, 0.62, -0.04, 24)
  box(g, 0.4, 0.3, 0.14, body, 0, 0.62, 0.14)
  // marquage laser + repère des pattes (E, B, C)
  const tag = canvasTex(256, 160, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(232,232,226,0.88)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 40px monospace'
    ctx.fillText('2N2222', W / 2, 36)
    ctx.font = 'bold 28px monospace'
    ctx.fillText('NPN', W / 2, 82)
    ctx.font = 'bold 30px monospace'
    for (const [t, x] of [['E', 52], ['B', 128], ['C', 204]]) ctx.fillText(t, x, 132)
  })
  label(g, tag, 0.32, 0.2, 0, 0.63, 0.212, { transparent: true })
  // 3 pattes : émetteur, base, collecteur
  for (const x of [-0.12, 0, 0.12]) {
    box(g, 0.045, 0.46, 0.02, M.tin, x, 0.25, 0.04)
    box(g, 0.045, 0.035, 0.05, M.tin, x, 0.34, 0.04)
  }
  return g
}

/* ---------- Condensateur électrolytique 470 µF ---------- */

export function buildCapacitor() {
  const g = new THREE.Group()
  cyl(g, 0.26, 0.27, 0.05, std(0x141518, { roughness: 0.6 }), 0, 0.15, 0, 28)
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
  const can = add(g, new THREE.CylinderGeometry(0.28, 0.28, 0.6, 36), new THREE.MeshStandardMaterial({ map: sleeve, roughness: 0.5 }), 0, 0.47, 0)
  can.rotation.y = Math.PI
  // dessus aluminium avec croix de sécurité
  cyl(g, 0.26, 0.26, 0.03, M.silver, 0, 0.785, 0, 28)
  box(g, 0.26, 0.008, 0.02, std(0x8d9299, { roughness: 0.4 }), 0, 0.803, 0)
  box(g, 0.02, 0.008, 0.26, std(0x8d9299, { roughness: 0.4 }), 0, 0.803, 0)
  // 2 pattes (la plus longue est le +)
  cyl(g, 0.035, 0.035, 0.34, M.tin, -0.1, 0.17, 0, 12)
  cyl(g, 0.035, 0.035, 0.3, M.tin, 0.1, 0.15, 0, 12)
  return g
}

/* ---------- Diode 1N4007 ---------- */

export function buildDiode() {
  const g = new THREE.Group()
  const bodyMat = std(0x1c1d22, { roughness: 0.42 })
  const body = cyl(g, 0.11, 0.11, 0.44, bodyMat, 0, 0.3, 0, 24)
  body.rotation.z = Math.PI / 2
  for (const s of [-1, 1]) {
    const cap = add(g, new THREE.SphereGeometry(0.105, 18, 12), bodyMat, s * 0.22, 0.3, 0)
    cap.scale.x = 0.5
  }
  // anneau argenté du côté cathode
  const band = cyl(g, 0.114, 0.114, 0.05, M.silver, 0.15, 0.3, 0, 24)
  band.rotation.z = Math.PI / 2
  // marquage sur le dessus
  const tag = canvasTex(256, 64, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(228,230,232,0.85)'
    ctx.font = 'bold 40px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('1N4007', W / 2, H / 2 + 2)
  })
  label(g, tag, 0.26, 0.065, -0.06, 0.414, 0, { rx: -Math.PI / 2, transparent: true })
  // pattes axiales coudées vers le bas
  for (const s of [-1, 1]) {
    const hleg = cyl(g, 0.028, 0.028, 0.34, M.tin, s * 0.42, 0.3, 0, 10)
    hleg.rotation.z = Math.PI / 2
    cyl(g, 0.028, 0.028, 0.28, M.tin, s * 0.59, 0.16, 0, 10)
  }
  return g
}

/* ---------- Carte type Raspberry Pi (repli si le GLB ne charge pas) ---------- */

export function buildPiFallback() {
  const g = new THREE.Group()
  rbox(g, 4.25, 0.09, 2.75, 0.05, M.pcbGreen, 0, 0.05, 0)
  // connecteur GPIO 2×20
  rbox(g, 2.6, 0.16, 0.24, 0.02, M.black, 0.65, 0.18, -1.15)
  for (let i = 0; i < 20; i++) for (const z of [-1.19, -1.11]) box(g, 0.045, 0.03, 0.045, M.gold, -0.55 + i * 0.127, 0.275, z)
  // puce et blindage
  rbox(g, 0.6, 0.08, 0.6, 0.03, M.steel, 0, 0.14, -0.25)
  rbox(g, 0.9, 0.05, 0.5, 0.02, M.dark, 0.9, 0.12, 0.25)
  // ports USB et Ethernet
  rbox(g, 0.75, 0.5, 0.62, 0.03, M.silver, -1.3, 0.36, 0.95)
  rbox(g, 0.68, 0.34, 0.56, 0.03, M.silver, -1.9, 0.28, 0.2)
  rbox(g, 0.68, 0.34, 0.56, 0.03, M.silver, -1.9, 0.28, -0.25)
  // jack d'alimentation
  rbox(g, 0.4, 0.2, 0.3, 0.03, M.black, 1.75, 0.2, 0.82)
  // 4 trous de fixation
  for (const [x, z] of [[-1.9, -1.15], [1.9, -1.15], [-1.9, 1.15], [1.9, 1.15]]) {
    const h = cyl(g, 0.08, 0.08, 0.1, M.gold, x, 0.05, z, 16)
    h.castShadow = false
  }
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
