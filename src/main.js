import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './style.css'
import {
  parts,
  partsById,
  kits,
  projects,
  project,
  featuredPartIds,
  kitIdForOwned,
  analyzeIdeaText,
  inspireProjects,
} from './data.js'
import { icons, logoMark } from './ui-art.js'
import {
  inventoryTemplate,
  partViewerTemplate,
  kitsGridTemplate,
  projectsGridTemplate,
  ideaResultTemplate,
  guideShellTemplate,
  progressTemplate,
  stepPanelTemplate,
} from './templates.js'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const STORAGE_KEY = 'pinpilot_v1'

const state = {
  tab: 'inventaire',
  owned: new Set(parts.map((p) => p.id)),
  customParts: [],
  selectedPartId: 'lcd',
  stepIndex: 0,
  validated: new Set(),
}

const views = {
  inventaire: $('#view-inventaire'),
  guide: $('#view-guide'),
}

let scene = null
let guideReady = false
let partViewer = null
let viewerLoading = false
let viewerRequested = false

/* ---------- Sauvegarde locale ---------- */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const data = JSON.parse(raw)
    if (Array.isArray(data.customParts)) {
      state.customParts = data.customParts.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
    }
    const known = new Set([...parts.map((p) => p.id), ...state.customParts.map((p) => p.id)])
    if (Array.isArray(data.owned)) {
      state.owned = new Set(data.owned.filter((id) => known.has(id)))
    }
    if (typeof data.selectedPartId === 'string' && known.has(data.selectedPartId)) {
      state.selectedPartId = data.selectedPartId
    }
    if (Number.isInteger(data.stepIndex)) {
      state.stepIndex = Math.max(0, Math.min(project.steps.length - 1, data.stepIndex))
    }
    if (Array.isArray(data.validated)) {
      const ids = new Set(project.steps.map((s) => s.id))
      state.validated = new Set(data.validated.filter((id) => ids.has(id)))
    }
  } catch {
    /* stockage indisponible ou données abîmées : on garde l'état par défaut */
  }
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        owned: [...state.owned],
        customParts: state.customParts,
        selectedPartId: state.selectedPartId,
        stepIndex: state.stepIndex,
        validated: [...state.validated],
      }),
    )
  } catch {
    /* stockage plein ou bloqué : l'application continue sans sauvegarde */
  }
}

function getView() {
  const allParts = [...parts, ...state.customParts]
  const partsMap = {
    ...partsById,
    ...Object.fromEntries(state.customParts.map((p) => [p.id, p])),
  }
  return {
    owned: state.owned,
    selectedPartId: state.selectedPartId,
    allParts,
    partsMap,
    customParts: state.customParts,
    activeKitId: kitIdForOwned(state.owned),
    featuredPartIds,
  }
}

/* ---------- Toast ---------- */

let toastTimer = 0

function showToast(message, tone = 'dark') {
  const toast = $('#toast')
  if (!toast) return
  toast.textContent = message
  toast.className = `toast is-visible toast--${tone}`
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.className = 'toast'
  }, 2600)
}

/* ---------- Onglets coulissants ---------- */

let tabBusy = false

function updatePillIndicator() {
  const track = $('#nav-tabs')
  const indicator = $('#tabs-indicator')
  if (!track || !indicator) return
  const active = $('.tab.is-active', track)
  if (!active) return
  indicator.style.width = `${active.offsetWidth}px`
  indicator.style.transform = `translateX(${active.offsetLeft}px)`
}

function updateTabs() {
  $$('.tab').forEach((btn) => {
    const active = btn.dataset.tab === state.tab
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-selected', String(active))
    btn.tabIndex = active ? 0 : -1
  })
  updatePillIndicator()
}

