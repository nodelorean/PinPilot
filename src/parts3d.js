// Modèles 3D des pièces du kit (1 unité = 2 cm).
// Partagés entre le guide 3D, les vignettes de l'inventaire et la visionneuse de pièce.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BONUS_BUILDERS } from './parts3d-bonus.js'

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...opts })

const M = {
  gold: std(0xd9b36a, { metalness: 0.9, roughness: 0.28 }),
  tin: std(0xc6cad0, { metalness: 0.85, roughness: 0.3 }),
  silver: std(0xcfd3d8, { metalness: 0.82, roughness: 0.26 }),
  dark: std(0x1b1c1f, { roughness: 0.5 }),
  black: std(0x111214, { roughness: 0.46 }),
  pcbBlue: std(0x1f4f9c, { roughness: 0.42 }),
  pcbDark: std(0x18284a, { roughness: 0.45 }),
  blue: std(0x2f6fc4, { roughness: 0.4 }),
  relayBlue: std(0x2467c9, { roughness: 0.36 }),
  red: std(0xd83a2e, { roughness: 0.4 }),
  orange: std(0xe07a28, { roughness: 0.42 }),
  white: std(0xf2efe8, { roughness: 0.42 }),
  ceramic: std(0xe9e2d0, { roughness: 0.62 }),
  cream: std(0xe6d7b4, { roughness: 0.55 }),
  steel: std(0xb9bec6, { metalness: 0.75, roughness: 0.34 }),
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
const ball = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const s = add(p, new THREE.SphereGeometry(r, 20, 14), m, x, y, z)
  s.scale.set(sx, sy, sz)
  return s
}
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

// Étiquettes de broches : une par cellule, alignée sur l'espacement des picots.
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

// Barrette de broches : socle plastique noir, picots dorés dessus, pattes en étain dessous.
function pinHeader(g, xs, { z, yPcb, top = 0.11, up = 0.1, down = 0.28, pinW = 0.045, baseD = 0.12 }) {
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  rbox(g, x1 - x0 + 0.13, top, baseD, 0.015, M.black, (x0 + x1) / 2, yPcb + top / 2, z, 2)
  for (const x of xs) {
    box(g, pinW, up, pinW, M.gold, x, yPcb + top + up / 2, z)
    box(g, pinW, down, pinW, M.tin, x, yPcb - down / 2, z)
  }
}

function mountingHoles(g, pts, y = 0.27) {
  for (const [x, z] of pts) {
    const h = cyl(g, 0.045, 0.045, 0.085, M.dark, x, y, z, 14)
    h.castShadow = false
  }
}

/* ---------- Capteurs ---------- */

// DHT11 : boîtier bleu ajouré sur petite carte, 3 broches vers l'avant (z = +0,33).
export function buildDht() {
  const g = new THREE.Group()
  rbox(g, 1.0, 0.08, 0.78, 0.03, M.pcbBlue, 0, 0.27, 0)
  box(g, 0.16, 0.06, 0.1, M.dark, -0.28, 0.34, -0.28)
  box(g, 0.1, 0.04, 0.08, M.cream, 0.3, 0.33, -0.28)
  rbox(g, 0.6, 0.84, 0.28, 0.055, std(0x4d9fd6, { roughness: 0.42 }), 0, 0.74, 0)
  rbox(g, 0.64, 0.05, 0.3, 0.02, std(0x3f8fc4, { roughness: 0.42 }), 0, 0.35, 0)
  const grid = canvasTex(192, 260, (ctx, W, H) => {
    ctx.fillStyle = '#5aa7d6'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#16324d'
    const cols = 6
    const rows = 8
    const cw = 15
    const ch = 19
    const gx = 12
    const gy = 11
    const ox = (W - (cols * cw + (cols - 1) * gx)) / 2
    const oy = (H - (rows * ch + (rows - 1) * gy)) / 2
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        roundRect(ctx, ox + c * (cw + gx), oy + r * (ch + gy), cw, ch, 4)
        ctx.fill()
      }
    }
  })
  label(g, grid, 0.5, 0.68, 0, 0.74, 0.142)
  label(g, grid, 0.5, 0.68, 0, 0.74, -0.142, { ry: Math.PI })
  for (const s of [-1, 1]) for (const y of [0.5, 0.68, 0.86, 1.04]) box(g, 0.022, 0.035, 0.22, std(0x3f8fc4, { roughness: 0.45 }), s * 0.303, y, 0)
  mountingHoles(g, [[-0.42, -0.3], [0.42, -0.3], [-0.42, 0.34], [0.42, 0.34]], 0.27)
  pinLabels(g, ['VCC', 'DATA', 'GND'], -0.25, 0.25, 0.313, 0.31, { w: 384, h: 80, size: 34 })
  for (const x of [-0.25, 0, 0.25]) {
    box(g, 0.05, 0.3, 0.05, M.tin, x, 0.35, 0.33)
    box(g, 0.07, 0.03, 0.07, M.gold, x, 0.5, 0.33)
  }
  return g
}

