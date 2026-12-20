// Mises en page 3D et résolution des fils pour les 13 guides pas à pas du catalogue.
// Module pur (aucun import de Three) : testable en Node.
// Repère : 1 unité = 2 cm ; breadboard centrée en BB (1.4, 0.2), surface à y ≈ 0,22 ;
// Arduino Uno à (-4.55, 0, 0.2). Les x/z des pièces sont relatifs au centre de la breadboard.

const BB = { x: 1.4, z: 0.2 }
const ARDUINO = { x: -4.55, z: 0.2 }
const LCD_CENTER = { x: -0.1, y: 1.35, z: -0.5 }

const colX = (c) => -2.2 + c * 0.25
// Prises des barrettes du modèle réel de l'Arduino (mêmes coordonnées que la scène station-météo).
const DIG_X = [-4.845, -4.715, -4.585, -4.465, -4.335, -4.205, -4.075, -3.955, -3.895, -3.765, -3.645, -3.515, -3.385, -3.265]
const PWR_X = [-5.335, -5.205, -5.075, -4.955, -4.825, -4.695, -4.565, -4.445, -4.315, -4.185, -4.065, -3.945, -3.815, -3.695, -3.565, -3.435, -3.305, -3.185]
const PWR_LABELS = ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND', 'VIN', 'NC', 'NC', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'SDA', 'SCL']
const RAIL = { topPlus: -1.04, topMinus: -0.88, botPlus: 1.28, botMinus: 1.44 }

const R = (x, z, pairWith) => ({ id: 'resistor', x, z, y: 0.3, pairWith })

// Mise en page validée visuellement (aperçus 3D des cartes du catalogue).
export const guideScenes = {
  feu: {
    parts: [
      { id: 'led-green', x: -1.7, z: -0.55 },
      { id: 'led-yellow', x: -0.8, z: -0.55 },
      { id: 'led-red', x: 0.1, z: -0.55 },
      R(-1.7, 0.45, 'led-green'),
      R(-0.8, 0.45, 'led-yellow'),
      R(0.1, 0.45, 'led-red'),
      { id: 'button', x: 2.2, z: -0.1, label: 'Bouton piéton' },
    ],
  },
  gyrophare: {
    parts: [
      { id: 'led-red', x: -1.6, z: -0.5 },
      { id: 'led-yellow', x: -0.7, z: -0.5 },
      R(-1.6, 0.45, 'led-red'),
      R(-0.7, 0.45, 'led-yellow'),
      { id: 'buzzer-on', x: 0.9, z: -0.25 },
      { id: 'button', x: 2.5, z: -0.1 },
    ],
  },
  'compteur-binaire': {
    parts: [
      { id: 'led-green', x: -1.8, z: -0.5 },
      { id: 'led-yellow', x: -0.9, z: -0.5 },
      { id: 'led-red', x: 0, z: -0.5 },
      R(-1.8, 0.45, 'led-green'),
      R(-0.9, 0.45, 'led-yellow'),
      R(0, 0.45, 'led-red'),
      { id: 'button', x: 2.3, z: -0.1 },
    ],
  },
  radar: {
    parts: [
      { id: 'hcsr', x: 1.9, z: -0.3 },
      { id: 'led-red', x: -2.1, z: -0.5 },
      R(-2.1, 0.45, 'led-red'),
      { id: 'buzzer-on', x: -0.8, z: -0.25 },
    ],
  },
  'boite-musique': {
    parts: [
      { id: 'led-red', x: -2.0, z: -0.5 },
      { id: 'led-green', x: -1.2, z: -0.5 },
      { id: 'led-blue', x: -0.4, z: -0.5 },
      R(-2.0, 0.45, 'led-red'),
      R(-1.2, 0.45, 'led-green'),
      R(-0.4, 0.45, 'led-blue'),
      { id: 'buzzer-passive', x: 1.5, z: -0.25 },
      { id: 'button', x: 3.0, z: 0.5 },
    ],
  },
  'servo-joystick': {
    parts: [
      { id: 'joystick', x: 0.9, z: -0.15 },
      { id: 'servo', x: 5.5, z: 0.15, rot: -0.55 },
    ],
  },
  veilleuse: {
    parts: [
      { id: 'ldr', x: -2.35, z: -0.45 },
      R(-1.65, -0.45, 'ldr'),
      { id: 'led-blue', x: -0.6, z: -0.5 },
      R(-0.6, 0.45, 'led-blue'),
      { id: 'relay', x: 5.5, z: 0 },
    ],
  },
  'thermo-appoint': {
    parts: [
      { id: 'seg4', x: -1.5, z: -0.35 },
      { id: 'chip', x: 1.4, z: -0.45 },
      { id: 'dht', x: 3.2, z: -0.35 },
      { id: 'led-blue', x: -2.5, z: 0.5 },
      { id: 'led-red', x: -1.6, z: 0.5 },
      R(-2.5, 0.86, 'led-blue'),
      R(-1.6, 0.86, 'led-red'),
    ],
  },
  'lampe-rgb': {
    parts: [
      { id: 'ir', x: -0.6, z: -0.2, y: 0.28 },
      { id: 'led-rgb', x: 1.9, z: -0.45 },
      R(1.9, 0.62, 'led-rgb'),
    ],
  },
  compteur: {
    parts: [
      { id: 'seg4', x: -1.6, z: -0.4 },
      { id: 'chip', x: 0.8, z: -0.45 },
      { id: 'hcsr', x: 2.8, z: -0.3 },
      { id: 'button', x: -2.4, z: 0.5 },
      { id: 'buzzer-on', x: -0.8, z: 0.38 },
      { id: 'resistor', x: 0.5, z: 0.6, y: 0.3 },
    ],
  },
  minuteur: {
    parts: [
      { id: 'seg4', x: -1.3, z: -0.4 },
      { id: 'chip', x: 1.1, z: -0.45 },
      { id: 'button', x: -2.0, z: 0.5 },
      { id: 'buzzer-on', x: 0.0, z: 0.4 },
      { id: 'resistor', x: 1.9, z: 0.45, y: 0.3 },
    ],
  },
  ventilateur: {
    parts: [
      { id: 'dht', x: -1.1, z: -0.45 },
      { id: 'led-green', x: -3.35, z: 0.5 },
      { id: 'led-red', x: -2.4, z: 0.5 },
      R(-3.35, 0.86, 'led-green'),
      R(-2.4, 0.86, 'led-red'),
      { id: 'relay', x: 5.5, z: -0.45 },
      { id: 'motor', x: 5.5, z: 1.35 },
    ],
  },
  'console-lcd': {
    screen: ['Score: 12  18s', 'Attrape !'],
    parts: [
      { id: 'pot', x: -3.35, z: 0.54 },
      { id: 'led-green', x: 2.5, z: 0.5 },
      R(2.5, 0.86, 'led-green'),
      { id: 'buzzer-on', x: 3.3, z: -0.3 },
      { id: 'joystick', x: 5.5, z: 0.45 },
    ],
  },
}

/* ---------- Libellés des pièces (légendes et secours) ---------- */

const LED_IDS = { rouge: 'led-red', jaune: 'led-yellow', verte: 'led-green', bleue: 'led-blue' }

const PART_LABELS = {
  'led-red': 'LED rouge',
  'led-yellow': 'LED jaune',
  'led-green': 'LED verte',
  'led-blue': 'LED bleue',
  'led-rgb': 'LED RVB',
  resistor: 'Résistance 220 Ω',
  button: 'Bouton poussoir',
  'buzzer-on': 'Buzzer actif',
  'buzzer-passive': 'Buzzer passif',
  hcsr: 'HC-SR04',
  dht: 'DHT11',
  seg4: 'Afficheur 4 chiffres',
  chip: '74HC595',
  pot: 'Potentiomètre',
  joystick: 'Joystick',
  servo: 'Servo SG90',
  relay: 'Module relais',
  motor: 'Moteur + hélice',
  ldr: 'Photorésistance',
  ir: 'Récepteur IR',
  lcd: 'LCD 1602',
}

