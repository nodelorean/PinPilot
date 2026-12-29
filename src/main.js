import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/plus-jakarta-sans'
import './style.css'
import { withViewTransition, observeCardReveals } from './ui-motion.js'
import './intro.js'
import { warmUpGpu } from './gpu-warmup.js'
import { isLowPower } from './low-power.js'
import {
  parts,
  extraParts,
  extraCategory,
  partsById,
  kits,
  projects,
  featuredPartIds,
  kitIdForOwned,
  analyzeIdeaText,
  inspireProjects,
  suggestIdeas,
  shareStepEnabled,
  normalizeText,
} from './data.js'
import { icons, logoMark } from './ui-art.js'
import { getGuide } from './guides.js'
import { isSoundEnabled, toggleSound, playValidate, playStep } from './sound-fx.js'
import {
  catalogTemplate,
  suggestIdeasTemplate,
  inventoryTemplate,
  partViewerTemplate,
  kitsGridTemplate,
  projectsGridTemplate,
  ideaResultTemplate,
  guideShellTemplate,
  progressTemplate,
  stepBarTemplate,
  stepPanelTemplate,
  writtenGuideTemplate,
  project3dTemplate,
  shareModalTemplate,
  chatBotTemplate,
} from './templates.js'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const STORAGE_KEY = 'pinpilot_v1'

const DEFAULT_GUIDE_ID = 'station-meteo'

const state = {
  tab: 'montages',
  owned: new Set(parts.map((p) => p.id)),
  customParts: [],
  selectedPartId: 'lcd',
  activeGuideId: DEFAULT_GUIDE_ID,
  progress: {},
  stepIndex: 0,
  validated: new Set(),
  catalogSort: 'priority',
  catalogLevel: 'all',
  catalogCategory: 'all',
  catalogSearch: '',
  inventorySearch: '',
  notes: {},
  workshopMode: false,
  sim: { temp: 22, presence: true },
  onboarded: false,
  startTab: 'montages',
}

const CATALOG_SORTS = ['priority', 'difficulty', 'duration']
const TAB_IDS = ['montages', 'inventaire', 'guide']

function activeGuide() {
  return getGuide(state.activeGuideId) || getGuide(DEFAULT_GUIDE_ID)
}

function progressFor(id, create = false) {
  const guide = getGuide(id)
  if (!guide) return null
  let prog = state.progress[id]
  if (!prog && create) {
    prog = { stepIndex: 0, validated: new Set() }
    state.progress[id] = prog
  }
  return prog
}

// Le guide sélectionné devient le guide actif : on charge sa propre progression.
function setActiveGuide(id) {
  const guide = getGuide(id)
  if (!guide) return null
  state.activeGuideId = id
  const prog = progressFor(id, true)
  state.stepIndex = prog.stepIndex
  state.validated = prog.validated
  return guide
}

function syncProgress() {
  const prog = progressFor(state.activeGuideId, true)
  prog.stepIndex = state.stepIndex
  prog.validated = state.validated
}

function bannerCtaLabel() {
  const guide = activeGuide()
  const prog = state.progress[guide.id]
  const started = (prog?.validated.size || 0) > 0 || (prog?.stepIndex || 0) > 0
  return `${started ? 'Reprendre' : 'Lancer'} ${guide.title}`
}

function updateBannerCta() {
  const label = $('.banner__cta span')
  if (label) label.textContent = bannerCtaLabel()
}

function updateProgressBadge() {
  const badge = $('#nav-progress-badge')
  if (badge) badge.textContent = `${state.validated.size}/${activeGuide().steps.length}`
}

// L'aide locale est un gros module : elle n'est chargée qu'à l'ouverture du panneau d'aide
// (ou pendant un temps mort), pour ne pas ralentir le démarrage.
let chatModule = null
let chatModulePromise = null
function loadChatModule() {
  if (chatModule) return Promise.resolve(chatModule)
  if (!chatModulePromise) {
    chatModulePromise = import('./chat.js')
      .then((mod) => {
        chatModule = mod
        updateChatPlaceholder()
        return mod
      })
      .catch(() => {
        chatModulePromise = null
        return null
      })
  }
  return chatModulePromise
}

// Exemple et suggestions du chat adaptés au guide actif (le champ n'est visible qu'avec le panneau d'aide).
function updateChatPlaceholder() {
  if (!chatModule) return
  const input = $('#chat-input')
  if (!input) return
  const question = chatModule.suggestionsForGuide(activeGuide()).find((q) => q.startsWith('Où'))
  input.placeholder = question ? `Ex. : ${question.charAt(0).toLowerCase()}${question.slice(1)}` : 'Pose ta question sur le montage…'
}

// Retrouve une progression sauvegardée pour un guide (bornée à ses étapes).
function loadProgress(raw, guideId) {
  const guide = getGuide(guideId)
  if (!guide) return null
  const src = raw && typeof raw === 'object' ? raw : {}
  const stepIndex = Number.isInteger(src.stepIndex) ? Math.max(0, Math.min(guide.steps.length - 1, src.stepIndex)) : 0
  const ids = new Set(guide.steps.map((s) => s.id))
  const validated = new Set(Array.isArray(src.validated) ? src.validated.filter((id) => ids.has(id)) : [])
  return { stepIndex, validated }
}

const views = {
  montages: $('#view-montages'),
  inventaire: $('#view-inventaire'),
  guide: $('#view-guide'),
}

let scene = null
let sceneWatchdog = 0
let sceneToken = 0
let wiringPlaying = false
let wiringPlayed = false
let guideReady = false
let partViewer = null
let viewerLoading = false
let viewerRequested = false
const wgState = { projectId: null, stepIndex: 0, tab: 'apercu' }

/* ---------- Sauvegarde locale ---------- */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const data = JSON.parse(raw)
    if (Array.isArray(data.customParts)) {
      state.customParts = data.customParts.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
    }
    const knownOwned = new Set([...parts.map((p) => p.id), ...state.customParts.map((p) => p.id)])
    if (Array.isArray(data.owned)) {
      state.owned = new Set(data.owned.filter((id) => knownOwned.has(id)))
    }
    const knownParts = new Set([...knownOwned, ...extraParts.map((p) => p.id)])
    if (typeof data.selectedPartId === 'string' && knownParts.has(data.selectedPartId)) {
      state.selectedPartId = data.selectedPartId
    }
    const legacy = { stepIndex: data.stepIndex, validated: data.validated }
    if (data.progress && typeof data.progress === 'object') {
      for (const p of projects) {
        const src = data.progress[p.id]
        if (src && typeof src === 'object') {
          const loaded = loadProgress(src, p.id)
          if (loaded) state.progress[p.id] = loaded
        }
      }
      if (!state.progress[DEFAULT_GUIDE_ID] && (Number.isInteger(data.stepIndex) || Array.isArray(data.validated))) {
        state.progress[DEFAULT_GUIDE_ID] = loadProgress(legacy, DEFAULT_GUIDE_ID)
      }
    } else if (Number.isInteger(data.stepIndex) || Array.isArray(data.validated)) {
      // Migration de l'ancien format : la progression appartenait à la station météo.
      state.progress[DEFAULT_GUIDE_ID] = loadProgress(legacy, DEFAULT_GUIDE_ID)
    }
    const savedGuide = typeof data.activeGuideId === 'string' && getGuide(data.activeGuideId) ? data.activeGuideId : DEFAULT_GUIDE_ID
    setActiveGuide(savedGuide)
    if (CATALOG_SORTS.includes(data.catalogSort)) state.catalogSort = data.catalogSort
    if (typeof data.onboarded === 'boolean') state.onboarded = data.onboarded
    if (data.notes && typeof data.notes === 'object') {
      for (const [gid, txt] of Object.entries(data.notes)) {
        if (typeof gid === 'string' && typeof txt === 'string' && getGuide(gid)) {
          state.notes[gid] = txt.slice(0, 1000)
        }
      }
    }
    // Migration : avant la v8.3 à deux onglets, « inventaire » désignait l'accueil (aujourd'hui « montages »).
    const savedTab = TAB_IDS.includes(data.tab) ? data.tab : null
    state.startTab = data.tabV === 2 && savedTab ? savedTab : savedTab === 'guide' ? 'guide' : 'montages'
  } catch {
    /* stockage indisponible ou données abîmées : on garde l'état par défaut */
  }
}

function saveState() {
  try {
    syncProgress()
    const progress = {}
    for (const [id, prog] of Object.entries(state.progress)) {
      progress[id] = { stepIndex: prog.stepIndex, validated: [...prog.validated] }
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        owned: [...state.owned],
        customParts: state.customParts,
        selectedPartId: state.selectedPartId,
        activeGuideId: state.activeGuideId,
        progress,
        stepIndex: state.stepIndex,
        validated: [...state.validated],
        catalogSort: state.catalogSort,
        notes: state.notes,
        onboarded: state.onboarded,
        tabV: 2,
        tab: state.tab,
      }),
    )
  } catch {
    /* stockage plein ou bloqué : l'application continue sans sauvegarde */
  }
}