// HC-SR04 : carte bleue, deux transducteurs argentés, quartz et 4 broches vers le bas.
export function buildHcsr() {
  const g = new THREE.Group()
  rbox(g, 1.75, 0.95, 0.1, 0.03, M.pcbBlue, 0, 1.15, 0)
  const meshTex = canvasTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#2a2e35'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'
    ctx.lineWidth = 2
    for (let i = 6; i < 256; i += 10) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, H)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(W, i)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'
    ctx.lineWidth = 5
    for (const r of [34, 62, 90, 112]) {
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  })
  const faceMat = std(0x2b3038, { roughness: 0.6, map: meshTex })
  for (const x of [-0.42, 0.42]) {
    const back = cyl(g, 0.315, 0.315, 0.05, M.dark, x, 1.21, 0.035)
    back.rotation.x = Math.PI / 2
    const can = cyl(g, 0.3, 0.3, 0.29, M.silver, x, 1.21, 0.18)
    can.rotation.x = Math.PI / 2
    add(g, new THREE.TorusGeometry(0.265, 0.036, 12, 36), M.silver, x, 1.21, 0.322)
    add(g, new THREE.CircleGeometry(0.245, 36), faceMat, x, 1.21, 0.326)
  }
  const xtal = cyl(g, 0.085, 0.085, 0.14, M.silver, 0, 1.0, 0.09)
  xtal.rotation.x = Math.PI / 2
  box(g, 0.2, 0.1, 0.05, M.dark, -0.6, 1.56, 0.062)
  box(g, 0.2, 0.1, 0.05, M.dark, 0.6, 1.56, 0.062)
  const txt = canvasTex(256, 56, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = 'bold 36px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('HC-SR04', W / 2, H / 2)
  })
  label(g, txt, 0.62, 0.11, 0, 1.56, 0.052, { transparent: true })
  pinLabels(g, ['VCC', 'TRIG', 'ECHO', 'GND'], -0.375, 0.25, 0.73, 0.053, { w: 512, h: 48, size: 34, rx: 0 })
  for (const [x, y] of [[-0.78, 0.76], [0.78, 0.76], [-0.78, 1.54], [0.78, 1.54]]) {
    const hole = cyl(g, 0.045, 0.045, 0.105, M.dark, x, y, 0)
    hole.rotation.x = Math.PI / 2
    hole.castShadow = false
  }
  box(g, 0.16, 0.1, 0.04, M.dark, -0.62, 0.8, 0.062)
  box(g, 0.14, 0.045, 0.04, std(0x2f6fc4, { roughness: 0.4 }), 0.62, 0.8, 0.062)
  for (const x of [-0.375, -0.125, 0.125, 0.375]) {
    box(g, 0.05, 0.5, 0.05, M.tin, x, 0.45, 0)
    box(g, 0.07, 0.03, 0.07, M.gold, x, 0.7, 0)
  }
  return g
}

// Photorésistance : pastille céramique avec motif en zigzag et deux longues pattes.
export function buildLdr() {
  const g = new THREE.Group()
  const disc = cyl(g, 0.3, 0.3, 0.07, M.ceramic, 0, 0.95, 0, 36)
  disc.rotation.x = Math.PI / 2
  const tex = canvasTex(256, 256, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#ece4d2'
    ctx.beginPath()
    ctx.arc(128, 128, 126, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#8a7f66'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(128, 128, 123, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#b9bcc0'
    ctx.lineWidth = 13
    ctx.beginPath()
    ctx.moveTo(60, 196)
    ctx.lineTo(60, 158)
    ctx.moveTo(196, 196)
    ctx.lineTo(196, 158)
    ctx.stroke()
    ctx.strokeStyle = '#7a3d1f'
    ctx.lineWidth = 8
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(60, 158)
    ctx.lineTo(88, 76)
    ctx.lineTo(108, 128)
    ctx.lineTo(128, 76)
    ctx.lineTo(148, 128)
    ctx.lineTo(168, 76)
    ctx.lineTo(196, 158)
    ctx.stroke()
  })
  label(g, tex, 0.56, 0.56, 0, 0.95, 0.037, { transparent: true })
  for (const x of [-0.12, 0.12]) cyl(g, 0.022, 0.022, 0.68, M.tin, x, 0.32, 0, 10)
  return g
}

/* ---------- Entrées ---------- */

// Potentiomètre 3362 bleu : molette crantée et 3 pattes.
export function buildPot() {
  const g = new THREE.Group()
  rbox(g, 0.74, 0.42, 0.58, 0.05, std(0x2f6fc4, { roughness: 0.38 }), 0, 0.44, 0)
  // bague métallique et rotor cranté
  add(g, new THREE.TorusGeometry(0.205, 0.018, 10, 32), M.silver, 0, 0.655, 0).rotation.x = Math.PI / 2
  cyl(g, 0.21, 0.21, 0.05, M.cream, 0, 0.68, 0, 28)
  cyl(g, 0.17, 0.17, 0.07, M.cream, 0, 0.72, 0, 28)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const rib = box(g, 0.028, 0.065, 0.028, M.cream, Math.cos(a) * 0.175, 0.72, Math.sin(a) * 0.175)
    rib.rotation.y = -a
  }
  box(g, 0.22, 0.022, 0.045, M.dark, 0, 0.763, 0)
  box(g, 0.045, 0.022, 0.22, M.dark, 0, 0.763, 0)
  for (const s of [-1, 1]) box(g, 0.6, 0.018, 0.02, std(0x27599e, { roughness: 0.4 }), 0, 0.55, s * 0.291)
  for (const x of [-0.25, 0, 0.25]) {
    box(g, 0.05, 0.48, 0.05, M.tin, x, 0.24, 0)
    box(g, 0.09, 0.04, 0.09, M.tin, x, 0.3, 0)
    box(g, 0.07, 0.03, 0.07, M.gold, x, 0.485, 0)
  }
  const tex = canvasTex(128, 64, (ctx, W, H) => {
    ctx.fillStyle = '#2f6fc4'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#eaf2ff'
    ctx.font = 'bold 36px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('103', W / 2, H / 2 + 2)
  })
  label(g, tex, 0.32, 0.16, 0, 0.44, 0.292)
  return g
}

