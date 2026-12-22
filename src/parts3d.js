// Modèles 3D des pièces du kit (1 unité = 2 cm).
// Partagés entre le guide 3D, les vignettes de l'inventaire et la visionneuse de pièce.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BONUS_BUILDERS } from './parts3d-bonus.js'
import {
  M,
  add,
  ball,
  box,
  canvasTex,
  cyl,
  gloss,
  instanced,
  label,
  lathe,
  mergeGeo,
  miniCapacitor,
  miniResistor,
  mountingHoles,
  pcbBoard,
  pcbFace,
  pcbTex,
  pinHeader,
  pinLabels,
  plastic,
  rbox,
  sharedGeo,
  sharedMat,
  sharedTex,
  solderFilletGeometry,
  wire,
  xform,
} from './parts3d-common.js'

// Pointe pyramidale de broche (même géométrie pour le DHT11 et le HC-SR04).
const pinTipGeo = () => sharedGeo('cone.036.06.4', () => new THREE.ConeGeometry(0.036, 0.06, 4))

// Texte simple (une ou plusieurs lignes) sur fond transparent ou opaque.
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

/* ---------- Capteurs ---------- */

// DHT11 : boîtier bleu ajouré sur petite carte, 3 broches vers l'avant (z = +0,33).
// Ressources partagées (matériaux, textures, géométries) ; grille, nervures, perçages, broches et
// soudures sont des InstancedMesh : un appel de rendu par série au lieu d'un par élément.
export function buildDht() {
  const g = new THREE.Group()
  const blue = sharedMat('dht.blue', () => plastic(0x3f93cf, { rough: 0.36, clear: 0.55 }))
  const blueDark = sharedMat('dht.blueDark', () => plastic(0x3582b6, { rough: 0.4, clear: 0.45 }))
  const tex = sharedTex('dht.pcb', () =>
    pcbTex({
      w: 512,
      h: 400,
      color: '#1f4f9c',
      seed: 12,
      traces: 10,
      pads: [[0.25, 0.923, 10], [0.5, 0.923, 10], [0.75, 0.923, 10]],
      holes: [[0.08, 0.115, 13], [0.92, 0.115, 13], [0.08, 0.936, 13], [0.92, 0.936, 13]],
      texts: [['DHT11', 0.5, 0.78, 30], ['VCC  DATA  GND', 0.5, 0.88, 15]],
      lines: [[0.12, 0.12, 0.88, 0.7]],
    }),
  )
  pcbBoard(g, 1.0, 0.78, 0.27, 0.08, { color: 0x1f4f9c, tex, key: 'dht' })
  mountingHoles(g, [[-0.42, -0.3], [0.42, -0.3], [-0.42, 0.34], [0.42, 0.34]], 0.31, { key: 'dht' })
  miniCapacitor(g, -0.28, 0.31, -0.28, { r: 0.055, h: 0.11 })
  miniResistor(g, 0.3, 0.335, -0.28, { len: 0.16, r: 0.03, rotY: Math.PI / 2 })
  // boîtier bleu ajouré
  add(g, sharedGeo('dht.housing', () => new RoundedBoxGeometry(0.6, 0.84, 0.24, 3, 0.055)), blue, 0, 0.74, -0.02)
  add(g, sharedGeo('dht.base', () => new RoundedBoxGeometry(0.64, 0.05, 0.3, 3, 0.02)), blueDark, 0, 0.35, -0.01)
  // grille : cavité sombre + barreaux bleus en relief (7 verticaux + 9 horizontaux instanciés)
  const cavityMat = sharedMat('dht.cavity', () => new THREE.MeshStandardMaterial({ color: 0x0b1a2b, roughness: 0.85 }))
  const cavity = add(g, sharedGeo('dht.cavity', () => new THREE.PlaneGeometry(0.48, 0.66)), cavityMat, 0, 0.74, 0.101)
  cavity.castShadow = false
  instanced(g, sharedGeo('dht.barV', () => new THREE.BoxGeometry(0.018, 0.66, 0.012)), blue, Array.from({ length: 7 }, (_, i) => xform(-0.24 + i * 0.08, 0.74, 0.106)))
  instanced(g, sharedGeo('dht.barH', () => new THREE.BoxGeometry(0.48, 0.018, 0.012)), blue, Array.from({ length: 9 }, (_, j) => xform(0, 0.41 + j * 0.0825, 0.106)))
  const ribs = []
  for (const s of [-1, 1]) for (const y of [0.5, 0.68, 0.86, 1.04]) ribs.push(xform(s * 0.303, y, -0.02))
  instanced(g, sharedGeo('dht.rib', () => new THREE.BoxGeometry(0.022, 0.035, 0.22)), blueDark, ribs)
  label(g, sharedTex('dht.label', () => linesTex(['DHT11'], { w: 192, h: 48, size: 30 })), 0.22, 0.055, 0, 0.35, 0.141, { transparent: true, key: 'dht' })
  // 3 broches (une série instanciée par pièce : base étain, base dorée, pointe)
  const pinXs = [-0.25, 0, 0.25]
  instanced(g, sharedGeo('dht.pinTin', () => new THREE.BoxGeometry(0.05, 0.2, 0.05)), M.tin, pinXs.map((x) => xform(x, 0.21, 0.33)))
  instanced(g, sharedGeo('dht.pinGold', () => new THREE.BoxGeometry(0.05, 0.2, 0.05)), M.gold, pinXs.map((x) => xform(x, 0.41, 0.33)))
  instanced(g, pinTipGeo(), M.gold, pinXs.map((x) => xform(x, 0.54, 0.33, 0, Math.PI / 4, 0)))
  // Points de soudure : ménisques d'étain sur les trois pastilles traversantes (instanciés).
  instanced(g, solderFilletGeometry(), M.solder, pinXs.map((x) => xform(x, 0.31, 0.33)))
  return g
}