function getView() {
  const allParts = [...parts, ...extraParts, ...state.customParts]
  const partsMap = {
    ...partsById,
    ...Object.fromEntries(extraParts.map((p) => [p.id, p])),
    ...Object.fromEntries(state.customParts.map((p) => [p.id, p])),
  }
  return {
    owned: state.owned,
    selectedPartId: state.selectedPartId,
    allParts,
    partsMap,
    customParts: state.customParts,
    extraParts,
    extraCategory,
    kitCount: parts.length + state.customParts.length,
    activeKitId: kitIdForOwned(state.owned),
    featuredPartIds,
    activeGuideId: state.activeGuideId,
    activeGuide: activeGuide(),
    progress: state.progress,
    stepIndex: state.stepIndex,
    validated: state.validated,
    catalogSort: state.catalogSort,
    catalogLevel: state.catalogLevel,
    catalogCategory: state.catalogCategory,
    catalogSearch: state.catalogSearch,
    inventorySearch: state.inventorySearch,
    onboarded: state.onboarded,
    sim: state.sim,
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

/* ---------- Onglets coulissants : pastille décalée blanc -> cyan -> violet (~80ms) ---------- */

let tabBusy = false

function updatePillIndicator(instant = false) {
  const track = $('#nav-tabs')
  const front = $('#tabs-indicator')
  const cyan = $('#tabs-indicator-cyan')
  const violet = $('#tabs-indicator-violet')
  if (!track || !front) return
  const active = $('.tab.is-active', track)
  if (!active) return
  if (instant) track.classList.add('is-measuring')
  const trackRect = track.getBoundingClientRect()
  const tabRect = active.getBoundingClientRect()
  const baseX = tabRect.left - trackRect.left - (track.clientLeft || 0)
  const w = `${tabRect.width}px`

  front.style.width = w
  front.style.transform = `translate3d(${baseX}px, 0, 0)`
  if (cyan) {
    cyan.style.width = w
    cyan.style.transform = `translate3d(${baseX + 5}px, 0, 0)`
  }
  if (violet) {
    violet.style.width = w
    violet.style.transform = `translate3d(${baseX + 10}px, 0, 0)`
  }
  if (instant) {
    void front.offsetWidth
    window.requestAnimationFrame(() => track.classList.remove('is-measuring'))
  }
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

function syncHeroVisibility() {
  document.body.dataset.tab = state.tab
  const heroEl = document.getElementById('hero-scrolly')
  if (heroEl) heroEl.hidden = state.tab !== 'montages'
  window.dispatchEvent(new CustomEvent('pinpilot:tabchange', { detail: { tab: state.tab } }))
}

function switchTab(name, after, instant = false) {
  if (!views[name]) return
  if (name === state.tab) {
    syncHeroVisibility()
    if (typeof after === 'function') after()
    return
  }
  if (tabBusy) return
  const from = views[state.tab]
  const to = views[name]

  const finish = () => {
    const leavingTab = state.tab
    state.tab = name
    saveState()
    updateTabs()
    syncHeroVisibility()
    from.hidden = true
    from.classList.remove('is-leaving')
    to.hidden = false
    // Quitte l'inventaire (vers n'importe quel onglet, Guide compris) : libère la visionneuse
    // de pièce et son contexte WebGL.
    if (leavingTab === 'inventaire' && partViewer) {
      const oldViewer = partViewer
      partViewer = null
      try {
        oldViewer.dispose()
      } catch {
        /* déjà libérée */
      }
    }
    if (name === 'guide') {
      ensureGuide()
      window.requestAnimationFrame(() => {
        if (scene && scene.resize) scene.resize()
        centerCurrentStepDot()
      })
    } else {
      // Quitte l'onglet Guide : libère son contexte WebGL (la scène sera reconstruite au retour).
      if (leavingTab === 'guide' && guideReady) {
        window.clearTimeout(stepTimer)
        disposeScene()
        guideReady = false
        if (views.guide) views.guide.innerHTML = ''
      }
      // Ouverture ou retour sur l'inventaire : monte automatiquement la visionneuse 3D sur la pièce sélectionnée.
      if (name === 'inventaire') {
        viewerRequested = true
        if (!partViewer) {
          window.requestAnimationFrame(() => mountPartViewer(getView().partsMap[state.selectedPartId]))
        }
      }
      // La carte vedette, le catalogue et la bannière reflètent l'inventaire et le guide actif.
      refreshKitsAndProjects()
      updateBannerCta()
    }
    window.scrollTo(0, 0)
    if (typeof after === 'function') after()
    if (!reduceMotion.matches) {
      to.classList.add('is-entering')
      window.setTimeout(() => to.classList.remove('is-entering'), 480)
    }
  }

  if (reduceMotion.matches || instant) {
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
  if (!view.partsMap[id]) return
  if (state.selectedPartId === id) {
    if (!partViewer) {
      viewerRequested = true
      mountPartViewer(view.partsMap[id])
    }
    return
  }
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
  if (projectsGrid) {
    projectsGrid.innerHTML = projectsGridTemplate(view)
    observeCardReveals(projectsGrid)
  }
  const readiness = $('#catalog-readiness')
  if (readiness) {
    const readyCount = projects.filter((p) => p.required.every((id) => view.owned.has(id))).length
    const allReady = readyCount === projects.length
    readiness.classList.toggle('is-full', allReady)
    $('.page--montages')?.classList.toggle('is-all-ready', allReady)
    const val = readiness.querySelector('.montages-readiness__val strong')
    const total = readiness.querySelector('.montages-readiness__total')
    const label = readiness.querySelector('.montages-readiness__label')
    if (val) val.textContent = String(readyCount)
    if (total) total.textContent = ` / ${projects.length}`
    if (label) label.textContent = `prêt${readyCount > 1 ? 's' : ''} avec tes pièces`
  }
  refreshIdeaSuggest()
}

// Puces « Idées pour toi » sous la barre « Vérifier une idée » : re-rendues quand l'inventaire change.
function refreshIdeaSuggest() {
  const mount = $('#idea-suggest-mount')
  if (!mount) return
  const active = document.activeElement
  const focused = active && mount.contains(active) ? active.dataset.suggest : null
  mount.innerHTML = suggestIdeasTemplate(getView())
  if (focused) {
    const again = mount.querySelector(`[data-suggest="${focused}"]`)
    if (again) again.focus({ preventScroll: true })
  }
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
  refreshKitsAndProjects()
  if (kitId === 'custom') showToast('Inventaire vidé — coche tes pièces librement', 'amber')
  else showToast(`${kit.name} appliqué (${kit.parts.length} pièces cochées)`, 'sage')
}

function removeCustomPart(id) {
  const part = state.customParts.find((p) => p.id === id)
  if (!part) return
  state.customParts = state.customParts.filter((p) => p.id !== id)
  state.owned.delete(id)
  if (state.selectedPartId === id) state.selectedPartId = 'lcd'
  saveState()
  renderInventory()
  refreshKitsAndProjects()
  showToast(`« ${part.name} » retiré de ton inventaire`, 'amber')
}

function clearInventory() {
  if (!state.owned.size && !state.customParts.length) return
  if (!window.confirm('Tout effacer ? Les pièces cochées et les composants ajoutés seront retirés de ton inventaire.')) return
  state.owned = new Set()
  state.customParts = []
  state.selectedPartId = 'lcd'
  saveState()
  renderInventory()
  refreshKitsAndProjects()
  showToast('Inventaire effacé', 'amber')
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
  refreshKitsAndProjects()
  showToast(`« ${name} » ajouté à ton inventaire`, 'sage')
}

function renderInventory() {
  views.inventaire.innerHTML = inventoryTemplate(getView())
  observeCardReveals(views.inventaire)
  filterInventoryDom()
  if (partViewer) {
    const p = getView().partsMap[state.selectedPartId]
    const stage = $('.part-viewer__stage')
    if (p && stage && p.art !== 'custom') partViewer.mount(stage, p)
  }
}

function filterInventoryDom() {
  const q = normalizeText((state.inventorySearch || '').trim())
  const groups = $$('#view-inventaire .part-group')
  let totalVisible = 0
  groups.forEach((group) => {
    let visibleInGroup = 0
    $$('.part-card', group).forEach((card) => {
      const name = normalizeText(card.querySelector('.part-card__name')?.textContent || '')
      const id = normalizeText(card.dataset.part || '')
      const match = !q || name.includes(q) || id.includes(q)
      card.hidden = !match
      if (match) visibleInGroup++
    })
    group.hidden = visibleInGroup === 0
    totalVisible += visibleInGroup
  })
  const empty = $('#inventory-search-empty')
  if (empty) empty.hidden = totalVisible > 0
}

function exportInventoryJson() {
  const payload = {
    app: 'PinPilot',
    version: 1,
    exportedAt: new Date().toISOString(),
    owned: [...state.owned],
    customParts: state.customParts,
    notes: state.notes,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'pinpilot-inventaire.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  showToast('Inventaire exporté (pinpilot-inventaire.json)', 'sage')
}

function importInventoryFile(file) {
  if (!file) return
  file
    .text()
    .then((raw) => {
      const data = JSON.parse(raw)
      if (!data || typeof data !== 'object' || !Array.isArray(data.owned)) throw new Error('Format invalide')
      const custom = Array.isArray(data.customParts)
        ? data.customParts.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
        : []
      const known = new Set([...parts.map((p) => p.id), ...custom.map((p) => p.id)])
      state.customParts = custom
      state.owned = new Set(data.owned.filter((id) => known.has(id)))
      if (data.notes && typeof data.notes === 'object') {
        for (const [gid, txt] of Object.entries(data.notes)) {
          if (typeof gid === 'string' && typeof txt === 'string' && getGuide(gid)) state.notes[gid] = txt.slice(0, 1000)
        }
      }
      saveState()
      renderInventory()
      refreshKitsAndProjects()
      showToast(`Inventaire restauré (${state.owned.size} pièces)`, 'sage')
    })
    .catch(() => showToast('Fichier JSON invalide ou incompatible', 'amber'))
}

function renderCatalog() {
  views.montages.innerHTML = catalogTemplate(getView())
  observeCardReveals(views.montages)
  refreshIdeaSuggest()
}

function dismissOnboarding() {
  state.onboarded = true
  saveState()
  const card = $('#onboarding-card')
  if (card) card.remove()
}

function quickAddPart(id) {
  if (!id || !partsById[id]) return
  toggleOwned(id, true)
  saveState()
  renderStepPanel(false)
  renderInventory()
  refreshKitsAndProjects()
  if (wgDialog && wgDialog.open) renderWrittenGuide(false)
  showToast(`« ${partsById[id].name} » ajouté à ton inventaire`, 'sage')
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

// Puce « Idées pour toi » : un montage réalisable ouvre son guide 3D ; une idée originale
// affiche son accroche et le montage proche (fiche « Aperçu »).
function suggestIdea(id) {
  const idea = suggestIdeas(state.owned, { activeGuideId: state.activeGuideId, limit: 5 }).find((it) => it.id === id)
  if (!idea) return
  if (idea.kind === 'project' && idea.action === 'open') {
    selectGuide(idea.projectId)
    return
  }
  showIdeaResult({ type: 'suggest', idea })
  const box = $('#idea-result')
  if (box && box.scrollIntoView) box.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' })
}

/* ---------- Guide 3D ---------- */

let stepTimer = 0

function updateGuidePageState() {
  const page = $('.page--guide')
  if (!page) return
  const guide = activeGuide()
  const reqIds = (guide.required || (guide.parts || []).map((p) => p.id)).filter(Boolean)
  const isComplete = guide.steps.length > 0 && guide.steps.every((s) => state.validated.has(s.id))
  const hasMissing = reqIds.some((id) => partsById[id] && !state.owned.has(id))
  page.classList.toggle('is-guide-complete', isComplete)
  page.classList.toggle('has-missing-parts', hasMissing)
  page.classList.toggle('is-workshop', state.workshopMode)
  const wsBtn = $('[data-action="toggle-workshop"]', page)
  if (wsBtn) {
    wsBtn.classList.toggle('is-active', state.workshopMode)
    wsBtn.setAttribute('aria-pressed', String(state.workshopMode))
  }
}

function ensureGuide() {
  if (guideReady) return
  const guide = activeGuide()
  const view = getView()
  views.guide.innerHTML = guideShellTemplate(guide, {
    validated: state.validated,
    owned: state.owned,
    partsMap: view.partsMap,
    note: state.notes[guide.id] || '',
    workshopMode: state.workshopMode,
  })
  guideReady = true
  renderProgress()
  renderStepPanel(false)
  updateHud()
  updateGuidePageState()
  initScene(guide)
  syncScene()
}

// Remet le focus sur le bouton équivalent après un rendu qui remplace le contrôle d'origine.
function focusAfterRender(container, action) {
  if (!container || !action) return
  const target =
    container.querySelector(`[data-action="${action}"]:not([disabled])`) ||
    container.querySelector('[data-action="validate"]:not([disabled])') ||
    container.querySelector('[data-action="next"]:not([disabled])') ||
    container.querySelector('[data-action="prev"]:not([disabled])')
  if (target) target.focus({ preventScroll: true })
}

function renderProgress() {
  const mount = $('#guide-progress')
  if (!mount) return
  const bar = $('#guide-stepbar')
  const activeEl = document.activeElement
  const activeAction =
    activeEl && activeEl.dataset && ['prev', 'next', 'validate', 'jump'].includes(activeEl.dataset.action)
      ? activeEl.dataset.action
      : null
  const focusInBar = Boolean(activeAction && bar && bar.contains(activeEl))
  const focusInCard = Boolean(activeAction && mount.contains(activeEl))
  const guide = activeGuide()
  mount.innerHTML = progressTemplate({ guide, stepIndex: state.stepIndex, validated: state.validated })
  if (bar) bar.innerHTML = stepBarTemplate({ guide, stepIndex: state.stepIndex, validated: state.validated })
  if (focusInBar) focusAfterRender(bar, activeAction)
  else if (focusInCard) focusAfterRender(mount, activeAction)
  centerCurrentStepDot()
  updateProgressBadge()
  updateBannerCta()
  updateChatPlaceholder()
  updatePillIndicator()
  updateGuidePageState()
}

// Indice visuel de défilement quand toutes les pastilles d'étape ne tiennent pas à l'écran.
function updateStepperFade() {
  const stepper = $('.stepper')
  if (!stepper || !stepper.clientWidth) return
  const max = stepper.scrollWidth - stepper.clientWidth
  stepper.classList.toggle('has-overflow', max > 2)
  stepper.classList.toggle('at-start', stepper.scrollLeft <= 4)
  stepper.classList.toggle('at-end', stepper.scrollLeft >= max - 4)
}

function centerCurrentStepDot() {
  const stepper = $('.stepper')
  const dot = stepper && stepper.querySelector('.step-dot.is-current')
  if (!stepper || !dot) return
  const left = dot.offsetLeft - (stepper.clientWidth - dot.offsetWidth) / 2
  stepper.scrollTo({ left: Math.max(0, left), behavior: reduceMotion.matches ? 'auto' : 'smooth' })
  updateStepperFade()
  if (!reduceMotion.matches) window.setTimeout(updateStepperFade, 420)
}

function renderStepPanel(animate = true) {
  const mount = $('#step-mount')
  if (!mount) return
  const view = getView()
  const guide = activeGuide()
  const update = () => {
    const activeEl = document.activeElement
    const focusAction =
      activeEl && mount.contains(activeEl) && ['prev', 'next', 'validate'].includes(activeEl.dataset.action)
        ? activeEl.dataset.action
        : null
    mount.innerHTML = stepPanelTemplate({
      guide,
      stepIndex: state.stepIndex,
      owned: state.owned,
      partsMap: view.partsMap,
      validated: state.validated,
      sim: state.sim,
    })
    if (focusAction) focusAfterRender(mount, focusAction)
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
  const step = activeGuide().steps[state.stepIndex]
  if (legend) legend.textContent = (step && (step.hud || step.title)) || ''
  updateWiringButton()
}

function updateWiringButton() {
  const soundBtn = $('[data-action="toggle-sound"]')
  if (soundBtn) {
    const on = isSoundEnabled()
    soundBtn.classList.toggle('is-active', on)
    soundBtn.setAttribute('aria-pressed', String(on))
  }
  const btn = $('.viewport__play')
  if (!btn) return
  const panel = $('.viewport-panel')
  const fallback = Boolean(panel && panel.classList.contains('is-fallback'))
  const can = Boolean(scene && scene.canPlayWiring && scene.canPlayWiring() && !fallback)
  const baseLabel = (scene && scene.getPlayLabel && scene.getPlayLabel()) || 'Voir le branchement'
  const isPartOnly = baseLabel === 'Voir la pose'
  btn.disabled = !can
  btn.classList.toggle('is-playing', wiringPlaying)
  btn.title = wiringPlaying
    ? 'Animation en cours'
    : can
      ? isPartOnly
        ? 'Revoir la pose guidée du composant sur la plaque'
        : 'Animer le branchement de cette étape, broche par broche'
      : 'Aucune animation dans cette étape'
  const label = btn.querySelector('span')
  if (label) {
    label.textContent = wiringPlaying ? 'Lecture…' : wiringPlayed && can && !isPartOnly ? 'Rejouer le branchement' : baseLabel
  }
}

function disposeScene() {
  sceneToken += 1
  window.clearTimeout(sceneWatchdog)
  clearWireHighlight()
  if (scene && typeof scene.dispose === 'function') {
    try {
      scene.dispose()
    } catch {
      /* scène déjà libérée */
    }
  }
  scene = null
  wiringPlaying = false
  wiringPlayed = false
}

function initScene(guide = activeGuide()) {
  const container = $('#scene-container')
  if (!container) return
  const guideId = guide.id
  const token = sceneToken
  let fallbackShown = false
  const alive = () => token === sceneToken && guideId === state.activeGuideId

  const setFallback = (on) => {
    if (!alive()) return
    fallbackShown = on
    const fallback = $('#viewport-fallback')
    if (fallback) fallback.hidden = !on
    const panel = $('.viewport-panel')
    if (panel) panel.classList.toggle('is-fallback', on)
    $$('.viewport__controls button, .viewport__reset, .viewport__play').forEach((b) => {
      b.disabled = on
    })
    if (!on) updateWiringButton()
  }
  setFallback(false)

  // Si la première image n'arrive pas (WebGL bloqué ou trop lent), on montre l'illustration de
  // secours. Onglet caché : on reporte la vérification au lieu de pénaliser un rendu ralenti.
  let firstOk = false
  const armWatchdog = (ms = 8000) => {
    window.clearTimeout(sceneWatchdog)
    sceneWatchdog = window.setTimeout(() => {
      if (!alive() || firstOk) return
      if (document.hidden) {
        armWatchdog(4000)
        return
      }
      setFallback(true)
    }, ms)
  }
  armWatchdog()

  const loader = guideId === DEFAULT_GUIDE_ID ? import('./scene3d.js') : import('./scene3d-generic.js')
  loader
    .then(async ({ createScene }) => {
      if (!alive()) {
        window.clearTimeout(sceneWatchdog)
        return
      }
      try {
        // Construction progressive : la scène se construit par étapes sans bloquer l'interface.
        const built = await createScene({
          container,
          calloutLayer: $('#callout-layer'),
          projectId: guideId,
          steps: guide.steps,
          isCancelled: () => !alive(),
          onFirstFrame: () => {
            if (!alive()) return
            firstOk = true
            window.clearTimeout(sceneWatchdog)
            if (fallbackShown) setFallback(false)
          },
          onContextLost: () => {
            window.clearTimeout(sceneWatchdog)
            setFallback(true)
          },
          onWiringState: (playing, completed) => {
            if (!alive()) return
            wiringPlaying = playing
            if (completed) wiringPlayed = true
            updateWiringButton()
          },
        })
        if (!alive()) {
          if (built && typeof built.dispose === 'function') {
            try {
              built.dispose()
            } catch {
              /* scène déjà libérée */
            }
          }
          window.clearTimeout(sceneWatchdog)
          return
        }
        if (!built) {
          window.clearTimeout(sceneWatchdog)
          setFallback(true)
          return
        }
        scene = built
        scene.setStep(state.stepIndex)
        scene.resize()
        updateWiringButton()
      } catch (err) {
        console.error(err)
        window.clearTimeout(sceneWatchdog)
        setFallback(true)
      }
    })
    .catch((err) => {
      console.error(err)
      window.clearTimeout(sceneWatchdog)
      setFallback(true)
    })
}

let activeWireIndex = null
let lockedWireIndex = null

function applyWireHighlight(index) {
  activeWireIndex = index
  const mount = $('#step-mount')
  if (mount) {
    $$('.wiring__row[data-wire-index]', mount).forEach((row) => {
      row.classList.toggle('is-highlighted', index !== null && Number(row.dataset.wireIndex) === index)
    })
  }
  scene?.highlightWire?.(index)
}

function clearWireHighlight() {
  lockedWireIndex = null
  applyWireHighlight(null)
}

function syncScene() {
  wiringPlayed = false
  clearWireHighlight()
  if (scene && typeof scene.setStep === 'function') scene.setStep(state.stepIndex)
  updateWiringButton()
}

function scrollToGuideTop() {
  const head = $('.guide-head')
  if (!head) return
  if (head.getBoundingClientRect().top < -60) {
    head.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' })
  }
}

function goToStep(index, force = false) {
  const total = activeGuide().steps.length
  const next = Math.max(0, Math.min(total - 1, index))
  if (state.tab !== 'guide') return
  if (next === state.stepIndex && !force) return
  const changed = next !== state.stepIndex
  if (changed) {
    state.stepIndex = next
    saveState()
    $$('[data-action="cam"]').forEach((b) => b.classList.remove('is-active'))
    renderProgress()
    updateHud()
    syncScene()
    renderStepPanel(true)
  }
  scrollToGuideTop()
}

function resetGuideProgress() {
  const guide = activeGuide()
  if (!state.stepIndex && !state.validated.size) return
  if (!window.confirm(`Réinitialiser la progression du guide « ${guide.title} » ?`)) return
  window.clearTimeout(stepTimer)
  state.stepIndex = 0
  state.validated = new Set()
  syncProgress()
  saveState()
  renderProgress()
  updateHud()
  syncScene()
  renderStepPanel(false)
  refreshKitsAndProjects()
  updateBannerCta()
  updateProgressBadge()
  showToast('Progression du guide réinitialisée', 'sage')
}

function toggleValidated() {
  const step = activeGuide().steps[state.stepIndex]
  if (!step) return
  if (state.validated.has(step.id)) {
    state.validated.delete(step.id)
    playStep()
  } else {
    state.validated.add(step.id)
    playValidate()
    showToast(`Étape ${state.stepIndex + 1} validée !`, 'sage')
  }
  saveState()
  renderProgress()
  renderStepPanel(false)
}

/* ---------- Copie, partage QR et aide locale ---------- */

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* presse-papiers refusé : repli ci-dessous */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

async function copyCode(button, text = activeGuide().code) {
  const label = button.querySelector('span')
  const original = label ? label.textContent : ''
  const ok = await copyText(text)

  if (!label) return
  button.classList.toggle('is-done', ok)
  label.textContent = ok ? 'Code copié' : 'Copie impossible'
  clearTimeout(button._copyTimer)
  button._copyTimer = window.setTimeout(() => {
    button.classList.remove('is-done')
    label.textContent = original
  }, 2200)
}

async function copyLink(button) {
  const dialog = $('#share-modal')
  const ok = await copyText(dialog ? dialog.dataset.url || '' : '')
  const label = button.querySelector('span')
  if (!label) return
  const original = 'Copier le lien'
  button.classList.toggle('is-done', ok)
  label.textContent = ok ? 'Lien copié' : 'Copie impossible'
  clearTimeout(button._copyTimer)
  button._copyTimer = window.setTimeout(() => {
    button.classList.remove('is-done')
    label.textContent = original
  }, 2200)
}

// Lien profond : ?etape=<id ou numéro> ouvre le guide directement à cette étape.
function shareUrlForStep(step) {
  const url = new URL(window.location.href)
  url.hash = ''
  url.search = ''
  if (state.activeGuideId !== DEFAULT_GUIDE_ID) url.searchParams.set('guide', state.activeGuideId)
  url.searchParams.set('etape', step.id)
  const host = window.location.hostname
  const local =
    window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]'
  return { url: url.toString(), mode: local ? 'local' : 'public' }
}

function openShareModal() {
  if (!shareStepEnabled) return
  const dialog = $('#share-modal')
  const step = activeGuide().steps[state.stepIndex]
  if (!dialog || !step) return
  const { url, mode } = shareUrlForStep(step)
  dialog.dataset.url = url
  const stepNumber = state.stepIndex + 1
  // Le générateur de QR code n'est chargé que si la fenêtre de partage s'ouvre.
  import('./qr.js')
    .then(({ makeQrSvg }) => {
      dialog.innerHTML = shareModalTemplate({
        stepNumber,
        stepTitle: step.title,
        url,
        qrSvg: makeQrSvg(url, { label: `QR code de l’étape ${stepNumber} : ${step.title}` }),
        mode,
      })
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal()
      } else {
        dialog.setAttribute('open', '')
      }
      const closeBtn = $('.share-modal__close', dialog)
      if (closeBtn) closeBtn.focus()
    })
    .catch(() => {})
}

function closeShareModal() {
  const dialog = $('#share-modal')
  if (!dialog) return
  if (typeof dialog.close === 'function' && dialog.open) dialog.close()
  else dialog.removeAttribute('open')
}

// Lien profond : ?guide=<id>&etape=<id ou numéro> ouvre directement le bon guide à cette étape.
function applyUrlState() {
  const params = new URLSearchParams(window.location.search)
  const guideParam = params.get('guide')
  const validGuide = guideParam && getGuide(guideParam) ? guideParam : null
  let openGuide = false
  if (validGuide) {
    if (validGuide !== state.activeGuideId) {
      setActiveGuide(validGuide)
      saveState()
      refreshKitsAndProjects()
      updateBannerCta()
      updateProgressBadge()
    }
    openGuide = true
  }
  const raw = params.get('etape')
  if (raw) {
    const guide = activeGuide()
    let idx = guide.steps.findIndex((s) => s.id === raw)
    if (idx < 0 && /^\d{1,2}$/.test(raw)) {
      const n = Number(raw)
      if (n >= 1 && n <= guide.steps.length) idx = n - 1
    }
    if (idx >= 0) {
      state.stepIndex = idx
      saveState()
      openGuide = true
    }
  }
  if (openGuide && state.tab !== 'guide') switchTab('guide', null, true)
}

function openGuideStep(stepId) {
  const idx = activeGuide().steps.findIndex((s) => s.id === stepId)
  if (idx < 0) return
  if (state.tab === 'guide') goToStep(idx, true)
  else switchTab('guide', () => goToStep(idx, true))
}

function openCodeCard() {
  const scroll = () => {
    const card = $('.code-card')
    if (card) card.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' })
  }
  if (state.tab === 'guide') scroll()
  else switchTab('guide', () => window.setTimeout(scroll, 80))
}

/* ---------- Guides pas à pas des projets du catalogue ---------- */

const wgDialog = $('#written-guide-modal')

function renderWrittenGuide(scrollTop = true) {
  if (!wgDialog || !wgState.projectId) return
  const projectItem = projects.find((p) => p.id === wgState.projectId)
  const guide = getGuide(wgState.projectId)
  if (!projectItem || !guide) return
  wgState.stepIndex = Math.max(0, Math.min(guide.steps.length - 1, wgState.stepIndex))
  wgDialog.innerHTML = writtenGuideTemplate(projectItem, guide, {
    stepIndex: wgState.stepIndex,
    tab: wgState.tab,
    view: getView(),
  })
  const card = $('.wg-card', wgDialog)
  if (card && scrollTop) card.scrollTop = 0
}

function openProjectApercu(id) {
  const projectItem = projects.find((p) => p.id === id)
  const guide = getGuide(id)
  if (!projectItem || !guide || !wgDialog) return
  wgState.projectId = id
  wgState.stepIndex = state.progress[id]?.stepIndex || 0
  wgState.tab = 'apercu'
  renderWrittenGuide(false)
  if (typeof wgDialog.showModal === 'function') {
    if (!wgDialog.open) wgDialog.showModal()
  } else {
    wgDialog.setAttribute('open', '')
  }
  const closeBtn = $('[data-action="close-project-guide"]', wgDialog)
  if (closeBtn) closeBtn.focus()
}

// Sélectionne un guide du catalogue : il devient le guide actif (carte vedette + onglet Guide 3D)
// et sa progression propre est restaurée.
function selectGuide(id, { switchTo = true, stepId = null, instant = false } = {}) {
  const guide = getGuide(id)
  if (!guide) return
  syncProgress()
  const changed = state.activeGuideId !== id
  state.activeGuideId = id
  const prog = progressFor(id, true)
  state.stepIndex = prog.stepIndex
  state.validated = prog.validated
  if (stepId) {
    const idx = guide.steps.findIndex((s) => s.id === stepId)
    if (idx >= 0) state.stepIndex = idx
  }
  saveState()
  closeProjectGuide()
  if (changed) {
    window.clearTimeout(stepTimer)
    disposeScene()
    guideReady = false
    wgState.projectId = null
    if (views.guide) views.guide.innerHTML = ''
    refreshKitsAndProjects()
    updateBannerCta()
    updateProgressBadge()
    updateChatPlaceholder()
  }
  if (!switchTo) {
    if (state.tab === 'guide') ensureGuide()
    return
  }
  if (state.tab === 'guide') {
    ensureGuide()
    window.scrollTo(0, 0)
  } else {
    switchTab('guide', null, instant)
  }
}

function closeProjectGuide() {
  if (!wgDialog) return
  if (typeof wgDialog.close === 'function' && wgDialog.open) wgDialog.close()
  else wgDialog.removeAttribute('open')
  wgState.projectId = null
}

if (wgDialog) {
  wgDialog.addEventListener('click', (event) => {
    if (event.target === wgDialog) closeProjectGuide()
  })
  wgDialog.addEventListener('close', () => {
    wgState.projectId = null
  })
  wgDialog.addEventListener(
    'error',
    (event) => {
      const img = event.target
      if (img instanceof HTMLImageElement && img.classList.contains('wg-preview__img')) {
        const fig = img.closest('.wg-preview')
        if (fig) fig.classList.add('is-missing')
      }
    },
    true,
  )
}

/* ---------- Visionneuse 3D d'un montage ---------- */

const vizDialog = $('#project-3d-modal')
const vizState = { projectId: null, scene: null, token: 0, watchdog: 0, autoRotate: true, firstFrame: false }

function vizSetFallback(on) {
  if (!vizDialog) return
  const fallback = $('#viz-fallback', vizDialog)
  const loader = $('#viz-loader', vizDialog)
  if (loader) loader.hidden = true
  if (fallback) fallback.hidden = !on
  const card = $('.viz-card', vizDialog)
  if (card) card.classList.toggle('is-fallback', Boolean(on))
  $$('.viz-chip', vizDialog).forEach((b) => {
    b.disabled = Boolean(on)
  })
}

function disposeVizScene() {
  vizState.token += 1
  if (vizState.watchdog) {
    window.clearTimeout(vizState.watchdog)
    vizState.watchdog = 0
  }
  if (vizState.scene) {
    const sceneToDispose = vizState.scene
    vizState.scene = null
    try {
      sceneToDispose.dispose()
    } catch {
      /* scène déjà libérée */
    }
  }
}

// Sur un écran large, la caméra se rapproche pour profiter de la largeur disponible.
function vizHeroZoom() {
  const container = vizDialog && $('#viz-canvas', vizDialog)
  if (!container) return 1
  const aspect = container.clientWidth / Math.max(1, container.clientHeight)
  if (aspect <= 1.4) return 1
  return Math.max(0.78, 1 - (aspect - 1.4) * 0.5)
}

function updateVizAutoRotateBtn() {
  if (!vizDialog) return
  const btn = $('[data-action="viz-autorotate"]', vizDialog)
  if (!btn) return
  btn.classList.toggle('is-active', vizState.autoRotate)
  btn.setAttribute('aria-pressed', String(vizState.autoRotate))
}

function handleVizClosed() {
  disposeVizScene()
  vizState.projectId = null
  vizState.firstFrame = false
}

function closeProject3d() {
  if (!vizDialog) return
  if (typeof vizDialog.close === 'function' && vizDialog.open) vizDialog.close()
  else {
    vizDialog.removeAttribute('open')
    handleVizClosed()
  }
}

function initVizScene(id, guide) {
  if (!vizDialog) return
  const container = $('#viz-canvas', vizDialog)
  if (!container) return
  const token = vizState.token
  const alive = () => token === vizState.token && vizState.projectId === id
  const armVizWatchdog = (ms = 9000) => {
    if (vizState.watchdog) window.clearTimeout(vizState.watchdog)
    vizState.watchdog = window.setTimeout(() => {
      if (!alive() || vizState.firstFrame) return
      if (document.hidden) {
        armVizWatchdog(4000)
        return
      }
      vizSetFallback(true)
    }, ms)
  }
  armVizWatchdog()
  const loader = id === DEFAULT_GUIDE_ID ? import('./scene3d.js') : import('./scene3d-generic.js')
  loader
    .then(async ({ createScene }) => {
      if (!alive()) return
      let built = null
      try {
        // Construction progressive : la scène se construit par étapes sans bloquer l'interface.
        built = await createScene({
          container,
          calloutLayer: $('#viz-callouts', vizDialog),
          projectId: id,
          steps: guide.steps,
          showAll: true,
          isCancelled: () => !alive(),
          onFirstFrame: () => {
            if (!alive()) return
            vizState.firstFrame = true
            if (vizState.watchdog) {
              window.clearTimeout(vizState.watchdog)
              vizState.watchdog = 0
            }
            vizSetFallback(false)
          },
          onContextLost: () => {
            if (alive()) vizSetFallback(true)
          },
        })
      } catch (err) {
        console.error(err)
        built = null
      }
      if (!alive()) {
        if (built && typeof built.dispose === 'function') {
          try {
            built.dispose()
          } catch {
            /* ignoré */
          }
        }
        return
      }
      if (!built) {
        vizSetFallback(true)
        return
      }
      vizState.scene = built
      try {
        // Montage complet : tous les fils et toutes les pièces, vue d'ensemble, rotation douce.
        built.setStep(guide.steps.length - 1)
        built.toggleCallouts()
        built.setAutoRotate(vizState.autoRotate)
        built.resize()
        built.setCamera('hero', vizHeroZoom())
      } catch (err) {
        console.error(err)
      }
    })
    .catch((err) => {
      console.error(err)
      if (alive()) vizSetFallback(true)
    })
}

function openProject3d(id) {
  if (!vizDialog) return
  const projectItem = projects.find((p) => p.id === id)
  const guide = getGuide(id)
  if (!projectItem || !guide) return
  if (wgDialog && wgDialog.open) closeProjectGuide()
  disposeVizScene()
  vizState.projectId = id
  vizState.autoRotate = true
  vizState.firstFrame = false
  vizDialog.innerHTML = project3dTemplate(projectItem, guide)
  if (typeof vizDialog.showModal === 'function') {
    if (!vizDialog.open) vizDialog.showModal()
  } else {
    vizDialog.setAttribute('open', '')
  }
  const card = $('.viz-card', vizDialog)
  if (card && typeof card.focus === 'function') card.focus({ preventScroll: true })
  initVizScene(id, guide)
}

if (vizDialog) {
  vizDialog.addEventListener('click', (event) => {
    if (event.target === vizDialog) closeProject3d()
  })
  vizDialog.addEventListener('close', handleVizClosed)
  vizDialog.addEventListener(
    'error',
    (event) => {
      const img = event.target
      if (img instanceof HTMLImageElement && img.closest('.viz-fallback')) img.style.display = 'none'
    },
    true,
  )
}

/* ---------- Chat d'aide local ---------- */

let chatStarted = false
let chatBusy = false
let chatTimer = 0

function chatContext() {
  return { stepIndex: state.stepIndex, validated: state.validated, owned: state.owned, guide: activeGuide() }
}

function scrollChatToEnd() {
  const log = $('#chat-log')
  if (log) log.scrollTop = log.scrollHeight
}

function appendUserMessage(text) {
  const log = $('#chat-log')
  if (!log) return
  const row = document.createElement('div')
  row.className = 'chat-msg chat-msg--user'
  const bubble = document.createElement('div')
  bubble.className = 'chat-msg__bubble'
  bubble.textContent = text
  row.appendChild(bubble)
  log.appendChild(row)
  scrollChatToEnd()
}

function appendBotReply(reply) {
  const log = $('#chat-log')
  if (!log) return
  log.insertAdjacentHTML('beforeend', chatBotTemplate(reply))
  scrollChatToEnd()
}

function showTyping(on) {
  const log = $('#chat-log')
  if (!log) return
  const existing = $('.chat-typing', log)
  if (on && !existing) {
    log.insertAdjacentHTML(
      'beforeend',
      '<div class="chat-msg chat-msg--bot chat-typing" aria-label="L’assistant écrit"><div class="chat-msg__bubble"><span></span><span></span><span></span></div></div>',
    )
    scrollChatToEnd()
  } else if (!on && existing) {
    existing.remove()
  }
}

function askChat(raw) {
  const text = String(raw || '').trim()
  if (!text || chatBusy) return
  const input = $('#chat-input')
  appendUserMessage(text)
  if (input) input.value = ''
  chatBusy = true
  const answer = () => {
    loadChatModule().then((mod) => {
      // Réponse locale : aucun appel réseau. Pour passer à une API, remplacer answerQuestion() par un appel distant.
      showTyping(false)
      if (mod) appendBotReply(mod.answerQuestion(text, chatContext()))
      chatBusy = false
      const panel = $('#chat-panel')
      if (input && panel && !panel.hidden) input.focus()
    })
  }
  if (reduceMotion.matches) {
    answer()
    return
  }
  showTyping(true)
  window.clearTimeout(chatTimer)
  chatTimer = window.setTimeout(answer, 260)
}

function openChat() {
  const panel = $('#chat-panel')
  const launcher = $('#chat-launcher')
  if (!panel) return
  panel.hidden = false
  if (launcher) {
    launcher.setAttribute('aria-expanded', 'true')
    launcher.classList.add('is-open')
  }
  loadChatModule().then((mod) => {
    if (!mod) return
    if (!chatStarted) {
      chatStarted = true
      appendBotReply({
        blocks: [
          {
            type: 'p',
            text: 'Bonjour ! Je suis l’aide locale de PinPilot. Pose-moi une question sur le guide : une étape, une broche, un composant ou une panne.',
          },
        ],
        actions: [],
        chips: mod.suggestionsForGuide(activeGuide()),
      })
    }
    scrollChatToEnd()
  })
  const input = $('#chat-input')
  if (input) input.focus()
  scrollChatToEnd()
}

function closeChat(restoreFocus = false) {
  const panel = $('#chat-panel')
  const launcher = $('#chat-launcher')
  if (!panel || panel.hidden) return
  panel.hidden = true
  if (launcher) {
    launcher.setAttribute('aria-expanded', 'false')
    launcher.classList.remove('is-open')
    launcher.classList.remove('is-tucked')
    if (restoreFocus) launcher.focus()
  }
}

function toggleChat() {
  const panel = $('#chat-panel')
  if (!panel) return
  if (panel.hidden) openChat()
  else closeChat(true)
}

/* ---------- Événements ---------- */

document.addEventListener('click', (event) => {
  const heroBtn = event.target.closest('[data-hero-action]')
  if (heroBtn) {
    const heroAction = heroBtn.dataset.heroAction
    if (heroAction === 'explore-montages') {
      document.getElementById('view-montages')?.scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'start',
      })
    } else if (heroAction === 'open-guide') {
      withViewTransition(() => switchTab('guide', null, true))
    } else if (heroAction === 'replay-intro') {
      if (window.__pinpilotLenis) {
        window.__pinpilotLenis.scrollTo(0, { immediate: reduceMotion.matches })
      } else {
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' })
      }
    }
    return
  }
  const actionEl = event.target.closest('[data-action]')
  if (actionEl) {
    const { action } = actionEl.dataset
    if (action === 'select') selectPart(actionEl.dataset.id)
    else if (action === 'viewer-toggle') toggleOwned(actionEl.dataset.id, !state.owned.has(actionEl.dataset.id))
    else if (action === 'remove-custom-part') removeCustomPart(actionEl.dataset.id)
    else if (action === 'clear-inventory') clearInventory()
    else if (action === 'select-kit') selectKit(actionEl.dataset.kit)
    else if (action === 'dismiss-onboarding') dismissOnboarding()
    else if (action === 'onboarding-idea') {
      const input = $('#idea-input')
      if (input) {
        input.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' })
        input.focus()
      }
    }
    else if (action === 'quick-add-part') quickAddPart(actionEl.dataset.partId)
    else if (action === 'clear-catalog-search') {
      state.catalogSearch = ''
      const inp = $('#catalog-search')
      if (inp) {
        inp.value = ''
        inp.focus()
      }
      const clr = $('#catalog-search-clear')
      if (clr) clr.hidden = true
      refreshKitsAndProjects()
    } else if (action === 'export-inventory') exportInventoryJson()
    else if (action === 'import-inventory') $('#import-inventory-file')?.click()
    else if (action === 'print-guide') window.print()
    else if (action === 'toggle-workshop') {
      state.workshopMode = !state.workshopMode
      updateGuidePageState()
      window.requestAnimationFrame(() => scene?.resize?.())
    } else if (action === 'sim-toggle-presence') {
      state.sim.presence = !state.sim.presence
      updateSimUi()
    }
    else if (action === 'analyze-idea') analyzeIdea()
    else if (action === 'inspire-me') inspireMe()
    else if (action === 'suggest-idea') suggestIdea(actionEl.dataset.suggest)
    else if (action === 'filter-level') {
      const value = actionEl.dataset.level || 'all'
      state.catalogLevel = value
      $$('[data-action="filter-level"]').forEach((b) => {
        const on = (b.dataset.level || 'all') === value
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
      })
      refreshKitsAndProjects()
    } else if (action === 'filter-category') {
      const value = actionEl.dataset.category || 'all'
      state.catalogCategory = value
      $$('[data-action="filter-category"]').forEach((b) => {
        const on = (b.dataset.category || 'all') === value
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
      })
      refreshKitsAndProjects()
    } else if (action === 'sort-catalog') {
      const value = actionEl.dataset.sort
      if (!CATALOG_SORTS.includes(value)) return
      state.catalogSort = value
      saveState()
      $$('[data-action="sort-catalog"]').forEach((b) => {
        const on = b.dataset.sort === value
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
      })
      const hint = $('#catalog-sort-hint')
      if (hint) hint.textContent = actionEl.title
      refreshKitsAndProjects()
    }
    else if (action === 'launch-guide' || action === 'resume-guide') withViewTransition(() => switchTab('guide', null, true))
    else if (action === 'open-project-guide') withViewTransition(() => selectGuide(actionEl.dataset.project, { instant: true }))
    else if (action === 'open-project-apercu') withViewTransition(() => openProjectApercu(actionEl.dataset.project))
    else if (action === 'close-project-guide') closeProjectGuide()
    else if (action === 'open-project-3d') openProject3d(actionEl.dataset.project)
    else if (action === 'close-project-3d') closeProject3d()
    else if (action === 'viz-retry') {
      const rid = vizState.projectId
      const rguide = rid ? getGuide(rid) : null
      if (rid && rguide) {
        disposeVizScene()
        vizState.firstFrame = false
        vizSetFallback(false)
        const ld = $('#viz-loader', vizDialog)
        if (ld) ld.hidden = false
        initVizScene(rid, rguide)
      }
    } else if (action === 'retry-guide-scene') {
      if (state.tab === 'guide' && guideReady) {
        disposeScene()
        initScene(activeGuide())
      }
    } else if (action === 'viz-autorotate') {
      vizState.autoRotate = !vizState.autoRotate
      if (vizState.scene) vizState.scene.setAutoRotate(vizState.autoRotate)
      updateVizAutoRotateBtn()
    } else if (action === 'viz-zoom') {
      if (vizState.scene) vizState.scene.zoomBy(actionEl.dataset.dir === 'in' ? -0.9 : 0.9)
    } else if (action === 'viz-reset') {
      if (vizState.scene) vizState.scene.setCamera('hero', vizHeroZoom())
    } else if (action === 'viz-guide') {
      const vizGuideId = actionEl.dataset.project
      closeProject3d()
      selectGuide(vizGuideId)
    }
    else if (action === 'wg-tab') {
      const nextTab = actionEl.dataset.tab
      wgState.tab = nextTab === 'code' || nextTab === 'apercu' ? nextTab : 'etapes'
      renderWrittenGuide()
    } else if (action === 'wg-start') {
      const id = wgState.projectId
      closeProjectGuide()
      selectGuide(id)
    } else if (action === 'wg-prev') {
      wgState.stepIndex -= 1
      renderWrittenGuide()
    } else if (action === 'wg-next') {
      wgState.stepIndex += 1
      renderWrittenGuide()
    } else if (action === 'wg-jump') {
      wgState.stepIndex = Number(actionEl.dataset.step) || 0
      renderWrittenGuide()
    } else if (action === 'wg-copy') copyCode(actionEl, getGuide(wgState.projectId)?.code || '')
    else if (action === 'go-inventaire') switchTab('inventaire')
    else if (action === 'go-montages') switchTab('montages')
    else if (action === 'prev') goToStep(state.stepIndex - 1)
    else if (action === 'next') goToStep(state.stepIndex + 1)
    else if (action === 'jump') goToStep(Number(actionEl.dataset.step))
    else if (action === 'validate') toggleValidated()
    else if (action === 'reset-progress') resetGuideProgress()
    else if (action === 'copy') copyCode(actionEl)
    else if (action === 'share-step') openShareModal()
    else if (action === 'close-share') closeShareModal()
    else if (action === 'copy-link') copyLink(actionEl)
    else if (action === 'chat-toggle') toggleChat()
    else if (action === 'chat-close') closeChat(true)
    else if (action === 'chat-chip') askChat(actionEl.textContent)
    else if (action === 'chat-action') {
      const stepId = actionEl.dataset.step
      const target = actionEl.dataset.target
      closeChat()
      if (stepId) openGuideStep(stepId)
      else if (target === 'code') openCodeCard()
      else if (target === 'inventaire') switchTab('inventaire')
      else if (target === 'montages') switchTab('montages')
    } else if (action === 'cam') {
      setCameraMode(actionEl.dataset.cam)
    } else if (action === 'toggle-focus') {
      const on = scene && scene.toggleFocus ? scene.toggleFocus() : false
      actionEl.classList.toggle('is-active', Boolean(on))
      actionEl.setAttribute('aria-pressed', String(Boolean(on)))
      showToast(on ? 'Mode Focus étape activé' : 'Tous les fils affichés', 'sage')
    } else if (action === 'toggle-wireframe') {
      const on = scene && scene.toggleWireframe ? scene.toggleWireframe() : false
      actionEl.classList.toggle('is-active', Boolean(on))
    } else if (action === 'toggle-callouts') {
      const on = scene && scene.toggleCallouts ? scene.toggleCallouts() : false
      actionEl.classList.toggle('is-active', Boolean(on))
    } else if (action === 'toggle-sound') {
      const on = toggleSound()
      actionEl.classList.toggle('is-active', on)
      actionEl.setAttribute('aria-pressed', String(on))
      showToast(on ? 'Sons discrets activés' : 'Sons coupés', 'sage')
    } else if (action === 'play-wiring') {
      $$('[data-action="cam"]').forEach((b) => b.classList.remove('is-active'))
      const panel = $('.viewport-panel')
      if (panel) {
        const r = panel.getBoundingClientRect()
        if (r.top < 80 || r.bottom > window.innerHeight - 12) {
          panel.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' })
        }
      }
      if (scene && scene.playWiring) scene.playWiring()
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

  const tabEl = event.target.closest('.tab[data-tab], [role="tab"][data-tab]')
  if (tabEl) {
    switchTab(tabEl.dataset.tab)
    return
  }

  const wireRow = event.target.closest('#step-mount .wiring__row[data-wire-index]')
  if (wireRow) {
    const idx = Number(wireRow.dataset.wireIndex)
    if (Number.isInteger(idx)) {
      lockedWireIndex = lockedWireIndex === idx ? null : idx
      applyWireHighlight(lockedWireIndex)
    }
  }
})

if (views.guide) {
  views.guide.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return
    const row = event.target.closest('#step-mount .wiring__row[data-wire-index]')
    if (!row) return
    const idx = Number(row.dataset.wireIndex)
    if (Number.isInteger(idx)) applyWireHighlight(idx)
  })
  views.guide.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'touch') return
    const row = event.target.closest('#step-mount .wiring__row[data-wire-index]')
    if (!row) return
    if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) return
    applyWireHighlight(lockedWireIndex)
  })
  views.guide.addEventListener('focusin', (event) => {
    const row = event.target.closest('#step-mount .wiring__row[data-wire-index]')
    if (!row) return
    const idx = Number(row.dataset.wireIndex)
    if (Number.isInteger(idx)) applyWireHighlight(idx)
  })
  views.guide.addEventListener('focusout', (event) => {
    const row = event.target.closest('#step-mount .wiring__row[data-wire-index]')
    if (!row) return
    if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) return
    applyWireHighlight(lockedWireIndex)
  })
  views.guide.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const row = event.target.closest('#step-mount .wiring__row[data-wire-index]')
    if (!row) return
    event.preventDefault()
    const idx = Number(row.dataset.wireIndex)
    if (Number.isInteger(idx)) {
      lockedWireIndex = lockedWireIndex === idx ? null : idx
      applyWireHighlight(lockedWireIndex)
    }
  })
}

