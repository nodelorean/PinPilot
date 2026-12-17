// Gabarits HTML des deux onglets (Inventaire et Guide).
import { parts, categories, partsById, project, featuredPartIds, wireColors } from './data.js'
import { partArt } from './art.js'
import { icons, stageArt } from './ui-art.js'

export function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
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

function partCardTemplate(p, { owned, selected, index }) {
  return `
    <div class="part-card${owned ? ' is-owned' : ''}${selected ? ' is-selected' : ''}" data-part="${p.id}" style="--i:${Math.min(index, 14)}">
      <button class="part-card__main" type="button" data-action="select" data-id="${p.id}" aria-label="Voir la pièce : ${p.name}">
        <span class="part-card__art">${partArt(p)}</span>
        <span class="part-card__name">${p.name}</span>
        <span class="part-card__qty">× ${p.qty}</span>
      </button>
      <label class="part-card__check" title="${owned ? 'Retirer de mon inventaire' : 'Ajouter à mon inventaire'}">
        <input type="checkbox" data-action="toggle" data-id="${p.id}" ${owned ? 'checked' : ''} aria-label="${p.name} dans mon inventaire" />
        <span class="check-dot">${icons.check}</span>
      </label>
    </div>`
}

export function partViewerTemplate(p, { owned }) {
  const used = featuredPartIds.has(p.id)
  return `
    <div class="part-viewer">
      <p class="part-viewer__label">Pièce sélectionnée</p>
      <div class="part-viewer__stage">${partArt(p)}</div>
      <div class="part-viewer__body">
        <div class="part-viewer__title">
          <h3>${p.name}</h3>
          <span class="chip">${p.category}</span>
        </div>
        <p class="part-viewer__desc">${p.desc}</p>
        ${used ? `<p class="part-viewer__used">${icons.cube}<span>Utilisée dans le projet vedette</span></p>` : ''}
        <dl class="part-viewer__facts">
          <div><dt>Dans le kit</dt><dd>× ${p.qty}</dd></div>
          <div><dt>Dans mon inventaire</dt><dd>${owned ? 'Oui' : 'Non'}</dd></div>
        </dl>
        <button class="btn ${owned ? 'btn--soft' : 'btn--accent'} btn--full" type="button" data-action="viewer-toggle" data-id="${p.id}">
          ${owned ? `${icons.check}<span>Dans mon inventaire</span>` : '<span>Ajouter à mon inventaire</span>'}
        </button>
      </div>
    </div>`
}

function featureTemplate() {
  const meta = [
    ['Niveau', project.difficulty],
    ['Durée', project.duration],
    ['Étapes', String(project.steps.length)],
  ]
  return `
    <article class="feature">
      <div class="feature__body">
        <p class="eyebrow eyebrow--light">Projet vedette</p>
        <h2>${project.title}</h2>
        <p class="feature__lead">${project.tagline}</p>
        <ul class="feature__tags">${project.partsSummary.map((t) => `<li>${t}</li>`).join('')}</ul>
        <dl class="feature__meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <button class="btn btn--accent btn--lg" type="button" data-action="launch-guide">
          <span>Lancer le guide étape par étape</span>${icons.arrowRight}
        </button>
      </div>
      <div class="feature__screen">
        <div class="lcd-mock" aria-hidden="true">
          <div class="lcd-mock__screen">
            <span>T:22.5C H:48%</span>
            <span>Presence detectee</span>
          </div>
        </div>
        <p class="feature__screen-note">Aperçu de l'écran à l'étape ${project.steps.length}</p>
        <ul class="led-legend" aria-label="Code couleur des LED">
          <li><span class="led-dot led-dot--green"></span>Verte · confort</li>
          <li><span class="led-dot led-dot--yellow"></span>Jaune · hors plage</li>
          <li><span class="led-dot led-dot--red"></span>Rouge · erreur capteur</li>
        </ul>
      </div>
    </article>`
}

