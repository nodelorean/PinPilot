// Effets visuels 3D sobres pour le guide : anneaux d'insertion (fils & pièces) et faisceaux de guidage vertical.
import * as THREE from 'three'

const easeOutCubic = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

export function createAnimFx(scene) {
  const group = new THREE.Group()
  group.name = 'anim-fx'
  scene.add(group)

  const ringGeo = new THREE.RingGeometry(0.68, 1.0, 32)
  ringGeo.rotateX(-Math.PI / 2)
  const beamGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 8, 1, true)

  const rings = []
  const guides = new Map()

  // Anneau concentrique qui s'ouvre et s'efface au point exact d'insertion d'un fil ou d'une pièce.
  function spawnRing(pos, { color = 0x22d3ee, radius = 0.24, dur = 0.55 } = {}) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    })
    const m = new THREE.Mesh(ringGeo, mat)
    const p = Array.isArray(pos) ? pos : [pos.x, pos.y, pos.z]
    m.position.set(p[0], Math.max(0.012, p[1]), p[2])
    m.scale.setScalar(radius * 0.35)
    m.renderOrder = 4
    m.userData.noWireframe = true
    group.add(m)
    rings.push({ mesh: m, mat, t: 0, dur, radius })
  }

  // Guide d'alignement vertical pendant la descente d'une pièce (LCD, capteur, LED, résistance…).
  // Affiche un repère cible au niveau de la plaque + un fin faisceau vertical jusqu'à la pièce en vol.
  function setPartGuide(key, groundPos, currentHeight, { color = 0x22d3ee, radius = 0.34, opacity = 1 } = {}) {
    let entry = guides.get(key)
    if (!entry) {
      const targetMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
      const target = new THREE.Mesh(ringGeo, targetMat)
      target.renderOrder = 4
      target.userData.noWireframe = true

      const beamMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
      const beam = new THREE.Mesh(beamGeo, beamMat)
      beam.renderOrder = 3
      beam.userData.noWireframe = true

      group.add(target, beam)
      entry = { target, targetMat, beam, beamMat }
      guides.set(key, entry)
    }
    const y0 = Math.max(0.015, groundPos.y)
    const h = Math.max(0.01, currentHeight)
    entry.target.position.set(groundPos.x, y0, groundPos.z)
    entry.target.scale.setScalar(radius * (0.88 + 0.14 * opacity))
    entry.targetMat.opacity = 0.68 * opacity

    entry.beam.visible = h > 0.04 && opacity > 0.02
    entry.beam.position.set(groundPos.x, y0 + h * 0.5, groundPos.z)
    entry.beam.scale.set(1, h, 1)
    entry.beamMat.opacity = 0.34 * opacity
  }

  function removePartGuide(key) {
    const entry = guides.get(key)
    if (!entry) return
    group.remove(entry.target, entry.beam)
    entry.targetMat.dispose()
    entry.beamMat.dispose()
    guides.delete(key)
  }

  function clearGuides() {
    for (const key of [...guides.keys()]) removePartGuide(key)
  }

  function update(dt) {
    let active = guides.size > 0
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]
      r.t += dt
      const k = Math.min(1, r.t / r.dur)
      const e = easeOutCubic(k)
      r.mesh.scale.setScalar(r.radius * (0.35 + 1.05 * e))
      r.mat.opacity = 0.82 * Math.pow(1 - k, 1.5)
      if (k >= 1) {
        group.remove(r.mesh)
        r.mat.dispose()
        rings.splice(i, 1)
      } else {
        active = true
      }
    }
    return active
  }

  function clear() {
    clearGuides()
    for (const r of rings) {
      group.remove(r.mesh)
      r.mat.dispose()
    }
    rings.length = 0
  }

  function dispose() {
    clear()
    ringGeo.dispose()
    beamGeo.dispose()
    scene.remove(group)
  }

  return { spawnRing, setPartGuide, removePartGuide, clearGuides, update, clear, dispose }
}
