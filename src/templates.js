// Gabarits HTML des trois onglets (Montages, Inventaire et Guide 3D).
import { parts, partsById, categories, kits, projects, wireColors, shareStepEnabled, suggestIdeas } from './data.js'
import { getGuide, catalogGuides } from './guides.js'
import { partArt } from './art.js'
import { icons, stageArt } from './ui-art.js'

export function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Coloration simple du code Arduino (commentaires, chaînes, mots-clés, nombres).
export function highlightCode(code) {
  const TOKEN_RE =
    /("(?:[^"\\]|\\.)*")|\b(const|uint8_t|uint16_t|unsigned|long|float|bool|void|if|else|return|true|false|while|for|String|NAN|HIGH|LOW|OUTPUT|INPUT|DHT11)\b|\b(\d+(?:\.\d+)?)\b/g
  let inBlock = false

  return code
    .split('\n')
    .map((line) => {
      const trimmed = line.trim()
      if (inBlock) {
        if (line.includes('*/')) inBlock = false
        return `<span class="tok-com">${escapeHtml(line)}</span>`
      }
      if (trimmed.startsWith('/*')) {
        inBlock = !line.includes('*/')
        return `<span class="tok-com">${escapeHtml(line)}</span>`
      }
      if (trimmed.startsWith('#')) return `<span class="tok-pre">${escapeHtml(line)}</span>`

      let codePart = line
      let comment = ''
      const cIdx = line.indexOf('//')
      if (cIdx !== -1) {
        codePart = line.slice(0, cIdx)
        comment = line.slice(cIdx)
      }

      let out = ''
      let last = 0
      TOKEN_RE.lastIndex = 0
      let m
      while ((m = TOKEN_RE.exec(codePart)) !== null) {
        out += escapeHtml(codePart.slice(last, m.index))
        const cls = m[1] ? 'tok-str' : m[2] ? 'tok-key' : 'tok-num'
        out += `<span class="${cls}">${escapeHtml(m[0])}</span>`
        last = m.index + m[0].length
      }
      out += escapeHtml(codePart.slice(last))
      if (comment) out += `<span class="tok-com">${escapeHtml(comment)}</span>`
      return out
    })
    .join('\n')
}

/* ---------- Inventaire ---------- */

// Vignettes 3D pré-rendues (public/thumbs) : l'illustration SVG reste le repli si l'image manque.
const THUMB_BASE = `${import.meta.env.BASE_URL}thumbs/`
const hasThumb = (p) => p.art !== 'custom'
const thumbImg = (p, cls, lazy = true) =>
  hasThumb(p)
    ? `<img class="${cls}" src="${THUMB_BASE}${p.id}.webp" alt="" ${lazy ? 'loading="lazy" ' : ''}decoding="async" onerror="this.parentElement.classList.remove('has-thumb');this.remove()" />`
    : ''

function partCardTemplate(p, { owned, selected, index }) {
  const removeBtn = `<button class="part-card__remove" type="button" data-action="remove-custom-part" data-id="${p.id}" title="Retirer de mon inventaire" aria-label="Retirer ${escapeHtml(p.name)} de mon inventaire">${icons.x}</button>`
  const check = p.bonus
    ? ''
    : `<label class="part-card__check" title="${owned ? 'Retirer de mon inventaire' : 'Ajouter à mon inventaire'}">
        <input type="checkbox" data-action="toggle" data-id="${p.id}" ${owned ? 'checked' : ''} aria-label="${p.name} dans mon inventaire" />
        <span class="check-dot">${icons.check}</span>
      </label>`
  return `
    <div class="part-card${p.bonus ? ' part-card--bonus' : ''}${owned ? ' is-owned' : ''}${selected ? ' is-selected' : ''}" data-part="${p.id}" style="--i:${Math.min(index, 14)}">
      <button class="part-card__main" type="button" data-action="select" data-id="${p.id}" aria-label="Voir la pièce : ${p.name}">
        <span class="part-card__art${hasThumb(p) ? ' has-thumb' : ''}">${partArt(p)}${thumbImg(p, 'part-card__thumb')}</span>
        <span class="part-card__name">${p.name}</span>
        <span class="part-card__qty">${p.bonus ? 'Hors kit · 3D' : `× ${p.qty}`}</span>
      </button>
      ${p.art === 'custom' ? removeBtn : check}
    </div>`
}

export function partViewerTemplate(p, { owned, used }) {
  const facts = p.bonus
    ? '<div><dt>Origine</dt><dd>Hors kit</dd></div><div><dt>Type</dt><dd>Pièce bonus</dd></div>'
    : `<div><dt>Dans le kit</dt><dd>× ${p.qty}</dd></div><div><dt>Dans mon inventaire</dt><dd>${owned ? 'Oui' : 'Non'}</dd></div>`
  const toggle = p.bonus
    ? ''
    : `<button class="btn ${owned ? 'btn--soft' : 'btn--accent'} btn--full" type="button" data-action="viewer-toggle" data-id="${p.id}">
          ${owned ? `${icons.check}<span>Dans mon inventaire</span>` : '<span>Ajouter à mon inventaire</span>'}
        </button>`
  return `
    <div class="part-viewer">
      <p class="part-viewer__label">Pièce sélectionnée</p>
      <div class="part-viewer__stage">
        <div class="part-viewer__art${hasThumb(p) ? ' has-thumb' : ''}">${partArt(p)}${thumbImg(p, 'part-viewer__thumb')}</div>
        <span class="part-viewer__hint">Glisser pour faire tourner</span>
      </div>
      <div class="part-viewer__body">
        <div class="part-viewer__title">
          <h3>${p.name}</h3>
          <span class="chip">${p.category}</span>
        </div>
        <p class="part-viewer__desc">${p.desc}</p>
        ${used ? `<p class="part-viewer__used">${icons.cube}<span>Utilisée dans le projet vedette</span></p>` : ''}
        <dl class="part-viewer__facts">${facts}</dl>
        ${toggle}
        ${p.art === 'custom' ? `<button class="btn btn--ghost btn--full part-viewer__remove" type="button" data-action="remove-custom-part" data-id="${p.id}">${icons.x}<span>Retirer ce composant</span></button>` : ''}
      </div>
    </div>`
}

export function kitsGridTemplate(view) {
  return kits.map((k) => kitCardTemplate(k, k.id === view.activeKitId)).join('')
}

function kitCardTemplate(kit, active) {
  return `
    <button class="kit-card${active ? ' is-active' : ''}" type="button" data-action="select-kit" data-kit="${kit.id}" aria-pressed="${active}">
      <span class="kit-card__top">
        <span class="tag tag--${kit.tone}">${kit.tag}</span>
        <span class="kit-card__check">${icons.check}</span>
      </span>
      <span class="kit-card__name">${kit.name}</span>
      <span class="kit-card__desc">${kit.desc}</span>
      <span class="kit-card__count">${kit.parts.length} composant${kit.parts.length > 1 ? 's' : ''}</span>
    </button>`
}

function compatBadge(missing) {
  if (missing.length === 0) {
    return `<span class="compat compat--ok">${icons.check}<span>Compatible</span></span>`
  }
  return `<span class="compat compat--warn">${icons.info}<span>Manque ${missing.length} pièce${missing.length > 1 ? 's' : ''}</span></span>`
}

// Aperçu animé du guide actif (écran LCD, afficheur 7 segments, LED, servo…) sur la carte vedette.
const PREVIEW_META = {
  'station-meteo': {
    lcd: ['T:22.5C H:48%', 'Presence detectee'],
    leds: [
      ['green', 'Verte · confort'],
      ['yellow', 'Jaune · hors plage'],
      ['red', 'Rouge · erreur capteur'],
    ],
    note: "Aperçu de l'écran à l'étape 33",
  },
  feu: {
    leds: [
      ['green', 'Verte · passe'],
      ['yellow', 'Jaune · attention'],
      ['red', 'Rouge · arrêt'],
    ],
    note: 'Cycle vert → jaune → rouge ; le bouton piéton allonge le rouge.',
  },
  gyrophare: {
    leds: [
      ['red', 'Rouge · gauche'],
      ['yellow', 'Jaune · droite'],
    ],
    note: 'Éclats alternés, deux fois plus vite que le buzzer.',
  },
  'compteur-binaire': {
    leds: [
      ['green', 'Vert · bit 0'],
      ['yellow', 'Jaune · bit 1'],
      ['red', 'Rouge · bit 2'],
    ],
    note: 'Chaque appui ajoute 1 : les LED comptent en binaire de 0 à 7.',
  },
  radar: {
    leds: [['red', 'Rouge · présence détectée']],
    extra: 'waves',
    note: "La LED s'allume et le buzzer bipe quand un obstacle approche.",
  },
  'boite-musique': {
    leds: [
      ['red', 'Rouge · note 1'],
      ['green', 'Verte · note 2'],
      ['blue', 'Bleue · note 3'],
    ],
    note: 'Chaque bouton joue une note et allume sa LED.',
  },
  'servo-joystick': {
    extra: 'dial',
    note: 'Le joystick fait tourner le servo de 0 à 180° en temps réel.',
  },
  veilleuse: {
    leds: [['blue', 'Bleue · il fait nuit']],
    note: "La photorésistance allume la LED dès que l'obscurité tombe.",
  },
  'thermo-appoint': {
    seg: '23.4',
    leds: [
      ['blue', 'Bleue · trop froid'],
      ['red', 'Rouge · trop chaud'],
    ],
    note: "La température s'affiche en direct sur l'afficheur 7 segments.",
  },
  'lampe-rgb': {
    leds: [['rgb', 'RVB · couleur pilotée']],
    note: 'Chaque bouton de la télécommande change la couleur de la LED.',
  },
  compteur: {
    seg: '0042',
    leds: [['red', 'Rouge · passage compté']],
    note: 'Chaque passage devant le capteur ajoute 1 ; le bouton remet à zéro.',
  },
  minuteur: {
    seg: '05:00',
    leds: [['red', 'Rouge · fin du temps']],
    note: 'Le temps défile ; le buzzer sonne quand il atteint zéro.',
  },
  ventilateur: {
    extra: 'fan',
    leds: [
      ['green', 'Verte · air frais'],
      ['red', 'Rouge · air chaud'],
    ],
    note: 'Le relais lance le ventilateur dès que la température monte.',
  },
  'console-lcd': {
    lcd: ['Score: 12  18s', 'Attrape !'],
    leds: [['green', 'Verte · cible attrapée']],
    note: 'Écran LCD 1602 : score et chrono du jeu en direct.',
  },
}