const KEYWORD_RE = {
  'led-red': /LED\s+rouge/i,
  'led-yellow': /LED\s+jaune/i,
  'led-green': /LED\s+verte/i,
  'led-blue': /LED\s+bleue/i,
  'led-rgb': /LED\s+RVB/i,
  resistor: /Résistance/i,
  button: /Bouton/i,
  'buzzer-on': /Buzzer\s+actif/i,
  'buzzer-passive': /Buzzer\s+passif/i,
  hcsr: /HC-SR04/i,
  dht: /DHT11/i,
  seg4: /Afficheur/i,
  chip: /74HC595/i,
  pot: /Potentiomètre/i,
  joystick: /Joystick/i,
  servo: /Servo/i,
  relay: /Module relais/i,
  motor: /Moteur/i,
  ldr: /\bLDR\b/,
  ir: /Récepteur IR/i,
  lcd: /LCD/,
}

const LABEL_HEIGHT = {
  'led-red': 1.0,
  'led-yellow': 1.0,
  'led-green': 1.0,
  'led-blue': 1.0,
  'led-rgb': 1.05,
  resistor: 0.68,
  button: 1.0,
  'buzzer-on': 1.05,
  'buzzer-passive': 1.05,
  hcsr: 1.85,
  dht: 1.55,
  seg4: 1.55,
  chip: 0.95,
  pot: 1.1,
  joystick: 1.5,
  servo: 1.65,
  relay: 1.6,
  motor: 1.5,
  ldr: 1.55,
  ir: 1.3,
}

// Hauteur et demi-emprise (x, z) de chaque pièce, pour l'emprise de la scène.
const PART_HEIGHTS = {
  'led-red': 0.95,
  'led-yellow': 0.95,
  'led-green': 0.95,
  'led-blue': 0.95,
  'led-rgb': 1.0,
  resistor: 0.5,
  button: 0.75,
  'buzzer-on': 0.85,
  'buzzer-passive': 0.85,
  hcsr: 1.7,
  dht: 1.4,
  seg4: 1.3,
  chip: 0.7,
  pot: 0.95,
  joystick: 1.3,
  servo: 1.5,
  relay: 1.4,
  motor: 1.3,
  ldr: 1.4,
  ir: 1.2,
}
const PART_EXTENT = {
  'led-red': [0.25, 0.25],
  'led-yellow': [0.25, 0.25],
  'led-green': [0.25, 0.25],
  'led-blue': [0.25, 0.25],
  'led-rgb': [0.28, 0.28],
  resistor: [0.36, 0.2],
  button: [0.36, 0.36],
  'buzzer-on': [0.4, 0.75],
  'buzzer-passive': [0.4, 0.75],
  hcsr: [1.0, 0.55],
  dht: [0.6, 0.55],
  seg4: [0.95, 0.35],
  chip: [0.9, 0.5],
  pot: [0.45, 0.35],
  joystick: [0.95, 0.75],
  servo: [1.0, 0.85],
  relay: [1.05, 0.85],
  motor: [1.05, 0.85],
  ldr: [0.4, 0.35],
  ir: [1.15, 1.05],
}

// Broches du LCD procédural (buildLcdFallback) posé à LCD_CENTER (x, 1.35 - 0.9, z).
const LCD_PIN = (n) => [LCD_CENTER.x - 1.55 + (n - 1) * 0.1275, 0.55, LCD_CENTER.z + 0.1]

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function isFinitePoint(p) {
  return Array.isArray(p) && p.length === 3 && p.every((v) => typeof v === 'number' && Number.isFinite(v))
}

/* ---------- Obstacles et routage des fils ---------- */

const WIRE_RADIUS = 0.055
const CRUISE_Y = 0.52 // hauteur de croisière des fils au-dessus de la breadboard
const GRID_STEP = 0.05
const GRID_CLEAR = 0.17 // rayon du fil + jeu latéral confortable
// Une pièce dont le sommet dépasse ce seuil bloque le passage à hauteur de croisière.
const BLOCK_TOP = CRUISE_Y - WIRE_RADIUS - 0.02

/* Routage des fils sans contact :
   - chaque fil routé trace son axe de croisière dans une carte de chaleur : noyau à moins de
     HEAT_CORE_R (pénalité très forte, un autre fil ne longe ni ne traverse cette zone),
     couronne jusqu'à HEAT_RING_R (petite pénalité : les fils peuvent cheminer en parallèle à
     distance suffisante, ≥ 0,13, sans se toucher) ;
   - les raccourcis (lineFree) refusent le noyau : le lissage ne ramène jamais un fil contre
     un autre ; la couronne reste autorisée (voies parallèles propres) ;
   - les portes de sortie sont placées sur des centres de cases espacés (PORT_SEP) pour que
     deux broches voisines (0,125–0,13) ou deux fils d'une même broche sortent sur des voies
     distinctes, et de préférence hors des zones déjà parcourues ;
   - si aucun chemin n'évite les noyaux, A* les traverse quand même (coût élevé) : le routage
     aboutit toujours et les croisements restent les plus courts possibles. */
const PORT_SEP = 0.12
const HEAT_CORE_R = 0.14
const HEAT_RING_R = 0.23
const HEAT_CORE = 0.8
const HEAT_RING = 0.05
const HEAT_PENALTY = 14
const SHORTCUT_MAX_HEAT = 0.4
const HEAT_MAX = 2
// Deux couches de croisière (0,52 et 0,69) : deux fils de couches différentes ne se touchent
// jamais (écart vertical 0,17 > diamètre 0,11), ce qui permet de croiser ou de superposer
// proprement les trajets dans les guides denses sans collision.
const LAYER_COUNT = 2
const LAYER_STEP = 0.17
const layerY = (layer) => CRUISE_Y + layer * LAYER_STEP

function segDist2(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0
  const dz = z1 - z0
  const l2 = dx * dx + dz * dz
  let t = l2 > 1e-12 ? ((px - x0) * dx + (pz - z0) * dz) / l2 : 0
  if (t < 0) t = 0
  else if (t > 1) t = 1
  return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t))
}

// Boîtes 3D locales [x0, x1, y0, y1, z0, z1] des pièces (repère de la pièce, avant rotation et y de pose).
// Elles servent au routage (emprise au sol) et à la validation des collisions.
const PART_BOXES = {
  'led-red': [[-0.20, 0.20, 0.33, 0.84, -0.20, 0.20]],
  'led-yellow': [[-0.20, 0.20, 0.33, 0.84, -0.20, 0.20]],
  'led-green': [[-0.20, 0.20, 0.33, 0.84, -0.20, 0.20]],
  'led-blue': [[-0.20, 0.20, 0.33, 0.84, -0.20, 0.20]],
  'led-rgb': [[-0.20, 0.20, 0.33, 0.84, -0.20, 0.20]],
  resistor: [[-0.19, 0.19, -0.09, 0.09, -0.09, 0.09]],
  button: [[-0.32, 0.32, 0.23, 0.62, -0.32, 0.32]],
  'buzzer-on': [
    [-0.31, 0.31, 0.25, 0.38, -0.33, 0.69],
    [-0.31, 0.31, 0.34, 0.73, -0.28, 0.34],
    [-0.18, 0.18, 0.34, 0.45, 0.37, 0.49],
  ],
  'buzzer-passive': [
    [-0.31, 0.31, 0.25, 0.38, -0.33, 0.69],
    [-0.31, 0.31, 0.34, 0.73, -0.28, 0.34],
    [-0.18, 0.18, 0.34, 0.45, 0.37, 0.49],
  ],
  hcsr: [
    [-0.89, 0.89, 0.67, 1.63, -0.06, 0.06],
    [-0.75, -0.09, 0.88, 1.55, 0.0, 0.36],
    [0.09, 0.75, 0.88, 1.55, 0.0, 0.36],
  ],
  dht: [
    [-0.53, 0.53, 0.22, 0.32, -0.41, 0.41],
    [-0.34, 0.34, 0.31, 1.17, -0.16, 0.13],
  ],
  seg4: [[-0.83, 0.83, 0.31, 1.05, -0.10, 0.10]],
  chip: [[-0.77, 0.77, 0.32, 0.56, -0.22, 0.22]],
  pot: [
    [-0.40, 0.40, 0.22, 0.66, -0.26, 0.26],
    [-0.22, 0.22, 0.65, 0.80, -0.22, 0.22],
  ],
  joystick: [
    [-0.77, 0.77, 0.32, 0.40, -0.65, 0.65],
    [-0.46, 0.46, 0.39, 0.57, -0.48, 0.38],
    [-0.17, 0.17, 0.39, 0.505, 0.39, 0.51],
    [-0.36, 0.36, 0.50, 1.06, -0.38, 0.32],
  ],
  servo: [
    [-0.57, 0.57, 0.0, 1.20, -0.43, 0.43],
    [-0.46, 0.46, 1.19, 1.31, -0.46, 0.46],
    [0.55, 0.87, 0.0, 0.19, -0.59, -0.29],
  ],
  relay: [
    [-0.89, 0.89, 0.37, 0.45, -0.69, 0.69],
    [-0.74, 0.18, 0.44, 1.22, -0.51, 0.31],
    [0.50, 0.82, 0.43, 0.85, -0.60, -0.24],
    [0.50, 0.82, 0.43, 0.85, -0.18, 0.18],
    [0.50, 0.82, 0.43, 0.85, 0.24, 0.60],
    [0.06, 0.50, 0.40, 0.62, 0.22, 0.57],
    [0.06, 0.50, 0.40, 0.56, -0.62, -0.46],
    [-0.78, -0.34, 0.445, 0.555, 0.40, 0.52],
  ],
  motor: [
    [-0.32, 0.32, 0.04, 0.64, -0.49, 0.29],
    [-0.72, 0.72, 0.0, 1.06, 0.41, 0.51],
  ],
  ldr: [[-0.31, 0.31, 0.64, 1.26, -0.05, 0.05]],
  ir: [
    [0.37, 1.06, 0.31, 0.42, -0.31, 0.27],
    [0.50, 0.95, 0.40, 0.74, -0.22, 0.16],
    [0.50, 0.94, 0.395, 0.495, 0.17, 0.29],
    [-1.06, -0.04, 0.02, 0.80, -0.92, 0.92],
  ],
}