// Bouton poussoir tactile : socle noir, capuchon bleu, 4 pattes.
export function buildButton() {
  const g = new THREE.Group()
  rbox(g, 0.62, 0.2, 0.62, 0.035, M.dark, 0, 0.34, 0)
  // couvercle métallique et pattes de sertissage
  rbox(g, 0.56, 0.035, 0.56, 0.02, M.steel, 0, 0.455, 0)
  for (const [x, z] of [[-0.29, -0.25], [0.29, -0.25], [-0.29, 0.25], [0.29, 0.25]]) box(g, 0.05, 0.16, 0.07, M.tin, x, 0.39, z)
  for (const [x, z] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) box(g, 0.05, 0.28, 0.04, M.tin, x, 0.14, z)
  // poussoir bleu
  cyl(g, 0.205, 0.21, 0.05, M.steel, 0, 0.49, 0, 28)
  cyl(g, 0.17, 0.175, 0.09, std(0x2f7fd6, { roughness: 0.3 }), 0, 0.55, 0, 28)
  cyl(g, 0.13, 0.14, 0.035, std(0x3a8be0, { roughness: 0.3 }), 0, 0.61, 0, 24)
  return g
}

// Joystick : carte, dôme, manche et chapeau, 5 pattes.
export function buildJoystick() {
  const g = new THREE.Group()
  rbox(g, 1.5, 0.07, 1.25, 0.03, M.pcbBlue, 0, 0.36, 0)
  mountingHoles(g, [[-0.66, -0.52], [0.66, -0.52], [-0.66, 0.5], [0.66, 0.5]], 0.36)
  // étiquette de repérage des 5 broches
  // dôme et deux potentiomètres latéraux
  rbox(g, 0.86, 0.14, 0.86, 0.04, M.dark, 0, 0.46, -0.05)
  for (const s of [-1, 1]) {
    rbox(g, 0.2, 0.15, 0.3, 0.03, std(0x2f6fc4, { roughness: 0.4 }), s * 0.42, 0.49, -0.05)
    box(g, 0.05, 0.05, 0.14, M.silver, s * 0.53, 0.49, -0.05)
  }
  cyl(g, 0.3, 0.34, 0.1, M.dark, 0, 0.56, -0.05, 28)
  const stick = new THREE.Group()
  stick.position.set(0, 0.6, -0.05)
  stick.rotation.set(0.14, 0, -0.1)
  cyl(stick, 0.07, 0.08, 0.3, M.black, 0, 0.15, 0, 16)
  cyl(stick, 0.21, 0.2, 0.09, std(0x232428, { roughness: 0.6 }), 0, 0.34, 0, 28)
  add(stick, new THREE.TorusGeometry(0.19, 0.022, 10, 28), M.dark, 0, 0.39, 0).rotation.x = Math.PI / 2
  g.add(stick)
  // barrette 5 broches
  pinHeader(g, [-0.3, -0.15, 0, 0.15, 0.3], { z: 0.45, yPcb: 0.395, top: 0.11, up: 0.1, down: 0.34, baseD: 0.11 })
  pinLabels(g, ['GND', '+5V', 'VRx', 'VRy', 'SW'], -0.3, 0.15, 0.397, 0.565, { w: 512, h: 72, size: 40 })
  return g
}

// Récepteur infrarouge et sa petite télécommande.
export function buildIr() {
  const g = new THREE.Group()
  // module récepteur : carte, barrette, dôme et étiquettes OUT / GND / VCC
  rbox(g, 0.66, 0.07, 0.52, 0.025, M.pcbBlue, 0.72, 0.36, -0.02)
  rbox(g, 0.3, 0.32, 0.24, 0.04, M.black, 0.72, 0.56, -0.04)
  const lens = add(g, new THREE.SphereGeometry(0.1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x2a1a3a, { roughness: 0.18, metalness: 0.35 }), 0.72, 0.56, 0.085)
  lens.rotation.x = Math.PI / 2
  pinLabels(g, ['OUT', 'GND', 'VCC'], 0.6, 0.12, 0.397, 0.115, { w: 384, h: 64, size: 34 })
  pinHeader(g, [0.6, 0.72, 0.84], { z: 0.21, yPcb: 0.395, top: 0.1, up: 0.09, down: 0.34 })
  // télécommande : corps, LED infrarouge, touches colorées et repère OK
  const remote = new THREE.Group()
  remote.position.set(-0.55, 0.1, 0)
  remote.rotation.set(-0.5, 0.18, 0.06)
  rbox(remote, 0.72, 0.17, 2.0, 0.06, M.dark, 0, 0, 0)
  box(remote, 0.5, 0.014, 0.62, M.black, 0, 0.09, -0.58)
  add(remote, new THREE.SphereGeometry(0.075, 14, 10), std(0x5a1630, { roughness: 0.2, metalness: 0.3 }), 0, 0.03, -0.95)
  const colors = [0xd83a2e, 0x2f7fd6, 0x3f9a5a, 0xe8c23a, 0x8a8f96]
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const m = std(colors[(r * 3 + c) % colors.length], { roughness: 0.45 })
      const b = cyl(remote, 0.08, 0.08, 0.05, m, -0.2 + c * 0.2, 0.1, -0.12 + r * 0.34, 16)
      b.scale.z = 0.8
    }
  }
  const ok = canvasTex(64, 32, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#f4f1ea'
    ctx.font = 'bold 26px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('OK', W / 2, H / 2 + 2)
  })
  label(remote, ok, 0.14, 0.07, 0, 0.127, 0.22, { rx: -Math.PI / 2, transparent: true })
  g.add(remote)
  return g
}

/* ---------- Affichage ---------- */