// HC-SR04 : carte bleue, deux transducteurs argentés, quartz et 4 broches vers le bas.
// Ressources partagées et séries instanciées (transducteurs, composants, broches, perçages).
export function buildHcsr() {
  const g = new THREE.Group()
  const tex = sharedTex('hcsr.pcb', () =>
    pcbTex({
      w: 700,
      h: 380,
      color: '#1f4f9c',
      seed: 22,
      traces: 14,
      pads: [[0.286, 0.5, 8], [0.429, 0.5, 8], [0.571, 0.5, 8], [0.714, 0.5, 8]],
      holes: [[0.054, 0.089, 13], [0.946, 0.089, 13], [0.054, 0.911, 13], [0.946, 0.911, 13]],
      texts: [['HC-SR04', 0.5, 0.11, 30], ['T', 0.26, 0.42, 26], ['R', 0.74, 0.42, 26]],
      lines: [[0.2, 0.25, 0.8, 0.62]],
    }),
  )
  add(g, sharedGeo('hcsr.pcb', () => new RoundedBoxGeometry(1.75, 0.95, 0.1, 3, 0.03)), M.pcbBlue, 0, 1.15, 0)
  pcbFace(g, 1.75, 0.95, 0, 1.15, 0.051, tex, 'hcsr')
  // transducteurs : cylindre métallique à rebord roulé et grille en retrait
  const meshTex = sharedTex('hcsr.mesh', () =>
    canvasTex(256, 256, (ctx, W, H) => {
      ctx.fillStyle = '#1d2127'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(210,215,222,0.35)'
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
      ctx.strokeStyle = 'rgba(235,238,242,0.55)'
      ctx.lineWidth = 5
      for (const r of [30, 58, 86, 112]) {
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, 24, 0, Math.PI * 2)
      ctx.fill()
    }),
  )
  const faceMat = sharedMat('hcsr.face', () => new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.55, metalness: 0.35 }))
  const canProfile = [
    [0.3, 0.06],
    [0.3, 0.27],
    [0.318, 0.285],
    [0.318, 0.325],
    [0.3, 0.34],
    [0.275, 0.34],
    [0.265, 0.325],
    [0.265, 0.305],
  ]
  const canXs = [-0.42, 0.42]
  instanced(g, sharedGeo('hcsr.back', () => new THREE.CylinderGeometry(0.315, 0.315, 0.05, 32)), M.dark, canXs.map((x) => xform(x, 1.21, 0.035, Math.PI / 2, 0, 0)))
  instanced(g, sharedGeo('hcsr.can', () => new THREE.LatheGeometry(canProfile.map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)), 40)), M.silver, canXs.map((x) => xform(x, 1.21, 0, Math.PI / 2, 0, 0)))
  instanced(g, sharedGeo('hcsr.faceGeo', () => new THREE.CircleGeometry(0.266, 40)), faceMat, canXs.map((x) => xform(x, 1.21, 0.305)), { castShadow: false })
  // quartz et composants
  const xtalProfile = [[0, 0], [0.085, 0], [0.085, 0.12], [0.07, 0.145], [0, 0.145]]
  add(g, sharedGeo('hcsr.xtal', () => new THREE.LatheGeometry(xtalProfile.map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)), 20)), M.silver, 0, 1.0, 0.02).rotation.x = Math.PI / 2
  instanced(g, sharedGeo('hcsr.comp', () => new RoundedBoxGeometry(0.2, 0.1, 0.05, 2, 0.015)), M.dark, [xform(-0.6, 1.56, 0.08), xform(0.6, 1.56, 0.08)])
  miniCapacitor(g, 0.62, 0.8, 0.08, { r: 0.05, h: 0.1 })
  add(g, sharedGeo('hcsr.compSmall', () => new RoundedBoxGeometry(0.16, 0.1, 0.05, 2, 0.015)), M.dark, -0.62, 0.8, 0.08)
  // 4 broches vers le bas
  add(g, sharedGeo('hcsr.header', () => new RoundedBoxGeometry(0.95, 0.1, 0.12, 2, 0.02)), M.black, 0, 0.64, 0)
  const pinXs = [-0.375, -0.125, 0.125, 0.375]
  instanced(g, sharedGeo('hcsr.pinGold', () => new THREE.BoxGeometry(0.05, 0.5, 0.05)), M.gold, pinXs.map((x) => xform(x, 0.45, 0)))
  instanced(g, pinTipGeo(), M.gold, pinXs.map((x) => xform(x, 0.17, 0, Math.PI, Math.PI / 4, 0)))
  pinLabels(g, ['VCC', 'TRIG', 'ECHO', 'GND'], -0.375, 0.25, 0.73, 0.053, { w: 512, h: 48, size: 34, rx: 0, key: 'hcsr' })
  // trous de fixation (perçages et bagues instanciés)
  const holePts = [[-0.78, 0.76], [0.78, 0.76], [-0.78, 1.54], [0.78, 1.54]]
  instanced(g, sharedGeo('hcsr.hole', () => new THREE.CylinderGeometry(0.045, 0.045, 0.105, 24)), M.dark, holePts.map(([x, y]) => xform(x, y, 0, Math.PI / 2, 0, 0)), { castShadow: false })
  instanced(g, sharedGeo('hcsr.holeRing', () => new THREE.RingGeometry(0.043, 0.07, 20)), M.gold, holePts.map(([x, y]) => xform(x, y, 0.052)), { castShadow: false })
  return g
}

// Photorésistance : pastille céramique avec motif en zigzag et deux longues pattes.
export function buildLdr() {
  const g = new THREE.Group()
  const disc = lathe(g, [[0, -0.035], [0.28, -0.035], [0.3, -0.02], [0.3, 0.02], [0.28, 0.035], [0, 0.035]], M.ceramic, 0, 0.95, 0, 36)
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
  const coat = add(
    g,
    new THREE.CircleGeometry(0.27, 36),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.1, depthWrite: false }),
    0,
    0.95,
    0.039,
  )
  coat.castShadow = false
  for (const x of [-0.12, 0.12]) {
    cyl(g, 0.022, 0.022, 0.68, M.tin, x, 0.32, 0, 10)
    cyl(g, 0.03, 0.03, 0.08, M.tin, x, 0.62, 0, 10)
  }
  return g
}

/* ---------- Entrées ---------- */

