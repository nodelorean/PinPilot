// Aide locale de PinPilot : répond aux questions avec les données du guide actif.
// Aucun appel réseau n'est fait ici : tout est calculé dans le navigateur.
// Pour brancher une API plus tard, il suffira de remplacer answerQuestion().
import { project, partsById, wireColors, normalizeText, suggestIdeas } from './data.js'

export const CHAT_SUGGESTIONS = [
  'Quelles pièces faut-il ?',
  'Où brancher le DHT11 ?',
  'Mon écran reste vide',
  'Quelles bibliothèques installer ?',
  'Où en suis-je ?',
]

const SCREEN_CHIPS = ['Les caractères sont étranges', 'Comment régler le contraste ?']
const CODE_CHIPS = ['Le téléversement échoue', 'Quelles bibliothèques installer ?']

// LED de diagnostic de la station météo (guide de référence, 33 étapes).
const STATION_LED_STEPS = {
  verte: { pose: 'led-verte', wire: 'led-verte-fils', pin: 'D5', role: "La LED verte s'allume quand la température est dans la plage de confort (18 à 27 °C)." },
  jaune: { pose: 'led-jaune', wire: 'led-jaune-fils', pin: 'D6', role: "La LED jaune s'allume quand la température sort de la plage de confort (moins de 18 °C ou plus de 27 °C)." },
  rouge: { pose: 'led-rouge', wire: 'led-rouge-fils', pin: 'D13', role: "La LED rouge s'allume quand le DHT11 ne répond pas (erreur de lecture ou de câblage)." },
}

const STOPWORDS = new Set(
  `le la les l un une des de du d au aux a et ou est sont suis es c ca ce cet cette ces mon ma mes ton ta tes son sa ses pour par sur dans en avec sans que qui quoi qu quand comment pourquoi quel quelle quels quelles je j tu il elle on nous vous ils elles me m te t se s ne n pas plus y fait faire faut peux peut dois doit ai as avons avez ont moi toi lui leur leurs mais donc alors si comme tout tous toute toutes bien tres trop peu beaucoup encore deja meme ici voila svp stp please the an is it`.split(
    ' ',
  ),
)

/* ---------- Outils ---------- */

