// Mises en page 3D et résolution des fils pour les 14 guides pas à pas du catalogue.
// Module pur (aucun import de Three) : testable en Node.
import { wireRoutes } from './wire-routes.generated.js'
// Repère : 1 unité = 2 cm ; breadboard centrée en BB (1.4, 0.2), surface à y ≈ 0,22 ;
// Arduino Uno à (-4.55, 0, 0.2). Les x/z des pièces sont relatifs au centre de la breadboard.

const BB = { x: 1.4, z: 0.2 }
const ARDUINO = { x: -4.55, z: 0.2 }
// LCD 1602 réel (lcd-display-module.glb) : 4,0 × 1,8 × 0,65, posé sur sa barrette à 0,45 du sol.
// Avancé de 0,24 par rapport à la station météo : le module laisse ainsi les rails du haut
// (z = −1,04 et −0,88) et une allée de câbles libres derrière lui, au lieu de les recouvrir.
const LCD_CENTER = { x: -0.1, y: 1.35, z: -0.26 }
// Barrette porteuse noire du LCD : 2,12 × 0,25 × 0,27, posée sur la breadboard (y 0,22 → 0,47)
// sous les 16 douilles (mêmes cotes que le maillage de scene3d-generic.js).
const LCD_STAND = { x: 0.48, z: 0.33, y: 0.22, w: 2.12, h: 0.25, d: 0.27 }
// Hauteur des 16 broches du LCD (sous le module, juste au-dessus de la barrette).
const LCD_PIN_Y = 0.575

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
      { id: 'ir', x: -0.6, z: -0.2 },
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
      { id: 'buzzer-on', x: 1.2, z: 0.2 },
      { id: 'led-green', x: 2.2, z: 0.72 },
      R(2.2, 1.06, 'led-green'),
      { id: 'joystick', x: 3.2, z: -0.72 },
    ],
  },
  'bras-programmable': {
    screen: ['PRET   Bras pret', 'Memo 0/0   ▶'],
    parts: [
      { id: 'pot', x: -3.35, z: 0.54 },
      { id: 'button', x: 1.0, z: -0.95, label: 'Bouton Enregistrer' },
      { id: 'button', x: 1.0, z: -0.25, label: 'Bouton Rejouer' },
      { id: 'buzzer-on', x: 1.95, z: -0.95 },
      { id: 'led-green', x: 0.95, z: 0.68 },
      R(0.95, 1.04, 'led-green'),
      { id: 'led-yellow', x: 1.95, z: 0.68 },
      R(1.95, 1.04, 'led-yellow'),
      { id: 'led-red', x: 2.95, z: 0.68 },
      R(2.95, 1.04, 'led-red'),
      { id: 'joystick', x: 5.05, z: -0.15 },
      { id: 'servo', x: 5.0, z: -1.35, label: 'Servo 1 (épaule)' },
      { id: 'servo', x: 5.0, z: 1.38, label: 'Servo 2 (pince)' },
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

// Module LCD 1602 réel (lcd-display-module.glb) centré sur LCD_CENTER : 4,0 × 1,8 × 0,65.
// La rangée de 16 broches est sur le bord avant (z = LCD_CENTER.z + 0,33), broche 1 à droite
// (comme sur la station météo).
const LCD_PIN = (n) => [LCD_CENTER.x + 1.5375 - (n - 1) * 0.1275, LCD_PIN_Y, LCD_CENTER.z + LCD_STAND.z]

// Boîtes 3D monde du LCD : module réel (4,08 × 1,88) et sa barrette porteuse noire.
// Partagées par le routeur (buildProjectScene) et par l'agent d'audit (scripts/audit-wires.mjs).
function lcdWorldBoxes() {
  return [
    { key: 'lcd', x0: LCD_CENTER.x - 2.04, x1: LCD_CENTER.x + 2.04, y0: LCD_CENTER.y - 0.93, y1: LCD_CENTER.y + 0.95, z0: LCD_CENTER.z - 0.34, z1: LCD_CENTER.z + 0.34 },
    {
      key: 'lcd-stand',
      x0: LCD_CENTER.x + LCD_STAND.x - LCD_STAND.w / 2,
      x1: LCD_CENTER.x + LCD_STAND.x + LCD_STAND.w / 2,
      y0: LCD_STAND.y,
      y1: LCD_STAND.y + LCD_STAND.h,
      z0: LCD_CENTER.z + LCD_STAND.z - LCD_STAND.d / 2,
      z1: LCD_CENTER.z + LCD_STAND.z + LCD_STAND.d / 2,
    },
  ]
}
const LCD_BOXES = lcdWorldBoxes()

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function isFinitePoint(p) {
  return Array.isArray(p) && p.length === 3 && p.every((v) => typeof v === 'number' && Number.isFinite(v))
}

/* ---------- Obstacles et routage des fils ---------- */

// Câblage « plat » réaliste : les fils de jumper sont des fils rigides posés à plat sur la
// breadboard, en faisceaux parallèles, avec des virages à 90° arrondis et des segments
// parfaitement droits.
//   - une grille orthogonale au pas de 0,13 (plus que le diamètre d'un fil : deux fils voisins
//     ne se touchent pas et forment une nappe régulière) ;
//   - 3 couches basses (0,34 / 0,47 / 0,60) : la couche 0 porte les fils à plat au-dessus de la
//     plaque ; les couches 1 et 2 ne servent qu'à de courts ponts de croisement (un fil passe
//     au-dessus d'un autre puis redescend), comme de vrais jumpers qui se croisent ;
//   - les pièces sont contournées (aucun fil ne vole au-dessus d'un composant) ; les fils
//     peuvent passer sous le module LCD, comme sur un vrai montage ;
//   - chaque fil est validé sur sa vraie courbe (aucun contact avec une pièce ou un autre fil)
//     avant de réserver ses cases ; en cas de refus, le routeur décale le tracé et réessaie.
const WIRE_RADIUS = 0.056
const CRUISE_Y = 0.34
const LAYER_STEP = 0.13
const LAYER_COUNT = 3
const MAX_LAYERS = 3
const layerY = (layer) => CRUISE_Y + layer * LAYER_STEP
const GRID_P = 0.13
// Origine calée sur les broches de l'Arduino (x = −4,845 et z = −1,005) pour que les fils
// sortent des barrettes bien parallèles.
const GRID_X0 = -7.055
const GRID_Z0 = -2.175
const GRID_NX = 128
const GRID_NZ = 38
const OBST_MARGIN = 0.085 // marge horizontale autour des pièces (rayon du fil + jeu)
const OBST_CLEAR = 0.06 // jeu vertical minimal au-dessus (ou au-dessous) d'une pièce
const VALID_CLEAR = 0.124 // distance 3D minimale validée entre deux courbes réelles (hors extrémités)
const WIRE_END = 0.17 // zone d'extrémité ignorée pour les contacts entre fils
const COLL_END = 0.16 // zone d'extrémité ignorée pour les collisions avec les pièces
const PIECE_PAD = 0.055 // marge de validation fil / pièce (l'audit utilise 0,041)
const FILLET_R = 0.07 // rayon d'arrondi des virages
const TURN_COST = 0.085 // surcoût d'un virage (unités de longueur)
const VERT_COST = 0.11 // surcoût d'un changement de couche (pont)
const LAYER_MULT = [1, 1.32, 1.62] // surcoût d'un pas sur les couches hautes
const LAYER_PENALTY = [0, 0.35, 0.7] // surcoût d'un raccord arrivant sur une couche haute
const SOFT_COST = 3.2 // surcoût hors de l'emprise du matériel (table)
const STACK_COST = 0.22 // surcoût d'un pas au-dessus d'un fil déjà posé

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
    [-0.34, 0.34, 0.03, 0.65, 0.41, 0.51],
  ],
  ldr: [[-0.31, 0.31, 0.64, 1.26, -0.05, 0.05]],
  ir: [
    [0.37, 1.06, 0.31, 0.42, -0.31, 0.27],
    [0.50, 0.95, 0.40, 0.74, -0.22, 0.16],
    [0.50, 0.94, 0.395, 0.495, 0.17, 0.29],
    [-1.06, -0.04, 0.50, 1.28, -0.92, 0.92],
  ],
}

