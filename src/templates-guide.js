// Gabarits HTML du Guide 3D, des modales (Fiche écrite, Visionneuse 3D, QR) et de l'aide locale.
import { wireColors, shareStepEnabled, partsById } from './data.js'
import { catalogGuides } from './guides.js'
import { partArt } from './art.js'
import { icons, stageArt } from './ui-art.js'
import { escapeHtml, highlightCode, PREVIEW_BASE, hasThumb, thumbImg } from './templates-shared.js'

/* ---------- Guide 3D ---------- */

function testSimulatorTemplate(guide, sim = {}, { inModal = false } = {}) {
  const temp = Number.isFinite(sim.temp) ? sim.temp : 22
  const presence = sim.presence !== false
  let ledTone = 'green'
  let ledLabel = 'LED verte · plage de confort (18–27 °C)'
  let line1 = `T:${temp.toFixed(1)}C H:48%`
  let line2 = 'Presence detectee'
  if (guide.id === 'station-meteo') {
    if (!presence) {
      ledTone = 'off'
      ledLabel = 'LED éteintes · mode veille'
      line1 = 'Station meteo'
      line2 = 'En veille'
    } else if (temp < 18 || temp > 27) {
      ledTone = 'yellow'
      ledLabel = temp > 27 ? 'LED jaune · trop chaud (> 27 °C)' : 'LED jaune · trop frais (< 18 °C)'
      line2 = temp > 27 ? 'Trop chaud !' : 'Trop frais !'
    }
    return `
      <section class="test-sim-card" aria-label="Simulateur interactif de test">
        <div class="test-sim-card__head">
          <p class="test-sim-card__title">${icons.bolt}<span>Test interactif avant téléversement</span></p>
          <span class="test-sim-card__status"><span class="led-dot led-dot--${ledTone === 'off' ? 'dark' : ledTone}"></span><span id="sim-led-label">${escapeHtml(ledLabel)}</span></span>
        </div>
        <div class="lcd-mock" aria-live="polite">
          <div class="lcd-mock__screen"><span id="sim-lcd-l1">${escapeHtml(line1)}</span><span id="sim-lcd-l2">${escapeHtml(line2)}</span></div>
        </div>
        <div class="test-sim-card__controls">
          <label class="test-sim-range">
            <span>Température simulée : <strong id="sim-temp-val">${temp.toFixed(1)} °C</strong></span>
            <input id="sim-temp-input" type="range" min="12" max="34" step="0.5" value="${temp}" />
          </label>
          <button type="button" class="btn btn--ghost btn--sm" id="sim-presence-btn" data-action="sim-toggle-presence" aria-pressed="${presence}">
            <span>${presence ? 'Présence : détectée (< 1 m)' : 'Présence : aucune (veille)'}</span>
          </button>
        </div>
      </section>`
  }
  if (inModal) {
    return `
      <section class="test-sim-card" aria-label="Vérification finale en 3D">
        <div class="test-sim-card__head">
          <p class="test-sim-card__title">${icons.bolt}<span>Vérification finale en 3D</span></p>
        </div>
        <p class="test-sim-card__hint">Ouvre le Guide 3D interactif pour revoir l’animation du câblage broche par broche ou imprimer la fiche.</p>
        <div class="test-sim-card__controls">
          <button type="button" class="btn btn--accent btn--sm" data-action="wg-start">${icons.cube}<span>Ouvrir le Guide 3D</span>${icons.arrowRight}</button>
        </div>
      </section>`
  }
  return `
    <section class="test-sim-card" aria-label="Vérification finale en 3D">
      <div class="test-sim-card__head">
        <p class="test-sim-card__title">${icons.bolt}<span>Vérification finale du montage</span></p>
      </div>
      <p class="test-sim-card__hint">Lance l’animation complète ou bascule la caméra pour contrôler chaque broche avant de brancher l’alimentation USB.</p>
      <div class="test-sim-card__controls">
        <button type="button" class="btn btn--dark btn--sm" data-action="play-wiring">${icons.play}<span>Revoir le câblage</span></button>
        <button type="button" class="btn btn--ghost btn--sm" data-action="cam" data-cam="top"><span>Vue de dessus</span></button>
        <button type="button" class="btn btn--ghost btn--sm" data-action="print-guide">${icons.printer}<span>Imprimer la fiche</span></button>
      </div>
    </section>`
}

function notesCardTemplate(guide, note = '') {
  return `
    <section class="panel notes-card" aria-label="Notes d'atelier">
      <header class="notes-card__head">
        <h3 class="notes-card__title">${icons.note}<span>Notes d'atelier · ${escapeHtml(guide.title)}</span></h3>
        <span class="notes-card__status" id="notes-status">Enregistré dans ton navigateur</span>
      </header>
      <label class="sr-only" for="guide-notes-input">Notes personnelles pour ce montage</label>
      <textarea id="guide-notes-input" class="notes-card__input" rows="2" maxlength="1000" placeholder="Note ici un réglage, une résistance de remplacement ou une astuce de câblage…">${escapeHtml(note)}</textarea>
    </section>`
}