// Potentiomètre 3362 bleu : molette crantée et 3 pattes.
// Ressources partagées ; nervures, pieds et broches instanciés, pièces de même matière fusionnées.
export function buildPot() {
  const g = new THREE.Group()
  const potBlue = sharedMat('pot.blue', () => plastic(0x2a66b8, { rough: 0.36, clear: 0.55 }))
  const potBlueDark = sharedMat('pot.blueDark', () => plastic(0x224f8f, { rough: 0.4, clear: 0.45 }))
  // Boîtier un peu moins profond que large : laisse la place aux fils juste devant lui sur la breadboard.
  add(g, sharedGeo('pot.housing', () => new RoundedBoxGeometry(0.74, 0.42, 0.48, 3, 0.06)), potBlue, 0, 0.44, 0)
  // Pattes de maintien métalliques et bague métallique (même matière → un maillage fusionné).
  add(
    g,
    sharedGeo('pot.silver', () =>
      mergeGeo([
        ...[-1, 1].flatMap((s) => [
          new THREE.BoxGeometry(0.02, 0.34, 0.12).translate(s * 0.375, 0.44, 0),
          new THREE.BoxGeometry(0.06, 0.02, 0.12).translate(s * 0.35, 0.62, 0),
        ]),
        new THREE.TorusGeometry(0.205, 0.02, 12, 36).rotateX(Math.PI / 2).translate(0, 0.655, 0),
      ]),
    ),
    M.silver,
  )
  // Pieds de maintien (4, instanciés).
  instanced(
    g,
    sharedGeo('pot.foot', () => new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12)),
    potBlueDark,
    [[-0.28, -0.17], [0.28, -0.17], [-0.28, 0.17], [0.28, 0.17]].map(([x, z]) => xform(x, 0.22, z)),
  )
  // Rotor cranté : deux disques fusionnés + 16 nervures instanciées.
  add(
    g,
    sharedGeo('pot.rotor', () =>
      mergeGeo([
        new THREE.CylinderGeometry(0.21, 0.21, 0.05, 36).translate(0, 0.68, 0),
        new THREE.CylinderGeometry(0.17, 0.17, 0.07, 36).translate(0, 0.72, 0),
      ]),
    ),
    M.cream,
  )
  instanced(
    g,
    sharedGeo('pot.rib', () => new THREE.BoxGeometry(0.026, 0.065, 0.026)),
    M.cream,
    Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).map((a) => xform(Math.cos(a) * 0.175, 0.72, Math.sin(a) * 0.175, 0, -a, 0)),
  )
  // Fente en croix (fusionnée) et repère blanc.
  add(
    g,
    sharedGeo('pot.slot', () =>
      mergeGeo([
        new THREE.BoxGeometry(0.22, 0.022, 0.045).translate(0, 0.763, 0),
        new THREE.BoxGeometry(0.045, 0.022, 0.22).translate(0, 0.763, 0),
      ]),
    ),
    M.dark,
  )
  add(g, sharedGeo('pot.mark', () => new THREE.BoxGeometry(0.03, 0.012, 0.08)), M.white, 0.11, 0.761, 0.11)
  // Deux bandes latérales bleu foncé (fusionnées).
  add(g, sharedGeo('pot.strips', () => mergeGeo([-1, 1].map((s) => new THREE.BoxGeometry(0.6, 0.018, 0.02).translate(0, 0.55, s * 0.241)))), potBlueDark)
  // 3 pattes : bases et épaulements en étain, pointes dorées (instanciés par série).
  const pinXs = [-0.25, 0, 0.25]
  instanced(g, sharedGeo('pot.pinTin', () => new THREE.BoxGeometry(0.05, 0.48, 0.05)), M.tin, pinXs.map((x) => xform(x, 0.24, 0)))
  instanced(g, sharedGeo('pot.pinShoulder', () => new THREE.BoxGeometry(0.09, 0.04, 0.09)), M.tin, pinXs.map((x) => xform(x, 0.3, 0)))
  instanced(g, sharedGeo('pot.pinGold', () => new THREE.BoxGeometry(0.07, 0.03, 0.07)), M.gold, pinXs.map((x) => xform(x, 0.485, 0)))
  label(g, sharedTex('pot.label', () => linesTex(['103'], { w: 128, h: 64, size: 40, font: 'monospace' })), 0.3, 0.15, 0, 0.44, 0.242, { transparent: true, key: 'pot' })
  return g
}

// Bouton poussoir tactile : socle noir, capuchon bleu, 4 pattes.
export function buildButton() {
  const g = new THREE.Group()
  const capMat = gloss(0x2a72c8, { rough: 0.22, clear: 0.95, clearRough: 0.08 })
  rbox(g, 0.62, 0.2, 0.62, 0.04, M.dark, 0, 0.34, 0)
  rbox(g, 0.56, 0.035, 0.56, 0.02, M.steel, 0, 0.455, 0)
  for (const [x, z] of [[-0.29, -0.25], [0.29, -0.25], [-0.29, 0.25], [0.29, 0.25]]) box(g, 0.05, 0.16, 0.07, M.tin, x, 0.39, z)
  for (const [x, z] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) {
    box(g, 0.045, 0.28, 0.035, M.tin, x, 0.14, z)
    box(g, 0.09, 0.025, 0.035, M.tin, x + Math.sign(x) * 0.025, 0.012, z)
  }
  cyl(g, 0.205, 0.21, 0.05, M.steel, 0, 0.49, 0, 32)
  lathe(g, [[0, 0.5], [0.175, 0.5], [0.175, 0.585], [0.155, 0.61], [0.13, 0.606], [0, 0.598]], capMat, 0, 0, 0, 36)
  return g
}

// Joystick : carte, dôme, manche et chapeau, 5 pattes.
export function buildJoystick() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 420,
    color: '#1f4f9c',
    seed: 31,
    traces: 10,
    pads: [[0.3, 0.86, 8], [0.4, 0.86, 8], [0.5, 0.86, 8], [0.6, 0.86, 8], [0.7, 0.86, 8]],
    holes: [[0.06, 0.085, 13], [0.94, 0.085, 13], [0.06, 0.9, 13], [0.94, 0.9, 13]],
    texts: [['KY-023', 0.5, 0.14, 26], ['GND  +5V  VRx  VRy  SW', 0.5, 0.93, 14]],
  })
  pcbBoard(g, 1.5, 1.25, 0.36, 0.07, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.66, -0.52], [0.66, -0.52], [-0.66, 0.5], [0.66, 0.5]], 0.395)
  rbox(g, 0.86, 0.14, 0.86, 0.05, M.dark, 0, 0.46, -0.05)
  rbox(g, 0.62, 0.025, 0.62, 0.02, M.steel, 0, 0.54, -0.05)
  add(g, new THREE.TorusGeometry(0.2, 0.03, 10, 28), M.steel, 0, 0.555, -0.05).rotation.x = Math.PI / 2
  for (const s of [-1, 1]) {
    rbox(g, 0.2, 0.15, 0.3, 0.03, M.blue, s * 0.42, 0.49, -0.05)
    box(g, 0.05, 0.05, 0.14, M.silver, s * 0.53, 0.49, -0.05)
  }
  cyl(g, 0.3, 0.34, 0.1, M.dark, 0, 0.56, -0.05, 32)
  const stick = new THREE.Group()
  stick.position.set(0, 0.6, -0.05)
  stick.rotation.set(0.14, 0, -0.1)
  cyl(stick, 0.07, 0.08, 0.3, M.black, 0, 0.15, 0, 20)
  add(stick, new THREE.TorusGeometry(0.11, 0.035, 10, 24), M.rubber, 0, 0.08, 0).rotation.x = Math.PI / 2
  const capMat = plastic(0x232428, { rough: 0.55, clear: 0.3 })
  lathe(stick, [[0, 0.29], [0.2, 0.29], [0.22, 0.31], [0.22, 0.36], [0.2, 0.39], [0.14, 0.385], [0, 0.375]], capMat, 0, 0, 0, 32)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const rib = box(stick, 0.03, 0.06, 0.03, capMat, Math.cos(a) * 0.215, 0.335, Math.sin(a) * 0.215)
    rib.rotation.y = -a
  }
  box(stick, 0.03, 0.012, 0.1, M.white, 0, 0.39, 0.06)
  g.add(stick)
  pinHeader(g, [-0.3, -0.15, 0, 0.15, 0.3], { z: 0.45, yPcb: 0.395, top: 0.11, up: 0.1, down: 0.34, baseD: 0.11 })
  pinLabels(g, ['GND', '+5V', 'VRx', 'VRy', 'SW'], -0.3, 0.15, 0.397, 0.565, { w: 512, h: 72, size: 40 })
  return g
}