function projectPreviewTemplate(p, guide, { stepIndex = 0, total = 0, done = 0 } = {}) {
  const meta = PREVIEW_META[p.id] || {}
  const kind = meta.seg
    ? p.id === 'thermo-appoint'
      ? 'Afficheur 7 segments · °C'
      : 'Afficheur 7 segments'
    : meta.extra === 'dial'
      ? 'Servomoteur · 0 à 180°'
      : meta.extra === 'fan'
        ? 'Ventilateur piloté par relais'
        : meta.extra === 'waves'
          ? 'Radar à ultrasons'
          : meta.lcd
            ? 'Écran LCD 1602'
            : 'LED à observer'
  const step = guide.steps?.[stepIndex]
  let visual = ''
  if (meta.seg) {
    visual = `<div class="seg-mock" aria-hidden="true"><span class="seg-mock__digits">${meta.seg}</span></div>`
  } else if (meta.lcd) {
    visual = `<div class="lcd-mock" aria-hidden="true"><div class="lcd-mock__screen">${meta.lcd.map((line) => `<span>${escapeHtml(line)}</span>`).join('')}</div></div>`
  }
  let extra = ''
  if (meta.extra === 'dial') {
    extra = `<div class="dial-mock" aria-hidden="true"><span class="dial-mock__arc"></span><i class="dial-mock__needle"></i><span class="dial-mock__min">0°</span><span class="dial-mock__max">180°</span></div>`
  } else if (meta.extra === 'fan') {
    extra = `<div class="fan-mock" aria-hidden="true"><span class="fan-mock__blades"></span><span class="fan-mock__hub"></span></div>`
  } else if (meta.extra === 'waves') {
    extra = `<div class="waves-mock" aria-hidden="true"><span></span><span></span><span></span></div>`
  }
  const leds = (meta.leds || [])
    .map(([color, label]) => `<li><span class="led-dot led-dot--${color}"></span>${escapeHtml(label)}</li>`)
    .join('')
  return `
    <div class="project-card__screen featured-preview featured-preview--${p.id}">
      <p class="featured-preview__label"><span class="featured-preview__pulse" aria-hidden="true"></span>${escapeHtml(kind)} · aperçu animé</p>
      ${visual}
      ${extra}
      <p class="project-card__screen-note">${escapeHtml(meta.note || `Aperçu animé du guide ${guide.title}`)}</p>
      ${leds ? `<ul class="led-legend led-legend--stage" aria-label="Aperçu des LED">${leds}</ul>` : ''}
      ${
        step
          ? `<p class="featured-preview__step">Étape ${stepIndex + 1} / ${total} · ${escapeHtml(step.hud || step.title)}${done ? ` · ${done} validée${done > 1 ? 's' : ''}` : ''}</p>`
          : ''
      }
    </div>`
}