// Rects de routage locaux [x0, x1, z0, z1] : par défaut l'emprise des boîtes de la pièce.
// La télécommande IR est séparée du module récepteur pour laisser passer les fils devant celui-ci.
const PART_ROUTE_RECTS = {
  ir: [
    [0.34, 1.10, -0.36, 0.34],
    [-1.10, 0.0, -0.96, 0.96],
  ],
}

// Grille 2D (x, z) à hauteur de croisière : cases bloquées par les pièces, carte de chaleur
// laissée par les fils déjà routés (noyau dur + couronne), chemin A* qui évite les noyaux.
function createWireRouter(rects, hint) {
  let minX = Math.min(hint.x0, -6.65)
  let maxX = Math.max(hint.x1, 5.8)
  let minZ = Math.min(hint.z0, -1.4)
  let maxZ = Math.max(hint.z1, 1.9)
  for (const r of rects) {
    minX = Math.min(minX, r.x0 - GRID_CLEAR)
    maxX = Math.max(maxX, r.x1 + GRID_CLEAR)
    minZ = Math.min(minZ, r.z0 - GRID_CLEAR)
    maxZ = Math.max(maxZ, r.z1 + GRID_CLEAR)
  }
  minX -= 0.25
  maxX += 0.25
  minZ -= 0.25
  maxZ += 0.25
  const cols = Math.ceil((maxX - minX) / GRID_STEP) + 1
  const rows = Math.ceil((maxZ - minZ) / GRID_STEP) + 1
  const N = cols * rows
  const blocked = new Uint8Array(N)
  const soft = new Uint8Array(N)
  const heat = Array.from({ length: LAYER_COUNT }, () => new Float32Array(N))
  const cx = (ix) => minX + (ix + 0.5) * GRID_STEP
  const cz = (iz) => minZ + (iz + 0.5) * GRID_STEP
  const cellOf = (x, z) => [
    Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / GRID_STEP))),
    Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / GRID_STEP))),
  ]
  const free = (ix, iz) => ix >= 0 && iz >= 0 && ix < cols && iz < rows && !blocked[iz * cols + ix]
  for (const r of rects) {
    const x0 = r.x0 - GRID_CLEAR
    const x1 = r.x1 + GRID_CLEAR
    const z0 = r.z0 - GRID_CLEAR
    const z1 = r.z1 + GRID_CLEAR
    const i0 = Math.max(0, Math.floor((x0 - minX) / GRID_STEP))
    const i1 = Math.min(cols - 1, Math.floor((x1 - minX) / GRID_STEP))
    const j0 = Math.max(0, Math.floor((z0 - minZ) / GRID_STEP))
    const j1 = Math.min(rows - 1, Math.floor((z1 - minZ) / GRID_STEP))
    for (let iz = j0; iz <= j1; iz++) {
      for (let ix = i0; ix <= i1; ix++) {
        const x = cx(ix)
        const z = cz(iz)
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) blocked[iz * cols + ix] = 1
      }
    }
  }
  // Zone « confortable » : au-delà, chaque pas coûte un peu plus cher (évite les détours inutiles).
  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const x = cx(ix)
      const z = cz(iz)
      if (x < hint.x0 + 0.3 || x > hint.x1 - 0.3 || z < hint.z0 + 0.3 || z > hint.z1 - 0.3) soft[iz * cols + ix] = 1
    }
  }
  function isFreeWorld(x, z) {
    const [ix, iz] = cellOf(x, z)
    return free(ix, iz)
  }
  function nearestFreePoint(x, z, maxR = 16, pred = null) {
    const [sx, sz] = cellOf(x, z)
    for (let r = 0; r <= maxR; r++) {
      let best = null
      let bestD = Infinity
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue
          const ix = sx + dx
          const iz = sz + dz
          if (!free(ix, iz)) continue
          const px = cx(ix)
          const pz = cz(iz)
          if (pred && !pred(px, pz)) continue
          const d = (px - x) ** 2 + (pz - z) ** 2
          if (d < bestD) {
            bestD = d
            best = [px, pz]
          }
        }
      }
      if (best) return best
    }
    return null
  }
  function heatAt(x, z, layer = 0) {
    const [ix, iz] = cellOf(x, z)
    return heat[layer][iz * cols + ix]
  }
  // Chaleur maximale autour d'un point (case + 4 voisines) : sert au lissage et au choix des portes.
  function heatAround(x, z, layer = 0) {
    const [ix, iz] = cellOf(x, z)
    const hmap = heat[layer]
    let h = hmap[iz * cols + ix]
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      const nx = ix + dx
      const nz = iz + dz
      if (nx >= 0 && nz >= 0 && nx < cols && nz < rows) {
        const v = hmap[nz * cols + nx]
        if (v > h) h = v
      }
    }
    return h
  }
  // Trace un axe de fil routé dans la carte de chaleur de sa couche (distance exacte aux segments).
  function addHeat(line, layer = 0) {
    const reach = HEAT_RING_R
    const hmap = heat[layer]
    for (let k = 1; k < line.length; k++) {
      const [x0, z0] = line[k - 1]
      const [x1, z1] = line[k]
      const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - reach - minX) / GRID_STEP))
      const i1 = Math.min(cols - 1, Math.floor((Math.max(x0, x1) + reach - minX) / GRID_STEP))
      const j0 = Math.max(0, Math.floor((Math.min(z0, z1) - reach - minZ) / GRID_STEP))
      const j1 = Math.min(rows - 1, Math.floor((Math.max(z0, z1) + reach - minZ) / GRID_STEP))
      for (let iz = j0; iz <= j1; iz++) {
        const pz = cz(iz)
        for (let ix = i0; ix <= i1; ix++) {
          const n = iz * cols + ix
          if (blocked[n]) continue
          const d = segDist2(cx(ix), pz, x0, z0, x1, z1)
          if (d <= HEAT_CORE_R) hmap[n] = Math.min(HEAT_MAX, hmap[n] + HEAT_CORE)
          else if (d <= HEAT_RING_R) hmap[n] = Math.min(HEAT_MAX, hmap[n] + HEAT_RING)
        }
      }
    }
  }
  // Segment rectiligne libre : obstacles + aucune case du noyau (chaleur > maxHeat) sur le trajet.
  // `own` = [ax, az, bx, bz] : le voisinage immédiat des propres portes du fil est toléré (le fil
  // y démarre et y arrive, même si un fil voisin y est passé avant lui).
  function lineFree(x0, z0, x1, z1, maxHeat = SHORTCUT_MAX_HEAT, layer = 0, own = null) {
    const dist = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.ceil(dist / 0.025))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = x0 + (x1 - x0) * t
      const z = z0 + (z1 - z0) * t
      if (!isFreeWorld(x, z)) return false
      const ownZone = own && (Math.hypot(x - own[0], z - own[1]) < 0.21 || Math.hypot(x - own[2], z - own[3]) < 0.21)
      if (!ownZone && heatAround(x, z, layer) > maxHeat) return false
    }
    return true
  }
  // `hardCore` = true : les cases du noyau des fils déjà routés (heat ≥ 0,72, soit moins de
  // 0,14 du fil voisin) sont interdites. En cas d'échec, routeWire relance en mode souple
  // (noyau franchissable mais très coûteux) pour garantir qu'un chemin aboutisse toujours.
  function findPath(a, b, hardCore = false, layer = 0) {
    const hmap = heat[layer]
    const [sx, sz] = cellOf(a[0], a[2])
    const [gx0, gz0] = cellOf(b[0], b[2])
    let start = free(sx, sz) ? sz * cols + sx : -1
    let goal = free(gx0, gz0) ? gz0 * cols + gx0 : -1
    let gx = gx0
    let gz = gz0
    if (start < 0) {
      const nf = nearestFreePoint(a[0], a[2], 8)
      if (nf) {
        const [ix, iz] = cellOf(nf[0], nf[1])
        start = iz * cols + ix
      }
    }
    if (goal < 0) {
      const nf = nearestFreePoint(b[0], b[2], 8)
      if (nf) {
        const [ix, iz] = cellOf(nf[0], nf[1])
        goal = iz * cols + ix
        gx = ix
        gz = iz
      }
    }
    if (start < 0 || goal < 0) return null
    const gScore = new Float32Array(N).fill(Infinity)
    const came = new Int32Array(N).fill(-1)
    const closed = new Uint8Array(N)
    const hs = []
    const hf = []
    const push = (n, f) => {
      let k = hs.length
      hs.push(n)
      hf.push(f)
      while (k > 0) {
        const p = (k - 1) >> 1
        if (hf[p] <= hf[k]) break
        ;[hs[p], hs[k]] = [hs[k], hs[p]]
        ;[hf[p], hf[k]] = [hf[k], hf[p]]
        k = p
      }
    }
    const pop = () => {
      const top = hs[0]
      const ln = hs.pop()
      const lf = hf.pop()
      if (hs.length) {
        hs[0] = ln
        hf[0] = lf
        let k = 0
        for (;;) {
          const l = 2 * k + 1
          const r = l + 1
          let m = k
          if (l < hs.length && hf[l] < hf[m]) m = l
          if (r < hs.length && hf[r] < hf[m]) m = r
          if (m === k) break
          ;[hs[m], hs[k]] = [hs[k], hs[m]]
          ;[hf[m], hf[k]] = [hf[k], hf[m]]
          k = m
        }
      }
      return top
    }
    const heur = (n) => {
      const ix = n % cols
      const iz = (n - ix) / cols
      const dx = Math.abs(ix - gx)
      const dz = Math.abs(iz - gz)
      return (Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz)) * GRID_STEP
    }
    gScore[start] = 0
    push(start, heur(start))
    let found = false
    while (hs.length) {
      const n = pop()
      if (closed[n]) continue
      closed[n] = 1
      if (n === goal) {
        found = true
        break
      }
      const ix = n % cols
      const iz = (n - ix) / cols
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue
          const nx = ix + dx
          const nz = iz + dz
          if (!free(nx, nz)) continue
          if (dx && dz && (!free(ix + dx, iz) || !free(ix, iz + dz))) continue
          const nn = nz * cols + nx
          if (closed[nn]) continue
          // Le voisinage immédiat des propres portes échappe au noyau dur : un fil dont la porte
          // a été posée près d'un fil déjà routé peut toujours sortir et rejoindre une voie libre.
          const px2 = cx(nx)
          const pz2 = cz(nz)
          const ownZone = Math.hypot(px2 - a[0], pz2 - a[2]) < 0.21 || Math.hypot(px2 - b[0], pz2 - b[2]) < 0.21
          if (hardCore && !ownZone && hmap[nn] >= HEAT_CORE * 0.9) continue
          // Noyau : franchissable mais très coûteux (mode souple) ; couronne : léger surcoût.
          const pen = 1 + hmap[nn] * HEAT_PENALTY
          const stepLen = (dx && dz ? Math.SQRT2 : 1) * GRID_STEP
          const ng = gScore[n] + stepLen * pen * (soft[nn] ? 1.8 : 1)
          if (ng < gScore[nn] - 1e-9) {
            gScore[nn] = ng
            came[nn] = n
            push(nn, ng + heur(nn))
          }
        }
      }
    }
    if (!found) return null
    const cells = []
    for (let n = goal; n !== -1; n = came[n]) cells.push(n)
    cells.reverse()
    return cells.map((n) => {
      const ix = n % cols
      const iz = (n - ix) / cols
      return [cx(ix), cz(iz)]
    })
  }
  return { cols, rows, isFreeWorld, nearestFreePoint, lineFree, findPath, addHeat, heatAt, heatAround }
}