const SEG_MAP = {
  0: 'abcdef',
  1: 'bc',
  2: 'abdeg',
  3: 'abcdg',
  4: 'bcfg',
  5: 'acdfg',
  6: 'acdefg',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
}
const SEG_PATHS = {
  a: [14, 12, 50, 12],
  b: [54, 16, 54, 58],
  c: [54, 70, 54, 112],
  d: [14, 116, 50, 116],
  e: [10, 70, 10, 112],
  f: [10, 16, 10, 58],
  g: [14, 64, 50, 64],
}

function segmentTexture(chars, unit = 64) {
  const colonW = 24
  const width = [...chars].reduce((s, ch) => s + (ch === ':' ? colonW : unit), 0)
  const height = 128
  return canvasTex(Math.round(width + 16), height + 16, (ctx) => {
    ctx.fillStyle = '#120c0b'
    ctx.fillRect(0, 0, width + 16, height + 16)
    ctx.lineCap = 'round'
    ctx.lineWidth = 10
    let ox = 8
    for (const ch of chars) {
      if (ch === ':') {
        ctx.fillStyle = '#ff3a2c'
        ctx.shadowColor = 'rgba(255,70,40,0.8)'
        ctx.shadowBlur = 8
        for (const cy of [42, 92]) {
          ctx.beginPath()
          ctx.arc(ox + 12, cy + 8, 6, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.shadowBlur = 0
        ox += colonW
        continue
      }
      const lit = SEG_MAP[ch] || ''
      for (const key of 'abcdefg') {
        const [x1, y1, x2, y2] = SEG_PATHS[key]
        const on = lit.includes(key)
        ctx.strokeStyle = on ? '#ff3a2c' : '#33110f'
        ctx.shadowColor = 'rgba(255,70,40,0.85)'
        ctx.shadowBlur = on ? 9 : 0
        ctx.beginPath()
        ctx.moveTo(ox + x1, y1 + 8)
        ctx.lineTo(ox + x2, y2 + 8)
        ctx.stroke()
      }
      ctx.shadowBlur = 0
      ox += unit
    }
  })
}

function buildSegDisplay(chars, w, h, pinCount) {
  const g = new THREE.Group()
  const yBase = 0.32
  rbox(g, w, h, 0.16, 0.03, M.black, 0, yBase + h / 2, 0)
  const tex = segmentTexture(chars)
  label(g, tex, w * 0.82, h * 0.82, 0, yBase + h / 2, 0.084)
  for (let i = 0; i < pinCount; i++) {
    const x = -((pinCount - 1) * 0.12) + i * 0.24
    box(g, 0.05, 0.3, 0.05, M.tin, x, 0.17, 0)
    box(g, 0.05, 0.12, 0.05, M.tin, x, yBase + h + 0.06, 0)
  }
  return g
}

/* ---------- Actionneurs ---------- */

// Servomoteur SG90 : boîtier bleu, palonnier blanc, 3 fils et prise noire.
export function buildServo() {
  const g = new THREE.Group()
  const shell = std(0x3d86c9, { roughness: 0.35 })
  const shellDark = std(0x2f6fae, { roughness: 0.38 })
  const shellLight = std(0x4a93d6, { roughness: 0.35 })
  rbox(g, 0.62, 0.56, 0.52, 0.05, shellDark, 0, 0.44, 0)
  rbox(g, 0.62, 0.38, 0.52, 0.05, shell, 0, 0.9, 0)
  box(g, 0.6, 0.035, 0.5, shellLight, 0, 0.68, 0)
  // oreilles de fixation percées et vis
  for (const s of [-1, 1]) {
    rbox(g, 0.26, 0.07, 0.5, 0.02, shell, s * 0.42, 0.86, 0)
    cyl(g, 0.06, 0.06, 0.08, M.dark, s * 0.49, 0.86, 0, 14)
    cyl(g, 0.035, 0.035, 0.085, M.silver, s * 0.49, 0.865, 0, 12)
  }
  // étiquette du servo sur la face avant
  const sideTex = canvasTex(256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#3d86c9'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#eef5ff'
    ctx.font = 'bold 46px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SG90', W / 2, 58)
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText('Micro Servo 9g', W / 2, 98)
  })
  label(g, sideTex, 0.4, 0.2, 0, 0.44, 0.262)
  // capot, axe et palonnier en croix
  box(g, 0.54, 0.03, 0.34, M.dark, 0, 1.1, 0)
  cyl(g, 0.11, 0.11, 0.1, M.white, 0, 1.15, 0, 22)
  const horn = new THREE.Group()
  horn.position.set(0, 1.24, 0)
  horn.rotation.y = 0.5
  rbox(horn, 0.88, 0.05, 0.13, 0.025, M.white, 0, 0, 0)
  rbox(horn, 0.13, 0.05, 0.88, 0.025, M.white, 0, 0, 0)
  cyl(horn, 0.07, 0.07, 0.07, M.white, 0, 0.02, 0, 16)
  cyl(horn, 0.03, 0.03, 0.1, M.silver, 0, 0.05, 0, 10)
  for (const [x, z] of [[-0.34, 0], [0.34, 0], [0, 0.34]]) {
    const hole = cyl(horn, 0.028, 0.028, 0.058, M.dark, x, 0, z, 10)
    hole.castShadow = false
  }
  g.add(horn)
  // câble trois fils et prise noire à 3 broches
  const cable = [0x6b4a2f, 0xd83a2e, 0xe07a28]
  cable.forEach((c, i) => {
    wire(g, [[-0.18, 0.34, -0.24], [-0.3, 0.16, -0.34 - i * 0.025], [-0.06, 0.06, -0.4 - i * 0.03], [0.35, 0.05, -0.38 - i * 0.03], [0.62, 0.08, -0.42]], 0.028, std(c, { roughness: 0.45 }), 22)
  })
  rbox(g, 0.3, 0.16, 0.24, 0.03, M.black, 0.72, 0.09, -0.44)
  for (const z of [-0.5, -0.44, -0.38]) box(g, 0.03, 0.06, 0.035, M.gold, 0.875, 0.09, z)
  return g
}