function printSheetTemplate(guide, owned = new Set(), partsMap = {}) {
  const reqIds = (guide.required || (guide.parts || []).map((p) => p.id)).filter(Boolean)
  const partsRows = reqIds
    .map((id) => {
      const p = partsMap[id] || partsById[id]
      if (!p) return ''
      return `<li>${owned.has(id) ? '☑' : '☐'} ${escapeHtml(p.name)}</li>`
    })
    .join('')
  const stepsHtml = (guide.steps || [])
    .map(
      (s, idx) => `
      <article class="print-step">
        <h3>Étape ${String(idx + 1).padStart(2, '0')} — ${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.intro)}</p>
        ${s.wires?.length ? wiresTableHtml(s) : ''}
      </article>`,
    )
    .join('')
  return `
    <section class="print-sheet" aria-hidden="true">
      <header class="print-sheet__head">
        <p class="print-sheet__brand">PinPilot · Fiche de câblage sans soudure</p>
        <h1>${escapeHtml(guide.title)}</h1>
        <p>${escapeHtml(guide.difficulty || '')} · ${escapeHtml(guide.time || guide.duration || '')} · ${guide.steps.length} étapes</p>
      </header>
      <section class="print-sheet__parts">
        <h2>Matériel requis</h2>
        <ul>${partsRows}</ul>
      </section>
      <section class="print-sheet__steps">${stepsHtml}</section>
      <section class="print-sheet__code">
        <h2>Code Arduino</h2>
        <pre><code>${escapeHtml(guide.code || '')}</code></pre>
      </section>
    </section>`
}