let notesTimer = 0

function updateSimUi() {
  const temp = Number.isFinite(state.sim.temp) ? state.sim.temp : 22
  const presence = state.sim.presence !== false
  let ledTone = 'green'
  let ledLabel = 'LED verte · plage de confort (18–27 °C)'
  let line1 = `T:${temp.toFixed(1)}C H:48%`
  let line2 = 'Presence detectee'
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
  const tv = $('#sim-temp-val')
  if (tv) tv.textContent = `${temp.toFixed(1)} °C`
  const l1 = $('#sim-lcd-l1')
  if (l1) l1.textContent = line1
  const l2 = $('#sim-lcd-l2')
  if (l2) l2.textContent = line2
  const lbl = $('#sim-led-label')
  if (lbl) lbl.textContent = ledLabel
  const dot = $('.test-sim-card__status .led-dot')
  if (dot) dot.className = `led-dot led-dot--${ledTone === 'off' ? 'dark' : ledTone}`
  const pbtn = $('#sim-presence-btn')
  if (pbtn) {
    pbtn.setAttribute('aria-pressed', String(presence))
    const sp = pbtn.querySelector('span')
    if (sp) sp.textContent = presence ? 'Présence : détectée (< 1 m)' : 'Présence : aucune (veille)'
  }
}