export function inventoryTemplate({ owned, selectedPartId }) {
  let index = 0
  const groups = categories
    .map((category) => {
      const items = parts.filter((p) => p.category === category)
      const cards = items
        .map((p) => partCardTemplate(p, { owned: owned.has(p.id), selected: selectedPartId === p.id, index: index++ }))
        .join('')
      return `
        <section class="part-group" aria-label="${category}">
          <h3 class="part-group__title"><span>${category}</span></h3>
          <div class="parts-grid">${cards}</div>
        </section>`
    })
    .join('')

  return `
    <div class="page">
      <section class="hero">
        <p class="eyebrow">Atelier · Kit ELEGOO UNO R3</p>
        <h1>Ton matériel, tes idées,<br /><em>un montage pas à pas.</em></h1>
        <p class="hero__lead">Coche les pièces que tu possèdes, choisis un projet réalisable, puis suis le câblage fil par fil. Sans soudure, directement sur ta breadboard.</p>
        <ul class="hero__meta">
          <li><strong>${parts.length}</strong><span>pièces du kit</span></li>
          <li><strong>1</strong><span>projet guidé</span></li>
          <li><strong>${project.steps.length}</strong><span>étapes détaillées</span></li>
        </ul>
      </section>

      <section class="section" aria-labelledby="inventory-title">
        <div class="workspace">
          <div class="panel inventory-panel">
            <header class="section-head">
              <div>
                <h2 id="inventory-title">Mon inventaire</h2>
                <p>Coche ce que tu possèdes. Clique sur une pièce pour la voir en grand.</p>
              </div>
              <p class="count-pill" id="inventory-count">${owned.size} / ${parts.length} pièces cochées</p>
            </header>
            ${groups}
          </div>
          <aside class="side" aria-label="Détail de la pièce">${partViewerTemplate(partsById[selectedPartId], { owned: owned.has(selectedPartId) })}</aside>
        </div>
      </section>

      <section class="section" aria-labelledby="ideas-title">
        <header class="section-head">
          <div>
            <p class="eyebrow eyebrow--small">Générateur de projets</p>
            <h2 id="ideas-title">De l'idée au projet</h2>
          </div>
        </header>
        <div class="ideas">
          <article class="idea-card">
            <div class="idea-card__head">
              <span class="idea-card__icon">${icons.bulb}</span>
              <span class="soon-pill">Bientôt</span>
            </div>
            <h3>J'ai une idée</h3>
            <p>Décris ton projet en une phrase. PinPilot vérifie les pièces nécessaires et te dit ce qui manque.</p>
            <div class="idea-form">
              <input type="text" placeholder="Ex. : un afficheur mural température et humidité déclenché par mouvement" disabled aria-label="Description de ton idée (bientôt disponible)" />
              <button class="btn btn--ghost" type="button" disabled>Vérifier les pièces</button>
            </div>
          </article>
          <article class="idea-card">
            <div class="idea-card__head">
              <span class="idea-card__icon">${icons.sparkles}</span>
              <span class="soon-pill">Bientôt</span>
            </div>
            <h3>Inspire-moi</h3>
            <p>Trois idées réalisables uniquement avec les pièces cochées, de la plus simple à la plus complète.</p>
            <ul class="idea-list" aria-label="Exemples d'idées à venir">
              <li><span class="idea-list__rank">1</span><span>Feu tricolore à LED</span><em>Facile</em></li>
              <li><span class="idea-list__rank">2</span><span>Alarme de proximité</span><em>Facile</em></li>
              <li><span class="idea-list__rank">3</span><span>Station météo murale</span><em>Intermédiaire</em></li>
            </ul>
            <button class="btn btn--ghost idea-card__btn" type="button" disabled>Inspire-moi</button>
          </article>
        </div>
      </section>

      <section class="section" aria-label="Projet vedette">${featureTemplate()}</section>
    </div>`
}

export function guideShellTemplate() {
  return `
    <div class="page page--guide">
      <header class="guide-head">
        <div class="guide-head__top">
          <div>
            <p class="eyebrow">Guide de montage</p>
            <h1>${project.title}</h1>
          </div>
          <button class="btn btn--ghost" type="button" data-action="go-inventaire">${icons.grid}<span>Retour à l'inventaire</span></button>
        </div>
        <ul class="meta-row">
          <li class="meta-chip">${icons.gauge}<span>${project.difficulty}</span></li>
          <li class="meta-chip">${icons.clock}<span>${project.duration}</span></li>
          <li class="meta-chip">${icons.cube}<span>${project.steps.length} étapes</span></li>
          <li class="meta-chip">${icons.box}<span>${project.partsSummary.length} familles de pièces</span></li>
        </ul>
      </header>
      <div id="guide-progress"></div>
      <div id="guide-content"></div>
    </div>`
}

export function progressTemplate({ stepIndex, validated }) {
  const total = project.steps.length
  const current = project.steps[stepIndex]
  const pct = Math.round(((stepIndex + 1) / total) * 100)
  const isDone = validated.has(current.id)

  const dots = project.steps
    .map((s, i) => {
      const done = validated.has(s.id)
      const isCurrent = i === stepIndex
      const cls = ['step-dot', isCurrent ? 'is-current' : '', done ? 'is-done' : ''].filter(Boolean).join(' ')
      return `<li><button type="button" class="${cls}" data-action="jump" data-step="${i}" aria-label="Étape ${i + 1} : ${s.title}"${isCurrent ? ' aria-current="step"' : ''}>${done ? icons.check : i + 1}</button></li>`
    })
    .join('')

  return `
    <section class="progress-card" aria-label="Progression dans le guide">
      <div class="progress-card__top">
        <div class="progress-card__info">
          <p class="progress-card__label">Étape <strong>${stepIndex + 1}</strong> sur ${total}<span class="progress-card__pct">${pct} %</span></p>
          <div class="progress-card__bar" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${stepIndex + 1}" aria-label="Étape ${stepIndex + 1} sur ${total}">
            <span style="width:${pct}%"></span>
          </div>
        </div>
        <div class="progress-card__controls">
          <button class="btn btn--ghost" type="button" data-action="prev"${stepIndex === 0 ? ' disabled' : ''}>${icons.arrowLeft}<span>Précédent</span></button>
          <button class="btn btn--dark" type="button" data-action="next"${stepIndex === total - 1 ? ' disabled' : ''}><span>Suivant</span>${icons.arrowRight}</button>
          <label class="validate">
            <input type="checkbox" data-action="validate"${isDone ? ' checked' : ''} />
            <span class="validate__box">${icons.check}</span>
            <span>Étape validée</span>
          </label>
        </div>
      </div>
      <ol class="stepper" aria-label="Aller à une étape">${dots}</ol>
    </section>`
}

