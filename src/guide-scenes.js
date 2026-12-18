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
      { id: 'ldr', x: -2.1, z: -0.45 },
      R(-1.3, -0.45, 'ldr'),
      { id: 'led-blue', x: -1.0, z: -0.5 },
      R(-1.0, 0.45, 'led-blue'),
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
      R(-2.5, 0.72, 'led-blue'),
      R(-1.6, 0.72, 'led-red'),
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
      { id: 'dht', x: -2.0, z: -0.4 },
      { id: 'led-green', x: -3.15, z: 0.5 },
      { id: 'led-red', x: -2.25, z: 0.5 },
      R(-3.15, 0.72, 'led-green'),
      R(-2.25, 0.72, 'led-red'),
      { id: 'relay', x: 5.5, z: -0.45 },
      { id: 'motor', x: 5.5, z: 1.35 },
    ],
  },
  'console-lcd': {
    screen: ['Score: 12  18s', 'Attrape !'],
    parts: [
      { id: 'pot', x: -3.35, z: 0.54 },
      { id: 'led-green', x: 2.5, z: 0.5 },
      R(2.5, 0.74, 'led-green'),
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

const LCD_PIN = (n) => [1.4375 - (n - 1) * 0.1275, 0.575, -0.17]

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function isFinitePoint(p) {
  return Array.isArray(p) && p.length === 3 && p.every((v) => typeof v === 'number' && Number.isFinite(v))
}

// Points d'un fil : arc naturel entre le départ et l'arrivée, sans jamais passer sous le tapis.
function wirePoints(a, b) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const dz = b[2] - a[2]
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
  const lift = clamp(0.35 + dist * 0.11, 0.45, 1.0)
  const lerp = (t, up) => [a[0] + dx * t, Math.max(0.1, a[1] + dy * t + up), a[2] + dz * t]
  return [
    [a[0], Math.max(0.1, a[1]), a[2]],
    lerp(0.22, 0.35 + 0.6 * lift),
    lerp(0.5, lift),
    lerp(0.78, 0.35 + 0.6 * lift),
    [b[0], Math.max(0.1, b[1]), b[2]],
  ]
}

export function buildProjectScene(projectId, steps = []) {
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
      if (n >= 0 && n < DIG_X.length) return [DIG_X[n], 0.62, -1.005]
      return null
    }
    if (key === '3.3V') key = '3V3'
    const idx = key === 'GND' ? 5 : PWR_LABELS.indexOf(key)
    if (idx < 0) return null
    return [PWR_X[idx], 0.62, 1.405]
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
      c0 = railCounters[name] % 52
      railCounters[name] += 2
    }
    return [colX(c0), 0.24, RAIL[name]]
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
    return [-0.63 + idx * 0.18, 0.32, row * 0.34]
  }

  function resolveEndpoint(text) {
    if (!text) return null
    const t = String(text).trim()

    let m = t.match(/^Arduino\b/i)
    if (m) return resolveArduino(t)

    m = t.match(/^Rail\b/i)
    if (m) return resolveRail(t)

    // LED RVB (avant les LED simples)
    m = t.match(/^LED\s+RVB\s*·\s*(cathode|patte\s+([RVB]))/i)
    if (m) {
      const inst = find('led-rgb')
      if (inst) {
        let lx = 0.09
        if (m[2]) lx = { R: -0.09, V: -0.03, B: 0.03 }[m[2].toUpperCase()] ?? 0
        return localPoint(inst, lx, 0.4, 0)
      }
      return null
    }

    // LED simples : anode / cathode
    m = t.match(/^LED\s+(rouge|jaune|verte|bleue)\b/i)
    if (m) {
      const inst = find(LED_IDS[m[1].toLowerCase()])
      if (inst) {
        const cathode = /cathode/i.test(t)
        return localPoint(inst, cathode ? 0.0635 : -0.0635, 0.4, 0)
      }
      return null
    }

    // Résistances
    m = t.match(/^Résistance\s+220\s*Ω\s*\(LED\s+(rouge|jaune|verte|bleue)\)/i)
    if (m) {
      const ledId = LED_IDS[m[1].toLowerCase()]
      const inst = find('resistor', (it) => it.pairWith === ledId) || find('resistor')
      if (inst) {
        const lx = /libre/i.test(t) ? 0.28 : -0.28
        return localPoint(inst, lx, inst.wy + 0.05, 0)
      }
      return null
    }
    if (/^Résistance\s+10\s*kΩ/i.test(t)) {
      const inst = find('resistor', (it) => it.pairWith === 'ldr') || find('resistor')
      if (inst) {
        const lx = /patte\s*1/i.test(t) ? -0.28 : 0.28
        return localPoint(inst, lx, inst.wy + 0.05, 0)
      }
      return null
    }
    if (/^Résistance\s+220\s*Ω\s*·/i.test(t)) {
      const inst = find('resistor')
      if (inst) {
        const lx = /côté écran/i.test(t) ? -0.28 : 0.28
        return localPoint(inst, lx, inst.wy + 0.05, 0)
      }
      return null
    }

    // Buzzer
    m = t.match(/^Buzzer\s+(actif|passif)\s*·\s*patte\s*([+−-])/i)
    if (m) {
      const inst = (m[1].toLowerCase() === 'actif' ? find('buzzer-on') : find('buzzer-passive')) || findAny('buzzer-on', 'buzzer-passive')
      if (inst) {
        const plus = m[2] === '+'
        return localPoint(inst, plus ? -0.1 : 0.1, 0.34, 0.43)
      }
      return null
    }

    // Bouton
    m = t.match(/^Bouton(?:\s+[^\s·]+)?\s*·\s*patte\s*([12])/i)
    if (m) {
      const inst = find('button')
      if (inst) {
        const p1 = m[1] === '1'
        return localPoint(inst, p1 ? -0.22 : 0.22, 0.34, p1 ? 0.18 : -0.18)
      }
      return null
    }

    // Circuit 74HC595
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
          return localPoint(inst, lx, ly, lz)
        }
      }
      return null
    }

    // Afficheur 7 segments 4 chiffres
    m = t.match(/^Afficheur\s*·\s*broche\s+(\d+)/i)
    if (m) {
      const inst = find('seg4')
      if (inst) {
        const n = Number(m[1])
        const lx = -0.6 + ((n - 1) % 6) * 0.24
        const lz = n <= 6 ? 0.14 : -0.06
        return localPoint(inst, lx, 0.28, lz)
      }
      return null
    }

    // HC-SR04
    m = t.match(/^HC-SR04\s*·\s*(VCC|GND|TRIG|ECHO)/i)
    if (m) {
      const inst = find('hcsr')
      if (inst) {
        const lx = { VCC: -0.375, TRIG: -0.125, ECHO: 0.125, GND: 0.375 }[m[1].toUpperCase()]
        return localPoint(inst, lx, 0.3, 0.16)
      }
      return null
    }

    // Joystick
    m = t.match(/^Joystick\s*·\s*(\+5V|GND|VRx|VRy|SW)/i)
    if (m) {
      const inst = find('joystick')
      if (inst) {
        const key = m[1].toUpperCase()
        const lx = { GND: -0.3, '+5V': -0.15, VRX: 0, VRY: 0.15, SW: 0.3 }[key]
        return localPoint(inst, lx, 0.34, 0.45)
      }
      return null
    }

    // Module relais
    m = t.match(/^Module relais\s*·\s*(VCC|GND|IN|COM|NO|NC)/i)
    if (m) {
      const inst = find('relay')
      if (inst) {
        const key = m[1].toUpperCase()
        if (key === 'VCC') return localPoint(inst, -0.72, 0.46, 0.46)
        if (key === 'GND') return localPoint(inst, -0.56, 0.46, 0.46)
        if (key === 'IN') return localPoint(inst, -0.4, 0.46, 0.46)
        const lz = key === 'COM' ? 0 : key === 'NO' ? -0.42 : 0.42
        return localPoint(inst, 0.66, 0.62, lz)
      }
      return null
    }

    // DHT11
    m = t.match(/^DHT11\s*·\s*(VCC|DATA|GND)/i)
    if (m) {
      const inst = find('dht')
      if (inst) {
        const lx = { VCC: -0.25, DATA: 0, GND: 0.25 }[m[1].toUpperCase()]
        return localPoint(inst, lx, 0.34, 0.33)
      }
      return null
    }

    // Servo
    m = t.match(/^Servo\s*·\s*fil\s+(\w+)/i)
    if (m) {
      const inst = find('servo')
      if (inst) {
        const key = m[1].toLowerCase()
        const lz = key === 'brun' ? -0.5 : key === 'rouge' ? -0.44 : -0.38
        return localPoint(inst, 0.86, 0.22, lz)
      }
      return null
    }

    // Photorésistance
    m = t.match(/^LDR\s*·\s*patte\s*([12])/i)
    if (m) {
      const inst = find('ldr')
      if (inst) return localPoint(inst, m[1] === '1' ? -0.18 : 0.18, 0.3, 0)
      return null
    }

    // Récepteur infrarouge
    m = t.match(/^Récepteur IR\s*·\s*(VCC|GND|OUT)/i)
    if (m) {
      const inst = find('ir')
      if (inst) {
        const lx = { OUT: 0.6, GND: 0.72, VCC: 0.84 }[m[1].toUpperCase()]
        return localPoint(inst, lx, 0.42, 0.21)
      }
      return null
    }

    // Moteur
    m = t.match(/^Moteur\s*·\s*fil\s+(rouge|noir)/i)
    if (m) {
      const inst = find('motor')
      if (inst) {
        const lx = m[1].toLowerCase() === 'rouge' ? 0.62 : -0.62
        return localPoint(inst, lx, 0.22, -0.5)
      }
      return null
    }

    // Écran LCD
    m = t.match(/^LCD\s*·\s*broche\s+(\d+)/i)
    if (m) {
      const n = Number(m[1])
      if (n >= 1 && n <= 16) return LCD_PIN(n)
      return null
    }

    // Potentiomètre
    m = t.match(/^Potentiomètre\s*·\s*colonne\s+(\d+)/i)
    if (m) return [colX(Number(m[1]) - 1), 0.32, 0.42]

    return null
  }

  function fallbackEndpoint(text) {
    const t = String(text || '')
    for (const [id, re] of Object.entries(KEYWORD_RE)) {
      if (re.test(t)) {
        if (id === 'lcd') return [LCD_CENTER.x, LCD_CENTER.y, LCD_CENTER.z]
        const inst = find(id)
        if (inst) return [inst.wx, Math.max(0.35, (inst.wy ?? 0) + 0.35), inst.wz]
      }
    }
    const token = t.split(/[\s·(]/)[0] || ''
    if (token) {
      const lower = token.toLowerCase()
      const inst = instances.find((it) => it.id.includes(lower))
      if (inst) return [inst.wx, 0.35, inst.wz]
    }
    return [BB.x, 0.45, BB.z]
  }

  /* ---------- Fils, étape par étape ---------- */

  const wires = []
  steps.forEach((step, stepIndex) => {
    ;(step.wires || []).forEach((wire) => {
      let a = resolveEndpoint(wire.from)
      if (!isFinitePoint(a)) {
        unresolved.push({ step: stepIndex, from: wire.from, missing: 'from' })
        a = fallbackEndpoint(wire.from)
      }
      let b = resolveEndpoint(wire.to)
      if (!isFinitePoint(b)) {
        unresolved.push({ step: stepIndex, to: wire.to, missing: 'to' })
        b = fallbackEndpoint(wire.to)
      }
      const points = wirePoints(a, b)
      if (points.every(isFinitePoint)) {
        wires.push({
          step: stepIndex,
          color: wire.color || 'yellow',
          points,
          from: wire.from,
          to: wire.to,
        })
      }
    })
  })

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
    const inst = instances.find((it) => it.key === part.key)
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
    void inst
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

  return {
    parts,
    wires,
    lcd,
    labels,
    bounds: { min, max },
    arduinoStep,
    breadboardStep,
    unresolved,
  }
}

export { BB, ARDUINO, LCD_CENTER, RAIL, DIG_X, PWR_X, colX }