function simplifyPath(pts, router, maxHeat, layer = 0, own = null) {
  if (pts.length <= 2) return pts
  const out = [pts[0]]
  let i = 0
  while (i < pts.length - 1) {
    let j = pts.length - 1
    while (j > i + 1 && !router.lineFree(pts[i][0], pts[i][1], pts[j][0], pts[j][1], maxHeat, layer, own)) j--
    out.push(pts[j])
    i = j
  }
  return out
}

function densifyPath(pts, maxStep = 0.5) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1]
    const [x1, z1] = pts[i]
    const d = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.round(d / maxStep))
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n])
  }
  return out
}

function pushUnique(out, pt, minD = 0.04) {
  const last = out[out.length - 1]
  if (last && Math.hypot(last[0] - pt[0], last[1] - pt[1], last[2] - pt[2]) < minD) return
  out.push(pt)
}

// Vérifie que le raccord broche → porte ne traverse aucune autre pièce (boîtes 3D exactes).
function riserClear(info, port, boxes) {
  if (!boxes || !boxes.length) return true
  const riser = buildRiser(info, port)
  for (let i = 1; i < riser.length; i++) {
    const a = riser[i - 1]
    const b = riser[i]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const n = Math.max(1, Math.ceil(d / 0.035))
    for (let k = 1; k <= n; k++) {
      const t = k / n
      const x = a[0] + (b[0] - a[0]) * t
      const y = a[1] + (b[1] - a[1]) * t
      const z = a[2] + (b[2] - a[2]) * t
      for (const box of boxes) {
        if (box.key === info.part) continue
        const pad = 0.068
        if (x > box.x0 - pad && x < box.x1 + pad && y > box.y0 - pad && y < box.y1 + pad && z > box.z0 - pad && z < box.z1 + pad) return false
      }
    }
  }
  return true
}