function projectCardTemplate(p, view) {
  const missing = p.required.filter((id) => !view.owned.has(id))
  const guide = getGuide(p.id)

  if (view.activeGuideId === p.id && guide) {
    const total = guide.steps.length
    const prog = view.progress?.[p.id] || { stepIndex: view.stepIndex, validated: view.validated }
    const done = prog?.validated?.size || 0
    const stepIndex = Math.min(total - 1, prog?.stepIndex || 0)
    const started = done > 0 || stepIndex > 0
    const meta = [
      ['Niveau', guide.difficulty],
      ['Durée', guide.time || guide.duration],
      ['Étapes', String(total)],
      ['Avancement', `${done} / ${total} validées`],
    ]
    return `
      <article class="project-card project-card--featured" data-project="${p.id}">
        <div class="project-card__body">
          <div class="project-card__top">
            <span class="tag tag--light">Guide actif · ${escapeHtml(guide.category || 'Projet')}</span>
            ${compatBadge(missing)}
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p class="project-card__desc">${escapeHtml(p.desc)}</p>
          <ul class="project-card__tags">${(guide.partsSummary || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
          <dl class="project-card__meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>
          <button class="btn btn--accent" type="button" data-action="launch-guide">
            <span>${started ? `Reprendre le guide 3D · étape ${stepIndex + 1}` : 'Lancer le guide 3D'}</span>${icons.arrowRight}
          </button>
          <button class="btn btn--ghost project-card__3d-link" type="button" data-action="open-project-3d" data-project="${p.id}">
            ${icons.rotate}<span>Voir le montage en 3D</span>
          </button>
          <p class="project-card__hint">Guide sélectionné : il reste affiché ici et ta progression est conservée à chaque visite.</p>
        </div>
        ${projectPreviewTemplate(p, guide, { stepIndex, total, done })}
      </article>`
  }

  const totalSteps = guide?.steps?.length || 0
  const prog = guide ? view.progress?.[p.id] : null
  const doneSteps = prog?.validated?.size || 0
  const progStep = Math.min(Math.max(0, totalSteps - 1), prog?.stepIndex || 0)
  const started = totalSteps > 0 && (doneSteps > 0 || progStep > 0)
  const progPct = totalSteps ? Math.round(((progStep + 1) / totalSteps) * 100) : 0

  const partsHtml = p.required
    .map((id) => {
      const part = view.partsMap[id]
      if (!part) return ''
      const has = view.owned.has(id)
      return `<li class="mini-part${has ? '' : ' is-missing'}" title="${part.name}${has ? '' : ' (manquant)'}">${partArt(part)}</li>`
    })
    .join('')

  const partsList = p.required
    .map((id) => {
      const part = view.partsMap[id]
      if (!part) return ''
      const has = view.owned.has(id)
      return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${part.name}</span></li>`
    })
    .join('')

  return `
    <article class="project-card" data-project="${p.id}">
      <div class="project-card__top">
        <span class="tag tag--${p.difficulty === 'Débutant' ? 'sage' : 'amber'}">${p.difficulty}</span>
        ${compatBadge(missing)}
      </div>
      <h3>${p.title}</h3>
      <p class="project-card__desc">${p.desc}</p>
      ${
        started
          ? `<div class="project-card__progress">
        <p class="project-card__progress-label">Étape <strong>${progStep + 1}</strong> / ${totalSteps} <span>· ${doneSteps} validée${doneSteps > 1 ? 's' : ''}</span></p>
        <div class="project-card__progress-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${totalSteps}" aria-valuenow="${progStep + 1}" aria-label="Progression : étape ${progStep + 1} sur ${totalSteps}"><span style="width:${progPct}%"></span></div>
      </div>`
          : ''
      }
      <ul class="project-card__parts" aria-label="Pièces nécessaires">${partsHtml}</ul>
      <details class="project-card__more">
        <summary>Voir le matériel (${p.required.length} pièces)</summary>
        <ul class="project-card__parts-list">${partsList}</ul>
      </details>
      <div class="project-card__footer${guide ? ' project-card__footer--with-thumb' : ''}">
        <div class="project-card__footer-main">
          <span class="project-card__time">${icons.clock}<span>${p.time}</span></span>
          ${
            guide
              ? `<div class="project-card__actions">
                  <button class="btn btn--ghost btn--sm" type="button" data-action="open-project-apercu" data-project="${p.id}">Aperçu</button>
                  <button class="btn btn--dark btn--sm" type="button" data-action="open-project-guide" data-project="${p.id}">${icons.steps}<span>Ouvrir le guide 3D</span></button>
                </div>`
              : '<span class="soon-pill">Guide bientôt</span>'
          }
        </div>
        ${
          guide
            ? `<button class="project-card__preview project-card__preview--thumb" type="button" data-action="open-project-3d" data-project="${p.id}" aria-label="Voir ${escapeHtml(p.title)} en 3D (vue interactive)" title="Voir en 3D">
                <img src="/previews/${p.id}.webp" alt="" width="960" height="640" loading="lazy" decoding="async" onerror="this.closest('.project-card__preview').classList.add('is-missing');this.remove()" />
                <span class="project-card__preview-tag" aria-hidden="true">${icons.cube}<span>3D</span></span>
                <span class="project-card__preview-cta" aria-hidden="true">${icons.rotate}<span>Voir en 3D</span></span>
              </button>`
            : ''
        }
      </div>
    </article>`
}

const DIFFICULTY_RANK = { Débutant: 0, Intermédiaire: 1, Avancé: 2 }

function projectMinutes(time = '') {
  const h = /(\d+)\s*h/.exec(time)
  const m = /(\d+)\s*min/.exec(time)
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
}

// Ordre du catalogue : le guide actif reste la carte vedette, puis le reste suit le tri choisi.
// « Priorité » garde la station météo en premier ; « Difficulté » et « Durée » classent le catalogue.
export function orderedProjects(view) {
  const mode = view.catalogSort || 'priority'
  const featured = projects.find((p) => p.id === view.activeGuideId)
  const priority = (p) => (p.id === 'station-meteo' ? 0 : 1)
  const rest = projects.filter((p) => p.id !== view.activeGuideId)
  rest.sort((a, b) => {
    if (mode === 'difficulty') return (DIFFICULTY_RANK[a.difficulty] ?? 9) - (DIFFICULTY_RANK[b.difficulty] ?? 9) || priority(a) - priority(b)
    if (mode === 'duration') return projectMinutes(a.time) - projectMinutes(b.time) || priority(a) - priority(b)
    return priority(a) - priority(b)
  })
  return featured ? [featured, ...rest] : rest
}

export function projectsGridTemplate(view) {
  return orderedProjects(view).map((p) => projectCardTemplate(p, view)).join('')
}

export function ideaResultTemplate(result, view) {
  const partName = (id) => view.partsMap[id]?.name || id

  if (result.type === 'project') {
    const p = result.project
    const missing = result.missing
    const ok = missing.length === 0
    const rows = p.required
      .map((id) => {
        const has = view.owned.has(id)
        return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${partName(id)}</span></li>`
      })
      .join('')
    return `
      <div class="idea-result__head">
        <span class="idea-result__label">Projet le plus proche</span>
        ${compatBadge(missing)}
      </div>
      <h3>${p.title}</h3>
      <p class="idea-result__desc">${p.desc}</p>
      <ul class="idea-parts">${rows}</ul>
      <p class="idea-result__note">${ok ? 'Tu as toutes les pièces nécessaires pour ce montage.' : `Il manque : ${missing.map(partName).join(', ')}.`}</p>
      ${
        getGuide(p.id)
          ? `<button class="btn btn--dark btn--sm" type="button" data-action="open-project-guide" data-project="${p.id}">${icons.cube}<span>Ouvrir le guide 3D</span></button>`
          : '<span class="soon-pill">Guide en préparation</span>'
      }`
  }

  if (result.type === 'custom') {
    const rows = result.needs
      .map((id) => {
        const has = view.owned.has(id)
        return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${partName(id)}</span></li>`
      })
      .join('')
    return `
      <div class="idea-result__head"><span class="idea-result__label">Pièces estimées pour ton idée</span></div>
      <ul class="idea-parts">${rows}</ul>
      <p class="idea-result__note">${
        result.missing.length === 0
          ? "Tu as tout ce qu'il faut. Ce montage n'a pas encore de guide dédié."
          : `Il manque : ${result.missing.map(partName).join(', ')}.`
      }</p>`
  }

  // Idée suggérée : accroche, montage proche (fiche « Aperçu ») et pièces à prévoir.
  if (result.type === 'suggest') {
    const idea = result.idea
    const target = idea ? projects.find((p) => p.id === idea.projectId) : null
    if (!idea || !target) return '<p class="idea-result__note">Cette idée n\'est plus disponible. Choisis-en une autre.</p>'
    const rows = target.required
      .map((id) => {
        const has = view.owned.has(id)
        return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${partName(id)}</span></li>`
      })
      .join('')
    const missing = target.required.filter((id) => !view.owned.has(id))
    return `
      <div class="idea-result__head">
        <span class="idea-result__label">Idée suggérée</span>
        ${compatBadge(missing)}
      </div>
      <h3>${escapeHtml(idea.label)}</h3>
      <p class="idea-result__desc">${escapeHtml(idea.hint)}</p>
      <p class="idea-result__note">Montage le plus proche : <strong>${escapeHtml(target.title)}</strong> (${escapeHtml(target.difficulty)}, ${escapeHtml(target.time)}).</p>
      <ul class="idea-parts">${rows}</ul>
      <p class="idea-result__note">${missing.length ? `Il manque : ${missing.map(partName).join(', ')}.` : 'Tu as toutes les pièces pour le réaliser.'} Sa fiche décrit le montage de base et son code : adapte-le pour ton idée.</p>
      <div class="idea-actions">
        <button class="btn btn--dark btn--sm" type="button" data-action="open-project-apercu" data-project="${target.id}">${icons.bulb}<span>Voir la fiche « Aperçu »</span></button>
        ${getGuide(target.id) ? `<button class="btn btn--ghost btn--sm" type="button" data-action="open-project-guide" data-project="${target.id}">${icons.cube}<span>Ouvrir le guide 3D</span></button>` : ''}
      </div>`
  }

  if (result.type === 'inspire') {
    if (!result.items.length) {
      return `
        <div class="idea-result__head"><span class="idea-result__label">Inspire-moi</span></div>
        <p class="idea-result__note">Aucun projet complet avec les pièces cochées. Coche plus de pièces ou choisis un kit plus complet.</p>`
    }
    const rows = result.items
      .map((p, i) => {
        return `<li class="idea-item">
          <span class="idea-item__rank">${i + 1}</span>
          <div class="idea-item__body">
            <p class="idea-item__title">${p.title}</p>
            <p class="idea-item__meta">${p.difficulty} · ${p.time} · réalisable avec tes pièces</p>
          </div>
          ${
            getGuide(p.id)
              ? `<button class="btn btn--dark btn--sm" type="button" data-action="open-project-guide" data-project="${p.id}" aria-label="Ouvrir le guide : ${p.title}">${icons.arrowRight}</button>`
              : '<span class="soon-pill">Bientôt</span>'
          }
        </li>`
      })
      .join('')
    return `
      <div class="idea-result__head"><span class="idea-result__label">Idées réalisables avec tes pièces</span></div>
      <ol class="idea-items">${rows}</ol>`
  }

  return `
    <div class="idea-result__head"><span class="idea-result__label">Je n'ai pas reconnu de projet</span></div>
    <p class="idea-result__note">Ajoute quelques mots-clés : température, écran LCD, présence, LED, buzzer, bouton…</p>`
}