document.addEventListener('input', (event) => {
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  if (target.id === 'catalog-search') {
    state.catalogSearch = target.value
    const clr = $('#catalog-search-clear')
    if (clr) clr.hidden = !state.catalogSearch
    refreshKitsAndProjects()
  } else if (target.id === 'inventory-search') {
    state.inventorySearch = target.value
    filterInventoryDom()
  } else if (target.id === 'guide-notes-input') {
    const gid = state.activeGuideId
    state.notes[gid] = target.value.slice(0, 1000)
    const status = $('#notes-status')
    if (status) status.textContent = 'Enregistrement…'
    window.clearTimeout(notesTimer)
    notesTimer = window.setTimeout(() => {
      saveState()
      const s = $('#notes-status')
      if (s) s.textContent = 'Enregistré dans ton navigateur'
    }, 280)
  } else if (target.id === 'sim-temp-input') {
    state.sim.temp = Number(target.value) || 22
    updateSimUi()
  }
})

document.addEventListener('change', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.id === 'import-inventory-file') {
    const file = event.target.files?.[0]
    event.target.value = ''
    importInventoryFile(file)
    return
  }
  const input = event.target.closest('[data-action]')
  if (!input) return
  if (input.dataset.action === 'toggle') toggleOwned(input.dataset.id, input.checked)
  else if (input.dataset.action === 'switch-guide') {
    selectGuide(input.value)
    const select = $('.guide-switch__select')
    if (select) select.focus({ preventScroll: true })
  }
})

