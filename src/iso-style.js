// Style « planche technique » partagé par les scènes 3D des guides (station météo et guides
// génériques) : rendu toon (MeshToonMaterial à paliers), contours encre sur les arêtes vives
// (EdgesGeometry + LineSegments) et palette papier crème.
import * as THREE from 'three'

// Encre des contours : bleu nuit, plus doux qu'un noir pur.
export const INK = 0x1e2833
// Papier crème chaud : fond de scène et tapis de travail.
export const PAPER = 0xf4efe6
// Rapport largeur / hauteur de référence du cadrage orthographique (station météo).
export const ISO_BASE_ASPECT = 1.3
// Angle (en degrés) au-delà duquel une arête reçoit un trait d'encre.
const EDGE_ANGLE = 42
// En dessous de ce rayon, un maillage est trop petit pour un contour lisible.
const MIN_OUTLINE_RADIUS = 0.045

// Rampe toon : 4 paliers (ombre, demi-ombre, lumière, pleine lumière).
let gradient = null
export function toonGradient() {
  if (gradient) return gradient
  const steps = [0.46, 0.68, 0.86, 1.0]
  const data = new Uint8Array(steps.length * 4)
  steps.forEach((v, i) => {
    const b = Math.round(v * 255)
    data.set([b, b, b, 255], i * 4)
  })
  gradient = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat)
  gradient.minFilter = THREE.NearestFilter
  gradient.magFilter = THREE.NearestFilter
  gradient.generateMipmaps = false
  gradient.userData = { shared: true }
  gradient.needsUpdate = true
  return gradient
}

// Matériau toon équivalent à un matériau PBR / Lambert : couleur, carte et émissif conservés.
// Mis en cache par matériau source (partagé entre les scènes comme les matériaux d'origine).
const toonCache = new WeakMap()
function toonOf(src) {
  if (src.isMeshToonMaterial || src.isMeshBasicMaterial) return src
  if (!src.isMeshStandardMaterial && !src.isMeshPhysicalMaterial && !src.isMeshLambertMaterial && !src.isMeshPhongMaterial) return src
  let t = toonCache.get(src)
  if (t) return t
  t = new THREE.MeshToonMaterial({
    name: src.name,
    color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
    map: src.map || null,
    alphaMap: src.alphaMap || null,
    gradientMap: toonGradient(),
    emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: src.emissiveMap || null,
    emissiveIntensity: src.emissiveIntensity ?? 1,
    transparent: src.transparent || false,
    opacity: src.opacity ?? 1,
    side: src.side,
    vertexColors: !!src.vertexColors,
    alphaTest: src.alphaTest || 0,
  })
  // MeshToonMaterial n'accepte pas flatShading : ne pas le transmettre (avertissements console).
  // Recopier les réglages de profondeur/décalage pour garder les contours et calques identiques.
  t.depthWrite = src.depthWrite
  t.depthTest = src.depthTest
  t.polygonOffset = !!src.polygonOffset
  t.polygonOffsetFactor = src.polygonOffsetFactor ?? 0
  t.polygonOffsetUnits = src.polygonOffsetUnits ?? 0
  // La toon ne lit pas la brillance des métaux : on éclaircit un peu l'or et l'étain.
  if (src.metalness !== undefined && src.metalness > 0.6) t.color.lerp(new THREE.Color(0xffffff), 0.18)
  t.userData = { ...(src.userData || {}), shared: true, toon: true }
  toonCache.set(src, t)
  return t
}

// Trait d'encre partagé (1 px, couleur encre). `shared` : jamais libéré par disposeLocal.
const inkMat = new THREE.LineBasicMaterial({ color: INK })
inkMat.userData = { shared: true }

// Convertit en toon tous les maillages de `root` et ajoute leurs contours encre.
// À rappeler sur une pièce ajoutée plus tard (modèle GLB chargé après la première image).
export function applyToonLook(root, { outline = true } = {}) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return
    if (o.userData.noToon) return
    const isArr = Array.isArray(o.material)
    const mats = isArr ? o.material : [o.material]
    const next = mats.map(toonOf)
    o.material = isArr ? next : next[0]
    if (!outline || o.isInstancedMesh || o.userData.noInk || o.userData.inkAdded) return
    const geo = o.geometry
    if (!geo || !geo.attributes || !geo.attributes.position) return
    if (mats.some((m) => m.transparent && (m.opacity ?? 1) < 0.5)) return
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    if (geo.boundingSphere && geo.boundingSphere.radius < MIN_OUTLINE_RADIUS) return
    let eg
    try {
      eg = new THREE.EdgesGeometry(geo, EDGE_ANGLE)
    } catch {
      return
    }
    if (!eg.attributes.position || eg.attributes.position.count === 0) {
      eg.dispose()
      return
    }
    const line = new THREE.LineSegments(eg, inkMat)
    line.raycast = () => {}
    line.userData.noWireframe = true
    line.userData.ink = true
    o.userData.inkAdded = true
    o.add(line)
  })
}