export function catalogTemplate(view) {
  const activeGuide = view.activeGuide || getGuide(view.activeGuideId) || getGuide('station-meteo')
  const activeProg = view.progress?.[activeGuide.id] || { stepIndex: view.stepIndex, validated: view.validated }
  const activeStarted = (activeProg?.validated?.size || 0) > 0 || (activeProg?.stepIndex || 0) > 0
  const activeCta = `${activeStarted ? 'Reprendre' : 'Lancer'} ${escapeHtml(activeGuide.title)}`
  const sort = view.catalogSort || 'priority'
  const sortOptions = [
    ['priority', 'Priorité', 'Station météo en premier, puis le catalogue'],
    ['difficulty', 'Difficulté', 'Du plus simple au plus exigeant'],
    ['duration', 'Durée', 'Les montages les plus courts d’abord'],
  ]
  const sortHint = sortOptions.find(([value]) => value === sort)?.[2] || ''

  return `
    <div class="page page--montages">
      <section class="banner">
        <div class="banner__text">
          <p class="eyebrow"><span class="eyebrow__dash"></span>Atelier 3D · Sans soudure</p>
          <h1>Qu'est-ce qu'on monte <em>aujourd'hui</em> ?</h1>
          <p class="banner__lead">Choisis un montage, décris une idée ou coche tes pièces dans l'inventaire. PinPilot vérifie la compatibilité et t'explique chaque branchement, broche par broche.</p>
        </div>
        <button class="btn btn--accent btn--lg banner__cta" type="button" data-action="resume-guide">
          <span>${activeCta}</span>${icons.arrowRight}
        </button>
        <div class="banner__art" aria-hidden="true">
          <svg class="hero-board" viewBox="0 0 420 310" fill="none" focusable="false">
            <defs>
              <radialGradient id="hb-sapphire-halo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.42" />
                <stop offset="52%" stop-color="#2563EB" stop-opacity="0.14" />
                <stop offset="100%" stop-color="#050811" stop-opacity="0" />
              </radialGradient>
              <linearGradient id="hb-die-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1E3A8A" stop-opacity="0.78" />
                <stop offset="50%" stop-color="#0D1528" stop-opacity="0.96" />
                <stop offset="100%" stop-color="#080D1A" stop-opacity="0.98" />
              </linearGradient>
              <linearGradient id="hb-die-rim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.9" />
                <stop offset="48%" stop-color="#3B82F6" stop-opacity="0.55" />
                <stop offset="100%" stop-color="#1D4ED8" stop-opacity="0.25" />
              </linearGradient>
              <linearGradient id="hb-trace-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#2563EB" stop-opacity="0.15" />
                <stop offset="50%" stop-color="#60A5FA" stop-opacity="0.95" />
                <stop offset="100%" stop-color="#2563EB" stop-opacity="0.15" />
              </linearGradient>
            </defs>
            <circle cx="210" cy="155" r="136" fill="url(#hb-sapphire-halo)" />
            <rect x="86" y="42" width="248" height="226" rx="28" class="hb-board" />
            <rect x="116" y="72" width="188" height="166" rx="20" class="hb-frame" />
            <path d="M138 72V56M156 72V56M174 72V56M192 72V56M210 72V56M228 72V56M246 72V56M264 72V56M282 72V56M138 238V254M156 238V254M174 238V254M192 238V254M210 238V254M228 238V254M246 238V254M264 238V254M282 238V254" class="hb-pins" />
            <path d="M116 106H98M116 126H98M116 146H98M116 166H98M116 186H98M116 206H98M304 106H322M304 126H322M304 146H322M304 166H322M304 186H322M304 206H322" class="hb-pins" />
            <path d="M38 110H98M38 156H116M38 202H98M382 110H322M382 156H304M382 202H322" class="hb-trace" />
            <path d="M38 110H98" class="hb-trace hb-trace--cobalt" />
            <path d="M322 156H382" class="hb-trace hb-trace--ice" />
            <path d="M322 202H362V256H382" class="hb-trace hb-trace--signal" />
            <path d="M38 110H98M116 146H158" class="hb-flow" />
            <rect x="148" y="96" width="124" height="118" rx="18" fill="url(#hb-die-fill)" stroke="url(#hb-die-rim)" stroke-width="1.6" class="hb-chip" />
            <rect x="160" y="108" width="100" height="94" rx="12" class="hb-die-inner" />
            <circle cx="174" cy="122" r="3" class="hb-led" />
            <circle cx="187" cy="122" r="3" class="hb-led hb-led--signal" />
            <path d="M180 156h18l8-14h14l8 28h12" class="hb-trace hb-trace--ice" stroke-width="2" />
            <text x="210" y="182" text-anchor="middle" class="hb-note">PINPILOT</text>
            <text x="210" y="195" text-anchor="middle" class="hb-note hb-note--dim">UNO R3 · 5V</text>
            <g class="hb-pad"><circle cx="38" cy="110" r="7" /><circle cx="38" cy="110" r="2.6" class="hb-pad__core" /></g>
            <g class="hb-pad"><circle cx="382" cy="156" r="7" /><circle cx="382" cy="156" r="2.6" class="hb-pad__core" /></g>
            <g class="hb-pad"><circle cx="382" cy="256" r="7" /><circle cx="382" cy="256" r="2.6" class="hb-pad__core" /></g>
            <g class="hb-pad"><circle cx="38" cy="202" r="7" /><circle cx="38" cy="202" r="2.6" class="hb-pad__core" /></g>
            <text x="26" y="96" class="hb-label">5V</text>
            <text x="368" y="142" class="hb-label">D7</text>
            <text x="366" y="280" class="hb-label">D2</text>
            <text x="18" y="226" class="hb-label">GND</text>
          </svg>
        </div>
      </section>

      <section class="idea-bar" aria-labelledby="idea-title">
        <div class="panel idea-panel idea-panel--bar">
          <header class="idea-bar__head">
            <h2 id="idea-title">Vérifier une idée</h2>
            <p>Décris ce que tu veux créer, PinPilot vérifie les pièces.</p>
          </header>
          <div class="idea-bar__field">
            <label class="sr-only" for="idea-input">Décris ton idée de projet</label>
            <textarea id="idea-input" rows="1" placeholder="Ex. : une lampe d'ambiance pilotée à la télécommande…" aria-label="Décris ton idée de projet"></textarea>
            <div class="idea-actions">
              <button class="btn btn--accent" type="button" data-action="analyze-idea">Vérifier mes pièces</button>
              <button class="btn btn--ghost" type="button" data-action="inspire-me">${icons.sparkles}<span>Inspire-moi</span></button>
            </div>
          </div>
          <div id="idea-suggest-mount"></div>
          <div class="idea-result" id="idea-result" hidden></div>
        </div>
      </section>

      <section class="section section--catalog" aria-labelledby="projects-title">
        <header class="section-head section-head--catalog">
          <div class="section-head__title">
            <div>
              <h2 id="projects-title">Montages compatibles</h2>
              <p>Ton guide actif s'affiche en grand avec son aperçu animé ; chaque montage a son aperçu 3D, son guide pas à pas et sa compatibilité avec tes pièces.</p>
            </div>
          </div>
          <div class="catalog-sort" role="group" aria-label="Trier les montages">
            <span class="catalog-sort__label">Trier par</span>
            <div class="catalog-sort__options">
              ${sortOptions
                .map(
                  ([value, label, hint]) =>
                    `<button class="sort-chip${sort === value ? ' is-active' : ''}" type="button" data-action="sort-catalog" data-sort="${value}" aria-pressed="${sort === value}" title="${escapeHtml(hint)}">${label}</button>`,
                )
                .join('')}
            </div>
            <p class="catalog-sort__hint" id="catalog-sort-hint">${escapeHtml(sortHint)}</p>
          </div>
        </header>
        <div class="projects-grid" id="projects-grid">${projectsGridTemplate(view)}</div>
      </section>
    </div>`
}

// Puces « Idées pour toi » proposées sous la barre « Vérifier une idée » (5 au plus).
// kind 'project' : data-action="suggest-idea" ouvre le guide 3D ; kind 'idea' : ouvre la fiche « Aperçu » du montage proche.
export function suggestIdeasTemplate(view) {
  const ideas = suggestIdeas(view.owned, { activeGuideId: view.activeGuideId, limit: 5 })
  if (!ideas.length) return ''
  const chips = ideas
    .map((it) => {
      const label = it.kind === 'idea' ? it.label : it.projectTitle || it.label
      const meta =
        it.kind !== 'idea' && it.missing.length
          ? `· manque ${it.missing.length} pièce${it.missing.length > 1 ? 's' : ''}`
          : `· ${it.time}`
      const title =
        it.kind === 'idea'
          ? `${it.label} — ${it.hint} (ouvre la fiche « ${it.projectTitle} »)`
          : it.missing.length
            ? `Il manque : ${it.missing.join(', ')}`
            : it.hint || it.label
      return `<button class="idea-chip idea-chip--${it.kind}" type="button" data-action="suggest-idea" data-kind="${it.kind}" data-suggest="${escapeHtml(it.id)}" data-project="${escapeHtml(it.projectId)}" title="${escapeHtml(title)}" aria-label="${escapeHtml(`Suggérer : ${label}`)}"><span class="idea-chip__label">${escapeHtml(label)}</span><span class="idea-chip__meta">${escapeHtml(meta)}</span></button>`
    })
    .join('')
  return `
    <div class="idea-suggest" id="idea-suggest" role="group" aria-label="Idées suggérées selon tes pièces">
      <span class="idea-suggest__label">${icons.sparkles}<span>Idées pour toi</span></span>
      <div class="idea-suggest__chips">${chips}</div>
    </div>`
}

export function inventoryTemplate(view) {
  const { owned, selectedPartId, allParts, partsMap, activeKitId, customParts, extraParts = [], extraCategory, kitCount } = view
  const activeKit = kits.find((k) => k.id === activeKitId) || kits[kits.length - 1]
  const cats = [...categories, ...(extraParts.length ? [extraCategory] : []), ...(customParts.length ? ['Ajoutées'] : [])]

  let index = 0
  const groups = cats
    .map((category) => {
      const items = allParts.filter((p) => p.category === category)
      if (!items.length) return ''
      const cards = items
        .map((p) => partCardTemplate(p, { owned: owned.has(p.id), selected: selectedPartId === p.id, index: index++ }))
        .join('')
      return `
        <section class="part-group" aria-label="${category}">
          <h3 class="part-group__title"><span>${category}</span></h3>
          ${category === extraCategory ? '<p class="part-group__note">Pièces qui ne sont pas dans le kit ELEGOO : touche une carte pour l’observer en 3D et découvrir ses broches.</p>' : ''}
          <div class="parts-grid">${cards}</div>
        </section>`
    })
    .join('')

  const selected = partsMap[selectedPartId] || allParts[0]

  return `
    <div class="page page--inventaire">
      <header class="inventory-head">
        <div class="inventory-head__text">
          <p class="eyebrow"><span class="eyebrow__dash"></span>Atelier v1.4 · Sans soudure</p>
          <h1>Mon <em>inventaire</em></h1>
          <p class="inventory-head__lead">Coche les pièces que tu as sous la main : la compatibilité des montages se met à jour en direct.</p>
        </div>
        <button class="btn btn--ghost inventory-head__cta" type="button" data-action="go-montages"><span>Voir les montages</span>${icons.arrowRight}</button>
      </header>

      <section class="section section--kits" aria-labelledby="kits-title">
        <header class="section-head">
          <div class="section-head__title">
            <div>
              <h2 id="kits-title">Kit de démarrage</h2>
              <p>Pré-coche automatiquement tes composants en un clic.</p>
            </div>
          </div>
          <span class="kit-badge" id="active-kit-badge">Actif : ${activeKit.name}</span>
        </header>
        <div class="kits-grid" id="kits-grid">${kitsGridTemplate(view)}</div>
      </section>

      <section class="section section--inventory" aria-label="Inventaire sur le bureau">
        <div class="work-grid">
          <div class="panel inventory-panel">
            <header class="panel-heading">
              <div class="section-head__title">
                <div>
                  <h2>Inventaire sur le bureau</h2>
                  <p>Coche ou ajoute les pièces que tu as sous la main.</p>
                </div>
              </div>
              <div class="panel-heading__actions">
                <span class="count-pill" id="inventory-count">${owned.size} / ${kitCount ?? allParts.length} pièces</span>
                <button class="btn btn--ghost btn--sm inventory-clear" type="button" data-action="clear-inventory" title="Décocher toutes les pièces et retirer les composants ajoutés"${owned.size === 0 && !customParts.length ? ' disabled' : ''}>${icons.reset}<span>Tout effacer</span></button>
              </div>
            </header>
            ${groups}
            <form class="add-part" data-form="add-part">
              <input type="text" name="partName" placeholder="Ajouter un composant (ex. : écran OLED, capteur de son…)" aria-label="Nom du composant à ajouter" autocomplete="off" />
              <button class="btn btn--dark btn--sm" type="submit">${icons.plus}<span>Ajouter</span></button>
            </form>
          </div>

          <aside class="side">
            <section class="panel viewer-panel" aria-label="Pièce sélectionnée">
              ${partViewerTemplate(selected, { owned: owned.has(selected.id), used: view.featuredPartIds.has(selected.id) })}
            </section>
          </aside>
        </div>
      </section>
    </div>`
}

