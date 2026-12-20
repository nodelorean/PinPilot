// Attend que la vue nouvellement affichée (guide, aperçu 3D) ait fini de se peindre avant de
// dimensionner le canvas WebGL : un appel GL pendant cette première peinture attend le processus
// GPU plusieurs centaines de millisecondes. On laisse passer deux images, un temps mort, puis un
// court délai (la peinture et la composition sont alors terminées).
import { isLowPower } from './low-power.js'

export function waitForIdlePaint() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0)
      return
    }
    const lowPower = isLowPower()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Rendu logiciel : inutile d'attendre longuement, la vue est déjà peinte et l'attente
        // retarderait l'apparition de la 3D.
        if (lowPower) {
          window.setTimeout(resolve, 60)
          return
        }
        const afterIdle = () => window.setTimeout(resolve, 240)
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(afterIdle, { timeout: 450 })
        else window.setTimeout(resolve, 480)
      })
    })
  })
}