// Récepteur infrarouge et sa petite télécommande.
export function buildIr() {
  const g = new THREE.Group()
  // module récepteur : carte, blindage, dôme et étiquettes OUT / GND / VCC
  const rx = new THREE.Group()
  rx.position.set(0.72, 0, -0.02)
  g.add(rx)
  const tex = pcbTex({
    w: 256,
    h: 200,
    color: '#1f4f9c',
    seed: 41,
    traces: 6,
    pads: [[0.32, 0.44, 7], [0.5, 0.44, 7], [0.68, 0.44, 7]],
    texts: [['IR', 0.5, 0.18, 22]],
  })
  pcbBoard(rx, 0.66, 0.52, 0.36, 0.07, { color: 0x1f4f9c, tex })
  rbox(rx, 0.3, 0.32, 0.24, 0.04, M.silver, 0, 0.56, -0.04)
  const lensMat = gloss(0x2a1a3a, { rough: 0.12, clear: 1, clearRough: 0.04, metalness: 0.25 })
  const lens = add(rx, new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), lensMat, 0, 0.56, 0.085)
  lens.rotation.x = Math.PI / 2
  add(rx, new THREE.TorusGeometry(0.1, 0.015, 8, 24), M.silver, 0, 0.56, 0.085)
  miniResistor(rx, -0.2, 0.405, 0.12, { len: 0.14, r: 0.025 })
  pinLabels(rx, ['OUT', 'GND', 'VCC'], -0.12, 0.12, 0.397, 0.135, { w: 384, h: 64, size: 34 })
  pinHeader(rx, [-0.12, 0, 0.12], { z: 0.23, yPcb: 0.395, top: 0.1, up: 0.09, down: 0.34 })
  // télécommande : corps, LED infrarouge, touches colorées et repère OK
  const remote = new THREE.Group()
  remote.position.set(-0.55, 0.58, 0)
  remote.rotation.set(-0.5, 0.18, 0.06)
  rbox(remote, 0.72, 0.17, 2.0, 0.07, plastic(0x1b1c1f, { rough: 0.42, clear: 0.4 }), 0, 0, 0)
  rbox(remote, 0.56, 0.02, 1.5, 0.02, M.charcoal, 0, 0.09, -0.1)
  add(remote, new THREE.SphereGeometry(0.075, 16, 12), gloss(0x5a1630, { rough: 0.12, clear: 1, metalness: 0.2 }), 0, 0.03, -0.95)
  const colors = [0xd83a2e, 0x2f7fd6, 0x3f9a5a, 0xe8c23a, 0x8a8f96]
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const m = plastic(colors[(r * 3 + c) % colors.length], { rough: 0.45, clear: 0.35 })
      const b = cyl(remote, 0.075, 0.08, 0.05, m, -0.2 + c * 0.2, 0.1, -0.12 + r * 0.34, 16)
      b.scale.z = 0.8
      const top = ball(remote, 0.075, m, -0.2 + c * 0.2, 0.125, -0.12 + r * 0.34, 1, 0.35, 0.8)
      top.castShadow = false
    }
  }
  label(remote, linesTex(['OK'], { w: 64, h: 32, size: 26 }), 0.14, 0.07, 0, 0.127, 0.22, { rx: -Math.PI / 2, transparent: true })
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
        ctx.strokeStyle = on ? '#ff3a2c' : '#3a1512'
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
  rbox(g, w, h, 0.16, 0.035, M.black, 0, yBase + h / 2, 0)
  // cadre en relief autour de la vitre
  const fw = w * 0.9
  const fh = h * 0.88
  for (const s of [-1, 1]) {
    box(g, fw, 0.025, 0.03, M.charcoal, 0, yBase + h / 2 + (s * fh) / 2, 0.085)
    box(g, 0.025, fh, 0.03, M.charcoal, (s * fw) / 2, yBase + h / 2, 0.085)
  }
  const tex = segmentTexture(chars)
  label(g, tex, w * 0.82, h * 0.82, 0, yBase + h / 2, 0.084)
  const glass = add(
    g,
    new THREE.PlaneGeometry(w * 0.82, h * 0.82),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.08, depthWrite: false }),
    0,
    yBase + h / 2,
    0.086,
  )
  glass.castShadow = false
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
  const shell = plastic(0x357cbf, { rough: 0.32, clear: 0.55 })
  const shellDark = plastic(0x2a6aa8, { rough: 0.36, clear: 0.5 })
  const shellLight = plastic(0x4289cc, { rough: 0.32, clear: 0.55 })
  rbox(g, 0.62, 0.56, 0.52, 0.06, shellDark, 0, 0.44, 0)
  rbox(g, 0.62, 0.38, 0.52, 0.06, shell, 0, 0.9, 0)
  box(g, 0.6, 0.035, 0.5, shellLight, 0, 0.68, 0)
  // oreilles de fixation percées, œillet en laiton et vis
  for (const s of [-1, 1]) {
    rbox(g, 0.26, 0.07, 0.5, 0.025, shell, s * 0.42, 0.86, 0)
    add(g, new THREE.TorusGeometry(0.06, 0.018, 8, 20), M.gold, s * 0.49, 0.895, 0).rotation.x = Math.PI / 2
    cyl(g, 0.045, 0.045, 0.075, M.dark, s * 0.49, 0.86, 0, 14)
    cyl(g, 0.035, 0.035, 0.02, M.silver, s * 0.49, 0.905, 0, 12)
    box(g, 0.045, 0.008, 0.01, M.dark, s * 0.49, 0.917, 0)
    box(g, 0.01, 0.008, 0.045, M.dark, s * 0.49, 0.917, 0)
  }
  label(g, linesTex(['SG90', 'Micro Servo 9g'], { w: 256, h: 128, size: 40, gap: 1.35 }), 0.4, 0.2, 0, 0.44, 0.262, { transparent: true })
  // capot, axe et palonnier en croix
  box(g, 0.54, 0.03, 0.34, M.dark, 0, 1.1, 0)
  for (const [x, z] of [[-0.22, -0.12], [0.22, -0.12], [-0.22, 0.12], [0.22, 0.12]]) cyl(g, 0.022, 0.022, 0.015, M.silver, x, 1.12, z, 10)
  cyl(g, 0.11, 0.11, 0.1, M.white, 0, 1.15, 0, 24)
  const horn = new THREE.Group()
  horn.position.set(0, 1.24, 0)
  horn.rotation.y = 0.5
  rbox(horn, 0.88, 0.05, 0.13, 0.025, M.white, 0, 0, 0)
  rbox(horn, 0.13, 0.05, 0.88, 0.025, M.white, 0, 0, 0)
  cyl(horn, 0.07, 0.07, 0.07, M.white, 0, 0.02, 0, 18)
  cyl(horn, 0.03, 0.03, 0.1, M.silver, 0, 0.05, 0, 10)
  for (const [x, z] of [[-0.34, 0], [0.34, 0], [0, 0.34], [0, -0.34]]) {
    const hole = cyl(horn, 0.028, 0.028, 0.058, M.dark, x, 0, z, 10)
    hole.castShadow = false
  }
  g.add(horn)
  // câble trois fils et prise noire à 3 broches
  const cable = [0x6b4a2f, 0xd83a2e, 0xe07a28]
  cable.forEach((c, i) => {
    wire(g, [[-0.18, 0.34, -0.24], [-0.3, 0.16, -0.34 - i * 0.025], [-0.06, 0.06, -0.4 - i * 0.03], [0.35, 0.05, -0.38 - i * 0.03], [0.62, 0.08, -0.42]], 0.028, plastic(c, { rough: 0.4, clear: 0.4 }), 22)
  })
  rbox(g, 0.3, 0.16, 0.24, 0.03, M.black, 0.72, 0.09, -0.44)
  for (const z of [-0.5, -0.44, -0.38]) {
    box(g, 0.03, 0.06, 0.035, M.gold, 0.875, 0.09, z)
    box(g, 0.02, 0.07, 0.05, M.dark, 0.86, 0.09, z)
  }
  return g
}