/* ---------- Guide 3D ---------- */

export function guideShellTemplate(guide) {
  const time = guide.time || guide.duration || ''
  return `
    <div class="page page--guide" data-guide="${escapeHtml(guide.id)}">
      <header class="guide-head">
        <div class="guide-head__top">
          <div>
            <p class="eyebrow"><span class="eyebrow__dash"></span>Guide de montage 3D · ${escapeHtml(guide.category || 'Projet')}</p>
            <h1>${escapeHtml(guide.title)}</h1>
          </div>
          <div class="guide-head__actions">
            <label class="guide-switch">
              <select class="guide-switch__select" data-action="switch-guide" aria-label="Changer de montage" title="Changer de montage">
                ${catalogGuides
                  .map((g) => `<option value="${escapeHtml(g.id)}"${g.id === guide.id ? ' selected' : ''}>${escapeHtml(g.title)}</option>`)
                  .join('')}
              </select>
            </label>
            ${
              shareStepEnabled
                ? `<button class="btn btn--ghost" type="button" data-action="share-step" aria-label="Partager l’étape" title="Partager l’étape">${icons.qr}<span>Partager l’étape</span></button>`
                : ''
            }
            <button class="btn btn--ghost" type="button" data-action="go-inventaire" aria-label="Retour à l'inventaire" title="Retour à l'inventaire">${icons.arrowLeft}<span>Retour à l'inventaire</span></button>
          </div>
        </div>
        <ul class="meta-row">
          <li class="meta-chip">${icons.gauge}<span>${escapeHtml(guide.difficulty || '')}</span></li>
          <li class="meta-chip">${icons.clock}<span>${escapeHtml(time)}</span></li>
          <li class="meta-chip">${icons.cube}<span>${guide.steps.length} étapes</span></li>
          <li class="meta-chip">${icons.box}<span>${(guide.partsSummary || []).length} familles de pièces</span></li>
        </ul>
      </header>
      <div id="guide-progress"></div>
      <div id="guide-stepbar"></div>
      <div class="guide-grid">
        <div class="guide-stage-col">${viewportTemplate(guide)}</div>
        <div class="step-mount" id="step-mount"></div>
        ${codeCardTemplate(guide)}
      </div>
    </div>`
}

export function viewportTemplate(guide) {
  const total = guide?.steps?.length || 0
  return `
    <section class="panel viewport-panel" aria-label="Vue 3D du montage">
      <div class="viewport" id="viewport">
        <div class="viewport__hud">
          <div class="hud-top">
            <span class="hud-dash" aria-hidden="true"></span>
            <p class="hud-title">Arduino Uno · Breadboard</p>
          </div>
          <p class="hud-sub">5 V DC · 16 MHz · Sans soudure</p>
          <div class="hud-steprow">
            <span class="hud-kicker">Étape</span>
            <p class="hud-step" id="hud-step-num">01</p>
            ${total ? `<span class="hud-total">/ ${String(total).padStart(2, '0')}</span>` : ''}
          </div>
          <p class="hud-legend" id="hud-legend">Préparer le poste</p>
        </div>
        <div class="viewport__actions">
          <button class="hud-btn hud-btn--play viewport__play" type="button" data-action="play-wiring" title="Animer le branchement de cette étape">${icons.play}<span>Voir le branchement</span></button>
          <button class="hud-btn viewport__reset" type="button" data-action="reset-camera" title="Recentrer la caméra sur le montage">${icons.reset}<span>Recentrer</span></button>
        </div>
        <div class="viewport__canvas" id="scene-container">
          <div class="callout-layer" id="callout-layer"></div>
          <div class="viewport__fallback" id="viewport-fallback" hidden>
            ${stageArt()}
            <p>La vue 3D n'est pas disponible sur ce navigateur (WebGL bloqué ou trop lent). Le tableau de câblage reste complet.</p>
            <button class="hud-btn" type="button" data-action="retry-guide-scene">${icons.reset}<span>Réessayer la vue 3D</span></button>
          </div>
        </div>
        <div class="viewport__hint" title="Raccourcis clavier : ← → changent d’étape, 1–4 changent de caméra, Espace lance le branchement">Glisser : tourner · Molette : zoomer</div>
      </div>
      <div class="viewport__controls">
          <div class="hud-group hud-group--cam">
            <span class="hud-label">Caméra</span>
            <div class="hud-row">
              <button class="hud-chip is-active" type="button" data-action="cam" data-cam="hero" title="Vue 3/4 du montage">3/4</button>
              <button class="hud-chip" type="button" data-action="cam" data-cam="top" title="Vue de dessus">Dessus</button>
              <button class="hud-chip" type="button" data-action="cam" data-cam="side" title="Vue de côté">Côté</button>
              <button class="hud-chip" type="button" data-action="cam" data-cam="iso" title="Vue isométrique">Iso</button>
            </div>
          </div>
          <div class="hud-group">
            <span class="hud-label">Affichage</span>
            <div class="hud-row">
              <button class="hud-chip" type="button" data-action="toggle-wireframe" title="Afficher le maillage des pièces">Filaire</button>
              <button class="hud-chip is-active" type="button" data-action="toggle-callouts" title="Afficher ou masquer les étiquettes du montage">Légendes</button>
            </div>
          </div>
          <div class="hud-group hud-group--zoom">
            <span class="hud-label">Zoom</span>
            <div class="hud-row">
              <button class="hud-chip hud-chip--icon" type="button" data-action="zoom-out" aria-label="Dézoomer" title="Dézoomer">${icons.minus}</button>
              <button class="hud-chip hud-chip--icon" type="button" data-action="zoom-in" aria-label="Zoomer" title="Zoomer">${icons.plus}</button>
            </div>
          </div>
      </div>
    </section>`
}

export function progressTemplate({ guide, stepIndex, validated }) {
  const total = guide.steps.length
  const current = guide.steps[stepIndex]
  const pct = Math.round(((stepIndex + 1) / total) * 100)
  const isDone = validated.has(current.id)
  const doneCount = guide.steps.filter((s) => validated.has(s.id)).length
  const started = doneCount > 0 || stepIndex > 0
  const resetBtn = started
    ? `<button class="progress-card__reset" type="button" data-action="reset-progress" title="Remettre la progression de ce guide à zéro">${icons.reset}<span>Réinitialiser</span></button>`
    : ''

  const dots = guide.steps
    .map((s, i) => {
      const done = validated.has(s.id)
      const isCurrent = i === stepIndex
      const cls = ['step-dot', isCurrent ? 'is-current' : '', done ? 'is-done' : ''].filter(Boolean).join(' ')
      const state = done ? ' — validée' : isCurrent ? ' — en cours' : ''
      return `<li><button type="button" class="${cls}" data-action="jump" data-step="${i}" title="Étape ${i + 1} : ${escapeHtml(s.title)}${state}" aria-label="Étape ${i + 1} : ${escapeHtml(s.title)}${state}"${isCurrent ? ' aria-current="step"' : ''}>${done ? icons.check : i + 1}</button></li>`
    })
    .join('')

  return `
    <section class="progress-card" aria-label="Progression dans le guide">
      <div class="progress-card__top">
        <div class="progress-card__info">
          <p class="progress-card__project">Projet : ${escapeHtml(guide.title)} · ${escapeHtml(guide.category || 'Projet')}</p>
          <div class="progress-card__labelrow">
            <p class="progress-card__label">Étape <strong>${stepIndex + 1}</strong> sur ${total}</p>
            <span class="progress-card__stats">
              <span class="progress-card__done" title="Étapes validées dans ce guide">${icons.check}<span>${doneCount} étape${doneCount > 1 ? 's' : ''} validée${doneCount > 1 ? 's' : ''}</span></span>
              <span class="progress-card__pct">${pct} %</span>
              ${resetBtn}
            </span>
          </div>
          <div class="progress-card__bar" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${stepIndex + 1}" aria-label="Étape ${stepIndex + 1} sur ${total}">
            <span style="width:${pct}%"></span>
          </div>
        </div>
        <div class="progress-card__controls">
          <button class="btn btn--ghost" type="button" data-action="prev"${stepIndex === 0 ? ' disabled' : ''}>${icons.arrowLeft}<span>Précédent</span></button>
          <button class="btn btn--soft${isDone ? ' is-done' : ''}" type="button" data-action="validate" aria-pressed="${isDone}" title="${isDone ? 'Étape validée — retirer la validation' : "Marquer l'étape comme validée"}">
            ${icons.check}<span>${isDone ? 'Étape validée' : 'Valider'}</span>
          </button>
          <button class="btn btn--dark" type="button" data-action="next"${stepIndex === total - 1 ? ' disabled' : ''}><span>${stepIndex === total - 1 ? 'Dernière étape' : 'Suivant'}</span>${icons.arrowRight}</button>
        </div>
      </div>
      <ol class="stepper" aria-label="Aller à une étape">${dots}</ol>
    </section>`
}

