// Qualité adaptative commune aux deux scènes 3D (station météo et guides génériques).
// Pleine netteté à l'arrêt ; si un mouvement s'allonge (GPU modeste ou rendu logiciel),
// la résolution de rendu baisse par paliers pendant le mouvement, puis revient à la
// netteté maximale dès que la scène se pose. Le seuil tient compte de la fréquence réelle
// de l'écran (mesurée au repos) pour ne pas pénaliser un écran 30 Hz ou un rAF bridé.
import { isLowPower } from './low-power.js'

export function createSceneQuality({ renderer, container, fullRatio: initialFullRatio, isDisposed, onChange }) {
  // Rendu logiciel : résolution 1× fixe, jamais de suréchantillonnage ni de retour en haute
  // résolution (chaque pixel coûte cher en SwiftShader).
  const locked = isLowPower()
  const fullRatio = locked ? 1 : initialFullRatio
  let ratio = initialFullRatio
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
  if (locked) apply(1)
  else requestAnimationFrame(measureRefresh)

  // Début d'un mouvement : annule le retour différé en pleine résolution. Si le dernier
  // rendu à l'arrêt était déjà coûteux (rendu logiciel), on repasse à 1× tout de suite
  // pour que le mouvement démarre sans image à-coup.
  function noteMotion() {
    if (locked) return
    if (hiTimer) {
      window.clearTimeout(hiTimer)
      hiTimer = 0
    }
    if (ratio > 1 && lastRenderCost > 0.04) {
      frameAvg = 0
      renderAvg = 0
      frameSamples = 0
      slowFrameStreak = 0
      slowRenderStreak = 0
      apply(1)
    }
  }

  // Appelé après chaque image : rawDt = intervalle réel entre images, renderCost = durée
  // de renderer.render(). Les à-coups isolés (capture, ramasse-miettes) sont ignorés.
  function sample(rawDt, renderCost, busy, rendered) {
    if (locked) return
    if (rendered) lastRenderCost = renderCost
    if (busy) {
      noteMotion()
      if (rendered) {
        // Le coût de renderer.render() est fiable même quand l'image est très lente
        // (rendu logiciel) ; rawDt n'est retenu que s'il n'est pas un à-coup isolé.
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
        if (ratio > 1) {
          // Rendu logiciel ou GPU très lent : deux rendus coûteux de suite → 1× immédiat.
          if (slowRenderStreak >= 2) {
            slowRenderStreak = 0
            frameAvg = 0
            renderAvg = 0
            frameSamples = 0
            apply(1)
            return
          }
          const slowFrame = Math.max(0.024, refresh * 1.7)
          const tooSlow = frameAvg > slowFrame || renderAvg > 0.014
          if (frameSamples >= 6 && tooSlow) {
            const verySlow = frameAvg > slowFrame * 1.6 || slowFrameStreak >= 2 || renderAvg > 0.03
            frameAvg = 0
            renderAvg = 0
            frameSamples = 0
            apply(verySlow ? 1 : Math.max(1, Math.round(ratio * 0.84 * 100) / 100))
          }
        }
      }
      return
    }
    if (ratio !== fullRatio && !hiTimer) {
      hiTimer = window.setTimeout(() => {
        hiTimer = 0
        if (isDisposed()) return
        frameAvg = 0
        renderAvg = 0
        frameSamples = 0
        slowFrameStreak = 0
        slowRenderStreak = 0
        apply(fullRatio)
      }, 160)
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