// Texte comparatif : minuscules, sans accents ni ponctuation.
function clean(text) {
  return normalizeText(text)
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const colorLabel = (key) => (wireColors[key]?.label || key).toLowerCase()
const p = (text) => ({ type: 'p', text })
const ul = (items) => ({ type: 'ul', items })
const wireLine = (w) => `${w.from} → ${w.to} (fil ${colorLabel(w.color)})`
const stepLabel = (step) => (step && (step.hud || step.title)) || ''

function mk(blocks, actions = [], chips = []) {
  return { blocks, actions: actions.filter(Boolean), chips }
}

/* ---------- Préparation du guide actif ---------- */

const GUIDE_CACHE = new WeakMap()

function prepareGuide(raw) {
  const src = raw && typeof raw === 'object' && Array.isArray(raw.steps) && raw.steps.length ? raw : project
  const cached = GUIDE_CACHE.get(src)
  if (cached) return cached

  const steps = src.steps
  const stepIndex = new Map(steps.map((s, i) => [s.id, i]))

  let parts = []
  if (Array.isArray(src.parts) && src.parts.some((x) => x && typeof x === 'object' && 'id' in x)) {
    parts = src.parts.filter((x) => x && typeof x === 'object' && 'id' in x)
  } else if (Array.isArray(src.required)) {
    parts = src.required.map((id) => ({ id, qty: 1 }))
  }
  if (!parts.length) {
    // Repli : déduit les pièces des étapes (sans les fils).
    const map = new Map()
    steps.forEach((s) => {
      ;(s.parts || []).forEach(({ id, qty }) => {
        if (id === 'wires-mm') return
        map.set(id, Math.max(map.get(id) || 0, qty || 1))
      })
    })
    parts = [...map].map(([id, qty]) => ({ id, qty }))
  }

  const id = src.id || 'station-meteo'
  const libraries = Array.isArray(src.libraries) ? src.libraries : []
  const g = {
    raw: src,
    id,
    isStation: id === 'station-meteo',
    title: src.title || project.title,
    category: typeof src.category === 'string' ? src.category : '',
    difficulty: src.difficulty || 'Intermédiaire',
    duration: src.duration || src.time || '≈ 1 h',
    desc: src.desc || src.tagline || '',
    utility: src.utility || '',
    learn: Array.isArray(src.learn) ? src.learn : [],
    steps,
    stepIndex,
    total: steps.length,
    parts,
    partIds: new Set(parts.map((x) => x.id)),
    libraries,
    code: typeof src.code === 'string' ? src.code : '',
  }
  GUIDE_CACHE.set(src, g)
  return g
}

function hasPart(g, id) {
  if (g.partIds.has(id)) return true
  return g.steps.some((s) => (s.parts || []).some((pt) => pt.id === id))
}

function numOf(g, id) {
  return (g.stepIndex.get(id) ?? -1) + 1
}

function actionFor(g, id, text) {
  const i = g.stepIndex.get(id)
  if (i == null) return null
  const step = g.steps[i]
  return { label: `Étape ${i + 1} · ${text || stepLabel(step)}`, step: id }
}

function stepAction(g, step, i, text) {
  return { label: text || `Ouvrir l'étape ${i + 1}`, step: step.id }
}

function actionsFor(g, ids, texts = {}) {
  return ids.map((id) => actionFor(g, id, texts[id])).filter(Boolean)
}

function firstStepWithPart(g, id) {
  for (let i = 0; i < g.steps.length; i++) {
    if ((g.steps[i].parts || []).some((pt) => pt.id === id)) return i
  }
  return -1
}

function collectWires(g, predicates) {
  const seen = new Set()
  const hits = []
  g.steps.forEach((step, i) => {
    ;(step.wires || []).forEach((w) => {
      const text = `${w.from} ${w.to}`
      if (!predicates.some((fn) => fn(w, text))) return
      const key = `${i}|${w.from}|${w.to}`
      if (seen.has(key)) return
      seen.add(key)
      hits.push({ i, w })
    })
  })
  return hits
}

function uniqueStepIds(g, hits, max = 3) {
  return [...new Set(hits.map(({ i }) => g.steps[i].id))].slice(0, max)
}

function stepReply(g, step, i) {
  const total = g.total
  const blocks = [p(`Étape ${i + 1} sur ${total} — ${step.title}`), p(step.intro)]
  if (step.wires && step.wires.length) blocks.push(ul(step.wires.map(wireLine)))
  if (step.tip) blocks.push(p(`Astuce : ${step.tip}`))
  return mk(blocks, [stepAction(g, step, i, `Ouvrir l'étape ${i + 1}`)], i + 1 < total ? [`Étape ${i + 2}`] : [])
}

function listPartNames(g) {
  const names = g.parts
    .map(({ id, qty }) => {
      const part = partsById[id]
      const name = part ? part.name : id
      return qty > 1 ? `${name} × ${qty}` : name
    })
    .filter(Boolean)
  return names.join(', ')
}

// Première broche Arduino citée dans les fils du guide (pour les exemples de questions).
function examplePin(g) {
  for (const step of g.steps) {
    for (const w of step.wires || []) {
      const m = `${w.from} ${w.to}`.match(/Arduino\s*·\s*(D\d{1,2}|A\d)\b/)
      if (m) return m[1]
    }
  }
  return 'D8'
}

// Suggestions contextuelles selon les composants du guide actif.
function suggestionsFor(g) {
  const out = ['Quelles pièces faut-il ?']
  if (hasPart(g, 'dht')) out.push('Où brancher le DHT11 ?')
  else if (hasPart(g, 'hcsr')) out.push('Où brancher le HC-SR04 ?')
  else if (hasPart(g, 'servo')) out.push('Où brancher le servo ?')
  else if (hasPart(g, 'relay')) out.push('Où brancher le relais ?')
  else if (hasPart(g, 'led-red') || hasPart(g, 'led-green') || hasPart(g, 'led-yellow') || hasPart(g, 'led-blue')) out.push('Où brancher la LED rouge ?')
  else if (hasPart(g, 'seg4')) out.push('Où brancher l’afficheur ?')
  else out.push(`Où va ${examplePin(g)} ?`)
  if (hasPart(g, 'lcd')) out.push('Mon écran reste vide')
  else if (hasPart(g, 'seg4')) out.push('L’afficheur reste vide')
  else if (hasPart(g, 'led-red') || hasPart(g, 'led-green') || hasPart(g, 'led-yellow') || hasPart(g, 'led-blue')) out.push('La LED ne s’allume pas')
  out.push('Quelles bibliothèques installer ?', 'Où en suis-je ?')
  return [...new Set(out)].slice(0, 5)
}

/* ---------- Détecteurs communs à tous les guides ---------- */

function detectStepNumber(flat, g) {
  if (/\b(premiere etape|premier pas|par ou commencer|comment commencer|commencer le montage|demarrer|pour commencer)\b/.test(flat)) {
    return stepReply(g, g.steps[0], 0)
  }
  if (/\b(derniere etape|etape finale|etape de fin)\b/.test(flat)) {
    return stepReply(g, g.steps[g.total - 1], g.total - 1)
  }
  let m = flat.match(/\b(?:etape|step)\s+(\d{1,2})\b/)
  if (!m) m = flat.match(/^(?:la |l )?(\d{1,2})$/)
  if (!m) return null
  const n = Number(m[1])
  if (n < 1 || n > g.total) {
    return mk([p(`Le guide « ${g.title} » compte ${g.total} étapes : il n'y a pas d'étape ${n}.`)], [], ['Où en suis-je ?', 'Étape 1'])
  }
  return stepReply(g, g.steps[n - 1], n - 1)
}

function detectProgress(flat, g, ctx) {
  if (
    !/\b(ou j en suis|ou en suis je|j en suis ou|ma progression|progression|prochaine etape|etape suivante|etape d apres|etape actuelle|etape en cours|c est quoi la suite|la suite)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const current = Math.max(0, Math.min(g.total - 1, Number.isInteger(ctx.stepIndex) ? ctx.stepIndex : 0))
  const step = g.steps[current]
  const done = ctx.validated ? [...ctx.validated].filter((id) => g.stepIndex.has(id)).length : 0
  const blocks = [
    p(`Guide actif : « ${g.title} ».`),
    p(`Tu es à l'étape ${current + 1} sur ${g.total} : ${step.title}.`),
    p(`${done} étape${done > 1 ? 's' : ''} validée${done > 1 ? 's' : ''} sur ${g.total}.`),
  ]
  const actions = [stepAction(g, step, current, `Ouvrir l'étape ${current + 1}`)]
  const next = g.steps[current + 1]
  if (next) {
    blocks.push(p(`La suite, étape ${current + 2} : ${next.title}.`))
    actions.push(stepAction(g, next, current + 1))
  } else {
    blocks.push(p("C'est la dernière étape : il ne reste qu'à tester le montage."))
  }
  return mk(blocks, actions)
}

function detectUtility(flat, g) {
  if (!/\b(a quoi ca sert|utilite|utile|que fait ce projet|c est quoi ce projet|quel est le but|but du projet|objectif|presentation|en bref|resume|de quoi il s agit)\b/.test(flat)) {
    return null
  }
  const blocks = []
  const intro = g.utility || g.desc || g.raw.intro || ''
  blocks.push(p(`« ${g.title} »${g.category ? ` (${g.category})` : ''} : ${intro}`))
  if (g.desc && g.utility) blocks.push(p(g.desc))
  if (g.learn.length) {
    blocks.push(p(`Ce que tu vas apprendre : ${g.learn.join(' ; ')}.`))
  }
  return mk(blocks, [actionFor(g, g.steps[0].id, "Commencer par l'étape 1")], ['Quelles pièces faut-il ?', 'Quelles bibliothèques installer ?'])
}

function detectLearn(flat, g) {
  if (!/\b(qu est ce que j apprends|qu est ce qu on apprend|qu est ce que ca apprend|apprendre|apprentissages?|notions?|competences?|ce que je vais apprendre|ca m apprend quoi|ca m apprend)\b/.test(flat)) {
    return null
  }
  if (!g.learn.length) {
    return mk([p(`Le guide « ${g.title} » ne liste pas d'objectifs d'apprentissage particuliers, mais chaque étape explique ce qu'elle fait.`)], [], suggestionsFor(g))
  }
  return mk(
    [p(`Avec « ${g.title} », tu apprends :`), ul(g.learn.map((item) => String(item)))],
    [actionFor(g, g.steps[0].id, "Commencer par l'étape 1")],
    ['À quoi ça sert ?', 'Quelles pièces faut-il ?'],
  )
}

function detectIdentity(flat, g) {
  const direct = /\b(api|internet|hors ligne|offline|intelligence artificielle|chatgpt|gpt|robot|openai)\b/.test(flat)
  const ia = /\b(une ia|une intelligence|tu es une ia|c est une ia)\b/.test(flat)
  const online = /\b(connecte|connectee|connexion|en ligne)\b/.test(flat) && /\b(tu es|es tu|tu utilise|fonctionne|marche|besoin|sans|avec)\b/.test(flat)
  if (!direct && !ia && !online) return null
  return mk(
    [
      p("Je suis l'aide locale de PinPilot : je réponds à partir des données du guide actif (étapes, broches, pièces, dépannage), directement dans ton navigateur."),
      p("Je n'ai besoin d'aucune connexion ni d'aucun service extérieur. Une version reliée à une API pourra arriver plus tard."),
    ],
    [],
    suggestionsFor(g).slice(0, 3),
  )
}

function detectMeta(flat, g) {
  if (
    !/\b(combien de temps|duree|ca prend combien|combien d etapes|nombre d etapes|combien d etape|difficulte|niveau|difficile|c est long|longtemps|combien de temps ca prend)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const blocks = [
    p(`« ${g.title} » est un montage de niveau ${String(g.difficulty).toLowerCase()}${g.category ? ` (catégorie ${g.category})` : ''}.`),
    p(`Il compte ${g.total} étapes et prend ${g.duration}.`),
  ]
  return mk(blocks, [actionFor(g, g.steps[0].id, "Commencer par l'étape 1")], ['Quelles pièces faut-il ?', 'Où en suis-je ?'])
}

function detectPartsList(flat, g, ctx) {
  if (
    !/\b(quelles pieces|quels composants|quelles sont les pieces|liste (du )?materiel|materiel (necessaire|qu il faut)|combien de pieces|il faut quoi|besoin de quoi|de quoi j ai besoin|de quoi ai je besoin|pieces necessaires|qu est ce qu il faut|que faut il|quels sont les composants)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const items = g.parts.map(({ id, qty }) => {
    const part = partsById[id]
    return `${part ? part.name : id}${qty > 1 ? ` × ${qty}` : ''}`
  })
  const blocks = [p(`Pour « ${g.title} », il faut ${g.parts.length} types de pièces :`), ul(items)]
  if (ctx.owned) {
    const missing = g.parts.filter(({ id }) => !ctx.owned.has(id)).map(({ id }) => partsById[id]?.name || id)
    blocks.push(p(missing.length ? `Dans ton inventaire, il manque : ${missing.join(', ')}.` : 'Tu as toutes ces pièces dans ton inventaire.'))
  }
  return mk(blocks, [{ label: 'Voir mon inventaire', target: 'inventaire' }, actionFor(g, g.steps[0].id, "Commencer par l'étape 1")], ['Où en suis-je ?'])
}

// « Des idées ? », « Que puis-je faire ? » : idées réalisables avec l'inventaire + ce que permet le site.
function detectIdeas(flat, g, ctx) {
  if (
    !/\b(idees?|une idee|des suggestions?|suggestions?|inspire|inspire moi|quoi monter|que monter|qu est ce que je peux (monter|faire|realiser|bricoler|construire)|que puis je (monter|faire|realiser|bricoler|construire)|que peut on (faire|monter|realiser|bricoler|construire)|peux tu (me )?(donner|proposer|suggerer) (des |une )?(idees?|suggestions?)|aide moi a choisir|m aider a choisir|m aide a choisir|ce que le site (permet|sait faire|peut faire)|que peut (faire )?ce site|que peut (faire )?pinpilot|que permet (ce site|pinpilot)|a quoi (sert|sert-il) (ce site|pinpilot))\b/.test(
      flat,
    )
  ) {
    return null
  }
  const owned = ctx.owned instanceof Set ? ctx.owned : null
  const ideas = owned ? suggestIdeas(owned, { activeGuideId: ctx.activeGuideId || g.id, limit: 4 }) : []
  const blocks = []
  const feasible = ideas.filter((it) => it.kind === 'project' && !it.missing.length)
  const others = ideas.filter((it) => !feasible.includes(it))
  if (feasible.length) {
    blocks.push(p('Voici des idées réalisables avec tes pièces :'))
    blocks.push(ul(feasible.map((it) => `${it.label} (${it.time}, ${it.difficulty})`)))
  }
  if (others.length) {
    blocks.push(p('Pour aller plus loin :'))
    blocks.push(
      ul(
        others.map((it) =>
          it.kind === 'idea'
            ? `${it.label} : ${it.hint}`
            : `${it.label} — il manque : ${it.missing.join(', ')}`,
        ),
      ),
    )
  }
  blocks.push(
    p('Onglet « Montages » : clique sur une idée sous « Vérifier une idée » ou sur « Inspire-moi » pour ouvrir un guide 3D. Onglet « Inventaire » : coche ce que tu as sous la main. Onglet « Guide 3D » : suis le montage étape par étape.'),
  )
  return mk(
    blocks,
    [
      { label: 'Voir mon inventaire', target: 'inventaire' },
      { label: 'Voir les montages', target: 'montages' },
    ],
    ['Quelles pièces faut-il ?', 'Où en suis-je ?'],
  )
}

/* ---------- Détecteurs : pièces, LED, broches, signaux ---------- */

const PART_RULES = [
  { id: 'chip', re: /\b74hc595\b|\bregistre\b/ },
  { id: 'seg4', re: /\bafficheur\b|\b7 segments?\b|\b4 chiffres?\b|\bseg4\b/ },
  { id: 'lcd', re: /\blcd\b|\becran\b|\bafficheur\b/ },
  { id: 'dht', re: /\bdht11?\b|\bdht\b/ },
  { id: 'hcsr', re: /\bhc sr04\b|\bhcsr04\b|\bhc sr 04\b|\bhcsr\b|\bultrasons?\b/ },
  { id: 'pot', re: /\bpotentiometre\b|\bpotar\b/ },
  { id: 'servo', re: /\bservo\b|\bservomoteur\b/ },
  { id: 'relay', re: /\brelais?\b|\brelay\b/ },
  { id: 'motor', re: /\bmoteur\b|\bventilateur\b|\bhelice\b/ },
  { id: 'joystick', re: /\bjoystick\b|\bmanette\b/ },
  { id: 'ldr', re: /\bldr\b|\bphotoresistance\b/ },
  { id: 'ir', re: /\binfrarouge\b|\brecepteur ir\b|\btelecommande\b/ },
  { id: 'led-rgb', re: /\brvb\b|\bled rgb\b|\blampe rgb\b/ },
  { id: 'buzzer', re: /\bbuzzer\b|\bsonnerie\b|\bsirene\b|\bbip\b/ },
  { id: 'button', re: /\bbouton\b|\bpoussoir\b/ },
  { id: 'resistor', re: /\bresistances?\b|\b220 ohms?\b|\b220\b/ },
  { id: 'breadboard', re: /\bbreadboard\b|\bplatine\b/ },
  { id: 'uno', re: /\barduino\b|\buno\b/ },
]

const PART_KEYS = {
  chip: { key: '74HC595', wire: /74HC595/ },
  seg4: { key: 'Afficheur', wire: /Afficheur/ },
  lcd: { key: 'LCD', wire: /\bLCD\b/ },
  dht: { key: 'DHT11', wire: /\bDHT11?\b/ },
  hcsr: { key: 'HC-SR04', wire: /\bHC-?SR0?4\b/ },
  pot: { key: 'Potentiomètre', wire: /Potentiom[èe]tre/ },
  servo: { key: 'Servo', wire: /\bServo\b/ },
  relay: { key: 'Module relais', wire: /Module relais/ },
  motor: { key: 'Moteur', wire: /Moteur/ },
  joystick: { key: 'Joystick', wire: /Joystick/ },
  ldr: { key: 'LDR', wire: /\bLDR\b/ },
  ir: { key: 'Récepteur IR', wire: /Récepteur IR/ },
  'led-rgb': { key: 'LED RVB', wire: /LED RVB/ },
  buzzer: { key: 'Buzzer', wire: /Buzzer/ },
  button: { key: 'Bouton', wire: /Bouton/ },
  resistor: { key: 'Résistance', wire: /R[ée]sistance/ },
  breadboard: { key: 'Breadboard', wire: /\bRail\b/ },
  uno: { key: 'Arduino', wire: /\bArduino\b/ },
}

// Pièces réelles du guide correspondant à une famille (ex. buzzer → buzzer-on / buzzer-passive).
function partIdsForFamily(g, family) {
  if (family === 'buzzer') return [...g.partIds].filter((id) => id === 'buzzer-on' || id === 'buzzer-passive' || id === 'buzzer')
  return [family]
}

function guideHasFamily(g, family) {
  if (family === 'led-rgb') return hasPart(g, 'led-rgb')
  if (family === 'button') return hasPart(g, 'button')
  return partIdsForFamily(g, family).some((id) => hasPart(g, id)) || g.steps.some((s) => PART_KEYS[family] && PART_KEYS[family].wire.test((s.wires || []).map((w) => `${w.from} ${w.to}`).join(' ')))
}

function detectPart(flat, g, ctx) {
  const matched = PART_RULES.filter((r) => r.re.test(flat))
  const present = matched.find((r) => guideHasFamily(g, r.id))

  if (!present) {
    if (/\bcapteurs?\b/.test(flat) && !matched.length) {
      const sensors = []
      if (hasPart(g, 'dht')) sensors.push({ id: 'dht', text: 'le DHT11 mesure la température et l’humidité' })
      if (hasPart(g, 'hcsr')) sensors.push({ id: 'hcsr', text: 'le HC-SR04 mesure la distance' })
      if (hasPart(g, 'ldr')) sensors.push({ id: 'ldr', text: 'la photorésistance LDR mesure la lumière' })
      if (hasPart(g, 'ir')) sensors.push({ id: 'ir', text: 'le récepteur infrarouge lit la télécommande' })
      if (hasPart(g, 'joystick')) sensors.push({ id: 'joystick', text: 'le joystick lit deux axes analogiques et un bouton' })
      if (sensors.length) {
        const blocks = [p(`Le montage « ${g.title} » utilise ${sensors.length > 1 ? 'ces capteurs' : 'ce capteur'} :`), ul(sensors.map((s) => s.text + '.'))]
        const actionStep = (id) => {
          const i = firstStepWithWire(g, id)
          return i >= 0 ? actionFor(g, g.steps[i].id) : null
        }
        return mk(blocks, sensors.map((s) => actionStep(s.id)).slice(0, 3), suggestionsFor(g).slice(0, 3))
      }
      return mk(
        [p(`Le guide « ${g.title} » n'utilise pas de capteur.`), p(`Ce montage fonctionne avec : ${listPartNames(g)}.`)],
        [],
        suggestionsFor(g).slice(0, 4),
      )
    }
    if (matched.length) {
      const key = PART_KEYS[matched[0].id]?.key || matched[0].id
      return mk(
        [
          p(`Le guide « ${g.title} » n'utilise pas ${key === 'Afficheur' ? "d'afficheur 7 segments" : key === 'LCD' ? "d'écran LCD" : `de ${key}`}.`),
          p(`Ce montage utilise : ${listPartNames(g)}.`),
        ],
        [],
        suggestionsFor(g).slice(0, 4),
      )
    }
    return null
  }

  // Guide de référence (station météo) : réponses détaillées d'origine.
  if (g.isStation && STATION_PART_INFO[present.id]) {
    return stationPartReply(flat, g, present.id)
  }

  // Réponse générique : description + câblage issu des étapes du guide actif.
  const id = present.id
  const part = partsById[id]
  const info = PART_KEYS[id]
  const ids = partIdsForFamily(g, id)
  const keyLabel = partsById[ids.find((x) => partsById[x])]?.name || info?.key || id
  const poseWords = /\b(poser|pose|placer|place|planter|plante|position|colonne|colonnes|ou mettre|sens)\b/.test(flat)

  const blocks = []
  if (part && part.desc) blocks.push(p(part.desc))
  const hits = directHitsFor(g, id, ids)
  if (poseWords) {
    blocks.push(p(`Dans le guide « ${g.title} », ${keyLabel} se pose et se câble à ces étapes :`))
  } else if (hits.length) {
    blocks.push(p(`Câblage de ${keyLabel} dans le guide « ${g.title} » :`))
  }
  if (hits.length) {
    const shown = hits.slice(0, 7)
    blocks.push(ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
    if (hits.length > shown.length) {
      blocks.push(p(`… et ${hits.length - shown.length} autre${hits.length - shown.length > 1 ? 's' : ''} connexion${hits.length - shown.length > 1 ? 's' : ''}.`))
    }
  }
  if (!blocks.length) blocks.push(p(`Le guide « ${g.title} » utilise ${keyLabel}.`))

  const actionIds = []
  ids.forEach((pid) => {
    const pose = firstStepWithPart(g, pid)
    if (pose >= 0) actionIds.push(g.steps[pose].id)
  })
  hits.slice(0, poseWords ? 1 : 2).forEach(({ i }) => {
    if (!actionIds.includes(g.steps[i].id)) actionIds.push(g.steps[i].id)
  })

  return mk(blocks, actionsFor(g, [...new Set(actionIds)].slice(0, 3)), suggestionsFor(g).slice(0, 3))
}

function directHitsFor(g, family, ids) {
  const info = PART_KEYS[family]
  if (!info) return []
  const hits = collectWires(g, [(w, text) => info.wire.test(text)])
  if (hits.length) return hits
  // Repli : les fils des étapes où la pièce apparaît.
  const stepIdx = new Set()
  g.steps.forEach((s, i) => {
    if ((s.parts || []).some((pt) => ids.includes(pt.id))) stepIdx.add(i)
  })
  const out = []
  stepIdx.forEach((i) => (g.steps[i].wires || []).forEach((w) => out.push({ i, w })))
  return out
}

function firstStepWithWire(g, family) {
  const info = PART_KEYS[family]
  if (!info) return -1
  const step = g.steps.findIndex((s) => (s.wires || []).some((w) => info.wire.test(`${w.from} ${w.to}`)))
  if (step >= 0) return step
  return firstStepWithPart(g, family)
}

/* ---------- Station météo : pièces, LED et pannes dédiées ---------- */

const STATION_PART_INFO = {
  dht: {
    key: 'DHT11',
    note: 'Dans ce projet : VCC → rail + (colonne 19), GND → rail − (colonne 21) et DATA → D2 (colonne 20).',
    wires: ['dht-alim', 'dht-data'],
    all: ['dht-poser', 'dht-alim', 'dht-data'],
    chips: ['« Erreur DHT11 » s’affiche'],
  },
  hcsr: {
    key: 'HC-SR04',
    note: 'Dans ce projet : VCC → rail + (colonne 25), GND → rail − du bas (colonne 28), TRIG → D3 (colonne 26) et ECHO → D4 (colonne 27).',
    wires: ['hcsr-alim', 'hcsr-trig', 'hcsr-echo'],
    all: ['hcsr-poser', 'hcsr-alim', 'hcsr-trig', 'hcsr-echo'],
    chips: ['Distance bloquée à 0'],
  },
  lcd: {
    key: 'LCD',
    note: 'Dans ce projet, l’écran est câblé en mode 4 bits : VSS → rail −, VDD → rail +, V0 → potentiomètre, RW → rail −, A → résistance 220 Ω → rail +, K → rail −, puis RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11 et D7 → D12.',
    wires: null,
    all: ['lcd-poser', 'lcd-alim', 'lcd-v0', 'lcd-rs'],
    chips: SCREEN_CHIPS,
  },
  pot: {
    key: 'Potentiomètre',
    note: 'Dans ce projet, il règle le contraste de l’écran : la patte du milieu va sur V0 (broche 3 de l’écran), les pattes extérieures au rail + et au rail −.',
    wires: ['lcd-v0', 'lcd-pot-rails'],
    all: ['lcd-pot', 'lcd-v0', 'lcd-pot-rails'],
    chips: ['Comment régler le contraste ?'],
  },
  resistor: {
    key: 'Résistance 220 Ω',
    note: 'Dans ce projet, il faut quatre résistances de 220 Ω (rouge, rouge, marron) : une pour le rétroéclairage de l’écran et une par LED.',
    wires: null,
    all: ['lcd-res', 'led-verte-fils'],
    chips: [],
  },
  uno: {
    key: 'Arduino',
    note: 'C’est la carte qui exécute le code et fournit le 5 V. Elle se pose à plat à côté de la breadboard, puis on amène le 5 V et le GND sur les rails.',
    wires: null,
    all: ['preparer', 'alim-5v', 'alim-gnd', 'code'],
    chips: CODE_CHIPS,
  },
  breadboard: {
    key: null,
    note: 'C’est la platine sans soudure du montage : les rails du haut et du bas distribuent le 5 V et la masse, et les composants se plantent dans les colonnes.',
    wires: null,
    all: ['preparer', 'alim-5v'],
    chips: [],
  },
}

function stationPartReply(flat, g, id) {
  const ruleId = id === 'dht' ? 'dht' : id
  const part = partsById[ruleId] || partsById.dht
  const info = STATION_PART_INFO[id]
  if (!part || !info) return null
  const poseWords = /\b(poser|pose|placer|place|planter|plante|position|colonne|colonnes|ou mettre|sens)\b/.test(flat)
  const blocks = [p(part.desc), p(info.note)]

  if (info.wires && !poseWords) {
    const seen = new Set()
    const items = []
    info.wires.forEach((stepId) => {
      const step = g.steps[g.stepIndex.get(stepId)]
      if (!step) return
      step.wires.forEach((w) => {
        if (!`${w.from} ${w.to}`.includes(info.key)) return
        const key = `${stepId}|${w.from}|${w.to}`
        if (seen.has(key)) return
        seen.add(key)
        items.push(`Étape ${numOf(g, stepId)} · ${wireLine(w)}`)
      })
    })
    if (items.length) blocks.push(ul(items))
  }

  const ids = poseWords ? info.all.slice(0, 3) : info.wires || info.all
  return mk(blocks, actionsFor(g, ids.slice(0, 3)), info.chips)
}

function detectLed(flat, g) {
  const hasLed = /\bleds?\b/.test(flat)
  const colors = ['verte', 'jaune', 'rouge'].filter((c) => new RegExp(`\\b${c}s?\\b`).test(flat))
  const ledWords = /\b(allume|s allume|role|sert|signifie|couleur|clignote|eteinte?)\b/.test(flat)
  if (!hasLed && !(colors.length && ledWords)) return null
  if (/\brvb\b/.test(flat) && !g.isStation) return null

  if (g.isStation) return stationLedReply(flat, g, hasLed, colors)
  if (/\brvb\b|\brgb\b/.test(flat)) return null

  // Guide générique : LEDs réellement présentes dans le montage.
  const ledIds = [
    { word: 'verte', id: 'led-green', re: /\bverte?s?\b/ },
    { word: 'jaune', id: 'led-yellow', re: /\bjaunes?\b/ },
    { word: 'rouge', id: 'led-red', re: /\brouges?\b/ },
    { word: 'bleue', id: 'led-blue', re: /\bbleues?\b|\bbleus?\b/ },
  ].filter((l) => hasPart(g, l.id))

  if (!ledIds.length) {
    if (!hasLed && !colors.length) return null
    // Lampe RVB seule : on laisse le détecteur de pièce répondre.
    if (hasPart(g, 'led-rgb') && hasLed) return detectPart(`${flat} rvb`, g, {})
    return mk(
      [p(`Le guide « ${g.title} » n'utilise pas de LED.`), p(`Ce montage utilise : ${listPartNames(g)}.`)],
      [],
      suggestionsFor(g).slice(0, 4),
    )
  }

  return genericLedReply(flat, g)
}

function genericLedReply(flat, g) {
  const asked = [
    { word: 'verte', id: 'led-green', re: /\bverte?s?\b/ },
    { word: 'jaune', id: 'led-yellow', re: /\bjaunes?\b/ },
    { word: 'rouge', id: 'led-red', re: /\brouges?\b/ },
    { word: 'bleue', id: 'led-blue', re: /\bbleues?\b|\bbleus?\b/ },
  ].filter((l) => l.re.test(flat))
  const guideLeds = [
    { word: 'verte', id: 'led-green' },
    { word: 'jaune', id: 'led-yellow' },
    { word: 'rouge', id: 'led-red' },
    { word: 'bleue', id: 'led-blue' },
  ].filter((l) => hasPart(g, l.id))

  const known = new Set(guideLeds.map((l) => l.id))
  const missingAsked = asked.find((l) => !known.has(l.id))
  if (missingAsked && !asked.some((l) => known.has(l.id))) {
    return mk(
      [
        p(`Le guide « ${g.title} » n'utilise pas de LED ${missingAsked.word}.`),
        p(`LED du montage : ${guideLeds.map((l) => l.word).join(', ')}.`),
      ],
      [],
      suggestionsFor(g).slice(0, 4),
    )
  }

  const targets = asked.some((l) => known.has(l.id)) ? guideLeds.filter((l) => asked.some((a) => a.id === l.id)) : guideLeds
  const blocks = []
  const allHits = []
  const actionIds = []

  blocks.push(
    p(
      "Une LED se branche dans un seul sens : l'anode (patte longue) du côté de la résistance 220 Ω, la cathode (patte courte) vers le rail −. Vérifie aussi que le fil de la broche Arduino est bien enfoncé.",
    ),
  )

  targets.forEach((led) => {
    const rx = new RegExp(`LED ${led.word}`, 'i')
    const hits = collectWires(g, [(w, text) => rx.test(text)])
    hits.slice(0, 4).forEach((h) => allHits.push(h))
    const pose = firstStepWithPart(g, led.id)
    if (pose >= 0) actionIds.push(g.steps[pose].id)
    hits.slice(0, 2).forEach(({ i }) => actionIds.push(g.steps[i].id))
    if (!hits.length) {
      const stepIdx = g.steps.findIndex((s) => (s.parts || []).some((pt) => pt.id === led.id))
      if (stepIdx >= 0 && (g.steps[stepIdx].wires || []).length) {
        g.steps[stepIdx].wires.forEach((w) => allHits.push({ i: stepIdx, w }))
        actionIds.push(g.steps[stepIdx].id)
      }
    }
  })

  const seen = new Set()
  const shown = allHits.filter(({ i, w }) => {
    const key = `${i}|${w.from}|${w.to}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (shown.length) {
    blocks.push(p('Câblage dans le guide :'))
    blocks.push(ul(shown.slice(0, 6).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  }
  return mk(blocks, actionsFor(g, [...new Set(actionIds)].slice(0, 3)), suggestionsFor(g).slice(0, 3))
}

function stationLedReply(flat, g, hasLed, colors) {
  const wiringWords = /\b(brancher|branche|connecter|relier|cabler|cable|fil|fils|broche|ou va|ou se trouve|resistance|anode|cathode|patte|colonne)\b/.test(flat)
  const poseWords = /\b(poser|pose|placer|place|planter|plante|position|sens|ou mettre)\b/.test(flat)

  if (hasLed && colors.length !== 1) {
    const blocks = [
      p('Les trois LED donnent l’état du montage en un coup d’œil :'),
      ul([
        'Verte (D5) : température entre 18 et 27 °C.',
        'Jaune (D6) : température hors de la plage de confort (moins de 18 °C ou plus de 27 °C).',
        'Rouge (D13) : le DHT11 ne répond pas.',
      ]),
      p('Chacune est montée avec une résistance 220 Ω : broche Arduino → résistance → anode (patte longue), puis cathode (patte courte) → rail − du bas.'),
    ]
    return mk(blocks, actionsFor(g, ['led-verte-fils', 'led-jaune-fils', 'led-rouge-fils']))
  }
  if (colors.length !== 1) return null

  const color = colors[0]
  const info = STATION_LED_STEPS[color]
  const wired = g.steps[g.stepIndex.get(info.wire)]
  const blocks = [p(info.role)]
  blocks.push(p(`Câblage : broche ${info.pin} → résistance 220 Ω → anode (patte longue), cathode (patte courte) → rail − du bas.`))
  if (wiringWords || !poseWords) blocks.push(ul(wired.wires.map(wireLine)))
  const ids = poseWords ? [info.pose, info.wire] : [info.wire, info.pose]
  return mk(blocks, actionsFor(g, ids), color === 'rouge' ? ['La LED rouge reste allumée'] : [])
}

/* ---------- Détecteurs : pannes et dépannage ---------- */

const GENERIC_SYMPTOM =
  /\b(marche pas|marche plus|ne marche pas|ne marche plus|fonctionne pas|ne fonctionne pas|fonctionne plus|probleme|souci|panne|bloque|bloquee)\b/

function detectCurated(flat, g, ctx) {
  if (g.isStation) return stationCurated(flat, g)
  return genericCurated(flat, g, ctx)
}

function noScreenReply(g, what = 'écran') {
  const blocks = [
    p(`Le guide « ${g.title} » n'utilise pas d'${what === 'écran' ? 'écran LCD' : 'afficheur de ce type'}.`),
    p(`Ce montage fonctionne avec : ${listPartNames(g)}.`),
    p('Dis-moi plutôt quel composant ou quelle étape te pose problème.'),
  ]
  return mk(blocks, [], suggestionsFor(g).slice(0, 4))
}

function genericLcdReply(g, kind) {
  const lcdWires = collectWires(g, [(w, text) => /\bLCD\b/.test(text)])
  const potWires = collectWires(g, [(w, text) => /Potentiom|V0\b/i.test(text) || (/LCD/.test(text) && /\(V0\)/.test(text))])
  const hits = kind === 'screen' || kind === 'contrast' ? [...new Map([...potWires, ...lcdWires].map((h) => [`${h.i}|${h.w.from}|${h.w.to}`, h])).values()] : lcdWires
  const blocks = []
  if (kind === 'screen') {
    blocks.push(p("Écran allumé mais vide : c'est presque toujours le contraste. Tourne doucement la vis du potentiomètre jusqu'à voir des rectangles sombres."))
    blocks.push(p('Toujours rien ? Vérifie l’alimentation de l’écran, puis chaque fil du bus de données :'))
  } else if (kind === 'contrast') {
    blocks.push(p('Le contraste de l’écran LCD se règle avec la petite vis du potentiomètre. Le fil V0 relie la broche 3 de l’écran à la patte du milieu du potentiomètre ; les pattes extérieures vont au 5 V et à la masse.'))
  } else if (kind === 'backlight') {
    blocks.push(p("Rétroéclairage faible ou éteint : vérifie l’alimentation des broches A et K de l’écran (A passe par une résistance 220 Ω vers le rail +, K vers le rail −)."))
  } else {
    blocks.push(p('Des caractères étranges, des blocs ou un texte illisible viennent presque toujours d’un fil du bus décalé.'))
    blocks.push(p('Relis l’ordre des fils de données de l’écran, vérifie que RW est bien à la masse, puis appuie sur le bouton reset de l’Arduino.'))
  }
  if (hits.length) {
    blocks.push(ul(hits.slice(0, 7).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  }
  const stepIds = uniqueStepIds(g, hits, 3)
  const pose = firstStepWithPart(g, 'lcd')
  if (pose >= 0 && !stepIds.includes(g.steps[pose].id)) stepIds.unshift(g.steps[pose].id)
  const actions = stepIds.slice(0, 3).map((id) => actionFor(g, id))
  if (kind === 'garbled' || kind === 'contrast') return mk(blocks, actions, SCREEN_CHIPS)
  return mk(blocks, actions)
}

function genericSegReply(g, kind) {
  const hits = collectWires(g, [(w, text) => /Afficheur|74HC595/.test(text)])
  const blocks = []
  if (kind === 'screen') {
    blocks.push(p("Afficheur 7 segments éteint ou sans chiffre : l’afficheur est piloté par le circuit 74HC595. Vérifie son alimentation (VCC, GND, MR et OE), les trois fils de commande du 74HC595 et les quatre fils des chiffres."))
  } else if (kind === 'contrast') {
    blocks.push(p("Ce montage utilise un afficheur 7 segments : il n’a pas de contraste à régler comme un écran LCD. Si les chiffres sont faibles ou absents, vérifie plutôt le câblage des segments (Q0 à Q7) et l’alimentation de l’afficheur."))
  } else {
    blocks.push(p("Segments manquants, chiffres bizarres ou afficheur qui clignote : vérifie les huit fils Q0 à Q7 vers les segments, les quatre fils des chiffres et les résistances 220 Ω."))
  }
  if (hits.length) blocks.push(ul(hits.slice(0, 8).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  const stepIds = uniqueStepIds(g, hits, 3)
  const actions = stepIds.map((id) => actionFor(g, id))
  const chips = ['L’afficheur reste éteint', ...suggestionsFor(g).slice(0, 2)]
  return mk(blocks, actions, [...new Set(chips)])
}

function uploadReply(g) {
  const blocks = [
    p('Si le téléversement échoue : vérifie le câble USB, choisis la carte Arduino Uno et le bon port dans Outils → Port, ferme le moniteur série puis réessaie.'),
  ]
  const libs = g.libraries
  if (!libs.length) {
    blocks.push(p('Ce guide n’utilise aucune bibliothèque à installer : le code compile directement dans l’IDE Arduino.'))
  } else {
    libs.forEach((l) => {
      const name = l.name || ''
      if (l.builtin) {
        blocks.push(p(`« ${name} » est incluse dans l’IDE Arduino : rien à installer.`))
      } else if (/dht/i.test(name)) {
        blocks.push(p('Erreur « DHT.h: No such file or directory » : la bibliothèque DHT n’est pas installée. Dans l’IDE Arduino, va dans Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « DHT sensor library » (Adafruit) et installe-la avec sa dépendance Adafruit Unified Sensor.'))
      } else {
        blocks.push(p(`Pour installer « ${name} » : dans l’IDE Arduino, ouvre Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « ${name} » puis clique sur Installer.`))
      }
    })
  }
  const actions = [actionFor(g, 'code', 'Installer les bibliothèques et téléverser'), { label: 'Voir le code Arduino', target: 'code' }]
  return mk(blocks, actions, CODE_CHIPS)
}

function genericDhtReply(flat, g) {
  const hits = collectWires(g, [(w, text) => /\bDHT11?\b/i.test(text)])
  const blocks = []
  if (/\bnan\b|erreur|faux|fausse|sautent?|saute|bizarr|muet|repond pas|repond plus/i.test(flat) || GENERIC_SYMPTOM.test(flat)) {
    blocks.push(p('« Erreur DHT11 » ou « NaN » s’affiche quand l’Arduino ne lit pas le capteur. Vérifie son alimentation (VCC → rail +, GND → rail −) et le fil DATA vers la broche Arduino :'))
  } else {
    blocks.push(p('Voici le câblage du DHT11 dans ce guide :'))
  }
  if (hits.length) {
    blocks.push(ul(hits.slice(0, 5).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  }
  blocks.push(p('Attends 2 secondes après le rebranchement. Si les valeurs sautent, éloigne le DHT11 du câble USB.'))
  const stepIds = uniqueStepIds(g, hits, 3)
  const pose = firstStepWithPart(g, 'dht')
  if (pose >= 0 && !stepIds.includes(g.steps[pose].id)) stepIds.push(g.steps[pose].id)
  return mk(blocks, stepIds.map((id) => actionFor(g, id)))
}

function genericHcsrReply(flat, g) {
  const hits = collectWires(g, [(w, text) => /\bHC-?SR0?4\b/i.test(text)])
  const blocks = [
    p('Mesures à 0, qui sautent ou détection absente : vérifie d’abord l’alimentation et les deux fils de signal du HC-SR04 :'),
  ]
  if (hits.length) blocks.push(ul(hits.slice(0, 5).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  blocks.push(p('Vise ensuite un objet plat à 30–50 cm, bien en face des deux cylindres du capteur.'))
  const stepIds = uniqueStepIds(g, hits, 3)
  const pose = firstStepWithPart(g, 'hcsr')
  if (pose >= 0 && !stepIds.includes(g.steps[pose].id)) stepIds.push(g.steps[pose].id)
  return mk(blocks, stepIds.map((id) => actionFor(g, id)))
}

function genericCurated(flat, g, ctx) {
  const has = (re) => re.test(flat)
  const hasLed = has(/\bleds?\b/)
  const hasLcd = hasPart(g, 'lcd')
  const hasSeg = hasPart(g, 'seg4')
  const hasDht = hasPart(g, 'dht')
  const hasHcsr = hasPart(g, 'hcsr')
  const hasAnyLed = ['led-red', 'led-green', 'led-yellow', 'led-blue', 'led-rgb'].some((id) => hasPart(g, id))

  // 1. Écran / afficheur : vide, contraste, rétroéclairage.
  const screenTopic = has(/\b(ecran|lcd|afficheur|affichage)\b/)
  const screenEmpty =
    has(/\b(rien ne s affiche|rien s affiche|aucun texte|pas de texte|ecran (reste |est )?vide|lcd (reste |est )?vide|ecran noir|ecran blanc|pas d affichage|aucun affichage|n affiche rien|affiche rien|n affiche pas|s affiche pas|affiche pas)\b/) ||
    (screenTopic && has(/\b(vide|blanc|noir|rien|aucun|aucun caractere)\b/)) ||
    (screenTopic && GENERIC_SYMPTOM.test(flat) && !hasLed)
  if (screenEmpty) {
    if (hasLcd) return genericLcdReply(g, 'screen')
    if (hasSeg) return genericSegReply(g, 'screen')
    return noScreenReply(g, 'écran')
  }

  if (has(/\b(retroeclairage|backlight)\b/) && (GENERIC_SYMPTOM.test(flat) || has(/\b(faible|eteint|eteinte|allume plus|s allume pas|sans|pas de|lumiere)\b/))) {
    if (hasLcd) return genericLcdReply(g, 'backlight')
    return noScreenReply(g, 'écran')
  }

  const contrasteTopic =
    has(/\bcontraste\b/) ||
    (has(/\b(potentiometre|potar|vis)\b/) && has(/\b(regler|reglage|tourner|fait rien|aucun effet|marche pas|flou|illisible|probleme)\b/))
  if (contrasteTopic) {
    if (hasLcd) return genericLcdReply(g, 'contrast')
    if (hasSeg) return genericSegReply(g, 'contrast')
    return noScreenReply(g, 'écran')
  }

  // 2. LED éteinte ou qui ne s'allume pas.
  const ledSymptom =
    hasLed &&
    has(/\b(eteinte?s?|s allume pas|s allument pas|ne s allume|ne s allument|allume jamais|allument jamais|reste eteinte?|restent eteintes?|pas de lumiere|aucune lumiere|s allume plus|s allument plus)\b/)
  if (ledSymptom && !has(/\brvb\b/)) {
    if (!hasAnyLed) {
      return mk([p(`Le guide « ${g.title} » n'utilise pas de LED.`), p(`Ce montage fonctionne avec : ${listPartNames(g)}.`)], [], suggestionsFor(g).slice(0, 4))
    }
    return genericLedReply(flat, g)
  }

  // 3. Téléversement, compilation, port série.
  const uploadTopic =
    has(/\b(televers\w*|upload\w*|dht h|no such file|port (com|usb|serie)|mauvais port|compil\w*)\b/) ||
    (has(/\b(erreur|echoue|echouer|marche pas)\b/) && has(/\b(arduino|ide|code|programme|port)\b/))
  if (uploadTopic) return uploadReply(g)

  // 4. DHT11 : valeurs fausses, « NaN », capteur muet.
  const dhtTopic = has(/\b(dht11?|temperature|humidite|nan)\b/) || (hasLed && has(/\brouge\b/) && has(/\b(reste|toujours|permanence|allumee|clignote|allume)\b/))
  const dhtSymptom =
    has(/\b(nan|erreur|faux|fausse|sautent?|saute|bizarr\w*|muet|chauffe|repond pas|repond plus|reste allumee?|allumee? (en permanence|toujours|tout le temps)|en permanence|toujours allumee?|initialisation|reste sur|clignote)\b/) ||
    (GENERIC_SYMPTOM.test(flat) && !has(/\b(hcsr|ultrason|distance|presence|ecran|lcd|afficheur|televers|bibliotheque)\b/))
  if (hasDht && dhtTopic && dhtSymptom && !has(/\b(ecran|lcd|afficheur)\b/)) return genericDhtReply(flat, g)

  // 5. HC-SR04 : distance à 0, mesures qui sautent.
  if (hasHcsr) {
    const distTopic = has(/\b(hcsr|hc sr04|hc sr 04|hcsr04|ultrasons?|distance|presence|detecteur|veille)\b/)
    const distSymptom =
      has(
        /\b(reste en veille|reste sur en veille|bloquee? (en veille|a 0|sur 0)|reste a 0|reste 0|reste sur 0|toujours 0|affiche 0|0 cm|ne change (pas|jamais)|change pas|saute|saute sans raison|detecte (rien|pas|plus)|aucune detection|mesure (pas|fausse|bizarre))\b/,
      ) || (GENERIC_SYMPTOM.test(flat) && !has(/\b(dht|temperature|ecran|lcd|televers|bibliotheque)\b/))
    if (distTopic && distSymptom) return genericHcsrReply(flat, g)
  }

  // 6. Caractères étranges / blocs / texte illisible sur un écran.
  if (has(/\b(caracteres? etranges?|etranges?|blocs?|illisible|brouill\w*|gribouillis|symboles? bizarres?|texte etrange)\b/)) {
    if (hasLcd) return genericLcdReply(g, 'garbled')
    if (hasSeg) return genericSegReply(g, 'garbled')
    return null
  }

  return null
}

function stationCurated(flat, g) {
  const has = (re) => re.test(flat)
  const hasLed = has(/\bleds?\b/)

  // 1. Écran allumé mais vide / rien ne s'affiche.
  const screenEmpty =
    has(
      /\b(rien ne s affiche|rien s affiche|aucun texte|pas de texte|ecran (reste |est )?vide|lcd (reste |est )?vide|ecran noir|ecran blanc|pas d affichage|aucun affichage|n affiche rien|affiche rien|n affiche pas|s affiche pas|affiche pas)\b/,
    ) ||
    (has(/\b(ecran|lcd|afficheur)\b/) && has(/\b(vide|blanc|noir|rien|aucun|aucun caractere)\b/)) ||
    (has(/\b(ecran|lcd|afficheur)\b/) && GENERIC_SYMPTOM.test(flat) && !hasLed)
  if (screenEmpty) {
    return mk(
      [
        p(
          `Écran allumé mais vide : c'est presque toujours le contraste. Tourne doucement la vis du potentiomètre jusqu'à voir des rectangles sombres (étape ${numOf(g, 'lcd-v0')}, fil V0 jaune).`,
        ),
        p('Toujours rien ? Vérifie dans l’ordre :'),
        ul([
          `l’alimentation : VSS (broche 1) → rail − et VDD (broche 2) → rail + (étape ${numOf(g, 'lcd-alim')}) ;`,
          `RW (broche 5) → rail − (étape ${numOf(g, 'lcd-rw')}) ;`,
          `le bus de données : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12 (étapes ${numOf(g, 'lcd-rs')} à ${numOf(g, 'lcd-d7')}).`,
        ]),
        p(
          `Pas de rétroéclairage du tout ? Vérifie A (broche 15) → résistance 220 Ω → rail +, et K (broche 16) → rail − (étapes ${numOf(g, 'lcd-res')} à ${numOf(g, 'lcd-k')}).`,
        ),
      ],
      [actionFor(g, 'lcd-v0', 'Régler le contraste'), actionFor(g, 'lcd-alim', "Vérifier l'alimentation"), actionFor(g, 'lcd-rs', 'Vérifier le bus de données')],
      SCREEN_CHIPS,
    )
  }

  // 2. Rétroéclairage faible ou éteint.
  if (has(/\b(retroeclairage|backlight)\b/) && (GENERIC_SYMPTOM.test(flat) || has(/\b(faible|eteint|eteinte|allume plus|s allume pas|sans|pas de|lumiere)\b/))) {
    return mk(
      [
        p('Rétroéclairage faible ou éteint : vérifie qu’il passe bien par la résistance 220 Ω (rouge, rouge, marron), et pas directement sur le 5 V.'),
        ul([
          `A (broche 15) → résistance 220 Ω → rail + du bas, colonne 16 (étape ${numOf(g, 'lcd-a')}).`,
          `Résistance plantée en colonne 16, juste à droite de la broche 1 de l’écran (étape ${numOf(g, 'lcd-res')}).`,
          `K (broche 16) → rail − du haut, colonne 8 (étape ${numOf(g, 'lcd-k')}).`,
        ]),
      ],
      [actionFor(g, 'lcd-res', 'Vérifier la résistance 220 Ω'), actionFor(g, 'lcd-a', 'Vérifier A → résistance → rail +'), actionFor(g, 'lcd-k', 'Vérifier K → rail −')],
    )
  }

  // 3. LED éteinte ou qui ne s'allume pas.
  const ledSymptom =
    hasLed &&
    has(
      /\b(eteinte?s?|s allume pas|s allument pas|ne s allume|ne s allument|allume jamais|allument jamais|reste eteinte?|restent eteintes?|pas de lumiere|aucune lumiere|s allume plus|s allument plus)\b/,
    )
  if (ledSymptom) {
    const colors = ['verte', 'jaune', 'rouge'].filter((c) => new RegExp(`\\b${c}s?\\b`).test(flat))
    if (colors.length === 1) {
      const info = STATION_LED_STEPS[colors[0]]
      const wired = g.steps[g.stepIndex.get(info.wire)].wires
      return mk(
        [
          p(info.role),
          p(
            `Si elle ne s'allume pas : vérifie son sens (patte longue, anode, du côté de la résistance ; patte courte, cathode, vers le rail − du bas), la résistance 220 Ω (rouge, rouge, marron) et le fil de la broche ${info.pin}, bien enfoncé.`,
          ),
          p('Câblage attendu :'),
          ul(wired.map(wireLine)),
        ],
        [actionFor(g, info.wire, `Câblage de la LED ${colors[0]}`), actionFor(g, info.pose, `Poser la LED ${colors[0]}`)],
      )
    }
    return mk(
      [
        p(
          "Une LED ne s'allume que dans un bon sens : patte longue (anode) du côté de la résistance, patte courte (cathode) vers le rail − du bas. Vérifie aussi que la résistance est une 220 Ω (rouge, rouge, marron) et que le fil de la broche est bien enfoncé : D5 pour la verte, D6 pour la jaune, D13 pour la rouge.",
        ),
        p('Verte et jaune ne s’allument que quand une présence est détectée : passe ta main devant le HC-SR04 pour les tester. La rouge s’allume quand le DHT11 ne répond pas.'),
      ],
      actionsFor(g, ['led-verte-fils', 'led-jaune-fils', 'led-rouge-fils']),
    )
  }

  // 4. Téléversement et bibliothèques manquantes.
  const uploadTopic =
    has(/\b(televers\w*|upload\w*|dht h|no such file|port (com|usb|serie)|mauvais port|compil\w*)\b/) ||
    (has(/\b(erreur|echoue|echouer|marche pas)\b/) && has(/\b(arduino|ide|code|programme|port)\b/))
  if (uploadTopic) return uploadReply(g)

  // 5. DHT11 : NaN, « Erreur DHT11 », LED rouge allumée, valeurs fausses.
  const dhtTopic =
    has(/\b(dht11|dht|temperature|humidite|nan)\b/) ||
    (hasLed && has(/\brouge\b/) && has(/\b(reste|toujours|permanence|allumee|clignote|allume)\b/))
  const dhtSymptom =
    has(/\b(nan|erreur|faux|fausse|sautent?|saute|bizarr\w*|muet|chauffe|repond pas|repond plus|reste allumee?|allumee? (en permanence|toujours|tout le temps)|en permanence|toujours allumee?|initialisation|reste sur|clignote)\b/) ||
    (GENERIC_SYMPTOM.test(flat) && !has(/\b(hcsr|ultrason|distance|presence|ecran|lcd|televers|bibliotheque)\b/))
  if (dhtTopic && dhtSymptom && !has(/\b(ecran|lcd|afficheur)\b/)) {
    const blocks = []
    if (has(/\brouge\b/)) {
      blocks.push(p("La LED rouge s'allume normalement quand le DHT11 ne répond pas : ce n'est pas une panne de la LED."))
    }
    blocks.push(
      p(
        '« Erreur DHT11 » ou « NaN » s’affiche quand l’Arduino ne lit pas le capteur. Vérifie DATA (S, colonne 20) → D2 (fil jaune), VCC → rail + (colonne 19, fil rouge) et GND → rail − (colonne 21, fil noir).',
      ),
      p('Attends 2 secondes après le rebranchement. Si les valeurs sautent, éloigne le DHT11 du câble USB.'),
    )
    return mk(blocks, [actionFor(g, 'dht-data', 'Vérifier DATA → D2'), actionFor(g, 'dht-alim', 'Vérifier VCC et GND')])
  }

  // 6. HC-SR04 : distance à 0, écran bloqué sur « En veille ».
  const distTopic = has(/\b(hcsr|hc sr04|hc sr 04|hcsr04|ultrasons?|distance|presence|detecteur|veille)\b/)
  const distSymptom =
    has(
      /\b(reste en veille|reste sur en veille|bloquee? (en veille|a 0|sur 0)|reste a 0|reste 0|reste sur 0|toujours 0|affiche 0|0 cm|ne change (pas|jamais)|change pas|saute|saute sans raison|detecte (rien|pas|plus)|aucune detection|mesure (pas|fausse|bizarre))\b/,
    ) || (GENERIC_SYMPTOM.test(flat) && !has(/\b(dht|temperature|ecran|lcd|televers|bibliotheque)\b/))
  if (distTopic && distSymptom) {
    return mk(
      [
        p('Distance à 0, mesures qui sautent ou écran bloqué sur « En veille » : vérifie d’abord l’alimentation et les deux fils de signal du HC-SR04.'),
        ul([
          `VCC → rail + du haut, colonne 25 (fil rouge), et GND → rail − du bas, colonne 28 (fil noir) (étape ${numOf(g, 'hcsr-alim')}).`,
          'TRIG (colonne 26) → D3 (fil jaune).',
          'ECHO (colonne 27) → D4 (fil bleu).',
        ]),
        p('Vise ensuite un objet plat à 30–50 cm, bien en face des deux cylindres : le capteur détecte une présence à moins d’un mètre.'),
      ],
      [actionFor(g, 'hcsr-alim', 'Vérifier VCC et GND'), actionFor(g, 'hcsr-trig', 'Vérifier TRIG → D3'), actionFor(g, 'hcsr-echo', 'Vérifier ECHO → D4')],
    )
  }

  // 7. Contraste et potentiomètre.
  const contrasteTopic =
    has(/\bcontraste\b/) ||
    (has(/\b(potentiometre|potar|vis)\b/) && has(/\b(regler|reglage|tourner|fait rien|aucun effet|marche pas|flou|illisible|probleme)\b/))
  if (contrasteTopic) {
    return mk(
      [
        p('Le contraste se règle avec la petite vis du potentiomètre 10 kΩ (boîtier bleu, colonnes 1 à 3 de la breadboard).'),
        p(
          `Le fil jaune relie V0 (broche 3 de l’écran) à la patte du milieu, colonne 2 (étape ${numOf(g, 'lcd-v0')}). Les deux pattes extérieures vont au rail + (colonne 1) et au rail − (colonne 3) (étape ${numOf(g, 'lcd-pot-rails')}).`,
        ),
        p('Tourne la vis doucement jusqu’à voir des rectangles sombres, puis des caractères nets.'),
      ],
      [actionFor(g, 'lcd-v0', 'Régler le contraste (V0)'), actionFor(g, 'lcd-pot-rails', 'Relier le potentiomètre aux rails'), actionFor(g, 'lcd-pot', 'Poser le potentiomètre')],
      SCREEN_CHIPS,
    )
  }

  // 8. Caractères étranges, blocs, texte illisible.
  if (has(/\b(caracteres? etranges?|etranges?|blocs?|illisible|brouill\w*|gribouillis|symboles? bizarres?|texte etrange|clignote|clignotent)\b/)) {
    return mk(
      [
        p('Des caractères étranges, des blocs ou un texte illisible viennent presque toujours d’un fil du bus décalé.'),
        p('Relis l’ordre : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12. Vérifie aussi que RW (broche 5) est bien à la masse, puis appuie sur le bouton reset de l’Arduino.'),
      ],
      [actionFor(g, 'lcd-rs', 'Relire le bus (RS → D7)'), actionFor(g, 'lcd-d7', 'Dernier fil du bus (D7 → D12)'), actionFor(g, 'lcd-rw', 'Vérifier RW à la masse')],
    )
  }

  return null
}

/* ---------- Test, code, broches, signaux, couleur, pannes ---------- */

function detectTest(flat, g) {
  if (!/\b(tester|test|mettre sous tension|verifier le montage|allumer la station|allumer le montage)\b/.test(flat)) return null
  if (/\b(led|ecran|lcd|dht|hcsr|capteur|potentiometre|resistance|fil|bibliotheque|code|televers|contraste)\b/.test(flat)) return null
  if (g.isStation) {
    const i = g.stepIndex.get('test')
    if (i == null) return null
    return stepReply(g, g.steps[i], i)
  }
  let i = g.stepIndex.get('test')
  if (i == null) {
    i = g.steps.findIndex((s) => /\b(test|tester|essai|verifier|vérifier)\b/i.test(`${s.title} ${s.hud || ''}`) && !/idee|inventaire/i.test(s.title))
  }
  if (i == null || i < 0) return null
  return stepReply(g, g.steps[i], i)
}

function detectCode(flat, g) {
  if (
    !/\b(bibliotheques?|librairies?|dht sensor|liquidcrystal|unified sensor|ide arduino|code source|le code|code arduino|copier le code|programme|mon code|du code)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const libs = g.libraries
  const blocks = []
  if (!libs.length) {
    blocks.push(p(`Le code du guide « ${g.title} » n’utilise aucune bibliothèque à installer : il tient dans le cœur d’Arduino.`))
    blocks.push(p('Le code complet et commenté est dans la carte « Code Arduino complet », plus bas dans le guide : tu peux le copier en un clic.'))
  } else {
    blocks.push(p(`Le code utilise ${libs.length} bibliothèque${libs.length > 1 ? 's' : ''} :`))
    blocks.push(ul(libs.map((l) => `${l.name} — ${l.by}${l.builtin ? ' (incluse dans l’IDE)' : ''}`)))
    libs.forEach((l) => {
      if (l.builtin) return
      if (/dht/i.test(l.name || '')) {
        blocks.push(
          "Pour installer « DHT sensor library » : dans l'IDE Arduino, ouvre Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « DHT sensor library » (Adafruit) et clique sur Installer. Adafruit Unified Sensor s'installe avec.",
        )
      } else {
        blocks.push(`Pour installer « ${l.name} » : dans l’IDE Arduino, ouvre Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « ${l.name} » puis clique sur Installer.`)
      }
    })
    blocks.push(p('Le code complet et commenté est dans la carte « Code Arduino complet », plus bas dans le guide : tu peux le copier en un clic.'))
  }
  const actions = [{ label: 'Voir le code Arduino', target: 'code' }, actionFor(g, 'code', 'Installer les bibliothèques et téléverser')]
  return mk(blocks, actions, CODE_CHIPS)
}

function detectPins(flat, g) {
  const dNums = [...new Set([...flat.matchAll(/\bd(\d{1,2})\b/g)].map((m) => Number(m[1])))]
  const brocheNums = [...new Set([...flat.matchAll(/\bbroches?\s+(\d{1,2})\b/g)].map((m) => Number(m[1])))]
  if (!dNums.length && !brocheNums.length) return null

  const hasLcd = hasPart(g, 'lcd')
  const lcdCtx = /\b(lcd|ecran|afficheur)\b/.test(flat)
  const unoCtx = /\b(arduino|uno|carte)\b/.test(flat)
  const predicates = []
  const labels = []

  dNums.forEach((n) => {
    labels.push(`D${n}`)
    predicates.push((w, text) => new RegExp(`\\bD${n}\\b`).test(text))
  })
  brocheNums.forEach((n) => {
    if (hasLcd && !unoCtx && n >= 1 && n <= 16) {
      labels.push(`broche ${n} de l’écran`)
      predicates.push((w) => w.from.includes(`LCD · broche ${n} (`) || w.to.includes(`LCD · broche ${n} (`))
    }
    if (!lcdCtx && n >= 2 && n <= 13) {
      labels.push(`broche D${n} de l’Arduino`)
      predicates.push((w, text) => new RegExp(`Arduino · D${n}(?![0-9])`).test(text))
    }
  })

  const hits = collectWires(g, predicates)
  if (hits.length) {
    const shown = hits.slice(0, 6)
    const blocks = [
      p(`Connexions pour ${labels.join(' et ')} :`),
      ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)),
    ]
    if (hits.length > shown.length) {
      blocks.push(p(`… et ${hits.length - shown.length} autre${hits.length - shown.length > 1 ? 's' : ''} connexion${hits.length - shown.length > 1 ? 's' : ''}.`))
    }
    return mk(blocks, uniqueStepIds(g, hits, 3).map((id) => actionFor(g, id)))
  }

  const lcdHole = brocheNums.find((n) => n >= 7 && n <= 10)
  if (lcdHole && hasLcd && !unoCtx) {
    return mk([
      p(`La broche ${lcdHole} de l’écran (D${lcdHole - 7}) n’est pas câblée : en mode 4 bits, les broches 7 à 10 de l’écran (D0 à D3) restent libres.`),
    ])
  }
  if (dNums.some((n) => n <= 1) && !brocheNums.length) {
    const useD0 = g.steps.some((s) => (s.wires || []).some((w) => /\bD[01]\b/.test(`${w.from} ${w.to}`) && /Arduino/.test(`${w.from} ${w.to}`)))
    if (!useD0) {
      return mk([p('D0 et D1 ne sont pas utilisées dans ce guide (elles servent à la liaison USB) : le montage utilise les autres broches digitales et analogiques.')])
    }
  }
  if (labels.length) {
    return mk(
      [
        p(`Le guide « ${g.title} » ne signale aucune connexion pour ${labels.join(' et ')}.`),
        p('Vérifie le nom de la broche ou demande plutôt « Où brancher <composant> ? ». Par exemple : « Où en suis-je ? ». '),
      ],
      [],
      suggestionsFor(g).slice(0, 3),
    )
  }
  if (brocheNums.length && !labels.length) {
    return mk([
      p(`Le guide « ${g.title} » ne détaille pas de « broche ${brocheNums[0]} » sous ce nom.`),
      p('Précise le composant (par exemple « broche 1 de l’écran ») ou une broche Arduino comme D8, D9, A0.'),
    ], [], suggestionsFor(g).slice(0, 3))
  }
  return null
}

function detectSignals(flat, g) {
  const SIGNAL_RULES = [
    { re: /\bvss\b/, match: /VSS/, label: 'VSS' },
    { re: /\bvdd\b/, match: /VDD/, label: 'VDD' },
    { re: /\bv0\b/, match: /\bV0\b/, label: 'V0' },
    { re: /\brs\b/, match: /\(RS\)/, label: 'RS' },
    { re: /\brw\b/, match: /\(RW\)/, label: 'RW' },
    { re: /\btrig\b/, match: /\bTRIG\b/, label: 'TRIG' },
    { re: /\becho\b/, match: /\bECHO\b/, label: 'ECHO' },
    { re: /\bdata\b/, match: /\bDATA\b/, label: 'DATA' },
    { re: /\bvcc\b/, match: /\bVCC\b/, label: 'VCC' },
    { re: /\b5 ?v\b/, match: /5V/, label: '5 V' },
    { re: /\bgnd\b/, match: /\bGND\b/, label: 'GND' },
    { re: /\bmasse\b|\bterre\b/, match: /\bGND\b/, label: 'GND / masse' },
    { re: /\banode\b|\bpatte longue\b/, match: /anode/i, label: 'anode' },
    { re: /\bcathode\b|\bpatte courte\b/, match: /cathode/i, label: 'cathode' },
    { re: /\bretroeclairage\b|\bbacklight\b/, match: /rétroéclairage/i, label: 'rétroéclairage' },
  ]
  const matched = SIGNAL_RULES.filter((s) => s.re.test(flat))
  if (!matched.length) {
    if (/\brails?\b/.test(flat) || (/\b(alimenter|alimentation|alimente)\b/.test(flat) && !/\b(led|ecran|lcd|dht|hcsr|capteur|potentiometre|resistance)\b/.test(flat))) {
      const blocks = [
        p('La breadboard a deux rails de chaque côté : le rail + (ligne rouge) porte le 5 V, le rail − (ligne bleue) porte la masse.'),
      ]
      const railHits = collectWires(g, [(w, text) => /\bRail\b/.test(text) && /\bArduino\b/.test(text)])
      if (g.isStation) {
        blocks.push(
          p(
            `L’Arduino amène le 5 V sur le rail + du haut, colonne 1 (étape ${numOf(g, 'alim-5v')}), et le GND sur le rail − du haut, colonne 1 (étape ${numOf(g, 'alim-gnd')}). Ensuite chaque composant vient y prendre son alimentation ou sa masse.`,
          ),
        )
        return mk(blocks, actionsFor(g, ['alim-5v', 'alim-gnd']), ['Où brancher le 5V ?', 'Où brancher le GND ?'])
      }
      if (railHits.length) {
        blocks.push(p('L’Arduino amène le 5 V et le GND sur les rails de la breadboard :'))
        blocks.push(ul(railHits.slice(0, 3).map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
      } else {
        blocks.push(p('L’Arduino amène le 5 V et le GND sur les rails de la breadboard, puis chaque composant vient y prendre son alimentation ou sa masse.'))
      }
      return mk(blocks, uniqueStepIds(g, railHits, 2).map((id) => actionFor(g, id)), ['Où brancher le 5V ?', 'Où brancher le GND ?'])
    }
    return null
  }

  const hits = collectWires(g, matched.map((s) => (w, text) => s.match.test(text)))
  if (!hits.length) return null

  const labels = [...new Set(matched.map((s) => s.label))]
  const shown = hits.slice(0, 5)
  const blocks = []
  if (matched.some((s) => /GND/.test(s.label))) {
    blocks.push(
      p(
        g.isStation
          ? 'Le GND de l’Arduino part sur le rail − du haut (ligne bleue), colonne 1. Les composants reliés à la masse arrivent aussi sur le rail − :'
          : 'Le GND de l’Arduino part sur le rail − (ligne bleue). Les composants reliés à la masse arrivent aussi sur le rail − :',
      ),
    )
  } else if (labels.length === 1 && labels[0] === '5 V') {
    blocks.push(
      p(
        g.isStation
          ? 'Le 5 V part de la broche 5V de l’Arduino et alimente le rail + du haut (ligne rouge), colonne 1. C’est de là que tous les modules prennent leur 5 V :'
          : 'Le 5 V part de la broche 5V de l’Arduino et alimente le rail + (ligne rouge). C’est de là que tous les modules prennent leur 5 V :',
      ),
    )
  } else {
    blocks.push(p(`Connexions pour ${labels.join(', ')} :`))
  }
  blocks.push(ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  if (hits.length > shown.length) {
    blocks.push(p(`… et ${hits.length - shown.length} autre${hits.length - shown.length > 1 ? 's' : ''} connexion${hits.length - shown.length > 1 ? 's' : ''}.`))
  }
  return mk(blocks, uniqueStepIds(g, hits, 3).map((id) => actionFor(g, id)))
}

const COLOR_FORMS = {
  red: /\brouges?|\brouge\b/,
  black: /\bnoirs?|\bnoires?|\bnoire\b/,
  yellow: /\bjaunes?/,
  orange: /\boranges?/,
  green: /\bverts?|\bvertes?|\bverte\b/,
  blue: /\bbleus?|\bbleues?|\bbleue\b/,
  white: /\bblancs?|\bblanches?|\blanche\b|\bblanc\b/,
}

function detectWireColor(flat, g) {
  if (!/\b(fils?|cables?|jumper|fil electrique)\b/.test(flat)) return null
  const keys = Object.keys(COLOR_FORMS).filter((k) => COLOR_FORMS[k].test(flat))
  if (keys.length !== 1) return null
  const key = keys[0]
  const hits = collectWires(g, [(w) => w.color === key])
  if (!hits.length) return null
  const shown = hits.slice(0, 5)
  const name = colorLabel(key)
  const blocks = [
    p(`Le guide utilise ${hits.length} fil${hits.length > 1 ? 's' : ''} ${name}${hits.length > 1 ? 's' : ''} :`),
    ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)),
  ]
  if (hits.length > shown.length) {
    const restSteps = [...new Set(hits.slice(5).map(({ i }) => i + 1))]
    blocks.push(p(`… et ${hits.length - 5} autre${hits.length - 5 > 1 ? 's' : ''} (étapes ${restSteps.join(', ')}).`))
  }
  return mk(blocks, uniqueStepIds(g, shown, 2).map((id) => actionFor(g, id)))
}

function detectTrouble(flat, g, ctx) {
  const tokens = [...new Set(flat.split(' ').filter((t) => t.length >= 3 && !STOPWORDS.has(t)))]
  if (!tokens.length) return null
  const scored = []
  g.steps.forEach((step, i) => {
    ;(step.troubles || []).forEach((t) => {
      const hay = clean(`${t.q} ${t.a}`)
      const padded = ` ${hay} `
      let score = 0
      tokens.forEach((tok) => {
        if (padded.includes(` ${tok} `)) score += 1
        else if (tok.length >= 5 && hay.includes(tok)) score += 0.5
      })
      if (score > 0) scored.push({ i, t, score })
    })
  })
  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]
  const symptom = GENERIC_SYMPTOM.test(flat) || /\b(ne s allume|s allume pas|reste eteint|allume pas|aucune lumiere|reste vide|aucun son|pas de son|ne repond|reste bloque)\b/.test(flat)
  if (!best || (best.score < 2 && !(tokens.length === 1 && tokens[0].length >= 4 && best.score >= 1))) {
    if (!symptom) return null
    // Pistes de l'étape en cours et de la suivante.
    const current = Math.max(0, Math.min(g.total - 1, Number.isInteger(ctx?.stepIndex) ? ctx.stepIndex : 0))
    const picked = []
    for (const idx of [current, current + 1, current - 1]) {
      const step = g.steps[idx]
      if (!step || !(step.troubles || []).length) continue
      step.troubles.slice(0, 2).forEach((t) => picked.push({ i: idx, t }))
      if (picked.length >= 3) break
    }
    if (picked.length) {
      const stepIds = [...new Set(picked.map(({ i }) => g.steps[i].id))].slice(0, 2)
      return mk(
        [p('Pas de panne identifiée précisément. Voici les pistes de l’étape en cours :'), ul(picked.slice(0, 3).map(({ i, t }) => `Étape ${i + 1} — ${t.q} : ${t.a}`))],
        stepIds.map((id) => actionFor(g, id)),
      )
    }
    return null
  }
  const picked = scored.filter((s) => s.score >= (best.score >= 2 ? 2 : 1)).slice(0, 2)
  const stepIds = [...new Set(picked.map(({ i }) => g.steps[i].id))].slice(0, 2)
  return mk(
    [p('Voici ce que dit le guide :'), ul(picked.map(({ i, t }) => `Étape ${i + 1} — ${t.q} : ${t.a}`))],
    stepIds.map((id) => actionFor(g, id)),
  )
}

function detectHelp(flat, g) {
  if (
    !/\b(aide|aidez|help|comment ca marche|que peux tu faire|que sais tu faire|tu sais faire quoi|tu peux faire quoi|quoi faire|mode d emploi|comment utiliser)\b/.test(
      flat,
    )
  ) {
    return null
  }
  let example = `Où va ${examplePin(g)} ?`
  if (hasPart(g, 'dht')) example = 'Où brancher le DHT11 ?'
  else if (hasPart(g, 'hcsr')) example = 'Où brancher le HC-SR04 ?'
  else if (hasPart(g, 'servo')) example = 'Où brancher le servo ?'
  else if (hasPart(g, 'relay')) example = 'Où brancher le relais ?'
  else if (hasPart(g, 'led-red')) example = 'Où brancher la LED rouge ?'
  else if (hasPart(g, 'seg4')) example = 'Où brancher l’afficheur ?'
  let troubleshooting = 'Ça ne marche pas'
  if (hasPart(g, 'lcd')) troubleshooting = 'Mon écran reste vide'
  else if (hasPart(g, 'seg4')) troubleshooting = 'L’afficheur reste éteint'
  else if (hasPart(g, 'led-red') || hasPart(g, 'led-green') || hasPart(g, 'led-yellow') || hasPart(g, 'led-blue')) troubleshooting = 'La LED ne s’allume pas'

  return mk(
    [
      p(`Je réponds avec les données du guide actif « ${g.title} », sans connexion. Voici ce que tu peux me demander :`),
      ul([
        '« Étape 12 » ou « Où en suis-je ? » pour le détail d’une étape ;',
        `« ${example} » ou « Où va ${examplePin(g)} ? » pour un composant ou une broche ;`,
        'Dis-moi aussi « à quoi ça sert ? » ou « qu’est-ce que j’apprends ? » pour découvrir le projet ;',
        `« ${troubleshooting} » ou « Ça ne marche pas » pour le dépannage ;`,
        '« Quelles pièces faut-il ? », « À quoi ça sert ? » ou « Quelles bibliothèques installer ? » pour le matériel, le projet et le code.',
      ]),
    ],
    [],
    suggestionsFor(g).slice(0, 4),
  )
}

function detectSmallTalk(flat, g) {
  if (/^(bonjour|salut|bonsoir|coucou|hello|hey|yo)\b/.test(flat) || (/\b(bonjour|salut|bonsoir|coucou)\b/.test(flat) && flat.split(' ').length <= 3)) {
    return mk(
      [p("Bonjour ! Je suis l'aide locale de PinPilot. Pose-moi une question sur le guide : une étape, une broche, un composant ou une panne.")],
      [],
      suggestionsFor(g).slice(0, 4),
    )
  }
  if (/\b(merci|thanks|nickel|parfait|super|top|genial)\b/.test(flat)) {
    return mk([p('Avec plaisir ! Si tu bloques sur une étape, pose ta question.')], [], ['Où en suis-je ?', ...suggestionsFor(g).slice(1, 3)])
  }
  return null
}

function fallback(flat, g) {
  const vague = GENERIC_SYMPTOM.test(flat) || /\b(erreur|bug|aide|marche|fonctionne|allume|affiche|repond)\b/.test(flat)
  if (vague) {
    const examples = []
    if (hasPart(g, 'lcd')) examples.push('écran vide')
    if (hasPart(g, 'seg4')) examples.push('afficheur éteint')
    if (['led-red', 'led-green', 'led-yellow', 'led-blue', 'led-rgb'].some((id) => hasPart(g, id))) examples.push('LED éteinte')
    if (hasPart(g, 'dht')) examples.push('« Erreur DHT11 »')
    if (hasPart(g, 'hcsr')) examples.push('distance bloquée à 0')
    examples.push('téléversement qui échoue')
    return mk(
      [p(`Dis-moi ce qui ne marche pas et je te donne la piste : ${examples.join(', ')}…`)],
      [],
      suggestionsFor(g).slice(0, 4),
    )
  }
  const partNames = g.parts
    .map(({ id }) => partsById[id]?.name)
    .filter(Boolean)
    .slice(0, 5)
  return mk(
    [
      p(`Je n'ai pas de réponse toute prête pour ça. Je connais le guide « ${g.title} » : ses ${g.total} étapes, ses broches, ses composants (${partNames.join(', ')}) et ses pannes courantes.`),
      p('Reformule avec un mot-clé : « étape 12 », un composant, « quelles pièces », « à quoi ça sert »…'),
    ],
    [],
    suggestionsFor(g).slice(0, 4),
  )
}

/* ---------- Point d'entrée ---------- */

// Suggestions d'accueil adaptées au guide actif (puces du chat et exemple du champ de saisie).
export function suggestionsForGuide(guide) {
  return suggestionsFor(prepareGuide(guide))
}

export function answerQuestion(question, ctx = {}) {
  const g = prepareGuide(ctx && ctx.guide)
  const safeCtx = ctx || {}
  const flat = clean(question)
  if (!flat) return fallback('', g)
  return (
    detectStepNumber(flat, g) ||
    detectProgress(flat, g, safeCtx) ||
    detectUtility(flat, g) ||
    detectLearn(flat, g) ||
    detectIdentity(flat, g) ||
    detectMeta(flat, g) ||
    detectIdeas(flat, g, safeCtx) ||
    detectPartsList(flat, g, safeCtx) ||
    detectCurated(flat, g, safeCtx) ||
    detectTest(flat, g) ||
    detectCode(flat, g) ||
    detectPins(flat, g) ||
    detectLed(flat, g) ||
    detectPart(flat, g, safeCtx) ||
    detectSignals(flat, g) ||
    detectWireColor(flat, g) ||
    detectTrouble(flat, g, safeCtx) ||
    detectHelp(flat, g) ||
    detectSmallTalk(flat, g) ||
    fallback(flat, g)
  )
}