function switchTab(name) {
  if (!views[name] || name === state.tab || tabBusy) return
  const from = views[state.tab]
  const to = views[name]

  const finish = () => {
    state.tab = name
    updateTabs()
    from.hidden = true
    from.classList.remove('is-leaving')
    to.hidden = false
    if (name === 'guide') {
      ensureGuide()
      window.requestAnimationFrame(() => {
        if (scene && scene.resize) scene.resize()
      })
    }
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

/* ---------- Inventaire ---------- */

let viewerTimer = 0

function refreshViewer() {
  const mount = $('.viewer-panel')
  if (!mount) return
  const view = getView()
  const p = view.partsMap[state.selectedPartId]
  if (!p) return

  const update = () => {
    mount.innerHTML = partViewerTemplate(p, {
      owned: state.owned.has(p.id),
      used: featuredPartIds.has(p.id),
    })
    const fresh = $('.part-viewer', mount)
    if (fresh && !reduceMotion.matches) {
      fresh.classList.add('is-entering')
      window.setTimeout(() => fresh.classList.remove('is-entering'), 460)
    }
    mountPartViewer(p)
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

// Visionneuse 3D interactive de la fiche pièce : chargée à la demande, au premier clic sur une carte.
function mountPartViewer(p) {
  if (!viewerRequested || !p || p.art === 'custom') return
  const attach = (viewer) => {
    if (!viewer || state.selectedPartId !== p.id) return
    const stage = $('.part-viewer__stage')
    if (stage) viewer.mount(stage, p)
  }
  if (partViewer) {
    attach(partViewer)
    return
  }
  if (viewerLoading) return
  viewerLoading = true
  import('./partviewer.js')
    .then((mod) => mod.createPartViewer())
    .then((viewer) => {
      viewerLoading = false
      partViewer = viewer
      if (viewer) attach(viewer)
    })
    .catch(() => {
      viewerLoading = false
    })
}

function selectPart(id) {
  const view = getView()
  if (!view.partsMap[id] || state.selectedPartId === id) return
  state.selectedPartId = id
  viewerRequested = true
  saveState()
  $$('.part-card').forEach((card) => card.classList.toggle('is-selected', card.dataset.part === id))
  refreshViewer()
}

function updateCount() {
  const count = $('#inventory-count')
  if (count) count.textContent = `${state.owned.size} / ${parts.length + state.customParts.length} pièces`
}

function refreshKitsAndProjects() {
  const view = getView()
  const activeKit = kits.find((k) => k.id === view.activeKitId) || kits[kits.length - 1]
  const badge = $('#active-kit-badge')
  if (badge) badge.textContent = `Actif : ${activeKit.name}`
  const kitsGrid = $('#kits-grid')
  if (kitsGrid) kitsGrid.innerHTML = kitsGridTemplate(view)
  const projectsGrid = $('#projects-grid')
  if (projectsGrid) projectsGrid.innerHTML = projectsGridTemplate(view)
}

function toggleOwned(id, owned) {
  if (owned) state.owned.add(id)
  else state.owned.delete(id)
  saveState()

  const card = document.querySelector(`.part-card[data-part="${id}"]`)
  if (card) {
    card.classList.toggle('is-owned', owned)
    const checkbox = card.querySelector('input[type="checkbox"]')
    if (checkbox) checkbox.checked = owned
    const label = card.querySelector('.part-card__check')
    if (label) label.title = owned ? 'Retirer de mon inventaire' : 'Ajouter à mon inventaire'
  }

  updateCount()
  refreshKitsAndProjects()
  if (state.selectedPartId === id && state.tab === 'inventaire') refreshViewer()
}

function selectKit(kitId) {
  const kit = kits.find((k) => k.id === kitId)
  if (!kit) return
  state.owned = new Set(kit.parts)
  saveState()
  renderInventory()
  if (kitId === 'custom') showToast('Inventaire vidé — coche tes pièces librement', 'amber')
  else showToast(`${kit.name} appliqué (${kit.parts.length} pièces cochées)`, 'sage')
}

function addCustomPart(rawName) {
  const name = rawName.trim().replace(/\s+/g, ' ')
  if (!name) {
    showToast("Écris le nom d'un composant", 'amber')
    return
  }
  if (name.length > 60) {
    showToast('Nom trop long (60 caractères maximum)', 'amber')
    return
  }
  const id = `custom-${Date.now().toString(36)}`
  state.customParts.push({
    id,
    name,
    category: 'Ajoutées',
    qty: 1,
    art: 'custom',
    desc: "Pièce ajoutée à la main. Vérifie son brochage dans sa fiche technique avant de la câbler.",
  })
  state.owned.add(id)
  state.selectedPartId = id
  saveState()
  renderInventory()
  showToast(`« ${name} » ajouté à ton inventaire`, 'sage')
}

function renderInventory() {
  views.inventaire.innerHTML = inventoryTemplate(getView())
  if (partViewer) {
    const p = getView().partsMap[state.selectedPartId]
    const stage = $('.part-viewer__stage')
    if (p && stage && p.art !== 'custom') partViewer.mount(stage, p)
  }
}

/* ---------- Idées ---------- */

function showIdeaResult(result) {
  const box = $('#idea-result')
  if (!box) return
  box.hidden = false
  box.innerHTML = ideaResultTemplate(result, getView())
  box.classList.remove('is-entering')
  void box.offsetWidth
  if (!reduceMotion.matches) box.classList.add('is-entering')
}

function analyzeIdea() {
  const input = $('#idea-input')
  const text = input ? input.value.trim() : ''
  if (!text) {
    showToast("Décris d'abord ton idée de projet", 'amber')
    if (input) input.focus()
    return
  }
  showIdeaResult(analyzeIdeaText(text, state.owned))
}

function inspireMe() {
  showIdeaResult({ type: 'inspire', items: inspireProjects(state.owned) })
}

/* ---------- Guide 3D ---------- */

let stepTimer = 0

const HUD_LEGENDS = [
  'Préparer le poste',
  'Alimentation 5 V & GND',
  'Écran LCD : alimentation & contraste',
  'Écran LCD : bus de données',
  'Capteur DHT11',
  'Capteur HC-SR04',
  'LED de diagnostic',
  'Code & téléversement',
  'Test & réglages',
]

function ensureGuide() {
  if (guideReady) return
  views.guide.innerHTML = guideShellTemplate()
  guideReady = true
  renderProgress()
  renderStepPanel(false)
  updateHud()
  initScene()
  syncScene()
}

function renderProgress() {
  const mount = $('#guide-progress')
  if (!mount) return
  mount.innerHTML = progressTemplate(state)
  const badge = $('#nav-progress-badge')
  if (badge) badge.textContent = `${state.validated.size}/${project.steps.length}`
  updatePillIndicator()
}

function renderStepPanel(animate = true) {
  const mount = $('#step-mount')
  if (!mount) return
  const view = getView()
  const update = () => {
    mount.innerHTML = stepPanelTemplate({
      stepIndex: state.stepIndex,
      owned: state.owned,
      partsMap: view.partsMap,
    })
  }

  if (!animate || reduceMotion.matches) {
    update()
    return
  }

  clearTimeout(stepTimer)
  mount.classList.remove('is-entering')
  mount.classList.add('is-leaving')
  stepTimer = window.setTimeout(() => {
    update()
    mount.classList.remove('is-leaving')
    mount.classList.add('is-entering')
    stepTimer = window.setTimeout(() => mount.classList.remove('is-entering'), 460)
  }, 150)
}

function updateHud() {
  const num = $('#hud-step-num')
  if (num) num.textContent = String(state.stepIndex + 1).padStart(2, '0')
  const legend = $('#hud-legend')
  if (legend) legend.textContent = HUD_LEGENDS[state.stepIndex] || ''
}

function initScene() {
  const container = $('#scene-container')
  if (!container) return
  let fallbackShown = false

  const setFallback = (on) => {
    fallbackShown = on
    const fallback = $('#viewport-fallback')
    if (fallback) fallback.hidden = !on
    const panel = $('.viewport-panel')
    if (panel) panel.classList.toggle('is-fallback', on)
    $$('.viewport__controls button, .viewport__reset').forEach((b) => {
      b.disabled = on
    })
  }

  // Si la première image n'arrive pas (WebGL bloqué ou trop lent), on montre l'illustration de secours.
  const watchdog = window.setTimeout(() => setFallback(true), 6000)

  import('./scene3d.js')
    .then(({ createScene }) => {
      try {
        scene = createScene({
          container,
          calloutLayer: $('#callout-layer'),
          steps: project.steps,
          onFirstFrame: () => {
            window.clearTimeout(watchdog)
            if (fallbackShown) setFallback(false)
          },
          onContextLost: () => {
            window.clearTimeout(watchdog)
            setFallback(true)
          },
        })
        if (scene) {
          scene.setStep(state.stepIndex)
          scene.resize()
        } else {
          window.clearTimeout(watchdog)
          setFallback(true)
        }
      } catch (err) {
        console.error(err)
        window.clearTimeout(watchdog)
        setFallback(true)
      }
    })
    .catch((err) => {
      console.error(err)
      window.clearTimeout(watchdog)
      setFallback(true)
    })
}

function syncScene() {
  if (scene && typeof scene.setStep === 'function') scene.setStep(state.stepIndex)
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
  saveState()
  $$('[data-action="cam"]').forEach((b) => b.classList.remove('is-active'))
  renderProgress()
  updateHud()
  syncScene()
  scrollToGuideTop()
  renderStepPanel(true)
}

function toggleValidated() {
  const step = project.steps[state.stepIndex]
  if (!step) return
  if (state.validated.has(step.id)) {
    state.validated.delete(step.id)
  } else {
    state.validated.add(step.id)
    showToast(`Étape ${state.stepIndex + 1} validée !`, 'sage')
  }
  saveState()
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
    else if (action === 'select-kit') selectKit(actionEl.dataset.kit)
    else if (action === 'analyze-idea') analyzeIdea()
    else if (action === 'inspire-me') inspireMe()
    else if (action === 'launch-guide' || action === 'resume-guide') switchTab('guide')
    else if (action === 'go-inventaire') switchTab('inventaire')
    else if (action === 'prev') goToStep(state.stepIndex - 1)
    else if (action === 'next') goToStep(state.stepIndex + 1)
    else if (action === 'jump') goToStep(Number(actionEl.dataset.step))
    else if (action === 'validate') toggleValidated()
    else if (action === 'copy') copyCode(actionEl)
    else if (action === 'cam') {
      $$('[data-action="cam"]').forEach((b) => b.classList.toggle('is-active', b === actionEl))
      if (scene && scene.setCamera) scene.setCamera(actionEl.dataset.cam)
    } else if (action === 'toggle-wireframe') {
      const on = scene && scene.toggleWireframe ? scene.toggleWireframe() : false
      actionEl.classList.toggle('is-active', Boolean(on))
    } else if (action === 'toggle-callouts') {
      const on = scene && scene.toggleCallouts ? scene.toggleCallouts() : false
      actionEl.classList.toggle('is-active', Boolean(on))
    } else if (action === 'zoom-in') {
      if (scene && scene.zoomBy) scene.zoomBy(-1.6)
    } else if (action === 'zoom-out') {
      if (scene && scene.zoomBy) scene.zoomBy(1.6)
    } else if (action === 'reset-camera') {
      $$('[data-action="cam"]').forEach((b) => b.classList.remove('is-active'))
      if (scene && scene.resetCamera) scene.resetCamera()
    }
    return
  }

  const tabEl = event.target.closest('[data-tab]')
  if (tabEl) switchTab(tabEl.dataset.tab)
})

document.addEventListener('change', (event) => {
  const input = event.target.closest('[data-action]')
  if (!input) return
  if (input.dataset.action === 'toggle') toggleOwned(input.dataset.id, input.checked)
})

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form="add-part"]')
  if (!form) return
  event.preventDefault()
  const input = form.querySelector('input[name="partName"]')
  addCustomPart(input ? input.value : '')
})

const tablist = $('#nav-tabs')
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

window.addEventListener('resize', updatePillIndicator)

/* ---------- Démarrage ---------- */

loadState()
$('#brand-mark').innerHTML = logoMark
$$('.tab__icon').forEach((el) => {
  el.innerHTML = icons[el.dataset.icon] || ''
})
const progressBadge = $('#nav-progress-badge')
if (progressBadge) progressBadge.textContent = `${state.validated.size}/${project.steps.length}`
renderInventory()
updateTabs()
window.requestAnimationFrame(updatePillIndicator)
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(updatePillIndicator)
}