export function guideShellTemplate(guide, view = {}) {
  const time = guide.time || guide.duration || ''
  const validated = view.validated || new Set()
  const owned = view.owned || new Set()
  const partsMap = view.partsMap || partsById
  const reqIds = (guide.required || (guide.parts || []).map((p) => p.id)).filter(Boolean)
  const isComplete = guide.steps.length > 0 && guide.steps.every((s) => validated.has(s.id))
  const hasMissing = reqIds.some((id) => partsById[id] && !owned.has(id))
  const cls = [
    'page',
    'page--guide',
    isComplete ? 'is-guide-complete' : '',
    hasMissing ? 'has-missing-parts' : '',
    view.workshopMode ? 'is-workshop' : '',
  ]
    .filter(Boolean)
    .join(' ')
  return `
    <div class="${cls}" data-guide="${escapeHtml(guide.id)}">
      <header class="guide-head">
        <div class="guide-head__top">
          <div class="guide-head__title">
            <p class="eyebrow"><span class="eyebrow__dash" aria-hidden="true"></span>Guide 3D · ${escapeHtml(guide.category || 'Projet')}</p>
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
            <button class="btn btn--ghost btn--sm" type="button" data-action="print-guide" aria-label="Imprimer la fiche de câblage" title="Imprimer la fiche de câblage complète">${icons.printer}<span>Imprimer</span></button>
            ${
              shareStepEnabled
                ? `<button class="btn btn--ghost btn--sm" type="button" data-action="share-step" aria-label="Partager l’étape" title="Partager l’étape">${icons.qr}<span>Partager</span></button>`
                : ''
            }
            <button class="btn btn--ghost btn--sm" type="button" data-action="go-inventaire" aria-label="Retour à l'inventaire" title="Retour à l'inventaire">${icons.arrowLeft}<span>Inventaire</span></button>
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
      </div>
      ${notesCardTemplate(guide, view.note || '')}
      ${codeCardTemplate(guide)}
      ${printSheetTemplate(guide, owned, partsMap)}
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
          <button class="hud-btn viewport__workshop" type="button" data-action="toggle-workshop" aria-pressed="false" title="Agrandir la vue 3D pour l'atelier">${icons.maximize}<span>Atelier large</span></button>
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
              <button class="hud-chip" type="button" data-action="toggle-focus" aria-pressed="false" title="Atténuer les fils des étapes précédentes pour isoler le branchement en cours">Focus</button>
              <button class="hud-chip" type="button" data-action="toggle-wireframe" title="Afficher le maillage des pièces">Filaire</button>
              <button class="hud-chip is-active" type="button" data-action="toggle-callouts" title="Afficher ou masquer les étiquettes du montage">Légendes</button>
              <button class="hud-chip is-active" type="button" data-action="toggle-sound" aria-pressed="true" title="Activer ou couper les sons discrets de montage">Son</button>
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
      return `<tr class="wiring__row" data-wire-index="${i}" tabindex="0" style="--c:${c.hex}">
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

export function stepPanelTemplate({ guide, stepIndex, owned, partsMap, validated = new Set(), sim = {} }) {
  const step = guide.steps[stepIndex]
  const total = guide.steps.length
  const isDone = validated.has(step.id)

  const partsHtml = step.parts
    .map(({ id, qty }) => {
      const p = partsMap[id]
      if (!p) return ''
      const has = owned.has(id)
      const quickAdd =
        !has && partsById[id]
          ? `<button type="button" class="btn btn--ghost btn--sm step-part__add" data-action="quick-add-part" data-part-id="${escapeHtml(id)}">+ J'ai cette pièce</button>`
          : ''
      return `<li class="step-part${has ? '' : ' is-missing'}">
        <span class="step-part__art">${hasThumb(p) ? thumbImg(p, 'step-part__thumb') : partArt(p)}</span>
        <span class="step-part__name">${escapeHtml(p.name)}</span>
        <span class="step-part__qty">${has ? `× ${qty}` : 'manquant'}</span>
        ${quickAdd}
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

      ${
        step.id === 'code'
          ? `<p class="tip">${icons.bolt}<span><strong>Alimentation du montage :</strong> branche le câble USB-B sur le port argenté de l’Arduino Uno (5 V via PC) pour téléverser le programme. Une fois le code en mémoire, la carte peut fonctionner de façon autonome grâce à la <strong>pile 9 V du kit ELEGOO</strong> branchée sur la prise <strong>Jack DC noire (7–12 V)</strong> visible dans la scène 3D (ou via un chargeur USB 5 V).</span></p>`
          : ''
      }

      ${step.tip ? `<p class="tip">${icons.bulb}<span>${escapeHtml(step.tip)}</span></p>` : ''}

      ${stepIndex === total - 1 || step.id === 'test' ? testSimulatorTemplate(guide, sim) : ''}

      <section class="trouble-box">
        <h3 class="trouble-box__title">${icons.tool}<span>Dépannage rapide</span></h3>
        <ul class="troubles">${troublesHtml}</ul>
      </section>

      <nav class="step-nav" aria-label="Navigation entre les étapes">
        <button class="btn btn--ghost btn--sm" type="button" data-action="prev"${stepIndex === 0 ? ' disabled' : ''} aria-label="Étape précédente">${icons.arrowLeft}<span>Précédent</span></button>
        <button class="btn btn--soft btn--sm step-nav__validate${isDone ? ' is-done' : ''}" type="button" data-action="validate" aria-pressed="${isDone}" title="${isDone ? 'Étape validée — retirer la validation' : "Marquer l'étape comme validée"}">
          ${icons.check}<span>${isDone ? 'Validée' : 'Valider'}</span>
        </button>
        <button class="btn btn--accent step-nav__next" type="button" data-action="next"${stepIndex === total - 1 ? ' disabled' : ''}><span>${stepIndex === total - 1 ? 'Dernière étape' : 'Suivant'}</span>${icons.arrowRight}</button>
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

function writtenStepPanelTemplate(step, stepIndex, view, guide) {
  const total = guide?.steps?.length || 0
  const sim = view.sim || {}
  const partsHtml = step.parts
    .map(({ id, qty }) => {
      const p = view.partsMap[id]
      if (!p) return ''
      const has = view.owned.has(id)
      const quickAdd =
        !has && partsById[id]
          ? `<button type="button" class="btn btn--ghost btn--sm step-part__add" data-action="quick-add-part" data-part-id="${escapeHtml(id)}">+ J'ai cette pièce</button>`
          : ''
      return `<li class="step-part${has ? '' : ' is-missing'}">
        <span class="step-part__art">${hasThumb(p) ? thumbImg(p, 'step-part__thumb') : partArt(p)}</span>
        <span class="step-part__name">${escapeHtml(p.name)}</span>
        <span class="step-part__qty">${has ? `× ${qty}` : 'manquant'}</span>
        ${quickAdd}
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

      ${total && (stepIndex === total - 1 || step.id === 'test') ? testSimulatorTemplate(guide, sim, { inModal: true }) : ''}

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
          <img class="wg-preview__img" src="${PREVIEW_BASE}${escapeHtml(projectItem.id)}.webp" alt="Aperçu 3D du montage fini : ${escapeHtml(projectItem.title)}" width="960" height="640" decoding="async" onerror="if(!this.dataset.retry){this.dataset.retry='1';this.src=this.src}" />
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
          <div class="wg-main">${writtenStepPanelTemplate(step, index, view, guide)}</div>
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
            <img src="${PREVIEW_BASE}${escapeHtml(p.id)}.webp" alt="Aperçu 3D du montage fini : ${escapeHtml(p.title)}" width="960" height="640" decoding="async" onerror="if(!this.dataset.retry){this.dataset.retry='1';this.src=this.src}" />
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