// Module relais 5 V : carte bleue, relais bleu, bornier à vis, 3 broches de commande.
export function buildRelay() {
  const g = new THREE.Group()
  rbox(g, 1.75, 0.07, 1.35, 0.03, M.pcbBlue, 0, 0.41, 0)
  mountingHoles(g, [[0.26, -0.61], [0.26, 0.61]], 0.41)
  // relais bleu et son marquage
  rbox(g, 0.88, 0.76, 0.78, 0.04, M.relayBlue, -0.28, 0.83, -0.1)
  box(g, 0.76, 0.022, 0.05, std(0x1c56b0, { roughness: 0.4 }), -0.28, 1.215, -0.1)
  const txt = canvasTex(256, 160, (ctx, W, H) => {
    ctx.fillStyle = '#f1f3f6'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#1d3f8a'
    ctx.font = 'bold 34px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SRD-05VDC', W / 2, 62)
    ctx.font = 'bold 30px sans-serif'
    ctx.fillText('SL-C', W / 2, 100)
    ctx.fillStyle = '#444'
    ctx.font = '22px sans-serif'
    ctx.fillText('10A 250VAC', W / 2, 136)
  })
  label(g, txt, 0.6, 0.38, -0.28, 0.83, 0.292)
  // bornier à vis : 3 blocs verts repérés NO / COM / NC
  const termTex = (name) =>
    canvasTex(128, 144, (ctx, W, H) => {
      ctx.fillStyle = '#2f9a52'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'
      ctx.lineWidth = 5
      ctx.strokeRect(3, 3, W - 6, H - 6)
      ctx.fillStyle = '#f4f7f2'
      ctx.font = 'bold 34px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(name, W / 2, 40)
      ctx.fillStyle = '#0d1f12'
      ctx.beginPath()
      ctx.arc(W / 2, 96, 26, 0, Math.PI * 2)
      ctx.fill()
    })
  ;[['NO', -0.42], ['COM', 0], ['NC', 0.42]].forEach(([name, z]) => {
    rbox(g, 0.3, 0.36, 0.34, 0.03, std(0x2f9a52, { roughness: 0.45 }), 0.66, 0.62, z)
    label(g, termTex(name), 0.27, 0.32, 0.66, 0.62, z + 0.172)
    cyl(g, 0.075, 0.075, 0.05, M.silver, 0.66, 0.81, z, 18)
    box(g, 0.1, 0.012, 0.022, M.dark, 0.66, 0.838, z)
  })
  // composants de commande : transistor, diode de roue libre, résistance, LED
  box(g, 0.24, 0.06, 0.16, M.black, 0.24, 0.48, 0.42)
  box(g, 0.2, 0.03, 0.12, M.steel, 0.24, 0.52, 0.42)
  const diode = cyl(g, 0.045, 0.045, 0.2, M.black, 0.1, 0.475, -0.55, 12)
  diode.rotation.z = Math.PI / 2
  const res = cyl(g, 0.04, 0.04, 0.2, M.cream, 0.37, 0.475, -0.55, 12)
  res.rotation.z = Math.PI / 2
  const led = box(g, 0.1, 0.06, 0.07, std(0x3fd06a, { emissive: 0x2fbf5a, emissiveIntensity: 0.8 }), 0.42, 0.48, 0.42)
  led.castShadow = false
  box(g, 0.16, 0.035, 0.05, std(0xc8a878, { roughness: 0.5 }), 0.42, 0.465, 0.27)
  // 3 broches de commande : VCC, GND, IN
  pinHeader(g, [-0.72, -0.56, -0.4], { z: 0.46, yPcb: 0.445, top: 0.11, up: 0.1, down: 0.36 })
  pinLabels(g, ['VCC', 'GND', 'IN'], -0.72, 0.16, 0.447, 0.6, { w: 384, h: 64, size: 36 })
  return g
}

// Moteur DC et son hélice : cylindre argenté, arbre, pale orange, deux fils.
export function buildMotor() {
  const g = new THREE.Group()
  const body = cyl(g, 0.28, 0.28, 0.56, M.silver, 0, 0.34, -0.1, 32)
  body.rotation.x = Math.PI / 2
  // ouïes de ventilation
  for (const x of [-0.1, 0, 0.1]) box(g, 0.045, 0.012, 0.3, M.dark, x, x === 0 ? 0.618 : 0.602, -0.1)
  const front = cyl(g, 0.29, 0.29, 0.05, M.steel, 0, 0.34, 0.2, 32)
  front.rotation.x = Math.PI / 2
  const rear = cyl(g, 0.29, 0.29, 0.07, M.dark, 0, 0.34, -0.4, 32)
  rear.rotation.x = Math.PI / 2
  const shaft = cyl(g, 0.04, 0.04, 0.22, M.steel, 0, 0.34, 0.32, 14)
  shaft.rotation.x = Math.PI / 2
  const prop = new THREE.Group()
  prop.position.set(0, 0.34, 0.46)
  cyl(prop, 0.09, 0.09, 0.08, M.dark, 0, 0, -0.02, 20).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Group()
    blade.rotation.z = (i * Math.PI * 2) / 3
    const b = rbox(blade, 0.2, 0.72, 0.03, 0.085, M.orange, 0, 0.42, 0)
    b.rotation.y = 0.35
    prop.add(blade)
  }
  cyl(prop, 0.035, 0.035, 0.05, M.silver, 0, 0, 0.055, 12).rotation.x = Math.PI / 2
  g.add(prop)
  wire(g, [[0.1, 0.14, -0.4], [0.22, 0.09, -0.56], [0.42, 0.06, -0.62], [0.62, 0.07, -0.5]], 0.032, M.red, 20)
  wire(g, [[-0.1, 0.14, -0.4], [-0.22, 0.09, -0.56], [-0.42, 0.06, -0.62], [-0.62, 0.07, -0.5]], 0.032, M.black, 20)
  // bouts dénudés en étain
  box(g, 0.1, 0.03, 0.03, M.tin, 0.68, 0.07, -0.48)
  box(g, 0.1, 0.03, 0.03, M.tin, -0.68, 0.07, -0.48)
  return g
}

