// Qualité adaptative commune aux deux scènes 3D (station météo et guides génériques).
// Pleine netteté à l'arrêt ; si un mouvement s'allonge (GPU modeste ou rendu logiciel),
// la résolution de rendu baisse pendant le mouvement, puis revient à la netteté maximale
// dès que la scène se pose. En rendu logiciel (SwiftShader, WARP…), la scène est rendue à
// la résolution native de l'écran (HiDPI) au repos et en 1× seulement pendant les mouvements :
// le coût d'une image nette au repos est sans conséquence puisqu'elle reste affichée.
// Le seuil GPU tient compte de la fréquence réelle de l'écran (mesurée au repos) pour ne pas
// pénaliser un écran 30 Hz ou un rAF bridé.
import { isLowPower } from './low-power.js'

const RESTORE_DELAY_MS = 180
const MOTION_RATIO = 1

export function createSceneQuality({ renderer, container, fullRatio: initialFullRatio, isDisposed, onChange }) {
  const soft = isLowPower()
  const fullRatio = initialFullRatio > 0 ? initialFullRatio : 1
  let ratio = fullRatio
  let hiTimer = 0
  let frameAvg = 0
  let renderAvg = 0
  let frameSamples = 0
  let slowFrameStreak = 0
  let slowRenderStreak = 0
  let lastRenderCost = 0
  let refresh = 1 / 60
  let measureLast = 0
  let measureCount = 0

  function apply(next) {
    if (next === ratio) return
    ratio = next
    renderer.setPixelRatio(ratio)
    const w = container.clientWidth
    const h = container.clientHeight
    if (w && h) renderer.setSize(w, h, false)
    if (onChange) onChange()
  }

  function resetStats() {
    frameAvg = 0
    renderAvg = 0
    frameSamples = 0
    slowFrameStreak = 0
    slowRenderStreak = 0
  }

  function measureRefresh(now) {
    if (measureCount >= 6 || isDisposed()) return
    if (measureLast) {
      const dt = (now - measureLast) / 1000
      if (dt > 0.002 && dt < 0.08) {
        refresh = measureCount ? refresh * 0.6 + dt * 0.4 : dt
        measureCount += 1
      }
    }
    measureLast = now
    if (measureCount < 6) requestAnimationFrame(measureRefresh)
  }
  requestAnimationFrame(measureRefresh)

  function dropNow() {
    if (hiTimer) {
      window.clearTimeout(hiTimer)
      hiTimer = 0
    }
    resetStats()
    apply(MOTION_RATIO)
  }

  // Début d'un mouvement (interaction, changement de vue, animation) : annule le retour
  // différé en pleine résolution et repasse à 1×. En rendu logiciel la baisse est immédiate
  // (l'image de repos nette coûte cher en SwiftShader) ; sur GPU, seulement si le dernier
  // rendu à l'arrêt était déjà coûteux. N'est jamais appelé pour une image de repos.
  function noteMotion() {
    if (hiTimer) {
      window.clearTimeout(hiTimer)
      hiTimer = 0
    }
    if (ratio > MOTION_RATIO && (soft || lastRenderCost > 0.04)) dropNow()
  }

  // Appelé après chaque image : rawDt = intervalle réel entre images, renderCost = durée
  // de renderer.render(). Les à-coups isolés (capture, ramasse-miettes) sont ignorés.
  function sample(rawDt, renderCost, busy, rendered) {
    if (rendered) lastRenderCost = renderCost
    if (busy) {
      if (hiTimer) {
        window.clearTimeout(hiTimer)
        hiTimer = 0
      }
      if (soft) {
        // Mouvement en rendu logiciel : 1× immédiat pour que la suite reste fluide.
        if (ratio > MOTION_RATIO) dropNow()
        return
      }
      if (rendered) {
        // Le coût de renderer.render() est fiable même quand l'image est très lente ;
        // rawDt n'est retenu que s'il n'est pas un à-coup isolé.
        if (ratio > MOTION_RATIO && renderCost > 0.04) {
          dropNow()
          return
        }
        renderAvg = frameSamples ? renderAvg * 0.75 + renderCost * 0.25 : renderCost
        slowRenderStreak = renderCost > 0.03 ? slowRenderStreak + 1 : 0
        if (rawDt > 0.004 && rawDt < 0.15) {
          frameAvg = frameSamples ? frameAvg * 0.75 + rawDt * 0.25 : rawDt
          slowFrameStreak = 0
        } else if (rawDt >= 0.15) {
          // Deux images très lentes de suite = vraie lenteur, pas une capture ni un ramasse-miettes.
          slowFrameStreak += 1
          if (slowFrameStreak >= 2) frameAvg = frameSamples ? frameAvg * 0.75 + rawDt * 0.25 : rawDt
        }
        frameSamples += 1
        if (ratio > MOTION_RATIO) {
          // GPU très lent : deux rendus coûteux de suite → 1× immédiat.
          if (slowRenderStreak >= 2) {
            dropNow()
            return
          }
          const slowFrame = Math.max(0.024, refresh * 1.7)
          const tooSlow = frameAvg > slowFrame || renderAvg > 0.014
          if (frameSamples >= 6 && tooSlow) {
            const verySlow = frameAvg > slowFrame * 1.6 || slowFrameStreak >= 2 || renderAvg > 0.03
            resetStats()
            apply(verySlow ? MOTION_RATIO : Math.max(MOTION_RATIO, Math.round(ratio * 0.84 * 100) / 100))
          }
        }
      }
      return
    }
    // Scène au repos : on restaure la pleine netteté (une image de repos n'est jamais dégradée).
    if (ratio !== fullRatio && !hiTimer) {
      hiTimer = window.setTimeout(() => {
        hiTimer = 0
        if (isDisposed()) return
        resetStats()
        apply(fullRatio)
      }, RESTORE_DELAY_MS)
    }
  }

  function dispose() {
    if (hiTimer) window.clearTimeout(hiTimer)
    hiTimer = 0
    measureCount = 6
    lastRenderCost = 0
  }

  return { get ratio() { return ratio }, noteMotion, sample, dispose }
}
