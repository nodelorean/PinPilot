// Moteur audio Web Audio ultra-discret (zéro fichier externe, synthèse mécanique douce).
// Persiste la préférence dans localStorage et respecte les règles d'autoplay navigateur.

const SOUND_KEY = 'pinpilot:sound'

let ctx = null
let enabled = true

try {
  const saved = window.localStorage.getItem(SOUND_KEY)
  if (saved === '0' || saved === 'false') enabled = false
} catch {
  /* stockage indisponible */
}

export function isSoundEnabled() {
  return enabled
}

export function setSoundEnabled(next) {
  enabled = Boolean(next)
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? '1' : '0')
  } catch {
    /* stockage indisponible */
  }
  if (enabled) playStep()
  return enabled
}

export function toggleSound() {
  return setSoundEnabled(!enabled)
}

function getContext() {
  if (!enabled || typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    try {
      ctx = new AC()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx.state === 'running' ? ctx : null
}

// Petit bruit filtré (transitoire mécanique sec, style clic de connecteur Dupont).
function playTransient(ac, { freq = 1400, q = 2.2, dur = 0.032, gain = 0.055, delay = 0 } = {}) {
  const now = ac.currentTime + delay
  const len = Math.max(1, Math.floor(ac.sampleRate * dur))
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 2.4)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = ac.createBufferSource()
  src.buffer = buf
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq, now)
  filter.Q.setValueAtTime(q, now)
  const amp = ac.createGain()
  amp.gain.setValueAtTime(gain, now)
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur)
  src.connect(filter)
  filter.connect(amp)
  amp.connect(ac.destination)
  src.start(now)
}

function playTone(ac, { type = 'sine', f0 = 440, f1 = 440, dur = 0.08, gain = 0.05, delay = 0 } = {}) {
  const now = ac.currentTime + delay
  const osc = ac.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(f0, now)
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur)
  const amp = ac.createGain()
  amp.gain.setValueAtTime(0.0001, now)
  amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.008, dur * 0.2))
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur)
  osc.connect(amp)
  amp.connect(ac.destination)
  osc.start(now)
  osc.stop(now + dur + 0.01)
}

// Clic tactile discret quand un connecteur Dupont s'enfiche dans une broche ou un trou.
export function playPlug() {
  const ac = getContext()
  if (!ac) return
  playTransient(ac, { freq: 1850, q: 2.6, dur: 0.026, gain: 0.055 })
  playTone(ac, { type: 'triangle', f0: 920, f1: 420, dur: 0.038, gain: 0.036 })
}

// Insertion d'un composant (LCD, capteur, LED, résistance) sur la breadboard : léger « thock » + enclenchement.
export function playPartSeat() {
  const ac = getContext()
  if (!ac) return
  playTone(ac, { type: 'sine', f0: 210, f1: 92, dur: 0.075, gain: 0.075 })
  playTransient(ac, { freq: 1250, q: 2.0, dur: 0.03, gain: 0.045, delay: 0.012 })
}

// Validation d'une étape : deux notes studio cristallines très douces.
export function playValidate() {
  const ac = getContext()
  if (!ac) return
  playTone(ac, { type: 'sine', f0: 784, f1: 784, dur: 0.11, gain: 0.048, delay: 0 })
  playTone(ac, { type: 'sine', f0: 1175, f1: 1175, dur: 0.16, gain: 0.052, delay: 0.055 })
}

// Changement d'étape ou clic de commande : micro-clic mécanique feutré.
export function playStep() {
  const ac = getContext()
  if (!ac) return
  playTone(ac, { type: 'triangle', f0: 540, f1: 310, dur: 0.026, gain: 0.028 })
}