/* ---------- LED et composants ---------- */

export function buildLed(colorHex, { rgb = false } = {}) {
  const g = new THREE.Group()
  const epoxy = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.16,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: rgb ? 0.5 : 0.94,
    emissive: colorHex,
    emissiveIntensity: rgb ? 0.04 : 0.22,
  })
  cyl(g, 0.2, 0.2, 0.055, epoxy, 0, 0.38, 0, 32)
  cyl(g, 0.17, 0.17, 0.24, epoxy, 0, 0.53, 0, 32)
  add(g, new THREE.SphereGeometry(0.17, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), epoxy, 0, 0.65, 0)
  if (rgb) {
    box(g, 0.1, 0.06, 0.1, M.dark, 0, 0.5, 0)
    ;[-0.09, -0.03, 0.03, 0.09].forEach((x) => cyl(g, 0.02, 0.02, 0.38, M.tin, x, 0.19, 0, 10))
  } else {
    box(g, 0.09, 0.07, 0.07, std(colorHex, { roughness: 0.3 }), 0, 0.46, 0)
    cyl(g, 0.022, 0.022, 0.42, M.tin, -0.0635, 0.21, 0, 10)
    cyl(g, 0.022, 0.022, 0.34, M.tin, 0.0635, 0.17, 0, 10)
  }
  return g
}

// Résistance 220 Ω : corps beige, 4 anneaux (rouge, rouge, marron, or), pattes horizontales.
export function buildResistor() {
  const g = new THREE.Group()
  const body = cyl(g, 0.085, 0.085, 0.32, M.ceramic, 0, 0, 0, 22)
  body.rotation.z = Math.PI / 2
  for (const s of [-1, 1]) ball(g, 0.085, M.ceramic, s * 0.16, 0, 0, 0.45, 1, 1)
  for (const [x, c] of [[-0.1, 0xd83a2e], [-0.035, 0xd83a2e], [0.03, 0x6b3f22], [0.095, 0xc9a25a]]) {
    const b = cyl(g, 0.087, 0.087, 0.026, std(c, { roughness: 0.45 }), x, 0, 0, 22)
    b.rotation.z = Math.PI / 2
  }
  for (const s of [-1, 1]) {
    const leg = cyl(g, 0.018, 0.018, 0.14, M.tin, s * 0.24, 0, 0, 10)
    leg.rotation.z = Math.PI / 2
  }
  return g
}

// Buzzer : cylindre noir, trou sur le dessus, étiquette et deux pattes.
export function buildBuzzer(active) {
  const g = new THREE.Group()
  rbox(g, 0.6, 0.08, 1.0, 0.03, M.pcbDark, 0, 0.3, 0.18)
  mountingHoles(g, [[-0.25, 0.46], [0.25, 0.46]], 0.3)
  // cylindre du buzzer, trou central et ouïes
  cyl(g, 0.3, 0.3, 0.36, M.black, 0, 0.52, 0.03, 36)
  cyl(g, 0.305, 0.305, 0.035, std(0x232428, { roughness: 0.5 }), 0, 0.695, 0.03, 36)
  cyl(g, 0.08, 0.08, 0.02, M.dark, 0, 0.715, 0.03, 22)
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    cyl(g, 0.028, 0.028, 0.02, M.dark, Math.cos(a) * 0.17, 0.713, 0.03 + Math.sin(a) * 0.17, 12)
  }
  const txt = canvasTex(192, 96, (ctx, W, H) => {
    ctx.fillStyle = '#f4f1e8'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#1c1c1e'
    ctx.font = 'bold 44px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('+ 5V', W / 2, 34)
    ctx.font = 'bold 24px sans-serif'
    ctx.fillStyle = active ? '#c0392b' : '#2f6fc4'
    ctx.fillText(active ? 'ACTIF' : 'PASSIF', W / 2, 74)
  })
  label(g, txt, 0.32, 0.16, 0, 0.52, 0.332)
  // barrette 2 broches avec repères + et −
  pinHeader(g, [-0.1, 0.1], { z: 0.43, yPcb: 0.34, top: 0.11, up: 0.1, down: 0.3 })
  pinLabels(g, ['+', '−'], -0.1, 0.2, 0.342, 0.57, { w: 128, h: 40, size: 40 })
  return g
}