// Boîtes 3D monde d'une pièce posée : boîtes locales PART_BOXES tournées (rot) et translatées
// à sa position [x, y, z]. Partagées par le routeur et par scripts/audit-wires.mjs.
function pieceBoxes(piece) {
  const boxes = PART_BOXES[piece.id]
  if (!boxes) return []
  const r = piece.rot || 0
  const c = Math.cos(r)
  const s = Math.sin(r)
  const [px, py, pz] = piece.pos
  const out = []
  for (const bx of boxes) {
    let ax0 = Infinity
    let ax1 = -Infinity
    let az0 = Infinity
    let az1 = -Infinity
    for (const [x, z] of [[bx[0], bx[4]], [bx[0], bx[5]], [bx[1], bx[4]], [bx[1], bx[5]]]) {
      const wx = px + x * c + z * s
      const wz = pz - x * s + z * c
      ax0 = Math.min(ax0, wx)
      ax1 = Math.max(ax1, wx)
      az0 = Math.min(az0, wz)
      az1 = Math.max(az1, wz)
    }
    out.push({ key: piece.key, x0: ax0, x1: ax1, y0: bx[2] + py, y1: bx[3] + py, z0: az0, z1: az1 })
  }
  return out
}

// Échantillonne la vraie courbe Catmull-Rom centripète (même interpolation que Three.js,
// écrite en JS pur pour garder ce module testable sans Three) : renvoie [x, y, z, abscisse].
function sampleWire(points, step = 0.025) {
  const l = points.length
  const out = []
  if (!l) return out
  if (l === 1) return [[points[0][0], points[0][1], points[0][2], 0]]
  const at = (i) => {
    if (i < 0) return [2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1], 2 * points[0][2] - points[1][2]]
    if (i >= l) return [2 * points[l - 1][0] - points[l - 2][0], 2 * points[l - 1][1] - points[l - 2][1], 2 * points[l - 1][2] - points[l - 2][2]]
    return points[i]
  }
  let acc = 0
  let last = null
  const push = (x, y, z) => {
    if (last) acc += Math.hypot(x - last[0], y - last[1], z - last[2])
    last = [x, y, z, acc]
    out.push(last)
  }
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
  for (let i = 0; i < l - 1; i++) {
    const p0 = at(i - 1)
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = at(i + 2)
    let dt0 = Math.pow(d2(p0, p1), 0.25)
    let dt1 = Math.pow(d2(p1, p2), 0.25)
    let dt2 = Math.pow(d2(p2, p3), 0.25)
    if (dt1 < 1e-4) dt1 = 1.0
    if (dt0 < 1e-4) dt0 = dt1
    if (dt2 < 1e-4) dt2 = dt1
    const poly = (x0, x1, x2, x3) => {
      let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1
      let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2
      t1 *= dt1
      t2 *= dt1
      return [x1, t1, -3 * x1 + 3 * x2 - 2 * t1 - t2, 2 * x1 - 2 * x2 + t1 + t2]
    }
    const ax = poly(p0[0], p1[0], p2[0], p3[0])
    const ay = poly(p0[1], p1[1], p2[1], p3[1])
    const az = poly(p0[2], p1[2], p2[2], p3[2])
    const chord = Math.sqrt(d2(p1, p2))
    const n = Math.max(1, Math.ceil(chord / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const t2 = t * t
      const t3 = t2 * t
      push(
        ax[0] + ax[1] * t + ax[2] * t2 + ax[3] * t3,
        ay[0] + ay[1] * t + ay[2] * t2 + ay[3] * t3,
        az[0] + az[1] * t + az[2] * t2 + az[3] * t3,
      )
    }
  }
  const e = points[l - 1]
  push(e[0], e[1], e[2])
  return out
}

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

// Direction de grille (0 = est, 1 = ouest, 2 = sud (+z), 3 = nord (−z), 4 = verticale).
function gridDir(dx, dy, dz) {
  if (Math.abs(dy) >= Math.max(Math.abs(dx), Math.abs(dz))) return 4
  return Math.abs(dx) >= Math.abs(dz) ? (dx >= 0 ? 0 : 1) : dz >= 0 ? 2 : 3
}

// Supprime les points alignés d'une polyligne (segments droits conservés tels quels).
function compressPolyline(pts) {
  const clean = []
  for (const p of pts) {
    const last = clean[clean.length - 1]
    if (last && dist3(last, p) < 1e-4) continue
    clean.push(p)
  }
  if (clean.length <= 2) return clean
  const res = [clean[0]]
  for (let i = 1; i < clean.length - 1; i++) {
    const a = res[res.length - 1]
    const b = clean[i]
    const c = clean[i + 1]
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const vx = c[0] - b[0]
    const vy = c[1] - b[1]
    const vz = c[2] - b[2]
    const lu = Math.hypot(ux, uy, uz)
    const lv = Math.hypot(vx, vy, vz)
    if (lu < 1e-6 || lv < 1e-6) continue
    const dot = (ux * vx + uy * vy + uz * vz) / (lu * lv)
    const cr = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / (lu * lv)
    if (dot > 0.9995 && cr < 0.02) continue
    res.push(b)
  }
  res.push(clean[clean.length - 1])
  return res
}

// Arrondit chaque angle d'une polyligne 3D par une courbe de Bézier quadratique (rayon
// FILLET_R, réduit si un des segments voisins est court). Les segments restent droits.
function filletPolyline(pts, radius = FILLET_R) {
  const clean = []
  for (const p of pts) {
    const last = clean[clean.length - 1]
    if (last && dist3(last, p) < 1e-4) continue
    clean.push(p)
  }
  const n = clean.length
  if (n < 3) return clean.map((p) => p.slice())
  const segLen = []
  for (let i = 1; i < n; i++) segLen.push(dist3(clean[i - 1], clean[i]))
  const corners = new Array(n).fill(null)
  for (let i = 1; i < n - 1; i++) {
    const A = clean[i - 1]
    const B = clean[i]
    const C = clean[i + 1]
    const l1 = segLen[i - 1]
    const l2 = segLen[i]
    if (l1 < 1e-4 || l2 < 1e-4) continue
    const u = [(B[0] - A[0]) / l1, (B[1] - A[1]) / l1, (B[2] - A[2]) / l1]
    const v = [(C[0] - B[0]) / l2, (C[1] - B[1]) / l2, (C[2] - B[2]) / l2]
    const cos = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))
    const turn = Math.acos(cos)
    if (turn < 0.03) continue
    const d = radius * Math.tan(Math.min(turn, 2.6) / 2)
    corners[i] = { B, u, v, d }
  }
  // Deux angles voisins ne se chevauchent pas sur le segment qui les sépare.
  for (let i = 1; i < n - 2; i++) {
    const c1 = corners[i]
    const c2 = corners[i + 1]
    if (!c1 || !c2) continue
    const L = segLen[i]
    if (c1.d + c2.d > 0.86 * L) {
      const s = (0.86 * L) / (c1.d + c2.d)
      c1.d *= s
      c2.d *= s
    }
  }
  const out = [clean[0].slice()]
  const push = (p) => out.push([p[0], p[1], p[2]])
  for (let i = 1; i < n - 1; i++) {
    const c = corners[i]
    if (!c || c.d < 0.004) {
      push(clean[i])
      continue
    }
    const B = c.B
    const A2 = [B[0] - c.u[0] * c.d, B[1] - c.u[1] * c.d, B[2] - c.u[2] * c.d]
    const C2 = [B[0] + c.v[0] * c.d, B[1] + c.v[1] * c.d, B[2] + c.v[2] * c.d]
    const steps = 6
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      const w0 = (1 - t) * (1 - t)
      const w1 = 2 * (1 - t) * t
      const w2 = t * t
      push([w0 * A2[0] + w1 * B[0] + w2 * C2[0], w0 * A2[1] + w1 * B[1] + w2 * C2[1], w0 * A2[2] + w1 * B[2] + w2 * C2[2]])
    }
  }
  push(clean[n - 1])
  const res = []
  for (const p of out) {
    const last = res[res.length - 1]
    if (last && dist3(last, p) < 0.004) continue
    res.push(p)
  }
  return res
}