export function stepBarTemplate({ guide, stepIndex, validated }) {
  const total = guide.steps.length
  const step = guide.steps[stepIndex]
  const isDone = step ? validated.has(step.id) : false
  return `
    <nav class="stepbar" aria-label="Barre d'actions des étapes">
      <button class="stepbar__btn stepbar__btn--prev" type="button" data-action="prev"${stepIndex === 0 ? ' disabled' : ''} aria-label="Étape précédente" title="Étape précédente">${icons.arrowLeft}</button>
      <span class="stepbar__pos" aria-hidden="true">${stepIndex + 1}/${total}</span>
      <button class="stepbar__btn stepbar__btn--validate${isDone ? ' is-done' : ''}" type="button" data-action="validate" aria-pressed="${isDone}" title="${isDone ? 'Étape validée — retirer la validation' : "Marquer l'étape comme validée"}" aria-label="${isDone ? 'Étape validée' : "Valider l'étape"}">${icons.check}<span>${isDone ? 'Validée' : 'Valider'}</span></button>
      <button class="stepbar__btn stepbar__btn--next" type="button" data-action="next"${stepIndex === total - 1 ? ' disabled' : ''}${stepIndex === total - 1 ? '' : ' title="Passer à l\'étape suivante"'}><span>${stepIndex === total - 1 ? 'Dernière étape' : 'Suivant'}</span>${icons.arrowRight}</button>
    </nav>`
}

function pinHtml(text) {
  const parts = String(text).split(' · ')
  if (parts.length < 2) return `<span class="pin">${escapeHtml(text)}</span>`
  return `<span class="pin"><strong>${escapeHtml(parts[0])}</strong><span class="pin__detail">· ${escapeHtml(parts.slice(1).join(' · '))}</span></span>`
}

function wiresTableHtml(step) {
  if (!step.wires.length) {
    return `<p class="no-wires">${icons.info}<span>Aucune connexion à faire dans cette étape.</span></p>`
  }
  const rows = step.wires
    .map((w, i) => {
      const c = wireColors[w.color] || wireColors.yellow
      return `<tr class="wiring__row" style="--c:${c.hex}">
              <td class="wiring__num"><span class="wiring__idx">${String(i + 1).padStart(2, '0')}</span></td>
              <td class="wiring__from">${pinHtml(w.from)}</td>
              <td class="wiring__to"><span class="wiring__to-in"><span class="wiring__arrow" aria-hidden="true">${icons.arrowRight}</span>${pinHtml(w.to)}</span></td>
              <td class="wiring__wire"><span class="wire"><span class="wire__dot" aria-hidden="true"></span><span class="wire__label">${c.label}</span></span></td>
            </tr>`
    })
    .join('')
  return `<div class="table-wrap"><table class="wiring">
        <thead><tr><th scope="col">#</th><th scope="col">De</th><th scope="col">Vers</th><th scope="col">Fil</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`
}

function wireCountHtml(step) {
  const n = step.wires.length
  return n ? `<span class="block__count">${n} fil${n > 1 ? 's' : ''}</span>` : ''
}

export function stepPanelTemplate({ guide, stepIndex, owned, partsMap, validated = new Set() }) {
  const step = guide.steps[stepIndex]
  const total = guide.steps.length
  const isDone = validated.has(step.id)

  const partsHtml = step.parts
    .map(({ id, qty }) => {
      const p = partsMap[id]
      if (!p) return ''
      const has = owned.has(id)
      return `<li class="step-part${has ? '' : ' is-missing'}">
        <span class="step-part__art">${partArt(p)}</span>
        <span class="step-part__name">${escapeHtml(p.name)}</span>
        <span class="step-part__qty">${has ? `× ${qty}` : 'manquant'}</span>
      </li>`
    })
    .join('')

  const wiresHtml = wiresTableHtml(step)

  const checksHtml = step.checks
    .map((c) => `<li><label class="check-row"><input type="checkbox" /><span class="validate__box">${icons.check}</span><span>${escapeHtml(c)}</span></label></li>`)
    .join('')

  const troublesHtml = (step.troubles || [])
    .map((t) => `<li><p class="trouble__q">${escapeHtml(t.q)}</p><p class="trouble__a">${escapeHtml(t.a)}</p></li>`)
    .join('')

  return `
    <article class="panel step-panel">
      <header class="step-panel__head">
        <span class="step-badge">Étape ${String(stepIndex + 1).padStart(2, '0')}</span>
        <h2>${escapeHtml(step.title)}</h2>
        <p class="step-panel__intro">${escapeHtml(step.intro)}</p>
      </header>

      <section class="block">
        <h3 class="block__title">${icons.wire}<span>Câblage broche à broche</span>${wireCountHtml(step)}</h3>
        ${wiresHtml}
      </section>

      <section class="block">
        <h3 class="block__title">${icons.box}<span>Pièces requises</span></h3>
        <ul class="step-parts">${partsHtml}</ul>
      </section>

      <section class="block">
        <h3 class="block__title">${icons.listCheck}<span>À vérifier</span></h3>
        <ul class="checks">${checksHtml}</ul>
      </section>

      ${step.tip ? `<p class="tip">${icons.bulb}<span>${escapeHtml(step.tip)}</span></p>` : ''}

      <section class="trouble-box">
        <h3 class="trouble-box__title">${icons.tool}<span>Dépannage rapide</span></h3>
        <ul class="troubles">${troublesHtml}</ul>
      </section>

      <nav class="step-nav" aria-label="Navigation entre les étapes">
        <button class="btn btn--ghost" type="button" data-action="prev"${stepIndex === 0 ? ' disabled' : ''} aria-label="Étape précédente">${icons.arrowLeft}<span>Précédent</span></button>
        <button class="btn btn--soft step-nav__validate${isDone ? ' is-done' : ''}" type="button" data-action="validate" aria-pressed="${isDone}" title="${isDone ? 'Étape validée — retirer la validation' : "Marquer l'étape comme validée"}">
          ${icons.check}<span>${isDone ? 'Étape validée' : 'Valider'}</span>
        </button>
        <button class="btn btn--dark step-nav__next" type="button" data-action="next"${stepIndex === total - 1 ? ' disabled' : ''}><span>${stepIndex === total - 1 ? 'Dernière étape' : 'Suivant'}</span>${icons.arrowRight}</button>
      </nav>
    </article>`
}

export function codeCardTemplate(guide) {
  const libs = guide.libraries || []
  const libsHtml = libs.length
    ? `<div class="libs">
        <p class="libs__title">Bibliothèques à installer</p>
        <ul>${libs
          .map(
            (l) =>
              `<li><span class="lib__name">${escapeHtml(l.name)}</span><span class="lib__by">${escapeHtml(l.by)}</span>${l.builtin ? '<span class="chip chip--green">Incluse</span>' : ''}</li>`,
          )
          .join('')}</ul>
      </div>`
    : `<p class="wg-code__note">${icons.info}<span>Aucune bibliothèque à installer : le code utilise uniquement le cœur d'Arduino.</span></p>`
  return `
    <section class="panel code-card" aria-labelledby="code-title">
      <header class="panel-head">
        <div>
          <h3 id="code-title">Code Arduino complet <span>(C++)</span></h3>
          <p class="code-card__sub">${
            libs.length ? 'Installe les bibliothèques ci-dessous avant de téléverser.' : 'Copie le code dans l’IDE Arduino, puis téléverse-le sur l’Arduino Uno.'
          }</p>
        </div>
        <button class="btn btn--accent btn--sm" type="button" data-action="copy">${icons.copy}<span>Copier le code</span></button>
      </header>
      ${libsHtml}
      <pre class="code" tabindex="0" aria-label="Code Arduino complet"><code>${highlightCode(guide.code)}</code></pre>
    </section>`
}