// Circuit 74HC595 : boîtier DIP-16 noir, encoche, 16 pattes et marquage.
export function buildChip() {
  const g = new THREE.Group()
  rbox(g, 1.5, 0.22, 0.42, 0.035, std(0x18191c, { roughness: 0.42 }), 0, 0.44, 0, 3)
  const notch = cyl(g, 0.1, 0.1, 0.225, M.dark, -0.71, 0.44, 0, 20)
  notch.castShadow = false
  for (let i = 0; i < 8; i++) {
    const x = -0.63 + i * 0.18
    for (const s of [-1, 1]) {
      box(g, 0.06, 0.05, 0.1, M.tin, x, 0.36, s * 0.25)
      box(g, 0.05, 0.3, 0.032, M.tin, x, 0.18, s * 0.3)
      box(g, 0.055, 0.025, 0.09, M.tin, x, 0.03, s * 0.34)
    }
  }
  const txt = canvasTex(384, 96, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(240,240,236,0.92)'
    ctx.font = 'bold 44px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('74HC595', W / 2, 34)
    ctx.font = 'bold 22px monospace'
    ctx.fillStyle = 'rgba(240,240,236,0.65)'
    ctx.fillText('SN74HC595N', W / 2, 76)
  })
  label(g, txt, 1.08, 0.27, 0, 0.556, 0, { rx: -Math.PI / 2, transparent: true })
  const dot = add(g, new THREE.CircleGeometry(0.045, 16), std(0xd8d8d2, { roughness: 0.6 }), -0.6, 0.554, 0.11)
  dot.rotation.x = -Math.PI / 2
  dot.castShadow = false
  return g
}

/* ---------- Cartes et support ---------- */

// Module d'alimentation : carte, prise jack, condensateurs, régulateur, LED et picots.
export function buildPower() {
  const g = new THREE.Group()
  rbox(g, 1.5, 0.07, 1.4, 0.03, M.pcbBlue, 0, 0.42, 0)
  mountingHoles(g, [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.58], [0.66, 0.58]], 0.42)
  // prise jack d'alimentation
  rbox(g, 0.52, 0.38, 0.4, 0.04, M.black, 0, 0.62, -0.25)
  cyl(g, 0.14, 0.14, 0.07, M.silver, 0, 0.83, -0.25, 22)
  cyl(g, 0.07, 0.07, 0.08, M.dark, 0, 0.84, -0.25, 18)
  // condensateurs électrolytiques avec repère de polarité
  for (const [x, z] of [[-0.42, 0.06], [-0.14, 0.06]]) {
    cyl(g, 0.13, 0.13, 0.3, M.dark, x, 0.6, z, 24)
    box(g, 0.055, 0.26, 0.02, M.silver, x - 0.07, 0.61, z + 0.105)
    cyl(g, 0.115, 0.115, 0.02, M.silver, x, 0.76, z, 24)
    box(g, 0.15, 0.006, 0.014, std(0x8d9299, { roughness: 0.4 }), x, 0.772, z)
    box(g, 0.014, 0.006, 0.15, std(0x8d9299, { roughness: 0.4 }), x, 0.772, z)
  }
  // régulateur avec dissipateur
  rbox(g, 0.3, 0.1, 0.2, 0.03, M.black, 0.34, 0.5, 0.06)
  box(g, 0.32, 0.24, 0.04, M.silver, 0.34, 0.6, -0.02)
  // LED et résistances
  for (const [x, c, e] of [[0.4, 0x3fd06a, 0x2fbf5a], [0.58, 0xff5a4a, 0xe04a3a]]) {
    const led = box(g, 0.09, 0.05, 0.06, std(c, { emissive: e, emissiveIntensity: 0.8 }), x, 0.48, 0.44)
    led.castShadow = false
    box(g, 0.14, 0.035, 0.045, std(0xc8a878, { roughness: 0.5 }), x, 0.465, 0.32)
  }
  // sérigraphie
  const txt = canvasTex(256, 160, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#eaf2ff'
    ctx.font = 'bold 44px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('5V · 3.3V', W / 2, 60)
    ctx.font = 'bold 28px monospace'
    ctx.fillStyle = 'rgba(234,242,255,0.8)'
    ctx.fillText('POWER', W / 2, 108)
  })
  label(g, txt, 0.4, 0.25, 0.42, 0.457, -0.36, { rx: -Math.PI / 2, transparent: true })
  // barrettes de sortie et d'entrée, avec repères
  pinLabels(g, ['5V', 'GND'], -0.35, 0.4, 0.457, -0.515, { w: 384, h: 44, size: 38, rx: -Math.PI / 2 })
  pinLabels(g, ['3.3V', 'GND'], -0.35, 0.4, 0.457, 0.61, { w: 384, h: 44, size: 38, rx: -Math.PI / 2 })
  pinHeader(g, [-0.35, 0.05], { z: -0.63, yPcb: 0.455, top: 0.11, up: 0.1, down: 0.38 })
  pinHeader(g, [-0.35, 0.05], { z: 0.5, yPcb: 0.455, top: 0.11, up: 0.1, down: 0.38 })
  return g
}