// Module relais 5 V : carte bleue, relais bleu, bornier à vis, 3 broches de commande.
export function buildRelay() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 400,
    color: '#1f4f9c',
    seed: 51,
    traces: 12,
    pads: [[0.089, 0.84, 8], [0.18, 0.84, 8], [0.271, 0.84, 8]],
    holes: [[0.649, 0.048, 12], [0.649, 0.952, 12]],
    texts: [['5V RELAY', 0.5, 0.12, 26], ['SRD-05VDC', 0.5, 0.88, 18]],
  })
  pcbBoard(g, 1.75, 1.35, 0.41, 0.07, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[0.26, -0.61], [0.26, 0.61]], 0.445)
  // relais bleu et son étiquette
  rbox(g, 0.88, 0.76, 0.78, 0.05, M.relayBlue, -0.28, 0.83, -0.1)
  box(g, 0.9, 0.02, 0.8, plastic(0x1c56b0, { rough: 0.4, clear: 0.45 }), -0.28, 0.83, -0.1)
  label(g, linesTex(['SRD-05VDC', 'SL-C', '10A 250VAC'], { w: 256, h: 160, size: 30, gap: 1.25, color: '#1d3f8a', bg: '#f1f3f6' }), 0.6, 0.38, -0.28, 0.83, 0.292)
  // bornier à vis : 3 blocs verts repérés NO / COM / NC
  ;[['NO', -0.42], ['COM', 0], ['NC', 0.42]].forEach(([name, z]) => {
    rbox(g, 0.3, 0.36, 0.34, 0.035, plastic(0x2f9a52, { rough: 0.42, clear: 0.45 }), 0.66, 0.62, z)
    box(g, 0.17, 0.17, 0.02, M.dark, 0.66, 0.56, z + 0.171)
    box(g, 0.1, 0.1, 0.025, M.silver, 0.66, 0.56, z + 0.174)
    label(g, linesTex([name], { w: 128, h: 48, size: 32 }), 0.22, 0.08, 0.66, 0.72, z + 0.172, { transparent: true })
    cyl(g, 0.075, 0.075, 0.05, M.silver, 0.66, 0.81, z, 20)
    box(g, 0.1, 0.012, 0.022, M.dark, 0.66, 0.838, z)
    box(g, 0.022, 0.012, 0.1, M.dark, 0.66, 0.838, z)
  })
  // composants de commande : transistor, diode de roue libre, résistance, LED
  rbox(g, 0.2, 0.14, 0.12, 0.03, M.dark, 0.24, 0.52, 0.42, 2)
  box(g, 0.16, 0.03, 0.1, M.steel, 0.24, 0.6, 0.42)
  const diode = cyl(g, 0.045, 0.045, 0.2, M.black, 0.1, 0.475, -0.55, 14)
  diode.rotation.z = Math.PI / 2
  const band = cyl(g, 0.047, 0.047, 0.03, M.silver, 0.16, 0.475, -0.55, 14)
  band.rotation.z = Math.PI / 2
  miniResistor(g, 0.37, 0.475, -0.55, { len: 0.2, r: 0.04 })
  const led = rbox(g, 0.1, 0.06, 0.07, 0.02, gloss(0x3fd06a, { emissive: 0x2fbf5a, emissiveIntensity: 0.8 }), 0.42, 0.48, 0.42, 2)
  led.castShadow = false
  miniResistor(g, 0.42, 0.465, 0.27, { len: 0.16, r: 0.03 })
  pinHeader(g, [-0.72, -0.56, -0.4], { z: 0.46, yPcb: 0.445, top: 0.11, up: 0.1, down: 0.36 })
  pinLabels(g, ['VCC', 'GND', 'IN'], -0.72, 0.16, 0.447, 0.6, { w: 384, h: 64, size: 36 })
  return g
}