document.addEventListener('submit', (event) => {
  const chatForm = event.target.closest('#chat-form')
  if (chatForm) {
    event.preventDefault()
    const input = chatForm.querySelector('input[name="question"]')
    askChat(input ? input.value : '')
    return
  }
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
  const i = TAB_IDS.indexOf(state.tab)
  let next = i
  if (event.key === 'ArrowRight') next = (i + 1) % TAB_IDS.length
  else if (event.key === 'ArrowLeft') next = (i - 1 + TAB_IDS.length) % TAB_IDS.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = TAB_IDS.length - 1
  const target = TAB_IDS[next]
  if (target !== state.tab && !tabBusy) {
    const btn = $(`#tab-${target}`)
    if (btn) btn.focus()
    switchTab(target)
  }
})

$('.brand').addEventListener('click', (event) => {
  event.preventDefault()
  switchTab('montages')
})

document.addEventListener(
  'scroll',
  (event) => {
    const target = event.target
    if (target && target.classList && target.classList.contains('stepper')) updateStepperFade()
  },
  true,
)

// La pastille d'aide s'efface quand on descend dans la page et revient quand on remonte.
const chatLauncherEl = $('#chat-launcher')
let launcherLastY = window.scrollY
let launcherFrame = 0
window.addEventListener(
  'scroll',
  () => {
    if (launcherFrame || !chatLauncherEl) return
    launcherFrame = window.requestAnimationFrame(() => {
      launcherFrame = 0
      const y = Math.max(0, window.scrollY)
      const delta = y - launcherLastY
      if (Math.abs(delta) < 5) return
      launcherLastY = y
      if (chatLauncherEl.classList.contains('is-open')) return
      if (y < 140) chatLauncherEl.classList.remove('is-tucked')
      else chatLauncherEl.classList.toggle('is-tucked', delta > 0)
    })
  },
  { passive: true },
)