// Fils mâle-mâle (5) ou femelle-mâle (3) : nappe colorée avec broches.
export function buildWires(femaleMale = false) {
  const g = new THREE.Group()
  const cols = [0xd94f3d, 0x2c2c30, 0xe8c23a, 0x4f9a5a, 0x3f7fd0]
  const n = femaleMale ? 3 : 5
  for (let i = 0; i < n; i++) {
    const lane = (i - (n - 1) / 2) * 0.2
    const z0 = -0.5 + i * 0.05
    const z1 = 0.5 - i * 0.05
    const pts = [
      [-0.92, 0.09, z0 - lane * 0.3],
      [-0.5, 0.2 + (i % 3) * 0.07, lane * 0.75],
      [0, 0.26 + ((i + 1) % 3) * 0.07, lane * 0.6],
      [0.5, 0.2 + (i % 2) * 0.08, lane * 0.35 + z1 * 0.3],
      [0.92, 0.09, z1 + lane * 0.2],
    ]
    const m = std(cols[i], { roughness: 0.42 })
    wire(g, pts, 0.048, m, 26)
    const a = z0 - lane * 0.3
    const b = z1 + lane * 0.2
    // manchon de protection côté droit et broche mâle (étain puis pointe dorée)
    const sleeveR = cyl(g, 0.058, 0.058, 0.14, m, 0.975, 0.09, b, 12)
    sleeveR.rotation.z = Math.PI / 2
    const pinR = cyl(g, 0.03, 0.03, 0.16, M.tin, 1.07, 0.09, b, 10)
    pinR.rotation.z = Math.PI / 2
    box(g, 0.09, 0.06, 0.06, M.gold, 1.17, 0.09, b)
    if (femaleMale) {
      // boîtier femelle noir, percé côté gauche
      rbox(g, 0.24, 0.13, 0.14, 0.02, M.black, -0.86, 0.09, a)
      box(g, 0.025, 0.075, 0.075, M.dark, -0.985, 0.09, a)
    } else {
      const sleeveL = cyl(g, 0.058, 0.058, 0.14, m, -0.975, 0.09, a, 12)
      sleeveL.rotation.z = Math.PI / 2
      const pinL = cyl(g, 0.03, 0.03, 0.16, M.tin, -1.07, 0.09, a, 10)
      pinL.rotation.z = Math.PI / 2
      box(g, 0.09, 0.06, 0.06, M.gold, -1.17, 0.09, a)
    }
  }
  return g
}

/* ---------- Replis procéduraux des cartes (si un GLB ne charge pas) ---------- */

function buildUnoFallback() {
  const g = new THREE.Group()
  rbox(g, 3.4, 0.1, 2.7, 0.05, std(0x1f4f9c, { roughness: 0.45 }), 0, 0.05, 0)
  rbox(g, 1.86, 0.5, 0.18, 0.03, M.dark, 0.45, 0.35, -1.2)
  rbox(g, 2.1, 0.56, 0.18, 0.03, M.dark, 0.5, 0.38, 0.95)
  rbox(g, 0.7, 0.42, 0.6, 0.05, M.silver, -1.4, 0.36, -0.55)
  rbox(g, 0.56, 0.38, 0.5, 0.04, M.black, -1.4, 0.34, 0.72)
  rbox(g, 1.5, 0.12, 0.42, 0.03, M.black, -0.2, 0.16, 0.2)
  for (const x of [-0.8, 0.9]) box(g, 0.1, 0.05, 0.07, std(0xffc233, { emissive: 0xffa51f, emissiveIntensity: 0.8 }), x, 0.12, 0.7)
  return g
}

function buildBreadboardFallback() {
  const g = new THREE.Group()
  rbox(g, 8.3, 0.25, 2.7, 0.08, std(0xf1ece2, { roughness: 0.7 }), 0, 0.125, 0)
  for (const z of [-0.9, 0.465]) box(g, 7.6, 0.01, 0.13, std(0x0f2c52, { roughness: 0.8 }), 0, 0.255, z)
  return g
}

function buildLcdFallback() {
  const g = new THREE.Group()
  rbox(g, 4.0, 1.8, 0.16, 0.04, std(0x1e7a4a, { roughness: 0.5 }), 0, 0.9, 0)
  rbox(g, 3.5, 1.2, 0.08, 0.03, M.black, 0, 0.92, 0.11)
  const tex = canvasTex(512, 148, (ctx, W, H) => {
    const grd = ctx.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, '#2f6cb0')
    grd.addColorStop(1, '#2a62a3')
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#f4faff'
    ctx.font = 'bold 34px monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText('T:22.5C H:48%', 22, 46)
    ctx.fillText('Presence detectee', 22, 102)
  })
  label(g, tex, 3.2, 0.92, 0, 0.92, 0.152, { rough: 0.35 })
  for (let i = 0; i < 16; i++) box(g, 0.05, 0.3, 0.05, M.gold, -1.55 + i * 0.1275, 0.1, 0.1)
  return g
}

/* ---------- Sélection ---------- */

const LED_COLORS = {
  'led-red': '#e2352b',
  'led-green': '#2fc45c',
  'led-yellow': '#f2c42e',
  'led-blue': '#2f7fe6',
}

const BUILDERS = {
  ...BONUS_BUILDERS,
  uno: buildUnoFallback,
  breadboard: buildBreadboardFallback,
  lcd: buildLcdFallback,
  power: buildPower,
  'wires-mm': () => buildWires(false),
  'wires-fm': () => buildWires(true),
  seg1: () => buildSegDisplay('8', 0.78, 1.02, 5),
  seg4: () => buildSegDisplay('12:34', 1.62, 0.72, 6),
  dht: buildDht,
  hcsr: buildHcsr,
  ldr: buildLdr,
  joystick: buildJoystick,
  ir: buildIr,
  button: buildButton,
  pot: buildPot,
  servo: buildServo,
  relay: buildRelay,
  motor: buildMotor,
  resistor: buildResistor,
  'buzzer-on': () => buildBuzzer(true),
  'buzzer-passive': () => buildBuzzer(false),
  chip: buildChip,
}

export const PART3D_IDS = [...Object.keys(BUILDERS), ...Object.keys(LED_COLORS), 'led-rgb']
export const PART3D_SET = new Set(PART3D_IDS)

export function buildPart(partOrId) {
  const id = typeof partOrId === 'string' ? partOrId : partOrId && partOrId.id
  if (!id) return null
  if (LED_COLORS[id]) return buildLed(LED_COLORS[id])
  if (id === 'led-rgb') return buildLed('#eef4ff', { rgb: true })
  const fn = BUILDERS[id]
  return fn ? fn() : null
}