// Moteur DC et son hélice : cylindre argenté, arbre, pale orange, deux fils.
export function buildMotor() {
  const g = new THREE.Group()
  const body = lathe(g, [[0, -0.28], [0.25, -0.28], [0.28, -0.25], [0.28, 0.22], [0.29, 0.24], [0.29, 0.27], [0.27, 0.28], [0, 0.28]], M.silver, 0, 0.34, -0.1, 36)
  body.rotation.x = Math.PI / 2
  // ouïes de ventilation
  for (const x of [-0.1, 0, 0.1]) box(g, 0.045, 0.012, 0.3, M.dark, x, x === 0 ? 0.618 : 0.602, -0.1)
  const front = cyl(g, 0.29, 0.29, 0.05, M.steel, 0, 0.34, 0.2, 32)
  front.rotation.x = Math.PI / 2
  const rear = cyl(g, 0.29, 0.29, 0.07, M.dark, 0, 0.34, -0.4, 32)
  rear.rotation.x = Math.PI / 2
  rbox(g, 0.16, 0.1, 0.06, 0.02, M.black, 0, 0.34, -0.44, 2)
  const shaft = cyl(g, 0.04, 0.04, 0.22, M.steel, 0, 0.34, 0.32, 16)
  shaft.rotation.x = Math.PI / 2
  // hélice : 3 pales profilées
  const prop = new THREE.Group()
  prop.position.set(0, 0.34, 0.46)
  cyl(prop, 0.09, 0.09, 0.08, M.dark, 0, 0, -0.02, 24).rotation.x = Math.PI / 2
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(-0.06, 0.06)
  bladeShape.quadraticCurveTo(-0.12, 0.3, -0.09, 0.56)
  bladeShape.quadraticCurveTo(-0.04, 0.72, 0.02, 0.7)
  bladeShape.quadraticCurveTo(0.1, 0.5, 0.08, 0.24)
  bladeShape.quadraticCurveTo(0.07, 0.1, 0.06, 0.06)
  bladeShape.closePath()
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 })
  bladeGeo.translate(0, 0, -0.011)
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Group()
    blade.rotation.z = (i * Math.PI * 2) / 3
    // Pales réduites (0,30 de rayon) : l'hélice tourne au-dessus de la table sans la traverser.
    blade.scale.setScalar(0.42)
    const b = add(blade, bladeGeo, M.orange, 0, 0, 0)
    b.rotation.y = 0.42
    prop.add(blade)
  }
  cyl(prop, 0.035, 0.035, 0.05, M.silver, 0, 0, 0.055, 14).rotation.x = Math.PI / 2
  g.add(prop)
  wire(g, [[0.1, 0.14, -0.4], [0.22, 0.09, -0.56], [0.42, 0.06, -0.62], [0.62, 0.07, -0.5]], 0.032, plastic(0xd83a2e, { rough: 0.4, clear: 0.4 }), 20)
  wire(g, [[-0.1, 0.14, -0.4], [-0.22, 0.09, -0.56], [-0.42, 0.06, -0.62], [-0.62, 0.07, -0.5]], 0.032, plastic(0x1b1c1f, { rough: 0.45, clear: 0.3 }), 20)
  box(g, 0.1, 0.03, 0.03, M.tin, 0.68, 0.07, -0.48)
  box(g, 0.1, 0.03, 0.03, M.tin, -0.68, 0.07, -0.48)
  return g
}

/* ---------- LED et composants ---------- */

export function buildLed(colorHex, { rgb = false } = {}) {
  const g = new THREE.Group()
  // Époxy translucide partagé par couleur : vernis brillant, légère transmission teintée par la
  // lentille (le cadre métallique interne se devine à travers) et cœur émissif pour les LED allumées.
  const epoxyMat = sharedMat(`led.epoxy:${colorHex}:${rgb ? 1 : 0}`, () => {
    const tint = new THREE.Color(colorHex)
    return new THREE.MeshPhysicalMaterial({
      color: tint,
      roughness: 0.13,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      ior: 1.52,
      // Translucidité légère par transparence (pas de `transmission` : évite une passe de rendu
      // complète de la scène opaque déclenchée par les lentilles de LED).
      transparent: true,
      opacity: rgb ? 0.5 : 0.88,
      emissive: tint,
      emissiveIntensity: rgb ? 0.04 : 0.16,
    })
  })
  // profil classique : collerette, corps cylindrique, dôme (géométrie partagée, méplat du côté
  // cathode (+X) sur la collerette)
  const lensGeo = sharedGeo('led.lens', () => {
    const profile = [[0, 0.36], [0.2, 0.36], [0.2, 0.39], [0.17, 0.405], [0.17, 0.65]]
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2)
      profile.push([0.17 * Math.cos(a), 0.65 + 0.17 * Math.sin(a)])
    }
    const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), 36)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      if (y < 0.4 && x > 0.18) pos.setX(i, 0.18)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    return geo
  })
  add(g, lensGeo, epoxyMat, 0, 0, 0)
  // armature interne visible à travers l'époxy
  if (rgb) {
    add(g, sharedGeo('led.rgbChip', () => new THREE.BoxGeometry(0.1, 0.06, 0.1)), M.dark, 0, 0.5, 0)
    ;[[-0.03, 0xff3a2c], [0, 0x2fc45c], [0.03, 0x2f7fe6]].forEach(([x, c]) => {
      const dot = add(g, sharedGeo('led.dot', () => new THREE.SphereGeometry(0.018, 20, 14)), sharedMat(`led.dot:${c}`, () => new THREE.MeshBasicMaterial({ color: c })), x, 0.54, 0.02)
      dot.castShadow = false
    })
    // 4 pattes et 4 épaulements en étain (fusionnés)
    add(
      g,
      sharedGeo('led.rgbTin', () =>
        mergeGeo(
          [-0.09, -0.03, 0.03, 0.09].flatMap((x) => [
            new THREE.CylinderGeometry(0.02, 0.02, 0.38, 10).translate(x, 0.19, 0),
            new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10).translate(x, 0.33, 0),
          ]),
        ),
      ),
      M.tin,
    )
  } else {
    // poteau, coupe et pattes en étain (un seul maillage fusionné)
    add(
      g,
      sharedGeo('led.tin', () =>
        mergeGeo([
          new THREE.BoxGeometry(0.045, 0.16, 0.045).translate(-0.05, 0.45, 0),
          new THREE.BoxGeometry(0.04, 0.12, 0.04).translate(0.05, 0.43, 0),
          new THREE.CylinderGeometry(0.022, 0.022, 0.42, 10).translate(-0.0635, 0.21, 0),
          new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10).translate(-0.0635, 0.34, 0),
          new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10).translate(0.0635, 0.17, 0),
          new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10).translate(0.0635, 0.31, 0),
        ]),
      ),
      M.tin,
    )
    // coupe et bille métalliques (argent) : un seul maillage fusionné
    add(
      g,
      sharedGeo('led.silver', () =>
        mergeGeo([
          new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16).translate(-0.05, 0.535, 0),
          new THREE.SphereGeometry(0.03, 20, 14).translate(0.05, 0.495, 0),
        ]),
      ),
      M.silver,
    )
  }
  return g
}