window.addEventListener('resize', () => {
  updatePillIndicator(true)
  updateStepperFade()
})
if (typeof ResizeObserver !== 'undefined') {
  const tabsTrack = $('#nav-tabs')
  if (tabsTrack) new ResizeObserver(() => updatePillIndicator(true)).observe(tabsTrack)
}

const shareDialog = $('#share-modal')
if (shareDialog) {
  shareDialog.addEventListener('click', (event) => {
    if (event.target === shareDialog) closeShareModal()
  })
  shareDialog.addEventListener('close', () => {
    const shareBtn = $('[data-action="share-step"]')
    if (shareBtn) shareBtn.focus()
  })
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (shareDialog && shareDialog.open) return
  const panel = $('#chat-panel')
  if (panel && !panel.hidden) closeChat(true)
})

const CAM_KEYS = { 1: 'hero', 2: 'top', 3: 'side', 4: 'iso' }
// `event.code` rend les touches 1–4 indépendantes de la disposition (AZERTY : & é " ').
const CAM_CODES = {
  Digit1: 'hero', Digit2: 'top', Digit3: 'side', Digit4: 'iso',
  Numpad1: 'hero', Numpad2: 'top', Numpad3: 'side', Numpad4: 'iso',
}
const KEY_FIELD_SEL = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'
const KEY_INTERACTIVE_SEL = 'button, a, summary, [role="button"], input, select, textarea'

