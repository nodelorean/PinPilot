// Aide locale de PinPilot : répond aux questions avec les données du guide.
// Aucun appel réseau n'est fait ici : tout est calculé dans le navigateur.
// Pour brancher une API plus tard, il suffira de remplacer answerQuestion().
import { project, partsById, wireColors, normalizeText } from './data.js'

const TOTAL = project.steps.length
const STEP_INDEX = new Map(project.steps.map((s, i) => [s.id, i]))
const numOf = (id) => (STEP_INDEX.get(id) ?? -1) + 1

export const CHAT_SUGGESTIONS = [
  'Quelles pièces faut-il ?',
  'Où brancher le DHT11 ?',
  'Mon écran reste vide',
  'Quelles bibliothèques installer ?',
  'Où en suis-je ?',
]

const SCREEN_CHIPS = ['Les caractères sont étranges', 'Comment régler le contraste ?']
const CODE_CHIPS = ['Le téléversement échoue', 'Quelles bibliothèques installer ?']
const LED_STEPS = {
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

function actionFor(id, text) {
  const i = STEP_INDEX.get(id)
  if (i == null) return null
  const step = project.steps[i]
  return { label: `Étape ${i + 1} · ${text || step.hud || step.title}`, step: id }
}

function actionsFor(ids, texts = {}) {
  return ids.map((id) => actionFor(id, texts[id])).filter(Boolean)
}

function mk(blocks, actions = [], chips = []) {
  return { blocks, actions: actions.filter(Boolean), chips }
}

function collectWires(predicates) {
  const seen = new Set()
  const hits = []
  project.steps.forEach((step, i) => {
    step.wires.forEach((w) => {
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

function stepReply(step, i) {
  const blocks = [p(`Étape ${i + 1} sur ${TOTAL} — ${step.title}`), p(step.intro)]
  if (step.wires.length) blocks.push(ul(step.wires.map(wireLine)))
  if (step.tip) blocks.push(p(`Astuce : ${step.tip}`))
  return mk(blocks, [{ label: `Ouvrir l'étape ${i + 1}`, step: step.id }], i + 1 < TOTAL ? [`Étape ${i + 2}`] : [])
}

/* ---------- Détecteurs ---------- */

function detectStepNumber(flat) {
  if (/\b(premiere etape|premier pas|par ou commencer|comment commencer|commencer le montage|demarrer|pour commencer)\b/.test(flat)) {
    return stepReply(project.steps[0], 0)
  }
  if (/\b(derniere etape|etape finale|etape de fin)\b/.test(flat)) {
    return stepReply(project.steps[TOTAL - 1], TOTAL - 1)
  }
  let m = flat.match(/\b(?:etape|step)\s+(\d{1,2})\b/)
  if (!m) m = flat.match(/^(?:la |l )?(\d{1,2})$/)
  if (!m) return null
  const n = Number(m[1])
  if (n < 1 || n > TOTAL) {
    return mk([p(`Le guide compte ${TOTAL} étapes : il n'y a pas d'étape ${n}.`)], [], ['Où en suis-je ?', 'Étape 1'])
  }
  return stepReply(project.steps[n - 1], n - 1)
}

function detectProgress(flat, ctx) {
  if (
    !/\b(ou j en suis|ou en suis je|j en suis ou|ma progression|progression|prochaine etape|etape suivante|etape d apres|etape actuelle|etape en cours|c est quoi la suite|la suite)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const current = Math.max(0, Math.min(TOTAL - 1, Number.isInteger(ctx.stepIndex) ? ctx.stepIndex : 0))
  const step = project.steps[current]
  const done = ctx.validated ? [...ctx.validated].filter((id) => STEP_INDEX.has(id)).length : 0
  const blocks = [
    p(`Tu es à l'étape ${current + 1} sur ${TOTAL} : ${step.title}.`),
    p(`${done} étape${done > 1 ? 's' : ''} validée${done > 1 ? 's' : ''} sur ${TOTAL}.`),
  ]
  const actions = [actionFor(step.id, `Ouvrir l'étape ${current + 1}`)]
  const next = project.steps[current + 1]
  if (next) {
    blocks.push(p(`La suite, étape ${current + 2} : ${next.title}.`))
    actions.push(actionFor(next.id))
  } else {
    blocks.push(p("C'est la dernière étape : il ne reste qu'à tester le montage."))
  }
  return mk(blocks, actions)
}

function detectIdentity(flat) {
  const direct = /\b(api|internet|hors ligne|offline|intelligence artificielle|chatgpt|gpt|robot|openai)\b/.test(flat)
  const ia = /\b(une ia|une intelligence|tu es une ia|c est une ia)\b/.test(flat)
  const online = /\b(connecte|connectee|connexion|en ligne)\b/.test(flat) && /\b(tu es|es tu|tu utilise|fonctionne|marche|besoin|sans|avec)\b/.test(flat)
  if (!direct && !ia && !online) return null
  return mk(
    [
      p("Je suis l'aide locale de PinPilot : je réponds à partir des données du guide (étapes, broches, pièces, dépannage), directement dans ton navigateur."),
      p("Je n'ai besoin d'aucune connexion ni d'aucun service extérieur. Une version reliée à une API pourra arriver plus tard."),
    ],
    [],
    CHAT_SUGGESTIONS.slice(0, 3),
  )
}

function detectMeta(flat) {
  if (
    !/\b(combien de temps|duree|ca prend combien|combien d etapes|nombre d etapes|combien d etape|difficulte|niveau|difficile|c est long|longtemps|combien de temps ca prend)\b/.test(
      flat,
    )
  ) {
    return null
  }
  return mk(
    [
      p(`« ${project.title} » est un montage de niveau ${project.difficulty.toLowerCase()}.`),
      p(`Il compte ${TOTAL} étapes et prend ${project.duration} (environ 1 heure).`),
    ],
    [actionFor(project.steps[0].id, "Commencer par l'étape 1")],
    ['Quelles pièces faut-il ?', 'Où en suis-je ?'],
  )
}

function detectPartsList(flat, ctx) {
  if (
    !/\b(quelles pieces|quels composants|quelles sont les pieces|liste (du )?materiel|materiel (necessaire|qu il faut)|combien de pieces|il faut quoi|besoin de quoi|de quoi j ai besoin|de quoi ai je besoin|pieces necessaires|qu est ce qu il faut|que faut il|quels sont les composants)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const items = project.parts.map(({ id, qty }) => {
    const part = partsById[id]
    return `${part ? part.name : id}${qty > 1 ? ` × ${qty}` : ''}`
  })
  const blocks = [p(`Pour « ${project.title} », il faut ${project.parts.length} types de pièces :`), ul(items)]
  if (ctx.owned) {
    const missing = project.parts.filter(({ id }) => !ctx.owned.has(id)).map(({ id }) => partsById[id]?.name || id)
    blocks.push(
      p(missing.length ? `Dans ton inventaire, il manque : ${missing.join(', ')}.` : 'Tu as toutes ces pièces dans ton inventaire.'),
    )
  }
  return mk(blocks, [{ label: 'Voir mon inventaire', target: 'inventaire' }, actionFor(project.steps[0].id, "Commencer par l'étape 1")], ['Où en suis-je ?'])
}

const GENERIC_SYMPTOM =
  /\b(marche pas|marche plus|ne marche pas|ne marche plus|fonctionne pas|ne fonctionne pas|fonctionne plus|probleme|souci|panne|bloque|bloquee)\b/

function detectCurated(flat) {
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
          `Écran allumé mais vide : c'est presque toujours le contraste. Tourne doucement la vis du potentiomètre jusqu'à voir des rectangles sombres (étape ${numOf('lcd-v0')}, fil V0 jaune).`,
        ),
        p('Toujours rien ? Vérifie dans l’ordre :'),
        ul([
          `l’alimentation : VSS (broche 1) → rail − et VDD (broche 2) → rail + (étape ${numOf('lcd-alim')}) ;`,
          `RW (broche 5) → rail − (étape ${numOf('lcd-rw')}) ;`,
          `le bus de données : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12 (étapes ${numOf('lcd-rs')} à ${numOf('lcd-d7')}).`,
        ]),
        p(
          `Pas de rétroéclairage du tout ? Vérifie A (broche 15) → résistance 220 Ω → rail +, et K (broche 16) → rail − (étapes ${numOf('lcd-res')} à ${numOf('lcd-k')}).`,
        ),
      ],
      [
        actionFor('lcd-v0', 'Régler le contraste'),
        actionFor('lcd-alim', "Vérifier l'alimentation"),
        actionFor('lcd-rs', 'Vérifier le bus de données'),
      ],
      SCREEN_CHIPS,
    )
  }

  // 2. Rétroéclairage faible ou éteint.
  if (has(/\b(retroeclairage|backlight)\b/) && (GENERIC_SYMPTOM.test(flat) || has(/\b(faible|eteint|eteinte|allume plus|s allume pas|sans|pas de|lumiere)\b/))) {
    return mk(
      [
        p('Rétroéclairage faible ou éteint : vérifie qu’il passe bien par la résistance 220 Ω (rouge, rouge, marron), et pas directement sur le 5 V.'),
        ul([
          `A (broche 15) → résistance 220 Ω → rail + du bas, colonne 16 (étape ${numOf('lcd-a')}).`,
          `Résistance plantée en colonne 16, juste à droite de la broche 1 de l’écran (étape ${numOf('lcd-res')}).`,
          `K (broche 16) → rail − du haut, colonne 8 (étape ${numOf('lcd-k')}).`,
        ]),
      ],
      [actionFor('lcd-res', 'Vérifier la résistance 220 Ω'), actionFor('lcd-a', 'Vérifier A → résistance → rail +'), actionFor('lcd-k', 'Vérifier K → rail −')],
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
      const info = LED_STEPS[colors[0]]
      const wired = project.steps[STEP_INDEX.get(info.wire)].wires
      return mk(
        [
          p(info.role),
          p(
            `Si elle ne s'allume pas : vérifie son sens (patte longue, anode, du côté de la résistance ; patte courte, cathode, vers le rail − du bas), la résistance 220 Ω (rouge, rouge, marron) et le fil de la broche ${info.pin}, bien enfoncé.`,
          ),
          p('Câblage attendu :'),
          ul(wired.map(wireLine)),
        ],
        [actionFor(info.wire, `Câblage de la LED ${colors[0]}`), actionFor(info.pose, `Poser la LED ${colors[0]}`)],
      )
    }
    return mk(
      [
        p(
          "Une LED ne s'allume que dans un bon sens : patte longue (anode) du côté de la résistance, patte courte (cathode) vers le rail − du bas. Vérifie aussi que la résistance est une 220 Ω (rouge, rouge, marron) et que le fil de la broche est bien enfoncé : D5 pour la verte, D6 pour la jaune, D13 pour la rouge.",
        ),
        p('Verte et jaune ne s’allument que quand une présence est détectée : passe ta main devant le HC-SR04 pour les tester. La rouge s’allume quand le DHT11 ne répond pas.'),
      ],
      actionsFor(['led-verte-fils', 'led-jaune-fils', 'led-rouge-fils']),
    )
  }

  // 4. Téléversement et bibliothèques manquantes.
  const uploadTopic =
    has(/\b(televers\w*|upload\w*|dht h|no such file|port (com|usb|serie)|mauvais port|compil\w*)\b/) ||
    (has(/\b(erreur|echoue|echouer|marche pas)\b/) && has(/\b(arduino|ide|code|programme|port)\b/))
  if (uploadTopic) {
    return mk(
      [
        p('Si le téléversement échoue : vérifie le câble USB, choisis la carte Arduino Uno et le bon port dans Outils → Port, ferme le moniteur série puis réessaie.'),
        p(
          'Erreur « DHT.h: No such file or directory » : la bibliothèque DHT n’est pas installée. Dans l’IDE Arduino, va dans Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « DHT sensor library » (Adafruit) et installe-la avec sa dépendance Adafruit Unified Sensor.',
        ),
      ],
      [actionFor('code', 'Installer les bibliothèques et téléverser'), { label: 'Voir le code Arduino', target: 'code' }],
      CODE_CHIPS,
    )
  }

  // 5. DHT11 : NaN, « Erreur DHT11 », LED rouge allumée, valeurs fausses.
  const dhtTopic =
    has(/\b(dht11|dht|temperature|humidite|nan)\b/) ||
    (hasLed && has(/\brouge\b/) && has(/\b(reste|toujours|permanence|allumee|clignote|allume)\b/))
  const dhtSymptom =
    has(/\b(nan|erreur|faux|fausse|sautent?|saute|bizarr\w*|muet|chauffe|repond pas|repond plus|reste allumee?|allumee? (en permanence|toujours|tout le temps)|en permanence|toujours allumee?|initialisation|reste sur|clignote)\b/) ||
    (GENERIC_SYMPTOM.test(flat) && !has(/\b(hcsr|ultrason|distance|presence|ecran|lcd|televers|bibliotheque)\b/))
  if (dhtTopic && dhtSymptom && !has(/\b(ecran|lcd|afficheur)\b/) ) {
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
    return mk(blocks, [actionFor('dht-data', 'Vérifier DATA → D2'), actionFor('dht-alim', 'Vérifier VCC et GND')])
  }

  // 6. HC-SR04 : distance à 0, écran bloqué sur « En veille ».
  const distTopic = has(/\b(hcsr|hc sr04|hc sr 04|hcsr04|ultrasons?|distance|presence|detecteur|veille)\b/)
  const distSymptom =
    has(
      /\b(reste en veille|reste sur en veille|bloquee? (en veille|a 0|sur 0)|reste a 0|reste 0|reste sur 0|toujours 0|affiche 0|0 cm|ne change (pas|jamais)|change pas|saute|saute sans raison|detecte (rien|pas|plus)|aucune detection|mesure (pas|fausse|bizarre))\b/,
    ) ||
    (GENERIC_SYMPTOM.test(flat) && !has(/\b(dht|temperature|ecran|lcd|televers|bibliotheque)\b/))
  if (distTopic && distSymptom) {
    return mk(
      [
        p('Distance à 0, mesures qui sautent ou écran bloqué sur « En veille » : vérifie d’abord l’alimentation et les deux fils de signal du HC-SR04.'),
        ul([
          `VCC → rail + du haut, colonne 25 (fil rouge), et GND → rail − du bas, colonne 28 (fil noir) (étape ${numOf('hcsr-alim')}).`,
          'TRIG (colonne 26) → D3 (fil jaune).',
          'ECHO (colonne 27) → D4 (fil bleu).',
        ]),
        p('Vise ensuite un objet plat à 30–50 cm, bien en face des deux cylindres : le capteur détecte une présence à moins d’un mètre.'),
      ],
      [actionFor('hcsr-alim', 'Vérifier VCC et GND'), actionFor('hcsr-trig', 'Vérifier TRIG → D3'), actionFor('hcsr-echo', 'Vérifier ECHO → D4')],
    )
  }

  // 6. Contraste et potentiomètre.
  const contrasteTopic =
    has(/\bcontraste\b/) ||
    (has(/\b(potentiometre|potar|vis)\b/) && has(/\b(regler|reglage|tourner|fait rien|aucun effet|marche pas|flou|illisible|probleme)\b/))
  if (contrasteTopic) {
    return mk(
      [
        p('Le contraste se règle avec la petite vis du potentiomètre 10 kΩ (boîtier bleu, colonnes 1 à 3 de la breadboard).'),
        p(
          `Le fil jaune relie V0 (broche 3 de l’écran) à la patte du milieu, colonne 2 (étape ${numOf('lcd-v0')}). Les deux pattes extérieures vont au rail + (colonne 1) et au rail − (colonne 3) (étape ${numOf('lcd-pot-rails')}).`,
        ),
        p('Tourne la vis doucement jusqu’à voir des rectangles sombres, puis des caractères nets.'),
      ],
      [
        actionFor('lcd-v0', 'Régler le contraste (V0)'),
        actionFor('lcd-pot-rails', 'Relier le potentiomètre aux rails'),
        actionFor('lcd-pot', 'Poser le potentiomètre'),
      ],
      SCREEN_CHIPS,
    )
  }

  // 7. Caractères étranges, blocs, texte illisible.
  if (has(/\b(caracteres? etranges?|etranges?|blocs?|illisible|brouill\w*|gribouillis|symboles? bizarres?|texte etrange|clignote|clignotent)\b/)) {
    return mk(
      [
        p('Des caractères étranges, des blocs ou un texte illisible viennent presque toujours d’un fil du bus décalé.'),
        p(
          `Relis l’ordre : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12. Vérifie aussi que RW (broche 5) est bien à la masse, puis appuie sur le bouton reset de l’Arduino.`,
        ),
      ],
      [
        actionFor('lcd-rs', 'Relire le bus (RS → D7)'),
        actionFor('lcd-d7', 'Dernier fil du bus (D7 → D12)'),
        actionFor('lcd-rw', 'Vérifier RW à la masse'),
      ],
    )
  }

  return null
}

function detectTest(flat) {
  if (!/\b(tester|test|mettre sous tension|verifier le montage|allumer la station|allumer le montage)\b/.test(flat)) return null
  if (/\b(led|ecran|lcd|dht|hcsr|capteur|potentiometre|resistance|fil|bibliotheque|code|televers|contraste)\b/.test(flat)) return null
  const i = STEP_INDEX.get('test')
  return stepReply(project.steps[i], i)
}

function detectCode(flat) {
  if (
    !/\b(bibliotheques?|librairies?|dht sensor|liquidcrystal|unified sensor|ide arduino|code source|le code|code arduino|copier le code|programme|mon code|du code)\b/.test(
      flat,
    )
  ) {
    return null
  }
  const libs = project.libraries.map((l) => `${l.name} — ${l.by}`)
  const blocks = [
    p(`Le code utilise ${project.libraries.length} bibliothèques :`),
    ul(libs),
    p(
      "Pour installer « DHT sensor library » : dans l'IDE Arduino, ouvre Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « DHT sensor library » (Adafruit) et clique sur Installer. Adafruit Unified Sensor s'installe avec.",
    ),
    p("Le code complet et commenté est dans la carte « Code Arduino complet », plus bas dans le guide : tu peux le copier en un clic."),
  ]
  return mk(
    blocks,
    [{ label: 'Voir le code Arduino', target: 'code' }, actionFor('code', 'Installer les bibliothèques et téléverser')],
    CODE_CHIPS,
  )
}

function detectPins(flat) {
  const dNums = [...new Set([...flat.matchAll(/\bd(\d{1,2})\b/g)].map((m) => Number(m[1])))]
  const brocheNums = [...new Set([...flat.matchAll(/\bbroches?\s+(\d{1,2})\b/g)].map((m) => Number(m[1])))]
  if (!dNums.length && !brocheNums.length) return null

  const lcdCtx = /\b(lcd|ecran|afficheur)\b/.test(flat)
  const unoCtx = /\b(arduino|uno|carte)\b/.test(flat)
  const predicates = []
  const labels = []

  dNums.forEach((n) => {
    labels.push(`D${n}`)
    predicates.push((w, text) => new RegExp(`\\bD${n}\\b`).test(text))
  })
  brocheNums.forEach((n) => {
    if (!unoCtx && n >= 1 && n <= 16) {
      labels.push(`broche ${n} de l’écran`)
      predicates.push((w) => w.from.includes(`LCD · broche ${n} (`) || w.to.includes(`LCD · broche ${n} (`))
    }
    if (!lcdCtx && n >= 2 && n <= 13) {
      labels.push(`broche D${n} de l’Arduino`)
      predicates.push((w, text) => new RegExp(`Arduino · D${n}(?![0-9])`).test(text))
    }
  })

  const hits = collectWires(predicates)
  if (hits.length) {
    const shown = hits.slice(0, 6)
    const blocks = [
      p(`Connexions pour ${labels.join(' et ')} :`),
      ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)),
    ]
    if (hits.length > shown.length) {
      blocks.push(p(`… et ${hits.length - shown.length} autre${hits.length - shown.length > 1 ? 's' : ''} connexion${hits.length - shown.length > 1 ? 's' : ''}.`))
    }
    const stepIds = [...new Set(hits.map(({ i }) => project.steps[i].id))].slice(0, 3)
    return mk(blocks, stepIds.map((id) => actionFor(id)))
  }

  const lcdHole = brocheNums.find((n) => n >= 7 && n <= 10)
  if (lcdHole && !unoCtx) {
    return mk([
      p(
        `La broche ${lcdHole} de l’écran (D${lcdHole - 7}) n’est pas câblée : en mode 4 bits, les broches 7 à 10 de l’écran (D0 à D3) restent libres.`,
      ),
    ])
  }
  if (dNums.some((n) => n <= 1) && !brocheNums.length) {
    return mk([p('D0 et D1 ne sont pas utilisées dans ce montage (elles servent à la liaison USB) : le guide utilise D2 à D13.')])
  }
  return null
}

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

function detectSignals(flat) {
  const matched = SIGNAL_RULES.filter((s) => s.re.test(flat))
  if (!matched.length) {
    if (/\brails?\b/.test(flat) || (/\b(alimenter|alimentation|alimente)\b/.test(flat) && !/\b(led|ecran|lcd|dht|hcsr|capteur|potentiometre|resistance)\b/.test(flat))) {
      return mk(
        [
          p('La breadboard a deux rails de chaque côté : le rail + (ligne rouge) porte le 5 V, le rail − (ligne bleue) porte la masse.'),
          p(
            `L’Arduino amène le 5 V sur le rail + du haut, colonne 1 (étape ${numOf('alim-5v')}), et le GND sur le rail − du haut, colonne 1 (étape ${numOf('alim-gnd')}). Ensuite chaque composant vient y prendre son alimentation ou sa masse.`,
          ),
        ],
        actionsFor(['alim-5v', 'alim-gnd']),
        ['Où brancher le 5V ?', 'Où brancher le GND ?'],
      )
    }
    return null
  }

  const hits = collectWires(matched.map((s) => (w, text) => s.match.test(text)))
  if (!hits.length) return null

  const labels = [...new Set(matched.map((s) => s.label))]
  const shown = hits.slice(0, 5)
  const blocks = []
  if (matched.some((s) => /GND/.test(s.label))) {
    blocks.push(p('Le GND de l’Arduino part sur le rail − du haut (ligne bleue), colonne 1. Les composants reliés à la masse arrivent aussi sur le rail − :'))
  } else if (labels.length === 1 && labels[0] === '5 V') {
    blocks.push(p('Le 5 V part de la broche 5V de l’Arduino et alimente le rail + du haut (ligne rouge), colonne 1. C’est de là que tous les modules prennent leur 5 V :'))
  } else {
    blocks.push(p(`Connexions pour ${labels.join(', ')} :`))
  }
  blocks.push(ul(shown.map(({ i, w }) => `Étape ${i + 1} · ${wireLine(w)}`)))
  if (hits.length > shown.length) {
    blocks.push(p(`… et ${hits.length - shown.length} autre${hits.length - shown.length > 1 ? 's' : ''} connexion${hits.length - shown.length > 1 ? 's' : ''}.`))
  }
  const stepIds = [...new Set(hits.map(({ i }) => project.steps[i].id))].slice(0, 3)
  return mk(blocks, stepIds.map((id) => actionFor(id)))
}

const COLOR_FORMS = {
  red: /\brouges?\b/,
  black: /\bnoirs?\b|\bnoires?\b|\bnoire\b/,
  yellow: /\bjaunes?\b/,
  orange: /\boranges?\b/,
  green: /\bverts?\b|\bvertes?\b|\bverte\b/,
  blue: /\bbleus?\b|\bbleues?\b|\bbleue\b/,
  white: /\bblancs?\b|\bblanches?\b|\blanche\b|\bblanc\b/,
}

function detectWireColor(flat) {
  if (!/\b(fils?|cables?|jumper|fil electrique)\b/.test(flat)) return null
  const keys = Object.keys(COLOR_FORMS).filter((k) => COLOR_FORMS[k].test(flat))
  if (keys.length !== 1) return null
  const key = keys[0]
  const hits = collectWires([(w) => w.color === key])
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
  const stepIds = [...new Set(shown.map(({ i }) => project.steps[i].id))].slice(0, 2)
  return mk(blocks, stepIds.map((id) => actionFor(id)))
}

const PART_RULES = [
  { id: 'dht', re: /\bdht11?\b|\bdht\b/ },
  { id: 'hcsr', re: /\bhc sr04\b|\bhcsr04\b|\bhc sr 04\b|\bhcsr\b|\bultrasons?\b/ },
  { id: 'lcd', re: /\blcd\b|\becran\b|\bafficheur\b/ },
  { id: 'pot', re: /\bpotentiometre\b|\bpotar\b/ },
  { id: 'resistor', re: /\bresistances?\b|\b220 ohms?\b|\b220\b/ },
  { id: 'breadboard', re: /\bbreadboard\b|\bplatine\b/ },
  { id: 'uno', re: /\barduino\b|\buno\b/ },
]

const PART_INFO = {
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

const LED_COLOR_RE = /\b(verte|jaune|rouge)s?\b/

function detectLed(flat) {
  const hasLed = /\bleds?\b/.test(flat)
  const colors = ['verte', 'jaune', 'rouge'].filter((c) => LED_COLOR_RE.test(flat) && new RegExp(`\\b${c}s?\\b`).test(flat))
  if (!hasLed && !(colors.length && /\b(allume|s allume|role|sert|signifie|couleur|clignote|eteinte?)\b/.test(flat))) return null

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
    return mk(blocks, actionsFor(['led-verte-fils', 'led-jaune-fils', 'led-rouge-fils']))
  }
  if (colors.length !== 1) return null

  const color = colors[0]
  const info = LED_STEPS[color]
  const wired = project.steps[STEP_INDEX.get(info.wire)]
  const blocks = [p(info.role)]
  if (wiringWords || !poseWords) {
    blocks.push(p(`Câblage : broche ${info.pin} → résistance 220 Ω → anode (patte longue), cathode (patte courte) → rail − du bas.`))
    blocks.push(ul(wired.wires.map(wireLine)))
  } else {
    blocks.push(p(`Câblage : broche ${info.pin} → résistance 220 Ω → anode (patte longue), cathode (patte courte) → rail − du bas.`))
  }
  const ids = poseWords ? [info.pose, info.wire] : [info.wire, info.pose]
  return mk(blocks, actionsFor(ids), color === 'rouge' ? ['La LED rouge reste allumée'] : [])
}

function detectPart(flat) {
  const rule = PART_RULES.find((r) => r.re.test(flat))
  if (!rule) {
    if (/\bcapteurs?\b/.test(flat)) {
      return mk(
        [
          p('Le montage utilise deux capteurs :'),
          ul([
            'le DHT11 mesure la température et l’humidité ; sa patte DATA (S) arrive sur D2 (fil jaune).',
            'le HC-SR04 mesure la distance ; TRIG arrive sur D3 (fil jaune) et ECHO sur D4 (fil bleu).',
          ]),
        ],
        actionsFor(['dht-data', 'hcsr-echo']),
        ['Où brancher le DHT11 ?', 'Où brancher le HC-SR04 ?'],
      )
    }
    return null
  }
  const id = rule.id
  const part = partsById[id]
  const info = PART_INFO[id]
  if (!part || !info) return null

  const poseWords = /\b(poser|pose|placer|place|planter|plante|position|colonne|colonnes|ou mettre|sens)\b/.test(flat)
  const blocks = [p(part.desc), p(info.note)]

  if (info.wires && !poseWords) {
    const seen = new Set()
    const items = []
    info.wires.forEach((stepId) => {
      const step = project.steps[STEP_INDEX.get(stepId)]
      step.wires.forEach((w) => {
        if (!`${w.from} ${w.to}`.includes(info.key)) return
        const key = `${stepId}|${w.from}|${w.to}`
        if (seen.has(key)) return
        seen.add(key)
        items.push(`Étape ${numOf(stepId)} · ${wireLine(w)}`)
      })
    })
    if (items.length) blocks.push(ul(items))
  }

  const ids = poseWords ? info.all.slice(0, 3) : info.wires || info.all
  return mk(blocks, actionsFor(ids.slice(0, 3)), info.chips)
}

function detectTrouble(flat) {
  const tokens = [...new Set(flat.split(' ').filter((t) => t.length >= 3 && !STOPWORDS.has(t)))]
  if (!tokens.length) return null
  const scored = []
  project.steps.forEach((step, i) => {
    step.troubles.forEach((t) => {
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
  if (!best) return null
  const single = tokens.length === 1 && tokens[0].length >= 4 && best.score >= 1
  if (best.score < 2 && !single) return null
  const picked = scored.filter((s) => s.score >= (best.score >= 2 ? 2 : 1)).slice(0, 2)
  const stepIds = [...new Set(picked.map(({ i }) => project.steps[i].id))].slice(0, 2)
  return mk(
    [p('Voici ce que dit le guide :'), ul(picked.map(({ i, t }) => `Étape ${i + 1} — ${t.q} : ${t.a}`))],
    stepIds.map((id) => actionFor(id)),
  )
}

function detectHelp(flat) {
  if (
    !/\b(aide|aidez|help|comment ca marche|que peux tu faire|que sais tu faire|tu sais faire quoi|tu peux faire quoi|quoi faire|mode d emploi|comment utiliser)\b/.test(
      flat,
    )
  ) {
    return null
  }
  return mk(
    [
      p('Je réponds avec les données du guide, sans connexion. Voici ce que tu peux me demander :'),
      ul([
        '« Étape 12 » ou « Où en suis-je ? » pour le détail d’une étape ;',
        '« Où brancher le DHT11 ? » ou « Où va D4 ? » pour un composant ou une broche ;',
        '« Mon écran reste vide » ou « La LED verte ne s’allume pas » pour le dépannage ;',
        '« Quelles pièces faut-il ? » ou « Quelles bibliothèques installer ? » pour le matériel et le code.',
      ]),
    ],
    [],
    CHAT_SUGGESTIONS.slice(0, 4),
  )
}

function detectSmallTalk(flat) {
  if (/^(bonjour|salut|bonsoir|coucou|hello|hey|yo)\b/.test(flat) || (/\b(bonjour|salut|bonsoir|coucou)\b/.test(flat) && flat.split(' ').length <= 3)) {
    return mk(
      [p("Bonjour ! Je suis l'aide locale de PinPilot. Pose-moi une question sur le guide : une étape, une broche, un composant ou une panne.")],
      [],
      CHAT_SUGGESTIONS.slice(0, 4),
    )
  }
  if (/\b(merci|thanks|nickel|parfait|super|top|genial)\b/.test(flat)) {
    return mk([p('Avec plaisir ! Si tu bloques sur une étape, pose ta question.')], [], ['Où en suis-je ?', 'Mon écran reste vide'])
  }
  return null
}

function fallback(flat) {
  const vague =
    GENERIC_SYMPTOM.test(flat) || /\b(erreur|bug|aide|marche|fonctionne|allume|affiche|repond)\b/.test(flat)
  if (vague) {
    return mk(
      [p('Dis-moi ce qui ne marche pas et je te donne la piste : écran vide, caractères étranges, LED éteinte, distance à 0, « Erreur DHT11 », téléversement qui échoue…')],
      [],
      ['Mon écran reste vide', 'La LED verte ne s’allume pas', 'Le téléversement échoue', 'Distance bloquée à 0'],
    )
  }
  return mk(
    [
      p(`Je n'ai pas de réponse toute prête pour ça. Je connais le guide « ${project.title} » : ses ${TOTAL} étapes, les broches D2 à D13, les composants et les pannes courantes.`),
      p('Reformule avec un mot-clé : « étape 12 », « DHT11 », « VCC », « écran vide »…'),
    ],
    [],
    ['Où brancher le DHT11 ?', 'Mon écran reste vide', 'Étape 12', 'Quelles bibliothèques installer ?'],
  )
}

/* ---------- Point d'entrée ---------- */

export function answerQuestion(question, ctx = {}) {
  const flat = clean(question)
  if (!flat) return fallback('')
  return (
    detectStepNumber(flat) ||
    detectProgress(flat, ctx) ||
    detectIdentity(flat) ||
    detectMeta(flat) ||
    detectPartsList(flat, ctx) ||
    detectCurated(flat) ||
    detectTest(flat) ||
    detectCode(flat) ||
    detectPins(flat) ||
    detectLed(flat) ||
    detectPart(flat) ||
    detectSignals(flat) ||
    detectWireColor(flat) ||
    detectTrouble(flat) ||
    detectHelp(flat) ||
    detectSmallTalk(flat) ||
    fallback(flat)
  )
}