// Résistance 220 Ω : corps beige galbé, 4 anneaux (rouge, rouge, marron, or), pattes horizontales.
// Couches partagées d'une résistance (cache module) : corps beige galbé, anneaux (rouge, rouge,
// marron, or) et pattes en étain, fusionnés par matière. Renvoie [géométrie, matériau] par
// couche : buildResistor() les monte en maillages, la scène 3D les regroupe en InstancedMesh
// pour ses 4 résistances identiques.
let _resistorLayers = null
export function resistorLayers() {
  if (_resistorLayers) return _resistorLayers
  const bodyGeo = sharedGeo('res.body', () =>
    new THREE.LatheGeometry(
      [[0, -0.18], [0.06, -0.18], [0.085, -0.16], [0.085, 0.16], [0.06, 0.18], [0, 0.18]].map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)),
      28,
    ).rotateZ(Math.PI / 2),
  )
  const bandGeo = (xs) => mergeGeo(xs.map((x) => new THREE.CylinderGeometry(0.088, 0.088, 0.026, 28).rotateZ(Math.PI / 2).translate(x, 0, 0)))
  const tinGeo = sharedGeo('res.tin', () =>
    mergeGeo(
      [-1, 1].flatMap((s) => [
        new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10).rotateZ(Math.PI / 2).translate(s * 0.24, 0, 0),
        new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10).rotateZ(Math.PI / 2).translate(s * 0.195, 0, 0),
      ]),
    ),
  )
  _resistorLayers = [
    [bodyGeo, sharedMat('res.body', () => plastic(0xd9c9a3, { rough: 0.5, clear: 0.25 }))],
    [sharedGeo('res.red', () => bandGeo([-0.1, -0.035])), sharedMat('res.red', () => plastic(0xd83a2e, { rough: 0.42, clear: 0.35 }))],
    [sharedGeo('res.brown', () => bandGeo([0.03])), sharedMat('res.brown', () => plastic(0x6b3f22, { rough: 0.42, clear: 0.35 }))],
    [sharedGeo('res.gold', () => bandGeo([0.095])), M.gold],
    [tinGeo, M.tin],
  ]
  return _resistorLayers
}

export function buildResistor() {
  const g = new THREE.Group()
  for (const [geo, mat] of resistorLayers()) add(g, geo, mat)
  return g
}

// Buzzer : cylindre noir, trou sur le dessus, étiquette et deux pattes.
export function buildBuzzer(active) {
  const g = new THREE.Group()
  const board = new THREE.Group()
  board.position.z = 0.18
  g.add(board)
  const tex = pcbTex({
    w: 256,
    h: 420,
    color: '#18284a',
    seed: 61,
    traces: 6,
    pads: [[0.33, 0.75, 7], [0.67, 0.75, 7]],
    holes: [[0.083, 0.78, 11], [0.917, 0.78, 11]],
    texts: [['+ 5V', 0.5, 0.3, 22]],
  })
  pcbBoard(board, 0.6, 1.0, 0.3, 0.08, { color: 0x18284a, tex })
  mountingHoles(board, [[-0.25, 0.28], [0.25, 0.28]], 0.34)
  // cylindre du buzzer, dessus, trou central et ouïes
  lathe(g, [[0, 0.34], [0.29, 0.34], [0.3, 0.35], [0.3, 0.68], [0.305, 0.69], [0.305, 0.71], [0.29, 0.72], [0, 0.72]], M.black, 0, 0, 0.03, 40)
  cyl(g, 0.305, 0.305, 0.035, plastic(0x232428, { rough: 0.5, clear: 0.3 }), 0, 0.695, 0.03, 40)
  cyl(g, 0.08, 0.08, 0.02, M.dark, 0, 0.715, 0.03, 24)
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    cyl(g, 0.028, 0.028, 0.02, M.dark, Math.cos(a) * 0.17, 0.713, 0.03 + Math.sin(a) * 0.17, 12)
  }
  box(g, 0.08, 0.06, 0.04, M.dark, 0.29, 0.4, 0.03)
  const txt = linesTex(['+ 5V', active ? 'ACTIF' : 'PASSIF'], { w: 192, h: 96, size: 40, gap: 1.2, color: '#1c1c1e', bg: '#f4f1e8' })
  label(g, txt, 0.32, 0.16, 0, 0.52, 0.332)
  pinHeader(board, [-0.1, 0.1], { z: 0.25, yPcb: 0.34, top: 0.11, up: 0.1, down: 0.3 })
  pinLabels(board, ['+', '−'], -0.1, 0.2, 0.342, 0.39, { w: 128, h: 40, size: 40 })
  miniResistor(board, 0.18, 0.37, 0.12, { len: 0.14, r: 0.025 })
  return g
}

// Circuit 74HC595 : boîtier DIP-16 noir, encoche, 16 pattes et marquage.
export function buildChip() {
  const g = new THREE.Group()
  const bodyMat = plastic(0x18191c, { rough: 0.42, clear: 0.25 })
  rbox(g, 1.5, 0.22, 0.42, 0.04, bodyMat, 0, 0.44, 0, 3)
  const notch = cyl(g, 0.1, 0.1, 0.225, M.dark, -0.72, 0.44, 0, 24)
  notch.castShadow = false
  for (let i = 0; i < 8; i++) {
    const x = -0.63 + i * 0.18
    for (const s of [-1, 1]) {
      box(g, 0.06, 0.05, 0.1, M.tin, x, 0.36, s * 0.25)
      box(g, 0.05, 0.3, 0.032, M.tin, x, 0.18, s * 0.3)
      box(g, 0.055, 0.025, 0.09, M.tin, x, 0.03, s * 0.34)
    }
  }
  const txt = linesTex(['74HC595', 'SN74HC595N'], { w: 384, h: 96, size: 40, gap: 1.35, color: 'rgba(240,240,236,0.92)' })
  label(g, txt, 1.08, 0.27, 0, 0.556, 0, { rx: -Math.PI / 2, transparent: true })
  const dot = add(g, new THREE.CircleGeometry(0.045, 16), plastic(0xd8d8d2, { rough: 0.6, clear: 0.1 }), -0.6, 0.554, 0.11)
  dot.rotation.x = -Math.PI / 2
  dot.castShadow = false
  return g
}

/* ---------- Cartes et support ---------- */