function setCameraMode(mode) {
  if (!['hero', 'top', 'side', 'iso'].includes(mode)) return
  $$('[data-action="cam"]').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === mode))
  if (scene && scene.setCamera) scene.setCamera(mode)
}

// Raccourcis du guide 3D : ← → changent d'étape, 1–4 changent de caméra, Espace lance le branchement.
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
  if (state.tab !== 'guide' || !guideReady) return
  const target = event.target
  if (target && target.closest && target.closest(KEY_FIELD_SEL)) return
  if (document.querySelector('dialog[open]')) return
  const chatPanel = $('#chat-panel')
  if (chatPanel && !chatPanel.hidden) return
  const key = event.key
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    event.preventDefault()
    if (event.repeat) return
    goToStep(state.stepIndex + (key === 'ArrowRight' ? 1 : -1))
    return
  }
  const camMode = CAM_CODES[event.code] || CAM_KEYS[key]
  if (camMode) {
    event.preventDefault()
    setCameraMode(camMode)
    return
  }
  if (key === ' ' || key === 'Spacebar') {
    if (target && target.closest && target.closest(KEY_INTERACTIVE_SEL)) return
    const play = $('.viewport__play')
    if (!play || play.disabled) return
    event.preventDefault()
    if (!event.repeat) play.click()
  }
})