// Porte de sortie d'une broche : centre de case libre, hors de l'emprise de la pièce, dont le
// raccord ne traverse pas une autre pièce, espacé des portes déjà attribuées (PORT_SEP) pour que
// deux broches voisines ou deux fils d'une même broche sortent sur des voies distinctes, et de
// préférence hors des zones déjà parcourues par un fil.
function placeWirePort(info, router, usedPorts = [], boxes = null) {
  const p = info.p
  const sepOK = (x, z) => {
    for (const u of usedPorts) if (Math.hypot(u[0] - x, u[1] - z) < PORT_SEP - 1e-6) return false
    return true
  }
  // Propre = hors du noyau d'au moins une couche (la couronne reste autorisée : voies parallèles).
  const clean = (x, z) => {
    for (let l = 0; l < LAYER_COUNT; l++) if (router.heatAround(x, z, l) < 0.4) return true
    return false
  }
  if (info.mode === 'vertical') {
    const c =
      router.nearestFreePoint(p[0], p[2], 14, (x, z) => sepOK(x, z) && clean(x, z)) ||
      router.nearestFreePoint(p[0], p[2], 14, sepOK) ||
      router.nearestFreePoint(p[0], p[2], 18)
    return c ? [c[0], CRUISE_Y, c[1]] : [p[0], CRUISE_Y, p[2]]
  }
  const [dx0, dz0] = info.exit || [0, 1]
  const L0 = info.launch ?? 0.36
  const base = Math.atan2(dz0, dx0)
  // Sortie latérale : on reste dans le demi-plan de la direction de sortie (pas de porte derrière
  // la pièce, sinon le raccord traverserait son propre corps). Les broches du LCD sortent droit
  // devant (pas de biais latéral sous la carte) ; la distance de la porte varie pour les espacer.
  const angles = info.part === 'lcd' ? [0] : [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.15, -1.15]
  const extras = [0, 0.12, 0.26, 0.42, 0.6, 0.8, 1.0]
  let fallbackSep = null
  let fallbackSepScore = Infinity
  let fallbackAny = null
  let fallbackAnyScore = Infinity
  for (const extra of extras) {
    for (let ai = 0; ai < angles.length; ai++) {
      const a = base + angles[ai]
      const tx = p[0] + Math.cos(a) * (L0 + extra)
      const tz = p[2] + Math.sin(a) * (L0 + extra)
      const cand = router.nearestFreePoint(tx, tz, 4)
      if (!cand) continue
      const [x, z] = cand
      const snapD = Math.hypot(x - tx, z - tz)
      if (snapD > 0.14) continue
      const port = [x, CRUISE_Y, z]
      if (!riserClear(info, port, boxes)) continue
      const score = extra + Math.abs(angles[ai]) * 0.22 + snapD * 0.3 + (clean(x, z) ? 0 : 3)
      if (sepOK(x, z) && clean(x, z)) return port
      if (sepOK(x, z) && score < fallbackSepScore) {
        fallbackSepScore = score
        fallbackSep = port
      }
      if (score < fallbackAnyScore) {
        fallbackAnyScore = score
        fallbackAny = port
      }
    }
  }
  if (fallbackSep) return fallbackSep
  if (fallbackAny) return fallbackAny
  const nf = router.nearestFreePoint(p[0] + dx0 * L0, p[2] + dz0 * L0, 24)
  if (nf) return [nf[0], CRUISE_Y, nf[1]]
  return [p[0], CRUISE_Y, p[2]]
}

// Raccord entre la broche et sa porte : sortie latérale sous le corps, sortie verticale
// au-dessus des broches de barrette, ou montée verticale pour les trous de rail.
function buildRiser(info, port) {
  const p = info.p
  const dx = port[0] - p[0]
  const dz = port[2] - p[2]
  const L = Math.hypot(dx, dz)
  if (info.mode === 'vertical' || L < 0.03) return [p.slice(), [port[0], port[1], port[2]]]
  const ux = dx / L
  const uz = dz / L
  if (info.mode === 'rise') {
    const yLift = Math.max(port[1] + 0.08, p[1] + 0.11)
    // Léger biais vers la porte dès la montée : la courbe lissée ne repasse pas sur le corps
    // de la pièce en arrondissant le virage au-dessus de la broche.
    const lean = Math.min(0.12, L * 0.25)
    return [
      p.slice(),
      [p[0] + ux * lean * 0.5, p[1] + (yLift - p[1]) * 0.55, p[2] + uz * lean * 0.5],
      [p[0] + ux * lean, yLift, p[2] + uz * lean],
      [port[0], yLift, port[2]],
      [port[0], port[1], port[2]],
    ]
  }
  // Sortie latérale : on reste à hauteur de broche tant que le corps de la pièce n'est pas
  // dégagé, puis on monte vers la hauteur de croisière juste avant la porte.
  const flat = L * 0.74
  return [
    p.slice(),
    [p[0] + ux * flat, p[1], p[2] + uz * flat],
    [p[0] + ux * L * 0.87, p[1] + (port[1] - p[1]) * 0.4, p[2] + uz * L * 0.87],
    [port[0], port[1], port[2]],
  ]
}

function routeWire(a, b, portA, portB, router, order = [0, 1]) {
  // Essaie chaque couche (hauteur de croisière) en mode strict — aucun noyau d'un autre fil —
  // puis en mode souple si aucune couche n'offre de passage libre.
  let layer = -1
  let grid = null
  for (const l of order) {
    grid = router.findPath(portA, portB, true, l)
    if (grid) {
      layer = l
      break
    }
  }
  if (!grid) {
    for (const l of order) {
      grid = router.findPath(portA, portB, false, l)
      if (grid) {
        layer = l
        break
      }
    }
  }
  if (layer < 0) layer = order[0]
  if (!grid) grid = [
    [portA[0], portA[2]],
    [portB[0], portB[2]],
  ]
  const y = layerY(layer)
  const pA = [portA[0], y, portA[2]]
  const pB = [portB[0], y, portB[2]]
  grid[0] = [pA[0], pA[2]]
  grid[grid.length - 1] = [pB[0], pB[2]]
  if (grid.length === 1) grid.push([pB[0], pB[2]])
  grid = simplifyPath(grid, router, SHORTCUT_MAX_HEAT, layer, [pA[0], pA[2], pB[0], pB[2]])
  // Occupation : axe de croisière simplifié (segments réels entre les points de contrôle).
  router.addHeat(grid, layer)
  // Points de contrôle densifiés pour une courbe Catmull-Rom fidèle au tracé.
  grid = densifyPath(grid, 0.45)
  const pts = []
  for (const pt of buildRiser(a, pA).slice(0, -1)) pushUnique(pts, pt)
  for (const [x, z] of grid) pushUnique(pts, [x, y, z])
  for (const pt of buildRiser(b, pB).slice(0, -1).reverse()) pushUnique(pts, pt)
  pts[0] = a.p.slice()
  pts[pts.length - 1] = b.p.slice()
  const clean = []
  for (const pt of pts) pushUnique(clean, pt, 0.035)
  clean[0] = a.p.slice()
  clean[clean.length - 1] = b.p.slice()
  return clean
}

const PLAN_CACHE = new WeakMap()

