// Gabarits HTML des onglets Montages et Inventaire.
import { parts, partsById, categories, kits, projects, suggestIdeas, normalizeText } from './data.js'
import { getGuide } from './guides.js'
import { partArt } from './art.js'
import { icons } from './ui-art.js'
import { escapeHtml, compatBadge, hasThumb, thumbImg, previewImg } from './templates-shared.js'

function partCardTemplate(p, { owned, selected, index }) {
  const removeBtn = `<button class="part-card__remove" type="button" data-action="remove-custom-part" data-id="${p.id}" title="Retirer de mon inventaire" aria-label="Retirer ${escapeHtml(p.name)} de mon inventaire">${icons.x}</button>`
  const check = p.bonus
    ? ''
    : `<label class="part-card__check" title="${owned ? 'Retirer de mon inventaire' : 'Ajouter à mon inventaire'}">
        <input type="checkbox" data-action="toggle" data-id="${p.id}" ${owned ? 'checked' : ''} aria-label="${p.name} dans mon inventaire" />
        <span class="check-dot">${icons.check}</span>
      </label>`
  return `
    <div class="part-card tilt-card${p.bonus ? ' part-card--bonus' : ''}${owned ? ' is-owned' : ''}${selected ? ' is-selected' : ''}" data-part="${p.id}" style="--i:${Math.min(index, 14)}">
      <button class="part-card__main" type="button" data-action="select" data-id="${p.id}" aria-label="Voir la pièce : ${p.name}">
        <span class="part-card__art${hasThumb(p) ? ' has-thumb' : ''}">${hasThumb(p) ? thumbImg(p, 'part-card__thumb') : partArt(p)}</span>
        <span class="part-card__name">${p.name}</span>
        <span class="part-card__qty">${p.bonus ? 'Hors kit · 3D' : `× ${p.qty}`}</span>
      </button>
      ${p.art === 'custom' ? removeBtn : check}
    </div>`
}