/* ---------- Démarrage ---------- */

loadState()
$('#brand-mark').innerHTML = logoMark
const setIcon = (sel, icon) => {
  const el = $(sel)
  if (el) el.innerHTML = icons[icon] || ''
}
setIcon('#chat-launcher-icon', 'chat')
setIcon('#chat-avatar', 'chat')
setIcon('#chat-close-icon', 'x')
setIcon('#chat-send-icon', 'send')
$$('.tab__icon').forEach((el) => {
  el.innerHTML = icons[el.dataset.icon] || ''
})
/* Le thème « luxe sombre » et la couleur de barre d'écran sont posés par le script inline de index.html. */

const progressBadge = $('#nav-progress-badge')
if (progressBadge) progressBadge.textContent = `${state.validated.size}/${activeGuide().steps.length}`
renderCatalog()
renderInventory()
updateTabs()
updateChatPlaceholder()
// Amorce le processus GPU dans un Web Worker : le premier clic sur la 3D ne paie plus son démarrage.
window.setTimeout(warmUpGpu, 0)
window.requestAnimationFrame(() => updatePillIndicator(true))
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => updatePillIndicator(true))
}
applyUrlState()
if (state.tab === 'montages' && state.startTab !== 'montages') switchTab(state.startTab, null, true)
syncHeroVisibility()
if (state.tab === 'inventaire') {
  viewerRequested = true
  window.requestAnimationFrame(() => mountPartViewer(getView().partsMap[state.selectedPartId]))
}

/* ---------- Préchargement intelligent ---------- */

// Les scènes 3D (three.js + modèles GLB) et l'aide locale sont chargées pendant un temps mort,
// ou dès que la souris approche de l'onglet Guide ou d'un bouton 3D : l'ouverture est ensuite immédiate.
let preloadStarted = false
function preloadHeavyModules() {
  if (preloadStarted) return
  const conn = navigator.connection
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return
  preloadStarted = true
  loadChatModule()
  import('./qr.js').catch(() => {})
  // La détection du rendu logiciel se fait hors fil principal : on attend son résultat avant
  // de charger three.js. En rendu logiciel, pas de préchargement des gros modules 3D ni du HDRI
  // au repos ; ils se chargent à la demande à l'ouverture du guide pour garder l'inventaire réactif.
  warmUpGpu().then(() => {
    if (isLowPower()) return
    import('./partviewer.js').catch(() => {})
    import('./scene3d.js')
      .then((mod) => {
        if (mod.preloadScene) mod.preloadScene()
      })
      .catch(() => {})
    import('./scene3d-generic.js')
      .then((mod) => {
        if (mod.preloadScene) mod.preloadScene()
      })
      .catch(() => {})
  })
}
const preloadTargets =
  '[data-tab="guide"],[data-tab="inventaire"],[data-action="open-project-3d"],[data-action="open-project-guide"],[data-action="launch-guide"],[data-action="resume-guide"],[data-action="viz-guide"]'
const onPreloadIntent = (event) => {
  const target = event.target
  if (target && target.closest && target.closest(preloadTargets)) preloadHeavyModules()
}
document.addEventListener('pointerover', onPreloadIntent, { passive: true })
document.addEventListener('pointerdown', onPreloadIntent, { passive: true })
if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => preloadHeavyModules(), { timeout: 350 })
else window.setTimeout(preloadHeavyModules, 350)