// Densifie les segments droits (pas maximal) pour que la spline centripète reste bien droite.
function densifyPolyline(pts, maxStep = 0.4) {
  const out = [pts[0].slice()]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const d = dist3(a, b)
    const n = Math.max(1, Math.ceil(d / maxStep))
    for (let k = 1; k <= n; k++) {
      const t = k / n
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
    }
  }
  return out
}

// Routeur des fils d'un guide : grille orthogonale 3 couches, A* (distance de Manhattan à la
// porte d'arrivée + pénalités de virage, de couche et de croisement), validation des courbes.
function routeAllWires(wireDefs, obstacles) {
  const NX = GRID_NX
  const NZ = GRID_NZ
  const NODES = NX * NZ
  const gx = (ix) => GRID_X0 + ix * GRID_P
  const gz = (iz) => GRID_Z0 + iz * GRID_P
  const nodeOf = (ix, iz) => iz * NX + ix
  const fullNode = (l, ix, iz) => (l * NZ + iz) * NX + ix

  /* ---------- Réservation des colonnes de montée (trous de rail, broches verticales) ---------- */

  // Un trou de breadboard ou une broche « verticale » (74HC595, afficheur) monte à la verticale
  // au droit de la broche : réserve les cases proches pour qu'aucun autre fil ne passe dans la
  // colonne du raccord. holeBlock : 0 libre, > 0 propriétaire, -1 plusieurs broches.
  const holeBlock = new Int16Array(NODES)
  // apron[k] : cases de la couche k situées juste devant la sortie d'une broche latérale dont
  // le brin à hauteur de broche est proche de la couche (le brin passerait sous/sur les fils
  // de la couche). Même convention : 0 libre, > 0 propriétaire, -1 plusieurs broches.
  const apron = Array.from({ length: MAX_LAYERS }, () => new Int16Array(NODES))
  const own = (arr, n, id) => {
    if (arr[n] === 0) arr[n] = id
    else if (arr[n] !== id) arr[n] = -1
  }
  let riseCount = 0
  for (const def of wireDefs) {
    for (const info of [def.a, def.b]) {
      if (!info) continue
      if (!(info.plug || info.mode === 'vertical')) {
        // Broche latérale : réserve son couloir de sortie sur les couches proches du brin.
        const p = info.p
        const e = info.exit || [0, 1]
        const el = Math.hypot(e[0], e[1]) || 1
        const ex = e[0] / el
        const ez = e[1] / el
        const py = p[1]
        const R = VALID_CLEAR + 0.002
        // Seules les broches sous la première couche (LED, résistances, afficheur, HC-SR04) :
        // leur brin court sous les fils de la couche 0, qui ne doivent pas passer dessus.
        let any = false
        if (py >= layerY(0) - 0.02) continue
        for (let k = 0; k < MAX_LAYERS; k++) {
          const dy = layerY(k) - py
          if (dy <= 0 || dy >= R) continue
          const r = Math.sqrt(R * R - dy * dy)
          if (r < 0.035) continue
          if (!any) {
            riseCount += 1
            info.riseId = riseCount
            any = true
          }
          const i0 = Math.max(0, Math.floor((p[0] - 0.5 - GRID_X0) / GRID_P))
          const i1 = Math.min(NX - 1, Math.ceil((p[0] + 0.5 - GRID_X0) / GRID_P))
          const j0 = Math.max(0, Math.floor((p[2] - 0.5 - GRID_Z0) / GRID_P))
          const j1 = Math.min(NZ - 1, Math.ceil((p[2] + 0.5 - GRID_Z0) / GRID_P))
          for (let iz = j0; iz <= j1; iz++) {
            for (let ix = i0; ix <= i1; ix++) {
              const vx = gx(ix) - p[0]
              const vz = gz(iz) - p[2]
              const along = vx * ex + vz * ez
              const lat = Math.abs(vx * ez - vz * ex)
              if (along < -r || along > 0.45 + r || lat > r) continue
              own(apron[k], nodeOf(ix, iz), info.riseId)
            }
          }
        }
        continue
      }
      riseCount += 1
      info.riseId = riseCount
      const px = info.p[0]
      const pz = info.p[2]
      // Rayon de réservation : les trous de rail sont espacés (0,25) et réservent large ;
      // les broches du 74HC595 sont à 0,18, on serre pour laisser une colonne à chacune.
      const rr = info.plug ? 0.118 : 0.105
      const i0 = Math.max(0, Math.floor((px - 0.12 - GRID_X0) / GRID_P))
      const i1 = Math.min(NX - 1, Math.ceil((px + 0.12 - GRID_X0) / GRID_P))
      const j0 = Math.max(0, Math.floor((pz - 0.12 - GRID_Z0) / GRID_P))
      const j1 = Math.min(NZ - 1, Math.ceil((pz + 0.12 - GRID_Z0) / GRID_P))
      for (let iz = j0; iz <= j1; iz++) {
        for (let ix = i0; ix <= i1; ix++) {
          const dx = gx(ix) - px
          const dz = gz(iz) - pz
          if (dx * dx + dz * dz > rr * rr) continue
          own(holeBlock, nodeOf(ix, iz), riseCount)
        }
      }
    }
  }

  /* ---------- Pièces bloquantes par couche, emprise du matériel ---------- */

  const blocked = []
  for (let l = 0; l < MAX_LAYERS; l++) {
    const arr = new Uint8Array(NODES)
    const y = layerY(l)
    for (const b of obstacles) {
      // Une pièce laisse passer la couche si elle est entièrement au-dessus (module LCD sur
      // sa barrette : les fils glissent dessous) ou entièrement au-dessous (résistance sous
      // un pont de couche 2).
      if (b.y0 >= y + OBST_CLEAR || b.y1 <= y - OBST_CLEAR) continue
      const x0 = b.x0 - OBST_MARGIN
      const x1 = b.x1 + OBST_MARGIN
      const z0 = b.z0 - OBST_MARGIN
      const z1 = b.z1 + OBST_MARGIN
      const i0 = Math.max(0, Math.floor((x0 - GRID_X0) / GRID_P) - 1)
      const i1 = Math.min(NX - 1, Math.ceil((x1 - GRID_X0) / GRID_P) + 1)
      const j0 = Math.max(0, Math.floor((z0 - GRID_Z0) / GRID_P) - 1)
      const j1 = Math.min(NZ - 1, Math.ceil((z1 - GRID_Z0) / GRID_P) + 1)
      for (let iz = j0; iz <= j1; iz++) {
        const z = gz(iz)
        if (z < z0 - 1e-9 || z > z1 + 1e-9) continue
        for (let ix = i0; ix <= i1; ix++) {
          const x = gx(ix)
          if (x < x0 - 1e-9 || x > x1 + 1e-9) continue
          arr[nodeOf(ix, iz)] = 1
        }
      }
    }
    blocked.push(arr)
  }

  // Emprise du matériel : au-delà (table), chaque pas coûte SOFT_COST fois plus cher.
  const zones = [
    { x0: -6.95, x1: -2.45, z0: -2.3, z1: 2.3 },
    { x0: -2.9, x1: 5.7, z0: -1.6, z1: 2.05 },
  ]
  for (const b of obstacles) zones.push({ x0: b.x0 - 0.5, x1: b.x1 + 0.5, z0: b.z0 - 0.5, z1: b.z1 + 0.5 })
  const soft = new Uint8Array(NODES)
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const x = gx(ix)
      const z = gz(iz)
      let inside = false
      for (const f of zones) {
        if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) {
          inside = true
          break
        }
      }
      if (!inside) soft[nodeOf(ix, iz)] = 1
    }
  }

  /* ---------- Occupation des fils posés (cases + échantillons 3D) ---------- */

  const HC = 0.2
  const hkey = (ix, iy, iz) => ((ix + 256) << 20) | ((iy + 128) << 10) | (iz + 256)
  function addSample(st, x, y, z) {
    const key = hkey(Math.floor(x / HC), Math.floor(y / HC), Math.floor(z / HC))
    let arr = st.hash.get(key)
    if (!arr) {
      arr = []
      st.hash.set(key, arr)
    }
    arr.push(x, y, z)
  }
  function tooClose(st, x, y, z, clear) {
    const cx0 = Math.floor(x / HC)
    const cy0 = Math.floor(y / HC)
    const cz0 = Math.floor(z / HC)
    const c2 = clear * clear
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const arr = st.hash.get(hkey(cx0 + dx, cy0 + dy, cz0 + dz))
          if (!arr) continue
          for (let k = 0; k < arr.length; k += 3) {
            const ex = arr[k] - x
            const ey = arr[k + 1] - y
            const ez = arr[k + 2] - z
            if (ex * ex + ey * ey + ez * ez < c2) return true
          }
        }
      }
    }
    return false
  }
  function boxHit(x, y, z, pad, skipKey) {
    for (const b of obstacles) {
      if (skipKey && b.key === skipKey) continue
      if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true
    }
    return false
  }

  /* ---------- Portes de sortie d'une broche ---------- */

  // Une porte est une case de la grille sur une couche, reliée à la broche par un raccord
  // (sortie horizontale à hauteur de broche puis montée/descente verticale ; pour un trou de
  // la breadboard : montée verticale dans l'axe du trou puis petit décroché à hauteur de couche).
  function makePorts(st, info, relaxed = false) {
    const p = info.p
    const py = p[1]
    const e = info.exit || [0, 1]
    const el = Math.hypot(e[0], e[1]) || 1
    const ex = e[0] / el
    const ez = e[1] / el
    const plug = !!info.plug
    const vert = plug || info.mode === 'vertical'
    const ownId = info.riseId || 0
    const out = []
    const R = vert ? 0.7 : 0.95
    const i0 = Math.max(0, Math.floor((p[0] - R - GRID_X0) / GRID_P))
    const i1 = Math.min(NX - 1, Math.ceil((p[0] + R - GRID_X0) / GRID_P))
    const j0 = Math.max(0, Math.floor((p[2] - R - GRID_Z0) / GRID_P))
    const j1 = Math.min(NZ - 1, Math.ceil((p[2] + R - GRID_Z0) / GRID_P))
    // Contrôle d'un raccord : la pièce de la broche est ignorée près de la broche, toutes les
    // boîtes comptent au-delà (comme l'audit), et les fils déjà posés sont respectés.
    const connOK = (conn) => {
      for (let k = 1; k < conn.length; k++) {
        const a = conn[k - 1]
        const b = conn[k]
        const seg = dist3(a, b)
        const nn = Math.max(1, Math.ceil(seg / 0.03))
        for (let i = 1; i <= nn; i++) {
          const t = i / nn
          const x = a[0] + (b[0] - a[0]) * t
          const yy = a[1] + (b[1] - a[1]) * t
          const z = a[2] + (b[2] - a[2]) * t
          const fromPin = Math.hypot(x - p[0], yy - py, z - p[2])
          if (fromPin < 0.05) continue
          if (fromPin < COLL_END) {
            if (boxHit(x, yy, z, relaxed ? 0.06 : 0.072, info.part)) return false
          } else if (boxHit(x, yy, z, relaxed ? 0.048 : 0.056, null)) return false
          if (relaxed) {
            if (tooClose(st, x, yy, z, 0.104)) return false
          } else if (tooClose(st, x, yy, z, VALID_CLEAR + 0.004)) return false
        }
      }
      return true
    }
    const connLen = (conn) => {
      let len = 0
      for (let k = 1; k < conn.length; k++) len += dist3(conn[k - 1], conn[k])
      return len
    }
    for (let iz = j0; iz <= j1; iz++) {
      for (let ix = i0; ix <= i1; ix++) {
        const nx = gx(ix)
        const nz = gz(iz)
        const vx = nx - p[0]
        const vz = nz - p[2]
        const d2 = Math.hypot(vx, vz)
        let lat = 0
        let along = 0
        if (vert) {
          // Trou de breadboard ou broche verticale : montée dans l'axe de la broche, puis le fil
          // se couche à hauteur de couche et repart vers l'extérieur le long de la colonne
          // la plus proche.
          lat = Math.abs(vx)
          along = vz * ez
          if (lat > 0.2 || along < 0.015 || along > 0.65) continue
        } else {
          along = vx * ex + vz * ez
          lat = Math.abs(vx * ez - vz * ex)
          if (along < 0.07 || lat > 0.3 || d2 > 0.95) continue
        }
        const n = nodeOf(ix, iz)
        if (!relaxed && holeBlock[n] && holeBlock[n] !== ownId) continue
        // Le décroché et la descente le long de la colonne ne traversent pas la zone réservée
        // d'un autre trou (rail + et − voisins, broches voisines du 74HC595).
        let runBlocked = false
        if (vert && !relaxed) {
          const r0 = Math.round((p[2] - GRID_Z0) / GRID_P)
          const r1 = Math.round((nz - GRID_Z0) / GRID_P)
          for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) {
            const hb = holeBlock[nodeOf(ix, r)]
            if (hb && hb !== ownId) {
              runBlocked = true
              break
            }
          }
        }
        if (runBlocked) continue
        for (let l = 0; l < MAX_LAYERS; l++) {
          if (blocked[l][n]) continue
          if (!relaxed && apron[l][n] && apron[l][n] !== ownId) continue
          if (!relaxed && st.occ[l][n]) continue
          const y = layerY(l)
          const spanFree = (sy) => {
            if (relaxed) return true
            const lo = Math.min(sy, y) - 0.06
            const hi = Math.max(sy, y) + 0.06
            for (let k = 0; k < MAX_LAYERS; k++) {
              const yk = layerY(k)
              if (yk >= lo && yk <= hi && st.occ[k][n]) return false
            }
            return true
          }
          let conn = null
          if (vert) {
            const c = [[p[0], py, p[2]], [p[0], y, p[2]], [nx, y, p[2]], [nx, y, nz]]
            if (spanFree(py) && connOK(c)) conn = c
          } else if (spanFree(py)) {
            // Broches serrées (LCD, 0,1275 d'écart) : sortie droite dans l'axe de la broche
            // jusqu'à la rangée de la porte, puis décroché latéral vers la colonne et descente.
            // Autres broches : sortie directe vers la porte (puis descente).
            const straight = info.mode === 'post'
            const ax = p[0] + ex * along
            const az = p[2] + ez * along
            const c0 = straight
              ? [[p[0], py, p[2]], [ax, py, az], [nx, py, nz], [nx, y, nz]]
              : [[p[0], py, p[2]], [nx, py, nz], [nx, y, nz]]
            if (connOK(c0)) conn = c0
            else {
              // Broche au ras d'une pièce (bornier du relais) : petit décroché vertical le long
              // de la broche puis sortie horizontale au-dessus de la pièce.
              const sy = py + 0.12
              const c1 = straight
                ? [[p[0], py, p[2]], [p[0], sy, p[2]], [ax, sy, az], [nx, sy, nz], [nx, y, nz]]
                : [[p[0], py, p[2]], [p[0], sy, p[2]], [nx, sy, nz], [nx, y, nz]]
              if (spanFree(sy) && connOK(c1)) conn = c1
            }
          }
          if (!conn) continue
          const len = connLen(conn)
          let exitDir = 4
          if (vert) {
            if (Math.abs(nz - p[2]) > 0.02) exitDir = gridDir(0, 0, nz - p[2])
          }
          const cost = len + LAYER_PENALTY[l] + (vert ? along * 0.15 : lat * 0.9) + TURN_COST
          out.push({ l, ix, iz, full: fullNode(l, ix, iz), cost, conn, exitDir })
        }
      }
    }
    out.sort((a, b) => a.cost - b.cost)
    return out.slice(0, 26)
  }

  /* ---------- A* (5 directions : est, ouest, sud, nord, verticale) ---------- */

  const DIRX = [1, -1, 0, 0]
  const DIRZ = [0, 0, 1, -1]
  const STATES = MAX_LAYERS * NODES * 5
  const gScore = new Float64Array(STATES)
  const came = new Int32Array(STATES)
  const seenGen = new Int32Array(STATES)
  const doneGen = new Int32Array(STATES)
  let curGen = 0
  let heapS = new Int32Array(1 << 16)
  let heapF = new Float64Array(1 << 16)
  let heapN = 0
  function hpush(s, f) {
    if (heapN >= heapS.length) {
      const ns = new Int32Array(heapS.length * 2)
      ns.set(heapS)
      heapS = ns
      const nf = new Float64Array(heapF.length * 2)
      nf.set(heapF)
      heapF = nf
    }
    let k = heapN++
    heapS[k] = s
    heapF[k] = f
    while (k > 0) {
      const p = (k - 1) >> 1
      if (heapF[p] <= heapF[k]) break
      const ts = heapS[p]
      heapS[p] = heapS[k]
      heapS[k] = ts
      const tf = heapF[p]
      heapF[p] = heapF[k]
      heapF[k] = tf
      k = p
    }
  }
  function hpop() {
    const top = heapS[0]
    heapN -= 1
    if (heapN > 0) {
      heapS[0] = heapS[heapN]
      heapF[0] = heapF[heapN]
      let k = 0
      for (;;) {
        const l = 2 * k + 1
        const r = l + 1
        let m = k
        if (l < heapN && heapF[l] < heapF[m]) m = l
        if (r < heapN && heapF[r] < heapF[m]) m = r
        if (m === k) break
        const ts = heapS[m]
        heapS[m] = heapS[k]
        heapS[k] = ts
        const tf = heapF[m]
        heapF[m] = heapF[k]
        heapF[k] = tf
        k = m
      }
    }
    return top
  }
  const goalDist = new Int16Array(NODES)
  const bfsQ = new Int32Array(NODES)

  // Une case réservée par une colonne de montée est interdite aux autres fils ; le fil dont
  // c'est la propre broche peut y entrer (sa porte et son raccord y sont).
  function cellBlocked(n, own, l, blocked, occ) {
    if (blocked[l][n] || occ[l][n]) return true
    const hb = holeBlock[n]
    if (hb !== 0 && (hb === -1 || !own.has(hb))) return true
    const ab = apron[l][n]
    return ab !== 0 && (ab === -1 || !own.has(ab))
  }

  function findRoute(st, portsA, portsB, tempBlocked, own = new Set(), relaxed = false) {
    const listA = tempBlocked ? portsA.filter((p) => !tempBlocked.has(p.full)) : portsA
    const listB = tempBlocked ? portsB.filter((p) => !tempBlocked.has(p.full)) : portsB
    if (!listA.length || !listB.length) return null
    // Portes d'arrivée : coût du raccord + direction d'arrivée idéale (raccord parcouru à l'envers).
    const goals = new Map()
    const goalPorts = new Map()
    for (const p of listB) {
      const q = p.exitDir === 4 ? 4 : p.exitDir ^ 1
      const prev = goals.get(p.full)
      if (!prev || p.cost < prev[0]) {
        goals.set(p.full, [p.cost, q])
        goalPorts.set(p.full, p)
      }
    }
    // Distance de Manhattan à la porte d'arrivée la plus proche (BFS 2D, heuristique admissible).
    goalDist.fill(-1)
    let qh = 0
    let qt = 0
    for (const p of listB) {
      const n = nodeOf(p.ix, p.iz)
      if (goalDist[n] < 0) {
        goalDist[n] = 0
        bfsQ[qt++] = n
      }
    }
    while (qh < qt) {
      const n = bfsQ[qh++]
      const ix = n % NX
      const iz = (n - ix) / NX
      const nd = goalDist[n] + 1
      if (ix > 0 && goalDist[n - 1] < 0) {
        goalDist[n - 1] = nd
        bfsQ[qt++] = n - 1
      }
      if (ix < NX - 1 && goalDist[n + 1] < 0) {
        goalDist[n + 1] = nd
        bfsQ[qt++] = n + 1
      }
      if (iz > 0 && goalDist[n - NX] < 0) {
        goalDist[n - NX] = nd
        bfsQ[qt++] = n - NX
      }
      if (iz < NZ - 1 && goalDist[n + NX] < 0) {
        goalDist[n + NX] = nd
        bfsQ[qt++] = n + NX
      }
    }
    curGen += 1
    heapN = 0
    const startPorts = new Map()
    for (const p of listA) {
      const s = p.full * 5 + p.exitDir
      const prev = startPorts.get(s)
      if (prev && prev.cost <= p.cost) continue
      startPorts.set(s, p)
      seenGen[s] = curGen
      gScore[s] = p.cost
      came[s] = -1
      hpush(s, p.cost + goalDist[nodeOf(p.ix, p.iz)] * GRID_P)
    }
    let best = Infinity
    let bestS = -1
    while (heapN) {
      if (heapF[0] >= best - 1e-9) break
      const s = hpop()
      if (doneGen[s] === curGen) continue
      doneGen[s] = curGen
      const dir = s % 5
      const full = (s - dir) / 5
      const l = Math.floor(full / NODES)
      const rem = full - l * NODES
      const iz = Math.floor(rem / NX)
      const ix = rem - iz * NX
      const g = gScore[s]
      const gl = goals.get(full)
      if (gl) {
        let pen = 0
        const qd = gl[1]
        if (dir !== qd) pen = dir !== 4 && qd !== 4 && dir === (qd ^ 1) ? 2 * TURN_COST : TURN_COST
        const tot = g + gl[0] + pen
        if (tot < best) {
          best = tot
          bestS = s
        }
      }
      for (let nd = 0; nd < 4; nd++) {
        if (dir < 4 && nd === (dir ^ 1)) continue
        const nx = ix + DIRX[nd]
        const nz = iz + DIRZ[nd]
        if (nx < 0 || nx >= NX || nz < 0 || nz >= NZ) continue
        const n = nz * NX + nx
        if (blocked[l][n]) continue
        if (!relaxed && cellBlocked(n, own, l, blocked, st.occ)) continue
        const nf = (l * NZ + nz) * NX + nx
        if (tempBlocked && tempBlocked.has(nf)) continue
        let stack = 0
        if (l > 0 && (st.occ[l - 1][n] || (l > 1 && st.occ[l - 2][n]))) stack = STACK_COST
        // En mode souple, traverser une case occupée coûte cher mais reste possible.
        const busy = relaxed && (st.occ[l][n] || holeBlock[n] || apron[l][n]) ? 6 : 1
        const ng = g + GRID_P * LAYER_MULT[l] * (soft[n] ? SOFT_COST : 1) * busy + stack + (dir === nd ? 0 : TURN_COST)
        const ns = nf * 5 + nd
        if (doneGen[ns] === curGen) continue
        if (seenGen[ns] !== curGen || ng < gScore[ns] - 1e-9) {
          seenGen[ns] = curGen
          gScore[ns] = ng
          came[ns] = s
          hpush(ns, ng + goalDist[n] * GRID_P)
        }
      }
      for (let dl = -1; dl <= 1; dl += 2) {
        const nl = l + dl
        if (nl < 0 || nl >= MAX_LAYERS) continue
        const n = nodeOf(ix, iz)
        if (blocked[nl][n]) continue
        if (!relaxed && cellBlocked(n, own, nl, blocked, st.occ)) continue
        const nf = (nl * NZ + iz) * NX + ix
        if (tempBlocked && tempBlocked.has(nf)) continue
        const ng = g + VERT_COST + (dir === 4 ? 0 : TURN_COST) + (relaxed && st.occ[nl][n] ? 0.5 : 0)
        const ns = nf * 5 + 4
        if (doneGen[ns] === curGen) continue
        if (seenGen[ns] !== curGen || ng < gScore[ns] - 1e-9) {
          seenGen[ns] = curGen
          gScore[ns] = ng
          came[ns] = s
          hpush(ns, ng + goalDist[n] * GRID_P)
        }
      }
    }
    if (bestS < 0) return null
    const states = []
    for (let s = bestS; s >= 0; s = came[s]) states.push(s)
    states.reverse()
    const pathNodes = states.map((s) => {
      const d = s % 5
      const full = (s - d) / 5
      const l = Math.floor(full / NODES)
      const rem = full - l * NODES
      const iz = Math.floor(rem / NX)
      return { l, ix: rem - iz * NX, iz, full }
    })
    return { pathNodes, portA: startPorts.get(states[0]), portB: goalPorts.get(pathNodes[pathNodes.length - 1].full) }
  }

  /* ---------- Validation et pose d'un fil ---------- */

  function validate(st, points, relaxed = false) {
    const s = sampleWire(points, 0.025)
    const a = points[0]
    const b = points[points.length - 1]
    const mid = []
    for (const p of s) {
      const da = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2])
      const db = Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2])
      if (da >= WIRE_END && db >= WIRE_END) {
        if (tooClose(st, p[0], p[1], p[2], relaxed ? 0.108 : VALID_CLEAR)) return { ok: false, fail: [p[0], p[1], p[2]] }
        mid.push(p)
      }
      if (da >= COLL_END && db >= COLL_END) {
        if (boxHit(p[0], p[1], p[2], relaxed ? 0.048 : PIECE_PAD, null)) return { ok: false, fail: [p[0], p[1], p[2]] }
      }
    }
    return { ok: true, mid }
  }

  function routeOne(st, def, relaxed = false) {
    let portsA = makePorts(st, def.a, relaxed)
    let portsB = makePorts(st, def.b, relaxed)
    if (!portsA.length || !portsB.length) return null
    const tempBlocked = new Set()
    const own = new Set([def.a.riseId, def.b.riseId].filter(Boolean))
    for (let attempt = 0; attempt < (relaxed ? 4 : 7); attempt++) {
      const route = findRoute(st, portsA, portsB, tempBlocked, own, relaxed)
      if (!route) return null
      const { pathNodes, portA, portB } = route
      const way = []
      for (const q of portA.conn) way.push(q)
      for (let k = 1; k < pathNodes.length; k++) {
        const pn = pathNodes[k]
        const prev = pathNodes[k - 1]
        if (pn.full === prev.full) continue
        way.push([gx(pn.ix), layerY(pn.l), gz(pn.iz)])
      }
      for (let k = portB.conn.length - 2; k >= 0; k--) way.push(portB.conn[k])
      const cp = compressPolyline(way)
      const fp = filletPolyline(cp)
      const points = densifyPolyline(fp, 0.4)
      const val = validate(st, points, relaxed)
      if (val.ok) {
        for (const pn of pathNodes) st.occ[pn.l][nodeOf(pn.ix, pn.iz)] = 1
        for (const [port, info] of [[portA, def.a], [portB, def.b]]) {
          const py = info.p[1]
          const y = layerY(port.l)
          const lo = Math.min(py, y) - 0.06
          const hi = Math.max(py, y) + 0.06
          for (let k = 0; k < MAX_LAYERS; k++) {
            const yk = layerY(k)
            if (yk >= lo && yk <= hi) st.occ[k][nodeOf(port.ix, port.iz)] = 1
          }
          // Réserve aussi les cases proches des raccords (stubs à hauteur de broche, descentes
          // et décrochés des trous) : les fils suivants ne passent ni dessus ni à côté.
          for (let k = 1; k < port.conn.length; k++) {
            const a = port.conn[k - 1]
            const b = port.conn[k]
            const seg = dist3(a, b)
            const nn = Math.max(1, Math.ceil(seg / 0.04))
            for (let i = 0; i <= nn; i++) {
              const t = i / nn
              const x = a[0] + (b[0] - a[0]) * t
              const yy = a[1] + (b[1] - a[1]) * t
              const z = a[2] + (b[2] - a[2]) * t
              for (let l = 0; l < MAX_LAYERS; l++) {
                const dy = Math.abs(layerY(l) - yy)
                if (dy >= 0.125) continue
                const r = Math.sqrt(0.125 * 0.125 - dy * dy)
                const i0 = Math.max(0, Math.floor((x - r - GRID_X0) / GRID_P))
                const i1 = Math.min(NX - 1, Math.ceil((x + r - GRID_X0) / GRID_P))
                const j0 = Math.max(0, Math.floor((z - r - GRID_Z0) / GRID_P))
                const j1 = Math.min(NZ - 1, Math.ceil((z + r - GRID_Z0) / GRID_P))
                for (let iz = j0; iz <= j1; iz++) {
                  for (let ix = i0; ix <= i1; ix++) {
                    const ddx = gx(ix) - x
                    const ddz = gz(iz) - z
                    if (ddx * ddx + ddz * ddz <= r * r) st.occ[l][nodeOf(ix, iz)] = 1
                  }
                }
              }
            }
          }
        }
        for (const p of val.mid) addSample(st, p[0], p[1], p[2])
        const cnt = [0, 0, 0]
        for (const pn of pathNodes) cnt[pn.l] += 1
        let layer = 0
        for (let l = 1; l < MAX_LAYERS; l++) if (cnt[l] > cnt[layer]) layer = l
        return { points, layer, relaxed }
      }
      // Échec : on écarte le voisinage du point fautif et on retire les portes trop proches.
      const [fx, fy, fz] = val.fail
      const bix = Math.round((fx - GRID_X0) / GRID_P)
      const biz = Math.round((fz - GRID_Z0) / GRID_P)
      for (let l = 0; l < MAX_LAYERS; l++) {
        if (Math.abs(layerY(l) - fy) > 0.16) continue
        for (const [dx2, dz2] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const i2 = bix + dx2
          const j2 = biz + dz2
          if (i2 >= 0 && i2 < NX && j2 >= 0 && j2 < NZ) tempBlocked.add(fullNode(l, i2, j2))
        }
      }
      const near = (port) => port.conn.some((q) => Math.hypot(q[0] - fx, q[1] - fy, q[2] - fz) < 0.2)
      portsA = portsA.filter((p) => p !== portA && !near(p))
      portsB = portsB.filter((p) => p !== portB && !near(p))
      if (!portsA.length || !portsB.length) return null
    }
    return null
  }

  function runPass(order, allowRelaxed = false) {
    const st = {
      occ: Array.from({ length: MAX_LAYERS }, () => new Uint8Array(NODES)),
      hash: new Map(),
    }
    const placed = new Array(wireDefs.length)
    const softWires = []
    const layerLoad = new Array(MAX_LAYERS).fill(0)
    let strictCount = 0
    for (const i of order) {
      const def = wireDefs[i]
      let res = routeOne(st, def, false)
      // Mode souple : le fil n'a pas trouvé de tracé sans contact ; on le pose quand même
      // (tracé orthogonal, pièces évitées, contacts résiduels signalés dans softWires).
      if (!res && allowRelaxed) res = routeOne(st, def, true)
      if (!res) {
        softWires.push({ i, from: def.from, to: def.to })
        continue
      }
      if (res.relaxed) softWires.push({ i, from: def.from, to: def.to })
      else strictCount += 1
      layerLoad[res.layer] += 1
      placed[i] = { step: def.step, color: def.color, points: res.points, from: def.from, to: def.to, layer: res.layer }
    }
    return { wires: placed.filter(Boolean), softWires, strictCount, layerLoad }
  }

  // Plusieurs passes si des fils n'ont pas trouvé de place : les fils en difficulté passent
  // en premier, les autres s'adaptent (même principe que l'ancien routeur).
  const MAX_ATTEMPTS = 16
  let order = wireDefs.map((_, i) => i)
  let best = null
  let bestOrder = order
  const seen = new Set()
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const res = runPass(order)
    if (!best || res.softWires.length < best.softWires.length) {
      best = res
      bestOrder = order
    }
    if (!res.softWires.length) break
    const soft = new Set(res.softWires.map((w) => w.i))
    const front = order.filter((i) => soft.has(i))
    const rest = order.filter((i) => !soft.has(i))
    let next = front.concat(rest)
    if (seen.has(next.join(','))) next = front.concat(rest.slice().reverse())
    if (seen.has(next.join(',')) || next.every((x, k) => x === order[k])) break
    seen.add(order.join(','))
    order = next
  }
  // Passe finale tolérante pour les derniers fils sans place : ils sont posés en mode souple.
  if (best && best.softWires.length) {
    const res = runPass(bestOrder, true)
    if (res.softWires.length <= best.softWires.length) best = res
  }
  return best
}

