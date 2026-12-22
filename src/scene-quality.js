// Qualité adaptative fluide : pleine netteté HiDPI au repos, résolution allégée pendant les
// mouvements rapides de caméra ou en mode GPU faible puissance (retour net en 140 ms).
import { isLowPower } from './low-power.js'

export function createSceneQuality({ renderer, container, fullRatio: initialFullRatio, isDisposed, onChange }) {
  const lowPower = isLowPower()
  const restRatio = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 2)
    return initialFullRatio > 0 ? Math.min(lowPower ? 1.25 : 2, Math.max(dpr, initialFullRatio)) : dpr
  }
  const motionRatio = () => (lowPower ? 1.0 : Math.min(restRatio(), 1.25))

  let ratio = restRatio()
  let restoreTimer = 0

  function applyRatio(next) {
    if (isDisposed && isDisposed()) return
    if (Math.abs(next - ratio) < 0.02) return
    ratio = next
    renderer.setPixelRatio(ratio)
    const w = container.clientWidth
    const h = container.clientHeight
    if (w && h) renderer.setSize(w, h, false)
    if (onChange) onChange()
  }

  return {
    get ratio() {
      return ratio
    },
    noteMotion() {
      applyRatio(motionRatio())
      if (restoreTimer) window.clearTimeout(restoreTimer)
      restoreTimer = window.setTimeout(() => {
        restoreTimer = 0
        applyRatio(restRatio())
      }, 140)
    },
    sample() {
      if (!restoreTimer) applyRatio(restRatio())
    },
    dispose() {
      if (restoreTimer) {
        window.clearTimeout(restoreTimer)
        restoreTimer = 0
      }
    },
  }
}
