// Regroupe les guides des projets du catalogue et fournit un objet guide unifié
// pour l'onglet « Guide de montage 3D » (station météo + 13 montages pas à pas).
import { guidesBases } from './guides-bases.js'
import { guidesCapteurs } from './guides-capteurs.js'
import { guidesIntermediaire } from './guides-intermediaire.js'
import { guideBrasProgrammable } from './guides-intermediaire.js'
import { project as stationProject, projects, partsById } from './data.js'

export const writtenGuides = {
  ...guidesBases,
  ...guidesCapteurs,
  ...guidesIntermediaire,
  'bras-programmable': guideBrasProgrammable,
}

const projectById = Object.fromEntries(projects.map((p) => [p.id, p]))

// Pièces mises en avant sur la carte du guide (on retire les grands classiques).
const GENERIC_PART_IDS = new Set(['uno', 'breadboard', 'wires-mm', 'resistor'])
const SHORT_NAMES = {
  hcsr: 'Capteur HC-SR04',
  seg4: 'Afficheur 4 chiffres',
  chip: 'Circuit 74HC595',
  dht: 'Capteur DHT11',
  ir: 'Récepteur infrarouge',
  motor: 'Moteur + hélice',
  relay: 'Module relais',
  ldr: 'Photorésistance',
}

function summaryFor(projectItem) {
  const names = projectItem.required
    .filter((id) => !GENERIC_PART_IDS.has(id))
    .map((id) => SHORT_NAMES[id] || partsById[id]?.name || id)
  const unique = [...new Set(names)]
  if (unique.length < 3) unique.push('3 résistances 220 Ω')
  return unique.slice(0, 6)
}

export const stationGuide = {
  ...stationProject,
  id: 'station-meteo',
  category: 'Science',
  time: stationProject.duration,
  desc: stationProject.tagline,
  intro: stationProject.tagline,
  utility:
    "Pour surveiller la température et l'humidité d'une pièce sans écran allumé en permanence : la station reste en veille, s'éclaire dès qu'une personne s'approche à moins d'un mètre et indique le confort par code couleur de LED.",
  sceneId: 'station-meteo',
  learn: [
    'Brancher un écran LCD 1602 en mode 4 bits (RS, E, D4 à D7)',
    'Lire la température et l’humidité avec un capteur DHT11',
    'Mesurer une distance avec un capteur à ultrasons HC-SR04',
    'Comparer des mesures à des seuils pour piloter des LED de diagnostic',
  ],
}

const cache = new Map()

export function getGuide(id) {
  if (id === 'station-meteo') return stationGuide
  if (cache.has(id)) return cache.get(id)
  const projectItem = projectById[id]
  const written = writtenGuides[id]
  if (!projectItem || !written) return null
  const guide = {
    ...written,
    id,
    title: projectItem.title,
    category: projectItem.category || 'Projet',
    difficulty: projectItem.difficulty,
    time: projectItem.time,
    duration: projectItem.time,
    desc: projectItem.desc,
    tagline: written.intro,
    parts: projectItem.required.map((partId) => ({ id: partId, qty: 1 })),
    required: projectItem.required,
    partsSummary: summaryFor(projectItem),
    libraries: written.libraries || [],
    steps: written.steps.map((s) => ({ ...s, hud: s.hud || s.title })),
    sceneId: id,
  }
  cache.set(id, guide)
  return guide
}

export const catalogGuides = projects.map((p) => getGuide(p.id)).filter(Boolean)