export function stepContentTemplate({ stepIndex, owned }) {
  const total = project.steps.length
  const step = project.steps[stepIndex]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === total - 1

  const partsHtml = step.parts
    .map(({ id, qty }) => {
      const p = partsById[id]
      const has = owned.has(id)
      return `<li class="step-part${has ? '' : ' is-missing'}">
        <span class="step-part__art">${partArt(p)}</span>
        <span class="step-part__name">${p.name}</span>
        <span class="step-part__qty">${has ? `× ${qty}` : 'manquant'}</span>
      </li>`
    })
    .join('')

  const wiresHtml = step.wires.length
    ? `<div class="table-wrap"><table class="wiring">
        <thead><tr><th scope="col">#</th><th scope="col">De</th><th scope="col">Vers</th><th scope="col">Fil conseillé</th></tr></thead>
        <tbody>${step.wires
          .map((w, i) => {
            const c = wireColors[w.color] || wireColors.yellow
            return `<tr>
              <td class="wiring__num">${String(i + 1).padStart(2, '0')}</td>
              <td><span class="pin">${w.from}</span></td>
              <td><span class="pin">${w.to}</span></td>
              <td><span class="wire"><span class="wire__dot" style="--c:${c.hex}"></span>${c.label}</span></td>
            </tr>`
          })
          .join('')}</tbody>
      </table></div>`
    : `<p class="no-wires">${icons.info}<span>Aucune connexion à faire dans cette étape.</span></p>`

  const checksHtml = step.checks
    .map((c) => `<li><label class="check-row"><input type="checkbox" /><span class="validate__box">${icons.check}</span><span>${c}</span></label></li>`)
    .join('')

  const troublesHtml = step.troubles
    .map((t) => `<li><p class="trouble__q">${t.q}</p><p class="trouble__a">${t.a}</p></li>`)
    .join('')

  const prevBtn = `<button class="btn btn--ghost" type="button" data-action="prev"${isFirst ? ' disabled' : ''}>${icons.arrowLeft}<span>Précédent</span></button>`
  const nextBtn = `<button class="btn btn--dark" type="button" data-action="next"${isLast ? ' disabled' : ''}><span>Suivant</span>${icons.arrowRight}</button>`

  return `
    <div class="guide-grid">
      <article class="panel step-card">
        <header class="step-card__head">
          <p class="eyebrow eyebrow--small">Étape ${stepIndex + 1} / ${total}</p>
          <h2>${step.title}</h2>
          <p class="step-card__intro">${step.intro}</p>
        </header>

        <section class="block">
          <h3 class="block__title">${icons.box}<span>Pièces pour cette étape</span></h3>
          <ul class="step-parts">${partsHtml}</ul>
        </section>

        <section class="block">
          <h3 class="block__title">${icons.wire}<span>Câblage</span></h3>
          ${wiresHtml}
        </section>

        <section class="block">
          <h3 class="block__title">${icons.listCheck}<span>À vérifier</span></h3>
          <ul class="checks">${checksHtml}</ul>
        </section>

        ${step.tip ? `<p class="tip">${icons.bulb}<span>${step.tip}</span></p>` : ''}

        <section class="block block--trouble">
          <h3 class="block__title">${icons.tool}<span>Un souci à cette étape ?</span></h3>
          <ul class="troubles">${troublesHtml}</ul>
        </section>

        <footer class="step-footer">${prevBtn}${nextBtn}</footer>
      </article>

      <aside class="guide-aside">
        <section class="panel stage-card" aria-labelledby="stage-title">
          <header class="panel-head">
            <h3 id="stage-title">Vue 3D</h3>
            <span class="soon-pill">Bientôt</span>
          </header>
          <div class="stage-card__art">${stageArt()}</div>
          <p class="stage-card__text">Les pièces de cette étape s'afficheront ici en 3D. Tu pourras tourner autour et lire le nom de chaque broche.</p>
        </section>
      </aside>

      <section class="panel code-card" aria-labelledby="code-title">
          <header class="panel-head">
            <h3 id="code-title">Code Arduino</h3>
            <button class="btn btn--soft btn--sm" type="button" data-action="copy">${icons.copy}<span>Copier le code</span></button>
          </header>
          <div class="libs">
            <p class="libs__title">Bibliothèques à installer</p>
            <ul>${project.libraries
              .map(
                (l) =>
                  `<li><span class="lib__name">${l.name}</span><span class="lib__by">${l.by}</span>${l.builtin ? '<span class="chip chip--green">Incluse</span>' : ''}</li>`,
              )
              .join('')}</ul>
          </div>
          <pre class="code" tabindex="0" aria-label="Code Arduino complet"><code>${highlightCode(project.code)}</code></pre>
      </section>
    </div>`
}
