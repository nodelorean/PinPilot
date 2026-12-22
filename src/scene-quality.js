// Qualité de rendu haute netteté constante : conserve Math.min(window.devicePixelRatio, 2)
// sur tous les écrans (sans baisse floue à 1× pendant les mouvements ni en mode logiciel).
export function createSceneQuality({ renderer, container, fullRatio: initialFullRatio, isDisposed, onChange }) {
  const targetRatio = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    return initialFullRatio > 0 ? Math.max(dpr, Math.min(2, initialFullRatio)) : dpr
  }
  let ratio = targetRatio()

  function sync() {
    if (isDisposed && isDisposed()) return
    const next = targetRatio()
    if (Math.abs(next - ratio) < 0.01) return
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
      // Conserve la pleine netteté en permanence.
    },
    sample() {
      sync()
    },
    dispose() {},
  }
}