export function partViewerTemplate(p, { owned, used }) {
  const facts = p.bonus
    ? '<div><dt>Origine</dt><dd>Hors kit</dd></div><div><dt>Type</dt><dd>Pièce bonus</dd></div>'
    : `<div><dt>Dans le kit</dt><dd>× ${p.qty}</dd></div><div class="${owned ? 'is-owned' : 'is-unowned'}"><dt>Dans mon inventaire</dt><dd>${owned ? 'Oui' : 'Non'}</dd></div>`
  const toggle = p.bonus
    ? ''
    : `<button class="btn ${owned ? 'btn--soft' : 'btn--accent'} btn--full" type="button" data-action="viewer-toggle" data-id="${p.id}">
          ${owned ? `${icons.check}<span>Dans mon inventaire</span>` : '<span>Ajouter à mon inventaire</span>'}
        </button>`
  return `
    <div class="part-viewer">
      <p class="part-viewer__label">Pièce sélectionnée</p>
      <div class="part-viewer__stage">
        <div class="part-viewer__art${hasThumb(p) ? ' has-thumb' : ''}">${hasThumb(p) ? thumbImg(p, 'part-viewer__thumb') : partArt(p)}</div>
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
  const maxParts = Math.max(1, ...kits.map((k) => k.parts.length))
  return kits.map((k) => kitCardTemplate(k, k.id === view.activeKitId, maxParts)).join('')
}

function kitCardTemplate(kit, active, maxParts) {
  const ratio = kit.parts.length ? Math.max(0.06, kit.parts.length / maxParts) : 0
  return `
    <button class="kit-card tilt-card${active ? ' is-active' : ''}" type="button" data-action="select-kit" data-kit="${kit.id}" aria-pressed="${active}" style="--kit-scale:${ratio.toFixed(3)}">
      <span class="kit-card__top">
        <span class="tag tag--${kit.tone}">${kit.tag}</span>
        <span class="kit-card__check">${icons.check}</span>
      </span>
      <span class="kit-card__name">${kit.name}</span>
      <span class="kit-card__desc">${kit.desc}</span>
      <span class="kit-card__footer">
        <span class="kit-card__count">${kit.parts.length} composant${kit.parts.length > 1 ? 's' : ''}</span>
        <span class="kit-card__meter" aria-hidden="true"><span class="kit-card__meter-fill"></span></span>
      </span>
    </button>`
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

function missingChipsHtml(missing, partsMap) {
  if (!missing.length) return ''
  const shown = missing.filter((id) => partsById[id]).slice(0, 3)
  if (!shown.length) return ''
  const extra = missing.length - shown.length
  const chips = shown
    .map((id) => {
      const name = partsMap[id]?.name || partsById[id]?.name || id
      return `<button type="button" class="missing-chip" data-action="quick-add-part" data-part-id="${escapeHtml(id)}" title="Marquer comme disponible dans mon inventaire">+ ${escapeHtml(name)}</button>`
    })
    .join('')
  return `<div class="project-card__missing" aria-label="Pièces manquantes">${chips}${extra > 0 ? `<span class="missing-chip missing-chip--more">+${extra} autre${extra > 1 ? 's' : ''}</span>` : ''}</div>`
}

function projectCardTemplate(p, view, isFeatured = false) {
  const missing = p.required.filter((id) => !view.owned.has(id))
  const compatClass = missing.length === 0 ? ' is-compatible' : ' has-missing'
  const guide = getGuide(p.id)
  const totalSteps = guide?.steps?.length || 0
  const prog = guide ? view.progress?.[p.id] : null
  const doneSteps = prog?.validated?.size || 0
  const progStep = Math.min(Math.max(0, totalSteps - 1), prog?.stepIndex || 0)
  const started = totalSteps > 0 && (doneSteps > 0 || progStep > 0)
  const progPct = totalSteps ? Math.round(((progStep + 1) / totalSteps) * 100) : 0

  if (isFeatured && guide) {
    return `
      <article class="project-card project-card--featured tilt-card${compatClass}" data-project="${p.id}">
        <div class="project-card__media" data-action="open-project-3d" data-project="${p.id}" role="button" tabindex="0" aria-label="Voir ${escapeHtml(p.title)} en 3D">
          ${previewImg(p.id, p.title, { eager: true })}
          <span class="project-card__media-badge">${icons.cube}<span>Vue 3D</span></span>
          <span class="project-card__media-kicker">Sélection vedette</span>
        </div>
        <div class="project-card__body">
          <div class="project-card__content">
            <div class="project-card__top">
              <span class="tag tag--light">${escapeHtml(guide.category || p.category || 'Projet')} · ${escapeHtml(p.difficulty)}</span>
              ${compatBadge(missing)}
            </div>
            <h3>${escapeHtml(p.title)}</h3>
            <p class="project-card__desc">${escapeHtml(p.desc)}</p>
            <div class="project-card__meta-row">
              <span class="project-card__time">${icons.clock}<span>${escapeHtml(p.time)}</span></span>
              <span class="tabular">${totalSteps} étapes</span>
              <span class="tabular">${p.required.length} pièces</span>
            </div>
            ${missingChipsHtml(missing, view.partsMap)}
            ${
              started
                ? `<div class="project-card__progress">
                    <p class="project-card__progress-label">Étape <strong>${progStep + 1}</strong> / ${totalSteps} · ${doneSteps} validée${doneSteps > 1 ? 's' : ''}</p>
                    <div class="project-card__progress-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${totalSteps}" aria-valuenow="${progStep + 1}"><span style="width:${progPct}%"></span></div>
                  </div>`
                : ''
            }
            <div class="project-card__actions">
              <button class="btn btn--accent" type="button" data-action="open-project-guide" data-project="${p.id}">
                <span>${started ? `Reprendre · étape ${progStep + 1}` : 'Lancer le guide 3D'}</span>${icons.arrowRight}
              </button>
              <button class="btn btn--ghost" type="button" data-action="open-project-apercu" data-project="${p.id}">
                <span>Aperçu</span>
              </button>
            </div>
          </div>
          <div class="project-card__stage">
            ${projectPreviewTemplate(p, guide, { stepIndex: progStep, total: totalSteps, done: doneSteps })}
          </div>
        </div>
      </article>`
  }

  return `
    <article class="project-card tilt-card${compatClass}" data-project="${p.id}">
      <div class="project-card__media" data-action="${guide ? 'open-project-3d' : 'open-project-apercu'}" data-project="${p.id}" role="button" tabindex="0" aria-label="Voir ${escapeHtml(p.title)} en 3D">
        ${previewImg(p.id, p.title)}
        ${guide ? `<span class="project-card__media-badge">${icons.cube}<span>3D</span></span>` : ''}
      </div>
      <div class="project-card__content">
        <div class="project-card__top">
          <span class="tag tag--${p.difficulty === 'Débutant' ? 'sage' : 'amber'}">${escapeHtml(p.difficulty)}</span>
          ${compatBadge(missing)}
        </div>
        <h3>${escapeHtml(p.title)}</h3>
        <p class="project-card__desc">${escapeHtml(p.desc)}</p>
        ${
          started
            ? `<div class="project-card__progress">
                <p class="project-card__progress-label">Étape <strong>${progStep + 1}</strong> / ${totalSteps}</p>
                <div class="project-card__progress-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${totalSteps}" aria-valuenow="${progStep + 1}"><span style="width:${progPct}%"></span></div>
              </div>`
            : ''
        }
        <div class="project-card__meta-row">
          <span class="project-card__time">${icons.clock}<span>${escapeHtml(p.time)}</span></span>
          <span class="tabular">${p.required.length} pièces</span>
        </div>
        ${missingChipsHtml(missing, view.partsMap)}
        <div class="project-card__actions">
          ${
            guide
              ? `<button class="btn btn--dark btn--sm" type="button" data-action="open-project-guide" data-project="${p.id}"><span>Guide 3D</span>${icons.arrowRight}</button>
                 <button class="btn btn--ghost btn--sm" type="button" data-action="open-project-apercu" data-project="${p.id}">Aperçu</button>`
              : '<span class="soon-pill">Guide bientôt</span>'
          }
        </div>
      </div>
    </article>`
}

const DIFFICULTY_RANK = { Débutant: 0, Intermédiaire: 1, Avancé: 2 }

function projectMinutes(time = '') {
  const h = /(\d+)\s*h/.exec(time)
  const m = /(\d+)\s*min/.exec(time)
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
}

export function orderedProjects(view) {
  const mode = view.catalogSort || 'priority'
  const level = view.catalogLevel || 'all'
  const category = view.catalogCategory || 'all'
  const q = normalizeText((view.catalogSearch || '').trim())

  const filtered = projects.filter((p) => {
    if (level !== 'all' && p.difficulty !== level) return false
    if (category !== 'all' && (p.category || 'Projet') !== category) return false
    if (q) {
      const hay = normalizeText(
        [
          p.title,
          p.desc,
          p.category,
          p.difficulty,
          p.time,
          ...(p.keywords || []),
          ...(p.required || []).map((id) => view.partsMap?.[id]?.name || partsById[id]?.name || id),
        ].join(' '),
      )
      if (!hay.includes(q)) return false
    }
    return true
  })

  const featured = filtered.find((p) => p.id === view.activeGuideId) || filtered[0]
  const priority = (p) => (p.id === 'station-meteo' ? 0 : 1)
  const rest = featured ? filtered.filter((p) => p.id !== featured.id) : filtered
  rest.sort((a, b) => {
    if (mode === 'difficulty') return (DIFFICULTY_RANK[a.difficulty] ?? 9) - (DIFFICULTY_RANK[b.difficulty] ?? 9) || priority(a) - priority(b)
    if (mode === 'duration') return projectMinutes(a.time) - projectMinutes(b.time) || priority(a) - priority(b)
    return priority(a) - priority(b)
  })
  return featured ? [featured, ...rest] : rest
}

export function projectsGridTemplate(view) {
  const list = orderedProjects(view)
  if (!list.length) {
    return '<div class="catalog-empty">Aucun montage ne correspond à ces filtres. Réinitialise le niveau ou la catégorie.</div>'
  }
  return list.map((p, idx) => projectCardTemplate(p, view, idx === 0)).join('')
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
          ? `<button class="btn btn--accent btn--sm" type="button" data-action="open-project-guide" data-project="${p.id}"><span>Ouvrir le guide 3D</span>${icons.arrowRight}</button>`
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
      <p class="idea-result__note">${missing.length ? `Il manque : ${missing.map(partName).join(', ')}.` : 'Tu as toutes les pièces pour le réaliser.'}</p>
      <div class="idea-actions">
        <button class="btn btn--dark btn--sm" type="button" data-action="open-project-apercu" data-project="${target.id}"><span>Voir la fiche</span></button>
        ${getGuide(target.id) ? `<button class="btn btn--accent btn--sm" type="button" data-action="open-project-guide" data-project="${target.id}"><span>Ouvrir le guide 3D</span>${icons.arrowRight}</button>` : ''}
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

function onboardingCardTemplate() {
  return `
    <section class="onboarding-card" id="onboarding-card" aria-label="Bien démarrer avec PinPilot">
      <div class="onboarding-card__head">
        <div>
          <p class="onboarding-card__kicker">Première visite · 3 étapes</p>
          <h2 class="onboarding-card__title">Prêt à monter ton premier circuit en 3D ?</h2>
        </div>
        <button class="onboarding-card__close" type="button" data-action="dismiss-onboarding" aria-label="Fermer ce guide de démarrage" title="Masquer">${icons.x}</button>
      </div>
      <ol class="onboarding-steps">
        <li class="onboarding-step">
          <span class="onboarding-step__num" aria-hidden="true">1</span>
          <p class="onboarding-step__title">Coche ton kit</p>
          <p class="onboarding-step__desc">Indique les pièces sur ton bureau pour voir instantanément les montages compatibles.</p>
          <button class="btn btn--ghost btn--sm" type="button" data-action="go-inventaire"><span>Ouvrir l'inventaire</span>${icons.arrowRight}</button>
        </li>
        <li class="onboarding-step">
          <span class="onboarding-step__num" aria-hidden="true">2</span>
          <p class="onboarding-step__title">Choisis un montage</p>
          <p class="onboarding-step__desc">Décris une idée ci-dessus ou parcours les 15 guides classés par niveau et durée.</p>
          <button class="btn btn--ghost btn--sm" type="button" data-action="onboarding-idea"><span>Tester une idée</span>${icons.sparkles}</button>
        </li>
        <li class="onboarding-step">
          <span class="onboarding-step__num" aria-hidden="true">3</span>
          <p class="onboarding-step__title">Suis la 3D</p>
          <p class="onboarding-step__desc">Câble broche par broche avec l'animation des fils, le code Arduino et l'aide locale.</p>
          <button class="btn btn--accent btn--sm" type="button" data-action="launch-guide"><span>Ouvrir le Guide 3D</span>${icons.arrowRight}</button>
        </li>
      </ol>
    </section>`
}

export function catalogTemplate(view) {
  const sort = view.catalogSort || 'priority'
  const level = view.catalogLevel || 'all'
  const category = view.catalogCategory || 'all'
  const search = view.catalogSearch || ''
  const readyCount = projects.filter((p) => p.required.every((id) => view.owned.has(id))).length
  const allReady = readyCount === projects.length

  const levels = [
    ['all', 'Tous niveaux'],
    ['Débutant', 'Débutant'],
    ['Intermédiaire', 'Intermédiaire'],
  ]

  const projectCats = ['all', ...new Set(projects.map((p) => p.category).filter(Boolean))]

  const sortOptions = [
    ['priority', 'Recommandés'],
    ['difficulty', 'Niveau'],
    ['duration', 'Durée'],
  ]

  return `
    <div class="page page--montages${allReady ? ' is-all-ready' : ''}">
      <header class="montages-head">
        <div class="montages-head__top">
          <div class="montages-head__intro">
            <p class="eyebrow"><span class="eyebrow__dash" aria-hidden="true"></span>Atelier sans soudure · 3D interactive</p>
            <h1>Montages</h1>
            <p class="montages-head__sub">Décris une idée ou choisis un montage 3D compatible avec ton inventaire.</p>
          </div>
          <div class="montages-readiness${allReady ? ' is-full' : ''}" id="catalog-readiness" aria-live="polite">
            <span class="montages-readiness__dot" aria-hidden="true"></span>
            <span class="montages-readiness__val"><strong>${readyCount}</strong><span class="montages-readiness__total"> / ${projects.length}</span></span>
            <span class="montages-readiness__label">prêt${readyCount > 1 ? 's' : ''} avec tes pièces</span>
          </div>
        </div>

        <section class="idea-bar" aria-label="Vérifier une idée">
          <div class="idea-panel idea-panel--bar">
            <div class="idea-bar__row">
              <span class="idea-bar__icon" aria-hidden="true">${icons.search}</span>
              <label class="sr-only" for="idea-input">Vérifier une idée</label>
              <textarea id="idea-input" rows="1" placeholder="Vérifier une idée (ex. : station météo, lampe RGB, radar…)" aria-label="Vérifier une idée"></textarea>
              <div class="idea-actions">
                <button class="btn btn--accent btn--sm" type="button" data-action="analyze-idea">Vérifier</button>
                <button class="btn btn--ghost btn--sm" type="button" data-action="inspire-me">${icons.sparkles}<span>Inspire-moi</span></button>
              </div>
            </div>
            <div id="idea-suggest-mount"></div>
            <div class="idea-result" id="idea-result" hidden></div>
          </div>
        </section>
      </header>

      ${view.onboarded ? '' : onboardingCardTemplate()}

      <section class="section section--catalog" aria-labelledby="projects-title">
        <h2 class="sr-only" id="projects-title">Catalogue des montages</h2>
        <div class="catalog-toolbar">
          <div class="filter-pills" role="group" aria-label="Filtrer par niveau et catégorie">
            ${levels
              .map(
                ([val, label]) =>
                  `<button class="filter-pill${level === val ? ' is-active' : ''}" type="button" data-action="filter-level" data-level="${escapeHtml(val)}" aria-pressed="${level === val}">${escapeHtml(label)}</button>`,
              )
              .join('')}
            <span class="filter-sep" aria-hidden="true"></span>
            ${projectCats
              .map(
                (cat) =>
                  `<button class="filter-pill${category === cat ? ' is-active' : ''}" type="button" data-action="filter-category" data-category="${escapeHtml(cat)}" aria-pressed="${category === cat}">${cat === 'all' ? 'Toutes catégories' : escapeHtml(cat)}</button>`,
              )
              .join('')}
          </div>
          <div class="catalog-sort">
            <label class="catalog-search">
              <span class="catalog-search__icon" aria-hidden="true">${icons.search}</span>
              <input id="catalog-search" type="search" value="${escapeHtml(search)}" placeholder="Rechercher un montage ou une pièce…" aria-label="Rechercher un montage ou une pièce" autocomplete="off" />
              <button class="catalog-search__clear" id="catalog-search-clear" type="button" data-action="clear-catalog-search" aria-label="Effacer la recherche"${search ? '' : ' hidden'}>${icons.x}</button>
            </label>
            <span class="catalog-sort__label" aria-hidden="true">Tri</span>
            <div class="catalog-sort__options" role="group" aria-label="Trier les montages">
              ${sortOptions
                .map(
                  ([value, label]) =>
                    `<button class="sort-chip${sort === value ? ' is-active' : ''}" type="button" data-action="sort-catalog" data-sort="${value}" aria-pressed="${sort === value}">${label}</button>`,
                )
                .join('')}
            </div>
          </div>
        </div>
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
          <h3 class="part-group__title"><span>${category}</span><span class="part-group__count">${items.length}</span></h3>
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
          <p class="eyebrow"><span class="eyebrow__dash" aria-hidden="true"></span>Atelier sans soudure · Stock local</p>
          <h1>Inventaire</h1>
          <p class="inventory-head__lead">Coche les pièces que tu possèdes : la compatibilité des montages se met à jour en direct.</p>
        </div>
        <div class="inventory-head__tools">
          <span class="count-pill" id="inventory-count">${owned.size} / ${kitCount ?? allParts.length} pièces</span>
          <button class="btn btn--ghost" type="button" data-action="go-montages"><span>Voir les montages</span>${icons.arrowRight}</button>
        </div>
      </header>

      <section class="section section--kits" aria-labelledby="kits-title">
        <header class="section-head">
          <div>
            <h2 id="kits-title">Kit de démarrage</h2>
            <p>Pré-coche automatiquement tes composants en un clic.</p>
          </div>
          <span class="kit-badge" id="active-kit-badge">Actif : ${activeKit.name}</span>
        </header>
        <div class="kits-grid" id="kits-grid">${kitsGridTemplate(view)}</div>
      </section>

      <section class="section section--inventory" aria-label="Inventaire sur le bureau">
        <div class="work-grid">
          <div class="panel inventory-panel">
            <header class="panel-heading">
              <div>
                <h2>Pièces du bureau</h2>
                <p>Touche une tuile pour l'inspecter en 3D, coche la pastille en haut à droite si tu l'as.</p>
              </div>
              <div class="panel-heading__actions">
                <label class="inventory-search">
                  <span class="inventory-search__icon" aria-hidden="true">${icons.search}</span>
                  <input id="inventory-search" type="search" value="${escapeHtml(view.inventorySearch || '')}" placeholder="Filtrer les pièces…" aria-label="Filtrer les pièces de l'inventaire" autocomplete="off" />
                </label>
                <button class="btn btn--ghost btn--sm" type="button" data-action="export-inventory" title="Télécharger une sauvegarde JSON de ton inventaire">${icons.download}<span>Exporter</span></button>
                <button class="btn btn--ghost btn--sm" type="button" data-action="import-inventory" title="Restaurer un inventaire depuis un fichier JSON">${icons.upload}<span>Importer</span></button>
                <input id="import-inventory-file" type="file" accept="application/json,.json" hidden />
                <button class="btn btn--ghost btn--sm inventory-clear" type="button" data-action="clear-inventory" title="Décocher toutes les pièces et retirer les composants ajoutés"${owned.size === 0 && !customParts.length ? ' disabled' : ''}>${icons.reset}<span>Tout effacer</span></button>
              </div>
            </header>
            <p class="inventory-search__empty" id="inventory-search-empty" hidden>Aucune pièce ne correspond à ta recherche.</p>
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