// Module d'alimentation : carte, prise jack, condensateurs, régulateur, LED et picots.
export function buildPower() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 480,
    color: '#1f4f9c',
    seed: 71,
    traces: 14,
    pads: [[0.267, 0.05, 8], [0.533, 0.05, 8], [0.267, 0.857, 8], [0.533, 0.857, 8]],
    holes: [[0.06, 0.086, 12], [0.94, 0.086, 12], [0.06, 0.914, 12], [0.94, 0.914, 12]],
    texts: [['5V · 3.3V', 0.5, 0.18, 26], ['POWER', 0.5, 0.26, 20]],
  })
  pcbBoard(g, 1.5, 1.4, 0.42, 0.07, { color: 0x1f4f9c, tex })
  mountingHoles(g, [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.58], [0.66, 0.58]], 0.455)
  // prise jack d'alimentation, ouverture vers l'avant
  rbox(g, 0.52, 0.38, 0.4, 0.04, M.black, 0, 0.62, -0.25)
  const ring = cyl(g, 0.14, 0.14, 0.06, M.silver, 0, 0.62, -0.04, 24)
  ring.rotation.x = Math.PI / 2
  const hole = cyl(g, 0.075, 0.075, 0.07, M.dark, 0, 0.62, -0.03, 20)
  hole.rotation.x = Math.PI / 2
  const pin = cyl(g, 0.025, 0.025, 0.08, M.gold, 0, 0.62, -0.02, 12)
  pin.rotation.x = Math.PI / 2
  // condensateurs électrolytiques avec manchon et repère de polarité
  for (const [x, z] of [[-0.42, 0.06], [-0.14, 0.06]]) {
    const sleeve = canvasTex(512, 256, (ctx, W, H) => {
      ctx.fillStyle = '#1b1c21'
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#c3c8cf'
      ctx.fillRect(40, 0, 40, H)
      ctx.fillStyle = '#eceff3'
      ctx.font = 'bold 44px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('470µF', W * 0.62, 104)
      ctx.font = 'bold 34px monospace'
      ctx.fillText('16V', W * 0.62, 170)
    })
    cyl(g, 0.13, 0.13, 0.3, new THREE.MeshPhysicalMaterial({ map: sleeve, roughness: 0.38, clearcoat: 0.5 }), x, 0.6, z, 28)
    cyl(g, 0.115, 0.115, 0.02, M.silver, x, 0.76, z, 28)
    box(g, 0.15, 0.006, 0.014, M.dark, x, 0.772, z)
    box(g, 0.014, 0.006, 0.15, M.dark, x, 0.772, z)
  }
  // régulateur avec dissipateur à ailettes
  rbox(g, 0.3, 0.1, 0.2, 0.03, M.black, 0.34, 0.5, 0.06)
  box(g, 0.32, 0.24, 0.04, M.silver, 0.34, 0.6, -0.02)
  for (let i = 0; i < 5; i++) box(g, 0.02, 0.26, 0.07, M.silver, 0.2 + i * 0.07, 0.62, -0.04)
  // LED et résistances
  for (const [x, c, e] of [[0.4, 0x3fd06a, 0x2fbf5a], [0.58, 0xff5a4a, 0xe04a3a]]) {
    const led = rbox(g, 0.09, 0.05, 0.06, 0.02, gloss(c, { emissive: e, emissiveIntensity: 0.8 }), x, 0.48, 0.44, 2)
    led.castShadow = false
    miniResistor(g, x, 0.465, 0.32, { len: 0.14, r: 0.028 })
  }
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
    const m = plastic(cols[i], { rough: 0.36, clear: 0.4 })
    wire(g, pts, 0.048, m, 28)
    const a = z0 - lane * 0.3
    const b = z1 + lane * 0.2
    // manchon de protection côté droit et broche mâle (étain puis pointe dorée)
    const sleeveR = cyl(g, 0.058, 0.062, 0.14, m, 0.975, 0.09, b, 14)
    sleeveR.rotation.z = Math.PI / 2
    add(g, new THREE.TorusGeometry(0.06, 0.008, 8, 16), m, 1.045, 0.09, b).rotation.y = Math.PI / 2
    const pinR = cyl(g, 0.03, 0.03, 0.16, M.tin, 1.07, 0.09, b, 10)
    pinR.rotation.z = Math.PI / 2
    const tipR = add(g, new THREE.ConeGeometry(0.03, 0.06, 8), M.gold, 1.18, 0.09, b)
    tipR.rotation.z = -Math.PI / 2
    if (femaleMale) {
      // boîtier femelle noir, percé côté gauche, avec contact doré
      rbox(g, 0.24, 0.13, 0.14, 0.02, M.black, -0.86, 0.09, a)
      box(g, 0.025, 0.075, 0.075, M.dark, -0.985, 0.09, a)
      box(g, 0.02, 0.03, 0.03, M.gold, -0.99, 0.09, a)
    } else {
      const sleeveL = cyl(g, 0.058, 0.062, 0.14, m, -0.975, 0.09, a, 14)
      sleeveL.rotation.z = Math.PI / 2
      add(g, new THREE.TorusGeometry(0.06, 0.008, 8, 16), m, -1.045, 0.09, a).rotation.y = Math.PI / 2
      const pinL = cyl(g, 0.03, 0.03, 0.16, M.tin, -1.07, 0.09, a, 10)
      pinL.rotation.z = Math.PI / 2
      const tipL = add(g, new THREE.ConeGeometry(0.03, 0.06, 8), M.gold, -1.18, 0.09, a)
      tipL.rotation.z = Math.PI / 2
    }
  }
  return g
}

/* ---------- Replis procéduraux des cartes (si un GLB ne charge pas) ---------- */

function buildUnoFallback() {
  const g = new THREE.Group()
  const tex = pcbTex({
    w: 512,
    h: 400,
    color: '#1f4f9c',
    seed: 81,
    traces: 16,
    holes: [[0.06, 0.08, 12], [0.94, 0.08, 12], [0.06, 0.92, 12], [0.94, 0.92, 12]],
    texts: [['ARDUINO', 0.62, 0.3, 26], ['UNO', 0.62, 0.42, 44]],
  })
  pcbBoard(g, 3.4, 2.7, 0.05, 0.1, { color: 0x1f4f9c, tex })
  rbox(g, 1.86, 0.5, 0.18, 0.03, M.dark, 0.45, 0.35, -1.2)
  rbox(g, 2.1, 0.56, 0.18, 0.03, M.dark, 0.5, 0.38, 0.95)
  rbox(g, 0.7, 0.42, 0.6, 0.05, M.silver, -1.4, 0.36, -0.55)
  rbox(g, 0.56, 0.38, 0.5, 0.04, M.black, -1.4, 0.34, 0.72)
  rbox(g, 1.5, 0.12, 0.42, 0.03, M.black, -0.2, 0.16, 0.2)
  for (const x of [-0.8, 0.9]) box(g, 0.1, 0.05, 0.07, gloss(0xffc233, { emissive: 0xffa51f, emissiveIntensity: 0.8 }), x, 0.12, 0.7)
  return g
}

function buildBreadboardFallback() {
  const g = new THREE.Group()
  rbox(g, 8.3, 0.25, 2.7, 0.08, plastic(0xf1ece2, { rough: 0.7, clear: 0.15 }), 0, 0.125, 0)
  for (const z of [-0.9, 0.465]) box(g, 7.6, 0.01, 0.13, plastic(0x0f2c52, { rough: 0.8, clear: 0.1 }), 0, 0.255, z)
  return g
}

function buildLcdFallback() {
  const g = new THREE.Group()
  rbox(g, 4.0, 1.8, 0.16, 0.04, plastic(0x1e7a4a, { rough: 0.5, clear: 0.3 }), 0, 0.9, 0)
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
  const screen = add(
    g,
    new THREE.PlaneGeometry(3.2, 0.92),
    new THREE.MeshPhysicalMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.38, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }),
    0,
    0.92,
    0.152,
  )
  screen.castShadow = false
  for (let i = 0; i < 16; i++) box(g, 0.05, 0.3, 0.05, M.gold, -1.55 + i * 0.1275, 0.1, 0.1)
  return g
}

/* ---------- Sélection ---------- */

const LED_COLORS = {
  'led-red': '#d92a20',
  'led-green': '#27b84f',
  'led-yellow': '#e8b81f',
  'led-blue': '#2a70d8',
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
