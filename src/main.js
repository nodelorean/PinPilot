import './style.css'
import { parts, partsById, project } from './data.js'
import { icons, logoMark } from './ui-art.js'
import {
  inventoryTemplate,
  partViewerTemplate,
  guideShellTemplate,
  progressTemplate,
  stepContentTemplate,
} from './templates.js'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

const state = {
  tab: 'inventaire',
  owned: new Set(parts.map((p) => p.id)),
  selectedPartId: 'lcd',
  stepIndex: 0,
  validated: new Set(),
}

const views = {
  inventaire: $('#view-inventaire'),
  guide: $('#view-guide'),
}

/* ---------- Inventaire ---------- */

let viewerTimer = 0

function refreshViewer() {
  const mount = $('.side')
  if (!mount) return
  const update = () => {
    mount.innerHTML = partViewerTemplate(partsById[state.selectedPartId], {
      owned: state.owned.has(state.selectedPartId),
    })
    const fresh = $('.part-viewer', mount)
    if (fresh && !reduceMotion.matches) {
      fresh.classList.add('is-entering')
      window.setTimeout(() => fresh.classList.remove('is-entering'), 460)
    }
  }
  clearTimeout(viewerTimer)
  const viewer = $('.part-viewer', mount)
  if (!viewer || reduceMotion.matches) {
    update()
    return
  }
  viewer.classList.add('is-leaving')
  viewerTimer = window.setTimeout(update, 140)
}

function selectPart(id) {
  if (!partsById[id] || state.selectedPartId === id) return
  state.selectedPartId = id
  $$('.part-card').forEach((card) => card.classList.toggle('is-selected', card.dataset.part === id))
  refreshViewer()
}

function toggleOwned(id, owned) {
  if (owned) state.owned.add(id)
  else state.owned.delete(id)

  const card = document.querySelector(`.part-card[data-part="${id}"]`)
  if (card) {
    card.classList.toggle('is-owned', owned)
    const checkbox = card.querySelector('input[type="checkbox"]')
    if (checkbox) checkbox.checked = owned
    const label = card.querySelector('.part-card__check')
    if (label) label.title = owned ? 'Retirer de mon inventaire' : 'Ajouter à mon inventaire'
  }

  const count = $('#inventory-count')
  if (count) count.textContent = `${state.owned.size} / ${parts.length} pièces cochées`

  if (state.selectedPartId === id && state.tab === 'inventaire') refreshViewer()
}

/* ---------- Onglets ---------- */

let tabBusy = false

function updateTabs() {
  $$('.tab').forEach((btn) => {
    const active = btn.dataset.tab === state.tab
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-selected', String(active))
    btn.tabIndex = active ? 0 : -1
  })
}

function switchTab(name) {
  if (!views[name] || name === state.tab || tabBusy) return
  const from = views[state.tab]
  const to = views[name]

  const finish = () => {
    state.tab = name
    updateTabs()
    if (name === 'guide' && !$('#guide-progress', to)) {
      to.innerHTML = guideShellTemplate()
      renderProgress()
      $('#guide-content', to).innerHTML = stepContentTemplate(state)
    }
    from.hidden = true
    from.classList.remove('is-leaving')
    to.hidden = false
    window.scrollTo(0, 0)
    if (!reduceMotion.matches) {
      to.classList.add('is-entering')
      window.setTimeout(() => to.classList.remove('is-entering'), 480)
    }
  }

  if (reduceMotion.matches) {
    finish()
    return
  }

  tabBusy = true
  from.classList.add('is-leaving')
  window.setTimeout(() => {
    finish()
    window.setTimeout(() => {
      tabBusy = false
    }, 300)
  }, 170)
}

/* ---------- Guide ---------- */

let stepTimer = 0

function renderProgress() {
  const mount = $('#guide-progress')
  if (!mount) return
  mount.innerHTML = progressTemplate(state)
}

function fadeStepContent() {
  const mount = $('#guide-content')
  if (!mount) return
  clearTimeout(stepTimer)

  if (reduceMotion.matches) {
    mount.innerHTML = stepContentTemplate(state)
    return
  }

  mount.classList.remove('is-entering')
  mount.classList.add('is-leaving')
  stepTimer = window.setTimeout(() => {
    mount.innerHTML = stepContentTemplate(state)
    mount.classList.remove('is-leaving')
    mount.classList.add('is-entering')
    stepTimer = window.setTimeout(() => mount.classList.remove('is-entering'), 460)
  }, 160)
}

function scrollToGuideTop() {
  const head = $('.guide-head')
  if (!head) return
  if (head.getBoundingClientRect().top < -60) {
    head.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' })
  }
}

function goToStep(index) {
  const total = project.steps.length
  const next = Math.max(0, Math.min(total - 1, index))
  if (next === state.stepIndex || state.tab !== 'guide') return
  state.stepIndex = next
  renderProgress()
  scrollToGuideTop()
  fadeStepContent()
}

function toggleValidated(index, checked) {
  const id = project.steps[index]?.id
  if (!id) return
  if (checked) state.validated.add(id)
  else state.validated.delete(id)
  renderProgress()
}

/* ---------- Copie du code ---------- */

async function copyCode(button) {
  const label = button.querySelector('span')
  const original = label ? label.textContent : ''
  let ok = true

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(project.code)
    } else {
      throw new Error('presse-papiers indisponible')
    }
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = project.code
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      ok = document.execCommand('copy')
      area.remove()
    } catch {
      ok = false
    }
  }

  if (!label) return
  button.classList.toggle('is-done', ok)
  label.textContent = ok ? 'Code copié' : 'Copie impossible'
  clearTimeout(button._copyTimer)
  button._copyTimer = window.setTimeout(() => {
    button.classList.remove('is-done')
    label.textContent = original
  }, 2200)
}

/* ---------- Événements ---------- */

document.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]')
  if (actionEl) {
    const { action } = actionEl.dataset
    if (action === 'select') selectPart(actionEl.dataset.id)
    else if (action === 'viewer-toggle') toggleOwned(actionEl.dataset.id, !state.owned.has(actionEl.dataset.id))
    else if (action === 'launch-guide') switchTab('guide')
    else if (action === 'go-inventaire') switchTab('inventaire')
    else if (action === 'prev') goToStep(state.stepIndex - 1)
    else if (action === 'next') goToStep(state.stepIndex + 1)
    else if (action === 'jump') goToStep(Number(actionEl.dataset.step))
    else if (action === 'copy') copyCode(actionEl)
    return
  }

  const tabEl = event.target.closest('[data-tab]')
  if (tabEl) switchTab(tabEl.dataset.tab)
})

document.addEventListener('change', (event) => {
  const input = event.target.closest('[data-action]')
  if (!input) return
  if (input.dataset.action === 'toggle') toggleOwned(input.dataset.id, input.checked)
  else if (input.dataset.action === 'validate') toggleValidated(state.stepIndex, input.checked)
})

const tablist = $('.tabs')
tablist.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const target = event.key === 'ArrowRight' || event.key === 'End' ? 'guide' : 'inventaire'
  if (target !== state.tab && !tabBusy) {
    const btn = $(`#tab-${target}`)
    if (btn) btn.focus()
    switchTab(target)
  }
})

$('.brand').addEventListener('click', (event) => {
  event.preventDefault()
  switchTab('inventaire')
})

/* ---------- Démarrage ---------- */

$('#brand-mark').innerHTML = logoMark
$$('.tab__icon').forEach((el) => {
  el.innerHTML = icons[el.dataset.icon] || ''
})
views.inventaire.innerHTML = inventoryTemplate(state)