const PLAN_CACHE = new WeakMap()

export function buildProjectScene(projectId, steps = [], options = {}) {
  const live = Boolean(options.live) // true : ignore la table pré-calculée (génération hors ligne)
  if (!live && steps && typeof steps === 'object' && PLAN_CACHE.has(steps)) {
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
  // Broche de rail : le fil sort du trou vers l'extérieur de la breadboard (vers −z pour les rails
  // du haut, +z pour ceux du bas), jamais le long de la rangée de trous.
  const railInfo = (p) => ({ p, mode: 'vertical', plug: true, exit: [0, p[2] < 0.2 ? -1 : 1], launch: 0.36, part: null })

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
    if (cm) c0 = clamp(Number(cm[1]) - 1, 0, 30)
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
        return localInfo(inst, plus ? -0.1 : 0.1, 0.53, 0.43, 0, 1, 'rise', 0.52)
      }
      return null
    }

    // Bouton : raccord sous le corps, en diagonale vers l'extérieur. Les boutons nommés
    // (« Enregistrer », « Rejouer », « piéton ») sont reconnus par leur légende.
    m = t.match(/^Bouton(?:\s+([^·]+?))?\s*·\s*patte\s*([12])/i)
    if (m) {
      const name = (m[1] || '').trim().toLowerCase()
      const inst = (name && find('button', (it) => (it.label || '').toLowerCase().includes(name))) || find('button')
      if (inst) {
        const p1 = m[2] === '1'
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
          // Broche du 74HC595 : montée verticale au droit de la patte (les sorties latérales
          // à hauteur de broche se croisaient entre pattes voisines), puis croisière à la couche.
          return localInfo(inst, lx, ly, lz, 0, lz > 0 ? 1 : -1, 'vertical', 0.36)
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
          return localInfo(inst, lx, bottom ? 0.25 : 1.12, 0, 0, -1, 'lateral', 0.38)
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
        return localInfo(inst, lx, 0.46, 0.56, 0, 1, 'rise', 0.46)
      }
      return null
    }

    // Module relais : commande sur barrette à l'avant, bornier à vis sur le côté droit.
    m = t.match(/^Module relais\s*·\s*(VCC|GND|IN|COM|NO|NC)/i)
    if (m) {
      const inst = find('relay')
      if (inst) {
        const key = m[1].toUpperCase()
        if (key === 'VCC') return localInfo(inst, -0.72, 0.62, 0.46, 0, 1, 'rise', 0.54)
        if (key === 'GND') return localInfo(inst, -0.56, 0.62, 0.46, 0, 1, 'rise', 0.54)
        if (key === 'IN') return localInfo(inst, -0.4, 0.62, 0.46, 0, 1, 'rise', 0.54)
        const lz = key === 'COM' ? 0 : key === 'NO' ? -0.42 : 0.42
        return localInfo(inst, 0.8, 0.56, lz, 1, 0, 'rise', 0.48)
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

    // Servo : prise trois fils sur le côté droit. Deux servos nommés (« Servo 1 (épaule) »,
    // « Servo 2 (pince) ») ont chacun leur pièce.
    m = t.match(/^Servo(?:\s+([^·]+?))?\s*·\s*fil\s+(\w+)/i)
    if (m) {
      const name = (m[1] || '').trim().toLowerCase()
      const inst = (name && find('servo', (it) => (it.label || '').toLowerCase().includes(name))) || find('servo')
      if (inst) {
        const key = m[2].toLowerCase()
        const lz = key === 'brun' ? -0.5 : key === 'rouge' ? -0.44 : -0.38
        // Les trois cosses du servo sont espacées de 6 cm : chaque fil s'écarte dès la sortie.
        const fan = key === 'brun' ? -0.55 : key === 'rouge' ? 0 : 0.55
        return localInfo(inst, 0.88, 0.1, lz, 1, fan, 'lateral', 0.44)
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
        return localInfo(inst, lx, 0.34, 0.23, 0, 1, 'lateral', 0.42)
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
      if (n >= 1 && n <= 16) return { p: LCD_PIN(n), mode: 'post', exit: [0, 1], launch: 0.2, part: 'lcd' }
      return null
    }

    // Potentiomètre : pattes sous le boîtier (colonnes 1, 2, 3 = x −0,25, 0, +0,25).
    m = t.match(/^Potentiomètre\s*·\s*colonne\s+(\d+)/i)
    if (m) {
      const inst = find('pot')
      const col = clamp(Number(m[1]), 1, 3)
      if (inst) return localInfo(inst, (col - 2) * 0.25, 0.14, 0, 0, 1, 'lateral', 0.5)
      return railInfo([colX(col - 1), 0.3, 0.42])
    }

    return null
  }

  function fallbackEndpoint(text) {
    const t = String(text || '')
    for (const [id, re] of Object.entries(KEYWORD_RE)) {
      if (re.test(t)) {
        if (id === 'lcd') return { p: [LCD_CENTER.x, LCD_PIN_Y, LCD_CENTER.z + LCD_STAND.z], mode: 'post', exit: [0, 1], launch: 0.2, part: 'lcd' }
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

  // Rails : les prises automatiques sont attribuées dans l'ordre des x de l'autre extrémité
  // (faisceaux rangés, plus de fils qui vont chercher une colonne à l'opposé).
  {
    const RAIL_RE = /^Rail\s*([+−–-])\s*du\s+(haut|bas)/i
    const seeds = { topPlus: 0, topMinus: 2, botPlus: 4, botMinus: 6 }
    const groups = { topPlus: [], topMinus: [], botPlus: [], botMinus: [] }
    wireDefs.forEach((def) => {
      for (const side of ['a', 'b']) {
        const text = side === 'a' ? def.from : def.to
        const m = String(text || '').match(RAIL_RE)
        if (!m) continue
        if (/colonne\s+\d+/i.test(text)) continue
        const plus = m[1] === '+'
        const top = /haut/i.test(m[2])
        const name = top ? (plus ? 'topPlus' : 'topMinus') : (plus ? 'botPlus' : 'botMinus')
        const other = def[side === 'a' ? 'b' : 'a']
        groups[name].push({ def, side, name, ox: other && other.p ? other.p[0] : 0 })
      }
    })
    // Emprise des pièces et du LCD : un trou de rail couvert par un composant ne peut pas
    // recevoir de fil (la montée verticale traverserait la pièce). On choisit donc pour chaque
    // fil de rail la colonne libre la plus proche de son autre extrémité (faisceaux courts et
    // propres, plus de port introuvable sous un bouton ou le buzzer).
    const foot = [...LCD_BOXES]
    for (const inst of instances) {
      if (!PART_BOXES[inst.id]) continue
      foot.push(...pieceBoxes({ id: inst.id, key: inst.key, pos: [inst.wx, inst.wy, inst.wz], rot: inst.rot || 0 }))
    }
    const railBlocked = (name, c) => {
      const x = colX(c)
      const z = RAIL[name]
      return foot.some((b) => x > b.x0 - 0.16 && x < b.x1 + 0.16 && z > b.z0 - 0.16 && z < b.z1 + 0.16 && b.y0 < 0.5 && b.y1 > 0.1)
    }
    // Les rails + et − d'un même bord partagent leurs colonnes de trous : un trou n'est
    // utilisé qu'une fois par bord (et pas juste à côté) pour que les montées des deux rails
    // ne se croisent pas au-dessus du trou voisin.
    const edge = (name) => (name === 'topPlus' || name === 'topMinus' ? 'top' : 'bot')
    const usedCols = new Set()
    for (const def of wireDefs) {
      for (const side of ['a', 'b']) {
        const text = side === 'a' ? def.from : def.to
        const m = String(text || '').match(RAIL_RE)
        if (!m || !/colonne\s+\d+/i.test(text)) continue
        const plus = m[1] === '+'
        const top = /haut/i.test(m[2])
        const name = top ? (plus ? 'topPlus' : 'topMinus') : (plus ? 'botPlus' : 'botMinus')
        const p = def[side] && def[side].p
        if (p) usedCols.add(`${edge(name)}:${Math.round((p[0] + 2.2) / 0.25)}`)
      }
    }
    for (const name of Object.keys(groups)) {
      const list = groups[name].sort((u, v) => u.ox - v.ox)
      let c = seeds[name]
      const eg = edge(name)
      for (const it of list) {
        let best = -1
        let bestD = Infinity
        for (let k = 0; k <= 30; k++) {
          if (railBlocked(name, k)) continue
          if (usedCols.has(`${eg}:${k}`) || usedCols.has(`${eg}:${k - 1}`) || usedCols.has(`${eg}:${k + 1}`)) continue
          const d = Math.abs(colX(k) - it.ox)
          if (d < bestD) {
            bestD = d
            best = k
          }
        }
        if (best < 0) {
          best = Math.min(30, c)
          let guard = 0
          while ((railBlocked(name, best) || usedCols.has(`${eg}:${best}`)) && guard++ < 31) best = (best + 1) % 31
        }
        usedCols.add(`${eg}:${best}`)
        it.def[it.side] = railInfo([colX(best), 0.24, RAIL[name]])
        c += 2
      }
    }
  }

  // Plusieurs fils sur la même broche (masse, alimentation, A0/A1…) : leurs raccords ne doivent
  // pas monter côte à côte. Chaque fil reçoit un angle de sortie distinct (éventail) pour
  // s'écarter dès la broche.
  {
    const keyOf = (p) => p[0].toFixed(2) + '|' + p[1].toFixed(2) + '|' + p[2].toFixed(2)
    const groups = new Map()
    wireDefs.forEach((def) => {
      for (const side of ['a', 'b']) {
        const info = def[side]
        if (!info || !info.exit || (!info.exit[0] && !info.exit[1])) continue
        const k = keyOf(info.p)
        let g = groups.get(k)
        if (!g) groups.set(k, (g = []))
        g.push(info)
      }
    })
    for (const g of groups.values()) {
      if (g.length < 2) continue
      const n = g.length
      g.forEach((info, idx) => {
        const base = Math.atan2(info.exit[1], info.exit[0])
        const off = n === 2 ? (idx === 0 ? -0.55 : 0.55) : (idx - (n - 1) / 2) * (1.2 / (n - 1))
        const ang = base + off
        info.exit = [Math.cos(ang), Math.sin(ang)]
      })
    }
  }

  // Obstacles 3D du guide : Arduino, LCD et pièces (mêmes boîtes que scripts/audit-wires.mjs).
  const obstacles = [{ key: 'uno', x0: -6.32, x1: -2.80, y0: 0, y1: 0.78, z0: -1.06, z1: 1.46 }]
  if (layout.screen) obstacles.push(...LCD_BOXES)
  for (const inst of instances) {
    if (PART_BOXES[inst.id]) obstacles.push(...pieceBoxes({ id: inst.id, key: inst.key, pos: [inst.wx, inst.wy, inst.wz], rot: inst.rot || 0 }))
  }
  // Routes pré-calculées (src/wire-routes.generated.js) : mêmes fils (mêmes extrémités, étapes,
  // couleurs) → on relit directement les tracés validés hors ligne par l'audit (instantané).
  // Le calcul A* n'est relancé que si un guide ne correspond plus à la table.
  let precomputed = null
  let precomputedSoft = null
  {
    const table = live ? null : wireRoutes[projectId]
    if (table && table.keys.length === wireDefs.length) {
      const routes = []
      let ok = true
      for (let i = 0; i < wireDefs.length; i++) {
        const d = wireDefs[i]
        const k = table.keys[i]
        if (!k || k[0] !== d.from || k[1] !== d.to || k[2] !== d.step || k[3] !== d.color) {
          ok = false
          break
        }
        routes.push(table.routes[i])
      }
      if (ok) {
        precomputed = routes
        precomputedSoft = new Set(table.soft || [])
      }
    }
  }
  let wires
  let softWires
  let strictCount
  let layerLoad
  if (precomputed) {
    layerLoad = new Array(MAX_LAYERS).fill(0)
    softWires = []
    wires = wireDefs.map((def, i) => {
      const points = precomputed[i]
      // Couche dominante : couche dont la hauteur est la plus fréquentée par le tracé.
      const cnt = new Array(MAX_LAYERS).fill(0)
      for (const p of points) {
        for (let l = 0; l < MAX_LAYERS; l++) if (Math.abs(p[1] - layerY(l)) < 0.03) cnt[l] += 1
      }
      let layer = 0
      for (let l = 1; l < MAX_LAYERS; l++) if (cnt[l] > cnt[layer]) layer = l
      layerLoad[layer] += 1
      if (precomputedSoft.has(i)) softWires.push({ i, from: def.from, to: def.to })
      return { step: def.step, color: def.color, points, from: def.from, to: def.to, layer }
    })
    strictCount = wires.length - softWires.length
  } else {
    // Fils routés un par un, validés sur leur courbe réelle avant de réserver leur place.
    ;({ wires, softWires, strictCount, layerLoad } = routeAllWires(wireDefs, obstacles))
  }
  const usedLayers = Math.max(1, ...layerLoad.map((n, l) => (n ? l + 1 : 0)))
  const routeInfo = { strict: strictCount, soft: softWires.length, layers: layerLoad.slice(0, usedLayers), softWires }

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

  // Arduino + pile 9 V + breadboard, puis chaque pièce, les fils et l'écran (les légendes HTML ne comptent pas).
  const min = [-8.85, 0, -1.3]
  const max = [5.6, 1.0, 3.05]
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
    routeInfo,
  }
  if (steps && typeof steps === 'object') PLAN_CACHE.set(steps, { id: projectId, plan })
  return plan
}

export { BB, ARDUINO, LCD_CENTER, LCD_STAND, LCD_BOXES, RAIL, DIG_X, PWR_X, colX, PART_BOXES, pieceBoxes }