export function buildProjectScene(projectId, steps = []) {
  if (steps && typeof steps === 'object' && PLAN_CACHE.has(steps)) {
    const cached = PLAN_CACHE.get(steps)
    if (cached.id === projectId) return cached.plan
  }
  const layout = guideScenes[projectId]
  if (!layout) {
    return {
      parts: [],
      wires: [],
      lcd: null,
      labels: [],
      bounds: { min: [-6.35, 0, -1.3], max: [5.6, 1.0, 1.65] },
      arduinoStep: 0,
      breadboardStep: 0,
      unresolved: [],
    }
  }

  const instances = layout.parts.map((entry, index) => {
    const wx = BB.x + entry.x
    const wz = BB.z + entry.z
    const wy = entry.y ?? 0
    return { ...entry, index, wx, wy, wz, key: `${entry.id}#${index}` }
  })

  const find = (id, pred) => instances.find((it) => it.id === id && (!pred || pred(it)))
  const findAny = (...ids) => {
    for (const id of ids) {
      const it = find(id)
      if (it) return it
    }
    return null
  }

  function stepOf(...ids) {
    for (let i = 0; i < steps.length; i++) {
      if ((steps[i].parts || []).some((p) => ids.includes(p.id))) return i
    }
    return 0
  }

  function localPoint(inst, lx, ly, lz) {
    const r = inst.rot || 0
    const c = Math.cos(r)
    const s = Math.sin(r)
    // Rotation Three.js autour de Y : (x, z) → (x·cos + z·sin, −x·sin + z·cos)
    return [inst.wx + lx * c + lz * s, ly, inst.wz - lx * s + lz * c]
  }

  function dirLocal(inst, dx, dz) {
    const r = inst.rot || 0
    const c = Math.cos(r)
    const s = Math.sin(r)
    const len = Math.hypot(dx, dz) || 1
    return [(dx * c + dz * s) / len, (-dx * s + dz * c) / len]
  }

  // Informations d'une extrémité : point de connexion, mode de sortie, direction et longueur du raccord.
  function localInfo(inst, lx, ly, lz, dx, dz, mode = 'lateral', launch = 0.36) {
    return { p: localPoint(inst, lx, ly, lz), mode, exit: dirLocal(inst, dx, dz), launch, part: inst.key }
  }
  function worldInfo(p, mode, dx, dz, launch = 0.36, part = null) {
    return { p, mode, exit: [dx, dz], launch, part }
  }
  const railInfo = (p) => ({ p, mode: 'vertical', exit: [0, 0], launch: 0, part: null })

  /* ---------- Pièces installées progressivement ---------- */

  const parts = instances.map((inst) => {
    let label = PART_LABELS[inst.id] || inst.id
    if (inst.id === 'resistor' && inst.pairWith === 'ldr') label = 'Résistance 10 kΩ'
    if (inst.id === 'button' && projectId === 'feu') label = 'Bouton piéton'
    if (inst.label) label = inst.label
    const step = inst.pairWith ? stepOf(inst.pairWith) : stepOf(inst.id)
    return {
      key: inst.key,
      id: inst.id,
      label,
      pos: [inst.wx, inst.wy, inst.wz],
      rot: inst.rot || 0,
      step,
      pairWith: inst.pairWith || null,
    }
  })

  const arduinoStep = stepOf('uno')
  const breadboardStep = stepOf('breadboard')
  const lcdStep = stepOf('lcd')
  const lcd = layout.screen
    ? {
        pos: [LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z],
        lines: layout.screen.slice(0, 2),
        step: lcdStep,
      }
    : null

  /* ---------- Résolution des extrémités de fils ---------- */

  const railCounters = { topPlus: 0, topMinus: 2, botPlus: 4, botMinus: 6 }
  const unresolved = []

  function resolveArduino(text) {
    const m = text.match(/^Arduino\s*·\s*(?:broche\s+)?(D\d+|A\d|3V3|3\.3\s?V|5V|GND|VIN|SDA|SCL)/i)
    if (!m) return null
    let key = m[1].toUpperCase().replace(/\s+/g, '')
    if (/^D\d+$/.test(key)) {
      const n = Number(key.slice(1))
      if (n >= 0 && n < DIG_X.length) return worldInfo([DIG_X[n], 0.62, -1.005], 'rise', 0, -1, 0.34, 'uno')
      return null
    }
    if (key === '3.3V') key = '3V3'
    const idx = key === 'GND' ? 5 : PWR_LABELS.indexOf(key)
    if (idx < 0) return null
    return worldInfo([PWR_X[idx], 0.62, 1.405], 'rise', 0, 1, 0.34, 'uno')
  }

  function resolveRail(text) {
    const m = text.match(/^Rail\s*([+−–-])\s*du\s+(haut|bas)/i)
    if (!m) return null
    const plus = m[1] === '+'
    const top = /haut/i.test(m[2])
    const name = top ? (plus ? 'topPlus' : 'topMinus') : (plus ? 'botPlus' : 'botMinus')
    const cm = text.match(/colonne\s+(\d+)/i)
    let c0
    if (cm) c0 = clamp(Number(cm[1]) - 1, 0, 62)
    else {
      c0 = railCounters[name] % 26
      railCounters[name] += 2
    }
    return railInfo([colX(c0), 0.24, RAIL[name]])
  }

  const CHIP_PINS = {
    VCC: 16,
    MR: 10,
    GND: 8,
    OE: 13,
    DS: 14,
    ST_CP: 12,
    SH_CP: 11,
    Q0: 15,
    Q1: 1,
    Q2: 2,
    Q3: 3,
    Q4: 4,
    Q5: 5,
    Q6: 6,
    Q7: 7,
  }

  function chipPin(n) {
    const row = n <= 8 ? 1 : -1
    const idx = n <= 8 ? n - 1 : n - 9
    return [-0.63 + idx * 0.18, 0.26, row * 0.3]
  }

  function resolveEndpoint(text) {
    if (!text) return null
    const t = String(text).trim()

    let m = t.match(/^Arduino\b/i)
    if (m) return resolveArduino(t)

    m = t.match(/^Rail\b/i)
    if (m) return resolveRail(t)

    // LED RVB (avant les LED simples) : quatre pattes écartées dans quatre directions.
    m = t.match(/^LED\s+RVB\s*·\s*(cathode|patte\s+([RVB]))/i)
    if (m) {
      const inst = find('led-rgb')
      if (inst) {
        const key = m[2] ? m[2].toUpperCase() : 'C'
        const cfg = {
          R: [-0.09, -1, 0, 0.34],
          V: [-0.03, 0, -1, 0.44],
          B: [0.03, 0, 1, 0.44],
          C: [0.09, 1, 0, 0.34],
        }[key] || [0.09, 1, 0, 0.34]
        return localInfo(inst, cfg[0], 0.27, 0, cfg[1], cfg[2], 'lateral', cfg[3])
      }
      return null
    }

    // LED simples : anode / cathode (raccord sous le corps, à mi-patte).
    m = t.match(/^LED\s+(rouge|jaune|verte|bleue)\b/i)
    if (m) {
      const inst = find(LED_IDS[m[1].toLowerCase()])
      if (inst) {
        const cathode = /cathode/i.test(t)
        return localInfo(inst, cathode ? 0.0635 : -0.0635, 0.27, 0, cathode ? 1 : -1, 0, 'lateral', 0.34)
      }
      return null
    }

    // Résistances (raccord sur l'extrémité de la patte, vers l'extérieur).
    m = t.match(/^Résistance\s+220\s*Ω\s*\(LED\s+(rouge|jaune|verte|bleue)\)/i)
    if (m) {
      const ledId = LED_IDS[m[1].toLowerCase()]
      const inst = find('resistor', (it) => it.pairWith === ledId) || find('resistor')
      if (inst) {
        const lx = /libre/i.test(t) ? 0.28 : -0.28
        return localInfo(inst, lx, inst.wy + 0.01, 0, lx > 0 ? 1 : -1, 0, 'lateral', 0.28)
      }
      return null
    }
    if (/^Résistance\s+10\s*kΩ/i.test(t)) {
      const inst = find('resistor', (it) => it.pairWith === 'ldr') || find('resistor')
      if (inst) {
        const lx = /patte\s*1/i.test(t) ? -0.28 : 0.28
        return localInfo(inst, lx, inst.wy + 0.01, 0, lx > 0 ? 1 : -1, 0, 'lateral', 0.28)
      }
      return null
    }
    if (/^Résistance\s+220\s*Ω\s*·/i.test(t)) {
      const inst = find('resistor')
      if (inst) {
        const lx = /côté écran/i.test(t) ? -0.28 : 0.28
        return localInfo(inst, lx, inst.wy + 0.01, 0, lx > 0 ? 1 : -1, 0, 'lateral', 0.28)
      }
      return null
    }

    // Buzzer (broches de barrette : sortie verticale puis latérale).
    m = t.match(/^Buzzer\s+(actif|passif)\s*·\s*patte\s*([+−-])/i)
    if (m) {
      const inst = (m[1].toLowerCase() === 'actif' ? find('buzzer-on') : find('buzzer-passive')) || findAny('buzzer-on', 'buzzer-passive')
      if (inst) {
        const plus = m[2] === '+'
        return localInfo(inst, plus ? -0.1 : 0.1, 0.56, 0.43, 0, 1, 'rise', 0.54)
      }
      return null
    }

    // Bouton : raccord sous le corps, en diagonale vers l'extérieur.
    m = t.match(/^Bouton(?:\s+[^\s·]+)?\s*·\s*patte\s*([12])/i)
    if (m) {
      const inst = find('button')
      if (inst) {
        const p1 = m[1] === '1'
        return localInfo(
          inst,
          p1 ? -0.22 : 0.22,
          0.16,
          p1 ? 0.18 : -0.18,
          p1 ? -0.7071 : 0.7071,
          p1 ? 0.7071 : -0.7071,
          'lateral',
          0.5,
        )
      }
      return null
    }

    // Circuit 74HC595 : raccord sur la patte (z = ±0,30), vers l'extérieur.
    if (/^74HC595\b/i.test(t)) {
      const inst = find('chip')
      if (inst) {
        let n = null
        const pm = t.match(/\(broche\s+(\d+)\)/i)
        if (pm) n = Number(pm[1])
        else {
          const nm = t.match(/^74HC595\s*·\s*([A-Z0-9_]+)/i)
          if (nm && CHIP_PINS[nm[1].toUpperCase()] !== undefined) n = CHIP_PINS[nm[1].toUpperCase()]
        }
        if (n) {
          const [lx, ly, lz] = chipPin(n)
          return localInfo(inst, lx, ly, lz, 0, lz > 0 ? 1 : -1, 'lateral', 0.36)
        }
      }
      return null
    }

    // Afficheur 7 segments 4 chiffres : 6 broches en bas (1 à 6), 6 en haut (7 à 12, de droite à gauche).
    m = t.match(/^Afficheur\s*·\s*broche\s+(\d+)/i)
    if (m) {
      const inst = find('seg4')
      if (inst) {
        const n = Number(m[1])
        if (n >= 1 && n <= 12) {
          const bottom = n <= 6
          const lx = bottom ? -0.6 + (n - 1) * 0.24 : 0.6 - (n - 7) * 0.24
          return localInfo(inst, lx, bottom ? 0.25 : 1.12, 0, 0, bottom ? -1 : 1, bottom ? 'lateral' : 'rise', 0.38)
        }
      }
      return null
    }

    // HC-SR04 : broches sous la carte, sortie latérale par l'arrière (carte à y = 0,67).
    m = t.match(/^HC-SR04\s*·\s*(VCC|GND|TRIG|ECHO)/i)
    if (m) {
      const inst = find('hcsr')
      if (inst) {
        const lx = { VCC: -0.375, TRIG: -0.125, ECHO: 0.125, GND: 0.375 }[m[1].toUpperCase()]
        return localInfo(inst, lx, 0.26, 0, 0, -1, 'lateral', 0.42)
      }
      return null
    }

    // Joystick : broches de barrette vers l'avant.
    m = t.match(/^Joystick\s*·\s*(\+5V|GND|VRx|VRy|SW)/i)
    if (m) {
      const inst = find('joystick')
      if (inst) {
        const key = m[1].toUpperCase()
        const lx = { GND: -0.3, '+5V': -0.15, VRX: 0, VRY: 0.15, SW: 0.3 }[key]
        return localInfo(inst, lx, 0.58, 0.45, 0, 1, 'rise', 0.5)
      }
      return null
    }

    // Module relais : commande sur barrette à l'avant, bornier à vis sur le côté droit.
    m = t.match(/^Module relais\s*·\s*(VCC|GND|IN|COM|NO|NC)/i)
    if (m) {
      const inst = find('relay')
      if (inst) {
        const key = m[1].toUpperCase()
        if (key === 'VCC') return localInfo(inst, -0.72, 0.61, 0.46, 0, 1, 'rise', 0.54)
        if (key === 'GND') return localInfo(inst, -0.56, 0.61, 0.46, 0, 1, 'rise', 0.54)
        if (key === 'IN') return localInfo(inst, -0.4, 0.61, 0.46, 0, 1, 'rise', 0.54)
        const lz = key === 'COM' ? 0 : key === 'NO' ? -0.42 : 0.42
        return localInfo(inst, 0.66, 0.86, lz, 1, 0, 'rise', 0.56)
      }
      return null
    }

    // DHT11 : trois broches vers l'avant.
    m = t.match(/^DHT11\s*·\s*(VCC|DATA|GND)/i)
    if (m) {
      const inst = find('dht')
      if (inst) {
        const lx = { VCC: -0.25, DATA: 0, GND: 0.25 }[m[1].toUpperCase()]
        return localInfo(inst, lx, 0.42, 0.33, 0, 1, 'rise', 0.42)
      }
      return null
    }

    // Servo : prise trois fils sur le côté droit.
    m = t.match(/^Servo\s*·\s*fil\s+(\w+)/i)
    if (m) {
      const inst = find('servo')
      if (inst) {
        const key = m[1].toLowerCase()
        const lz = key === 'brun' ? -0.5 : key === 'rouge' ? -0.44 : -0.38
        return localInfo(inst, 0.88, 0.1, lz, 1, 0, 'lateral', 0.44)
      }
      return null
    }

    // Photorésistance : pattes à x = ±0,12 (sous le disque).
    m = t.match(/^LDR\s*·\s*patte\s*([12])/i)
    if (m) {
      const inst = find('ldr')
      if (inst) {
        const left = m[1] === '1'
        return localInfo(inst, left ? -0.12 : 0.12, 0.45, 0, left ? -1 : 1, 0, 'lateral', 0.42)
      }
      return null
    }

    // Récepteur infrarouge : partie basse des broches sous la carte, sortie latérale vers l'avant.
    m = t.match(/^Récepteur IR\s*·\s*(VCC|GND|OUT)/i)
    if (m) {
      const inst = find('ir')
      if (inst) {
        const lx = { OUT: 0.6, GND: 0.72, VCC: 0.84 }[m[1].toUpperCase()]
        return localInfo(inst, lx, 0.48, 0.23, 0, 1, 'lateral', 0.42)
      }
      return null
    }

    // Moteur : fils qui sortent à l'arrière du corps, vers l'extérieur.
    m = t.match(/^Moteur\s*·\s*fil\s+(rouge|noir)/i)
    if (m) {
      const inst = find('motor')
      if (inst) {
        const red = m[1].toLowerCase() === 'rouge'
        return localInfo(inst, red ? 0.68 : -0.68, 0.1, -0.48, red ? 1 : -1, 0, 'lateral', 0.4)
      }
      return null
    }

    // Écran LCD : broches sous le bord avant de la carte.
    m = t.match(/^LCD\s*·\s*broche\s+(\d+)/i)
    if (m) {
      const n = Number(m[1])
      if (n >= 1 && n <= 16) return { p: LCD_PIN(n), mode: 'lateral', exit: [0, 1], launch: 0.5, part: 'lcd' }
      return null
    }

    // Potentiomètre : pattes sous le boîtier (colonnes 1, 2, 3 = x −0,25, 0, +0,25).
    m = t.match(/^Potentiomètre\s*·\s*colonne\s+(\d+)/i)
    if (m) {
      const inst = find('pot')
      const col = clamp(Number(m[1]), 1, 3)
      if (inst) return localInfo(inst, (col - 2) * 0.25, 0.14, 0, 0, -1, 'lateral', 0.5)
      return railInfo([colX(col - 1), 0.3, 0.42])
    }

    return null
  }

  function fallbackEndpoint(text) {
    const t = String(text || '')
    for (const [id, re] of Object.entries(KEYWORD_RE)) {
      if (re.test(t)) {
        if (id === 'lcd') return { p: [LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z], mode: 'lateral', exit: [0, 1], launch: 0.5, part: 'lcd' }
        const inst = find(id)
        if (inst) return { p: [inst.wx, Math.max(0.35, (inst.wy ?? 0) + 0.35), inst.wz], mode: 'lateral', exit: [0, 1], launch: 0.4, part: inst.key }
      }
    }
    const token = t.split(/[\s·(]/)[0] || ''
    if (token) {
      const lower = token.toLowerCase()
      const inst = instances.find((it) => it.id.includes(lower))
      if (inst) return { p: [inst.wx, 0.35, inst.wz], mode: 'lateral', exit: [0, 1], launch: 0.4, part: inst.key }
    }
    return { p: [BB.x, 0.45, BB.z], mode: 'lateral', exit: [0, 1], launch: 0.4, part: null }
  }

  /* ---------- Fils, étape par étape ---------- */

  const wireDefs = []
  steps.forEach((step, stepIndex) => {
    ;(step.wires || []).forEach((wire) => {
      let a = resolveEndpoint(wire.from)
      if (!a || !isFinitePoint(a.p)) {
        unresolved.push({ step: stepIndex, from: wire.from, missing: 'from' })
        a = fallbackEndpoint(wire.from)
      }
      let b = resolveEndpoint(wire.to)
      if (!b || !isFinitePoint(b.p)) {
        unresolved.push({ step: stepIndex, to: wire.to, missing: 'to' })
        b = fallbackEndpoint(wire.to)
      }
      wireDefs.push({ step: stepIndex, color: wire.color || 'yellow', a, b, from: wire.from, to: wire.to })
    })
  })

  // Emprises au sol des pièces à hauteur de croisière : tout ce qui dépasse BLOCK_TOP bloque.
  // `worldBoxes` contient toutes les boîtes 3D (y compris les résistances basses) pour vérifier
  // que chaque raccord broche → porte ne traverse aucune autre pièce.
  const routeRects = [{ x0: -6.35, x1: -2.78, z0: -1.08, z1: 1.48 }]
  const worldBoxes = [{ key: 'uno', x0: -6.32, x1: -2.80, y0: 0, y1: 0.55, z0: -1.06, z1: 1.46 }]
  if (layout.screen) {
    routeRects.push({ x0: LCD_CENTER.x - 2.14, x1: LCD_CENTER.x + 1.98, z0: LCD_CENTER.z - 0.22, z1: LCD_CENTER.z + 0.24 })
    worldBoxes.push({ key: 'lcd', x0: LCD_CENTER.x - 2.04, x1: LCD_CENTER.x + 2.04, y0: 0.42, y1: 2.27, z0: LCD_CENTER.z - 0.10, z1: LCD_CENTER.z + 0.18 })
  }
  for (const inst of instances) {
    const boxes = PART_BOXES[inst.id]
    if (!boxes) continue
    const r = inst.rot || 0
    const c = Math.cos(r)
    const s = Math.sin(r)
    let tallest = -Infinity
    let bx0 = Infinity
    let bx1 = -Infinity
    let bz0 = Infinity
    let bz1 = -Infinity
    for (const bx of boxes) {
      bx0 = Math.min(bx0, bx[0])
      bx1 = Math.max(bx1, bx[1])
      bz0 = Math.min(bz0, bx[4])
      bz1 = Math.max(bz1, bx[5])
      tallest = Math.max(tallest, bx[3] + inst.wy)
      let ax0 = Infinity
      let ax1 = -Infinity
      let az0 = Infinity
      let az1 = -Infinity
      for (const [x, z] of [[bx[0], bx[4]], [bx[0], bx[5]], [bx[1], bx[4]], [bx[1], bx[5]]]) {
        const wx = inst.wx + x * c + z * s
        const wz = inst.wz - x * s + z * c
        ax0 = Math.min(ax0, wx)
        ax1 = Math.max(ax1, wx)
        az0 = Math.min(az0, wz)
        az1 = Math.max(az1, wz)
      }
      worldBoxes.push({ key: inst.key, x0: ax0, x1: ax1, y0: bx[2] + inst.wy, y1: bx[3] + inst.wy, z0: az0, z1: az1 })
    }
    if (tallest <= BLOCK_TOP + 0.02) continue
    const specs = PART_ROUTE_RECTS[inst.id] || [[bx0, bx1, bz0, bz1]]
    for (const [x0, x1, z0, z1] of specs) {
      let ax0 = Infinity
      let ax1 = -Infinity
      let az0 = Infinity
      let az1 = -Infinity
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) {
        const wx = inst.wx + x * c + z * s
        const wz = inst.wz - x * s + z * c
        ax0 = Math.min(ax0, wx)
        ax1 = Math.max(ax1, wx)
        az0 = Math.min(az0, wz)
        az1 = Math.max(az1, wz)
      }
      routeRects.push({ x0: ax0, x1: ax1, z0: az0, z1: az1 })
    }
  }

  // Grille de routage : bornes englobant les pièces, les broches et leurs portes de sortie.
  const hint = { x0: -6.6, x1: 5.8, z0: -1.45, z1: 1.9 }
  const growHint = (x, z, m = 0.3) => {
    hint.x0 = Math.min(hint.x0, x - m)
    hint.x1 = Math.max(hint.x1, x + m)
    hint.z0 = Math.min(hint.z0, z - m)
    hint.z1 = Math.max(hint.z1, z + m)
  }
  for (const def of wireDefs) {
    for (const info of [def.a, def.b]) {
      growHint(info.p[0], info.p[2], 0.25)
      if (info.mode !== 'vertical') {
        const [dx, dz] = info.exit || [0, 1]
        const L = (info.launch ?? 0.36) + 0.35
        growHint(info.p[0] + dx * L, info.p[2] + dz * L, 0.12)
      }
    }
  }
  const router = createWireRouter(routeRects, hint)
  // Portes de sortie attribuées dans l'ordre des fils : chacune est espacée des précédentes
  // (PORT_SEP), y compris pour deux fils qui partent de la même broche (angles distincts).
  // Fils routés un par un : les portes d'un fil tiennent compte des tracés déjà posés, puis
  // le fil trace sa carte de chaleur avant le suivant.
  const usedPorts = []
  const wires = []
  for (let i = 0; i < wireDefs.length; i++) {
    const def = wireDefs[i]
    const pa = placeWirePort(def.a, router, usedPorts, worldBoxes)
    usedPorts.push([pa[0], pa[2]])
    const pb = placeWirePort(def.b, router, usedPorts, worldBoxes)
    usedPorts.push([pb[0], pb[2]])
    // Alternance de la couche préférée pour répartir les fils entre les deux hauteurs.
    const order = i % 2 === 0 ? [0, 1] : [1, 0]
    const points = routeWire(def.a, def.b, pa, pb, router, order)
    if (points.every(isFinitePoint)) {
      wires.push({ step: def.step, color: def.color, points, from: def.from, to: def.to })
    }
  }

  /* ---------- Légendes par étape ---------- */

  const labels = []
  const labelSeen = new Set()
  function addLabel(text, pos, step, suffix = '') {
    const key = `${step}|${text}|${suffix}`
    if (labelSeen.has(key)) return
    labelSeen.add(key)
    labels.push({ text, pos, step })
  }

  addLabel('Arduino Uno', [ARDUINO.x, 1.05, ARDUINO.z], 0)
  addLabel('Breadboard 830', [3.2, 0.62, 1.15], 0)

  parts.forEach((part) => {
    const offX = part.id === 'ir' ? 0.72 : 0
    const ly = LABEL_HEIGHT[part.id] ?? 1.1
    const pos = [part.pos[0] + offX, ly, part.pos[2]]
    // Légende à la pose de la pièce, puis à chaque étape qui en parle dans son câblage.
    // Les résistances associées à une LED ne sont légendées qu'à leur pose (elles partagent leur étape).
    addLabel(part.label, pos, part.step, part.key)
    const re = KEYWORD_RE[part.id]
    const pairedResistor = part.id === 'resistor' && part.pairWith
    if (re && !pairedResistor) {
      steps.forEach((step, i) => {
        if (i === part.step) return
        if ((step.wires || []).some((w) => re.test(w.from) || re.test(w.to))) addLabel(part.label, pos, i, part.key)
      })
    }
  })

  if (lcd) {
    const lcdPos = [LCD_CENTER.x, 2.45, LCD_CENTER.z]
    addLabel('LCD 1602', lcdPos, lcd.step)
    steps.forEach((step, i) => {
      if (i === lcd.step) return
      if ((step.wires || []).some((w) => /LCD/.test(w.from) || /LCD/.test(w.to))) addLabel('LCD 1602', lcdPos, i)
    })
  }

  /* ---------- Emprise de la scène (cadrage des caméras) ---------- */

  // Arduino + breadboard, puis chaque pièce, les fils et l'écran (les légendes HTML ne comptent pas).
  const min = [-6.35, 0, -1.3]
  const max = [5.6, 1.0, 1.65]
  const grow = (p, margin = 0.12) => {
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i] - margin)
      max[i] = Math.max(max[i], p[i] + margin)
    }
  }
  parts.forEach((part) => {
    const ext = PART_EXTENT[part.id] || [0.55, 0.5]
    const x0 = part.id === 'ir' ? part.pos[0] + 0.3 : part.pos[0]
    const h = PART_HEIGHTS[part.id] ?? 1.0
    grow([x0 - ext[0], part.pos[1], part.pos[2] - ext[1]], 0)
    grow([x0 + ext[0], part.pos[1] + h, part.pos[2] + ext[1]], 0)
  })
  wires.forEach((w) => w.points.forEach((p) => grow(p, 0.08)))
  if (lcd) {
    grow([LCD_CENTER.x - 2.15, 0.35, LCD_CENTER.z - 0.75], 0)
    grow([LCD_CENTER.x + 2.15, 2.3, LCD_CENTER.z + 0.35], 0)
  }

  const plan = {
    parts,
    wires,
    lcd,
    labels,
    bounds: { min, max },
    arduinoStep,
    breadboardStep,
    unresolved,
  }
  if (steps && typeof steps === 'object') PLAN_CACHE.set(steps, { id: projectId, plan })
  return plan
}

export { BB, ARDUINO, LCD_CENTER, RAIL, DIG_X, PWR_X, colX, PART_BOXES }