/* ---------- Guides pas à pas des projets du catalogue ---------- */

function writtenStepPanelTemplate(step, stepIndex, view) {
  const partsHtml = step.parts
    .map(({ id, qty }) => {
      const p = view.partsMap[id]
      if (!p) return ''
      const has = view.owned.has(id)
      return `<li class="step-part${has ? '' : ' is-missing'}">
        <span class="step-part__art">${partArt(p)}</span>
        <span class="step-part__name">${escapeHtml(p.name)}</span>
        <span class="step-part__qty">${has ? `× ${qty}` : 'manquant'}</span>
      </li>`
    })
    .join('')

  const wiresHtml = wiresTableHtml(step)

  const checksHtml = step.checks
    .map((c) => `<li><label class="check-row"><input type="checkbox" /><span class="validate__box">${icons.check}</span><span>${escapeHtml(c)}</span></label></li>`)
    .join('')

  const troublesHtml = step.troubles
    .map((t) => `<li><p class="trouble__q">${escapeHtml(t.q)}</p><p class="trouble__a">${escapeHtml(t.a)}</p></li>`)
    .join('')

  return `
    <article class="panel step-panel">
      <header class="step-panel__head">
        <span class="step-badge">Étape ${String(stepIndex + 1).padStart(2, '0')}</span>
        <h2>${escapeHtml(step.title)}</h2>
        <p class="step-panel__intro">${escapeHtml(step.intro)}</p>
      </header>

      <section class="block">
        <h3 class="block__title">${icons.wire}<span>Câblage broche à broche</span>${wireCountHtml(step)}</h3>
        ${wiresHtml}
      </section>

      <section class="block">
        <h3 class="block__title">${icons.box}<span>Pièces requises pour cette étape</span></h3>
        <ul class="step-parts">${partsHtml}</ul>
      </section>

      <section class="block">
        <h3 class="block__title">${icons.listCheck}<span>À vérifier</span></h3>
        <ul class="checks">${checksHtml}</ul>
      </section>

      ${step.tip ? `<p class="tip">${icons.bulb}<span>${escapeHtml(step.tip)}</span></p>` : ''}

      <section class="trouble-box">
        <h3 class="trouble-box__title">${icons.tool}<span>Dépannage rapide</span></h3>
        <ul class="troubles">${troublesHtml}</ul>
      </section>
    </article>`
}

function writtenCodeCardTemplate(guide) {
  const libs = guide.libraries || []
  const libsHtml = libs.length
    ? `<div class="libs">
        <p class="libs__title">Bibliothèques à installer</p>
        <ul>${libs
          .map(
            (l) =>
              `<li><span class="lib__name">${escapeHtml(l.name)}</span><span class="lib__by">${escapeHtml(l.by)}</span>${l.builtin ? '<span class="chip chip--green">Incluse</span>' : ''}</li>`,
          )
          .join('')}</ul>
      </div>`
    : `<p class="wg-code__note">${icons.info}<span>Aucune bibliothèque à installer : le code utilise uniquement le cœur d'Arduino.</span></p>`

  return `
    <section class="panel code-card wg-code" aria-labelledby="wg-code-title">
      <header class="panel-head">
        <div>
          <h3 id="wg-code-title">Code Arduino complet <span>(C++)</span></h3>
          <p class="code-card__sub">${
            libs.length
              ? 'Installe les bibliothèques ci-dessous avant de téléverser.'
              : 'Copie le code dans l’IDE Arduino, puis téléverse-le sur l’Arduino Uno.'
          }</p>
        </div>
        <button class="btn btn--accent btn--sm" type="button" data-action="wg-copy">${icons.copy}<span>Copier le code</span></button>
      </header>
      ${libsHtml}
      <pre class="code" tabindex="0" aria-label="Code Arduino complet"><code>${highlightCode(guide.code)}</code></pre>
    </section>`
}

function writtenOverviewTemplate(projectItem, guide, view) {
  const total = guide.steps.length
  const prog = view.progress?.[projectItem.id]
  const started = (prog?.validated?.size || 0) > 0 || (prog?.stepIndex || 0) > 0
  const resumeStep = Math.min(total - 1, prog?.stepIndex || 0)
  const codeLines = guide.code.trim().split('\n').length
  const missing = projectItem.required.filter((id) => !view.owned.has(id))
  const learnHtml = (guide.learn || []).map((item) => `<li>${icons.check}<span>${escapeHtml(item)}</span></li>`).join('')
  const invNote = missing.length
    ? `<p class="wg-fact__note is-missing">${missing.length === 1 ? '1 pièce manque dans ton inventaire.' : `${missing.length} pièces manquent dans ton inventaire.`}</p>`
    : `<p class="wg-fact__note is-ok">${icons.check}<span>Tout le matériel est dans ton inventaire.</span></p>`
  const materialList = projectItem.required
    .map((id) => {
      const part = view.partsMap[id]
      if (!part) return ''
      const has = view.owned.has(id)
      return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${escapeHtml(part.name)}</span></li>`
    })
    .join('')

  return `
    <div class="wg-overview">
      <figure class="wg-preview">
        <div class="wg-preview__frame">
          <img class="wg-preview__img" src="/previews/${escapeHtml(projectItem.id)}.webp" alt="Aperçu 3D du montage fini : ${escapeHtml(projectItem.title)}" width="960" height="640" loading="lazy" decoding="async" />
          <span class="wg-preview__tag">${icons.cube}<span>Aperçu 3D</span></span>
        </div>
        <figcaption class="wg-preview__cap">Vue d'ensemble du montage fini. Le câblage exact est détaillé étape par étape.</figcaption>
      </figure>
      <aside class="wg-facts" aria-label="Fiche du projet">
        <div class="wg-fact wg-fact--cat">
          <span class="wg-fact__label">Catégorie</span>
          <span class="wg-cat">${escapeHtml(projectItem.category || 'Projet')}</span>
        </div>
        <dl class="wg-fact-list">
          <div><dt>Niveau</dt><dd>${escapeHtml(projectItem.difficulty)}</dd></div>
          <div><dt>Durée</dt><dd>${escapeHtml(projectItem.time)}</dd></div>
          <div><dt>Étapes</dt><dd>${total}</dd></div>
          <div><dt>Code Arduino</dt><dd>${codeLines} lignes</dd></div>
          <div><dt>Matériel</dt><dd>${projectItem.required.length} pièces</dd></div>
        </dl>
        <div class="wg-facts__parts-wrap">
          <p class="wg-fact__label">Pièces du montage</p>
          <ul class="wg-parts wg-facts__parts">${materialList}</ul>
        </div>
        ${invNote}
      </aside>
    </div>
    <div class="wg-overview-grid">
      <section class="panel wg-info">
        <h3 class="wg-info__title">${icons.bulb}<span>À quoi ça sert</span></h3>
        <p class="wg-info__text">${escapeHtml(guide.utility || projectItem.desc)}</p>
      </section>
      <section class="panel wg-info">
        <h3 class="wg-info__title">${icons.sparkles}<span>Ce que tu vas apprendre</span></h3>
        <ul class="wg-learn">${learnHtml}</ul>
      </section>
    </div>
    <div class="wg-overview-actions">
      <button class="btn btn--accent" type="button" data-action="wg-start"><span>${started ? `Reprendre le montage · étape ${resumeStep + 1}` : 'Commencer le montage'}</span>${icons.arrowRight}</button>
      <button class="btn btn--ghost" type="button" data-action="wg-tab" data-tab="code">${icons.copy}<span>Voir le code Arduino</span></button>
    </div>`
}

export function writtenGuideTemplate(projectItem, guide, { stepIndex = 0, tab = 'apercu', view }) {
  const total = guide.steps.length
  const index = Math.max(0, Math.min(total - 1, stepIndex))
  const step = guide.steps[index]
  const pct = Math.round(((index + 1) / total) * 100)

  const material = projectItem.required
    .map((id) => {
      const part = view.partsMap[id]
      if (!part) return ''
      const has = view.owned.has(id)
      return `<li class="${has ? 'is-ok' : 'is-missing'}">${has ? icons.check : icons.x}<span>${escapeHtml(part.name)}</span></li>`
    })
    .join('')

  const doneIds = view.progress?.[projectItem.id]?.validated || new Set()
  const dots = guide.steps
    .map((s, i) => {
      const isCurrent = i === index
      const cls = ['step-dot', isCurrent ? 'is-current' : '', doneIds.has(s.id) ? 'is-done' : ''].filter(Boolean).join(' ')
      return `<li><button type="button" class="${cls}" data-action="wg-jump" data-step="${i}" aria-label="Étape ${i + 1} : ${escapeHtml(s.title)}"${isCurrent ? ' aria-current="step"' : ''}>${doneIds.has(s.id) ? icons.check : i + 1}</button></li>`
    })
    .join('')

  const body =
    tab === 'apercu'
      ? writtenOverviewTemplate(projectItem, guide, view)
      : tab === 'code'
      ? writtenCodeCardTemplate(guide)
      : `
        <div class="wg-progress">
          <div class="wg-progress__row">
            <p class="wg-progress__label">Étape <strong>${index + 1}</strong> sur ${total} <span>· ${pct} %</span></p>
            <div class="wg-progress__controls">
              <button class="btn btn--ghost btn--sm" type="button" data-action="wg-prev"${index === 0 ? ' disabled' : ''}>${icons.arrowLeft}<span>Précédent</span></button>
              <button class="btn btn--dark btn--sm" type="button" data-action="wg-next"${index === total - 1 ? ' disabled' : ''}><span>Suivant</span>${icons.arrowRight}</button>
            </div>
          </div>
          <div class="wg-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${index + 1}" aria-label="Étape ${index + 1} sur ${total}"><span style="width:${pct}%"></span></div>
          <ol class="stepper" aria-label="Aller à une étape">${dots}</ol>
        </div>
        <div class="wg-grid">
          <div class="wg-main">${writtenStepPanelTemplate(step, index, view)}</div>
          <aside class="wg-side" aria-label="Matériel du montage">
            <section class="panel">
              <h3 class="wg-side__title">${icons.box}<span>Matériel du montage</span></h3>
              <ul class="wg-parts">${material}</ul>
              <p class="wg-side__note">Les pièces en rouge manquent dans ton inventaire. Coche-les dans l'onglet Inventaire pour suivre ta progression.</p>
            </section>
          </aside>
        </div>`

  return `
    <div class="wg-card">
      <header class="wg-head">
        <div>
          <p class="eyebrow"><span class="eyebrow__dash"></span>Guide de montage · ${escapeHtml(projectItem.difficulty)} · ${escapeHtml(projectItem.time)}</p>
          <h2 id="wg-title">${escapeHtml(projectItem.title)}</h2>
          <p class="wg-head__intro">${escapeHtml(guide.intro)}</p>
        </div>
        <button class="share-modal__close" type="button" data-action="close-project-guide" aria-label="Fermer le guide">${icons.x}</button>
      </header>
      <div class="wg-tabs" role="tablist" aria-label="Contenu du guide">
        <button class="wg-tab${tab === 'apercu' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'apercu'}" data-action="wg-tab" data-tab="apercu">Aperçu</button>
        <button class="wg-tab${tab === 'etapes' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'etapes'}" data-action="wg-tab" data-tab="etapes">Montage pas à pas <span>${total} étapes</span></button>
        <button class="wg-tab${tab === 'code' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'code'}" data-action="wg-tab" data-tab="code">Code Arduino</button>
      </div>
      <div class="wg-body" role="tabpanel">${body}</div>
    </div>`
}

/* ---------- Visionneuse 3D d'un montage (modale) ---------- */

export function project3dTemplate(projectItem, guide) {
  const p = projectItem
  const steps = guide?.steps?.length || 0
  const pieces = p.required?.length || 0
  return `
    <div class="viz-card" role="document" tabindex="-1">
      <header class="viz-head">
        <div class="viz-head__text">
          <p class="viz-eyebrow">${icons.cube}<span>Aperçu 3D · montage fini</span></p>
          <h2 id="viz-title">${escapeHtml(p.title)}</h2>
        </div>
        <div class="viz-head__side">
          <div class="viz-meta">
            <span class="tag tag--${p.difficulty === 'Débutant' ? 'sage' : 'amber'}">${escapeHtml(p.difficulty)}</span>
            <span class="viz-meta__chip">${icons.clock}<span>${escapeHtml(p.time)}</span></span>
            ${steps ? `<span class="viz-meta__chip">${icons.steps}<span>${steps} étapes</span></span>` : ''}
          </div>
          <button class="share-modal__close" type="button" data-action="close-project-3d" aria-label="Fermer l'aperçu 3D">${icons.x}</button>
        </div>
      </header>
      <div class="viz-panel">
        <div class="viz-viewport">
          <div class="viz-canvas" id="viz-canvas">
            <div class="callout-layer" id="viz-callouts"></div>
          </div>
          <p class="viz-badge"><span class="viz-badge__led" aria-hidden="true"></span><span>Vue interactive${pieces ? ` · ${pieces} pièces` : ''}</span></p>
          <p class="viz-hint">${icons.rotate}<span>Glisse pour tourner · Molette pour zoomer</span></p>
          <div class="viz-loader" id="viz-loader" role="status"><span class="viz-loader__spin" aria-hidden="true"></span><span>Chargement de la vue 3D…</span></div>
          <div class="viz-fallback" id="viz-fallback" hidden>
            <img src="/previews/${escapeHtml(p.id)}.webp" alt="Aperçu 3D du montage fini : ${escapeHtml(p.title)}" width="960" height="640" decoding="async" />
            <p>La vue 3D interactive n'a pas pu démarrer sur ce navigateur. Voici l'aperçu du montage fini.</p>
            <button class="btn btn--dark btn--sm" type="button" data-action="viz-retry">Réessayer la vue 3D</button>
          </div>
        </div>
        <div class="viz-tools" role="group" aria-label="Commandes de la vue 3D">
          <button class="viz-chip is-active" type="button" data-action="viz-autorotate" aria-pressed="true" title="Activer ou mettre en pause la rotation automatique">${icons.rotate}<span>Rotation auto</span></button>
          <span class="viz-tools__sep" aria-hidden="true"></span>
          <button class="viz-chip viz-chip--icon" type="button" data-action="viz-zoom" data-dir="out" aria-label="Dézoomer" title="Dézoomer">${icons.minus}</button>
          <button class="viz-chip viz-chip--icon" type="button" data-action="viz-zoom" data-dir="in" aria-label="Zoomer" title="Zoomer">${icons.plus}</button>
          <button class="viz-chip" type="button" data-action="viz-reset" title="Revenir à la vue d'ensemble">${icons.reset}<span>Recentrer</span></button>
        </div>
      </div>
      <footer class="viz-foot">
        <p class="viz-foot__note">${icons.info}<span>Fais pivoter le montage complet pour voir chaque pièce et chaque fil sous tous les angles.</span></p>
        <div class="viz-foot__actions">
          <button class="btn btn--ghost btn--sm" type="button" data-action="close-project-3d"><span>Fermer</span></button>
          <button class="btn btn--dark btn--sm" type="button" data-action="viz-guide" data-project="${escapeHtml(p.id)}">${icons.steps}<span>Ouvrir le guide 3D</span></button>
        </div>
      </footer>
    </div>`
}

/* ---------- Partage QR ---------- */

export function shareModalTemplate({ stepNumber, stepTitle, url, qrSvg, mode }) {
  const netNote =
    mode === 'local'
      ? `<p class="share-modal__warn">${icons.info}<span>Adresse locale : ce lien ne fonctionne que sur cet ordinateur. En ligne, le QR code s’ouvre sur n’importe quel téléphone.</span></p>`
      : ''
  return `
    <div class="share-modal__card">
      <header class="share-modal__head">
        <div>
          <p class="eyebrow"><span class="eyebrow__dash"></span>Partager l’étape</p>
          <h2 id="share-title">Continuer sur ton téléphone</h2>
        </div>
        <button class="share-modal__close" type="button" data-action="close-share" aria-label="Fermer">${icons.x}</button>
      </header>
      <div class="share-modal__body">
        <figure class="share-qr">
          ${qrSvg}
          <figcaption><span class="share-qr__step">Étape ${stepNumber}</span>${escapeHtml(stepTitle)}</figcaption>
        </figure>
        <div class="share-modal__copy">
          <p>Scanne ce code avec l’appareil photo de ton téléphone : le guide s’ouvre directement à cette étape.</p>
          <p class="share-modal__note">La progression validée reste enregistrée sur chaque appareil.</p>
          ${netNote}
          <div class="share-link">
            <label class="sr-only" for="share-url">Lien de l’étape</label>
            <input id="share-url" type="text" readonly value="${escapeHtml(url)}" />
            <button class="btn btn--dark btn--sm" type="button" data-action="copy-link">${icons.copy}<span>Copier le lien</span></button>
          </div>
        </div>
      </div>
    </div>`
}

/* ---------- Assistant d’aide local ---------- */

export function chatBotTemplate({ blocks = [], actions = [], chips = [] }) {
  const body = blocks
    .map((b) => {
      if (b.type === 'ul') {
        return `<ul class="chat-msg__list">${b.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      }
      return `<p>${escapeHtml(b.text)}</p>`
    })
    .join('')

  const actionsHtml = actions.length
    ? `<div class="chat-msg__actions">${actions
        .map((a) => {
          const attrs = `${a.step ? ` data-step="${escapeHtml(a.step)}"` : ''}${a.target ? ` data-target="${escapeHtml(a.target)}"` : ''}`
          return `<button class="btn btn--dark btn--sm" type="button" data-action="chat-action"${attrs}><span>${escapeHtml(a.label)}</span>${icons.arrowRight}</button>`
        })
        .join('')}</div>`
    : ''

  const chipsHtml = chips.length
    ? `<div class="chat-msg__chips">${chips.map((c) => `<button class="chat-chip" type="button" data-action="chat-chip">${escapeHtml(c)}</button>`).join('')}</div>`
    : ''

  return `<div class="chat-msg chat-msg--bot"><div class="chat-msg__bubble">${body}${actionsHtml}${chipsHtml}</div></div>`
}
