// Socle commun des modèles 3D procéduraux : matériaux réalistes, textures dessinées et formes utiles.
// 1 unité = 2 cm, +Y vers le haut, face avant vers +Z.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/* ---------- Aléa déterministe (textures reproductibles) ---------- */

export function rng(seed = 1) {
  let s = (seed >>> 0) || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

/* ---------- Caches de ressources partagées ---------- */
// Une ressource partagée (géométrie, matériau, texture) est créée une seule fois puis réutilisée
// par toutes les scènes, la visionneuse et les vignettes. Marquée `userData.shared`, elle n'est
// jamais libérée par disposeLocal (règle unique de propriété des ressources GPU).
const _sharedGeo = new Map()
const _sharedMat = new Map()
const _sharedTex = new Map()

export function sharedGeo(key, make) {
  let g = _sharedGeo.get(key)
  if (!g) {
    g = make()
    g.userData.shared = true
    _sharedGeo.set(key, g)
  }
  return g
}

export function sharedMat(key, make) {
  let m = _sharedMat.get(key)
  if (!m) {
    m = make()
    m.userData.shared = true
    _sharedMat.set(key, m)
  }
  return m
}

export function sharedTex(key, make) {
  let t = _sharedTex.get(key)
  if (!t) {
    t = make()
    t.userData.shared = true
    _sharedTex.set(key, t)
  }
  return t
}

const MATERIAL_MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']

// Libère les ressources GPU propres à un sous-arbre : géométries, tampons d'instances et
// matériaux qui ne sont pas marqués `userData.shared`, avec leurs textures non partagées.
// Règle unique de propriété pour les scènes, la visionneuse et les vignettes.
export function disposeLocal(root) {
  if (!root) return
  root.traverse((o) => {
    if (!o.isMesh && !o.isLine) return
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose()
    if (o.isInstancedMesh) o.dispose()
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m || m.userData?.shared) continue
      for (const k of MATERIAL_MAPS) {
        const t = m[k]
        if (t && !t.userData?.shared) t.dispose()
      }
      m.dispose()
    }
  })
}

// Fusionne des géométries compatibles (mêmes attributs) en une seule : 1 appel de rendu au lieu de N.
// Les géométries sources temporaires sont libérées.
export function mergeGeo(list) {
  const geos = list.filter(Boolean)
  const merged = mergeGeometries(geos, false)
  for (const g of geos) g.dispose()
  return merged
}

// Matrice de transformation pour InstancedMesh : position, rotation (Euler XYZ), échelle.
export function xform(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  )
}

// Maillage instancié : une seule géométrie + un seul matériau pour N copies (1 appel de rendu).
export function instanced(parent, geo, material, matrices, { castShadow = true, receiveShadow = true } = {}) {
  const im = new THREE.InstancedMesh(geo, material, matrices.length)
  for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i])
  im.instanceMatrix.needsUpdate = true
  im.castShadow = castShadow
  im.receiveShadow = receiveShadow
  parent.add(im)
  return im
}

/* ---------- Textures dessinées ---------- */

export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}

let _grain = null
// Bruit fin pour les cartes de rugosité : casse l'aspect plastique trop lisse.
export function grainRough() {
  if (_grain) return _grain
  _grain = canvasTex(
    128,
    128,
    (ctx, W, H) => {
      const img = ctx.createImageData(W, H)
      const r = rng(7)
      for (let i = 0; i < W * H; i++) {
        const v = 200 + Math.floor(r() * 55)
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
        img.data[i * 4 + 3] = 255
      }
      ctx.putImageData(img, 0, 0)
    },
    { srgb: false },
  )
  _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping
  _grain.userData.shared = true
  return _grain
}

let _brushed = null
// Stries horizontales pour les métaux brossés (rugosité + micro-relief).
export function brushedRough() {
  if (_brushed) return _brushed
  _brushed = canvasTex(
    256,
    256,
    (ctx, W, H) => {
      ctx.fillStyle = '#d6d6d6'
      ctx.fillRect(0, 0, W, H)
      const r = rng(11)
      for (let i = 0; i < 900; i++) {
        const y = r() * H
        const x = r() * W
        const len = 30 + r() * 180
        const v = 165 + Math.floor(r() * 90)
        ctx.strokeStyle = `rgba(${v},${v},${v},${0.22 + r() * 0.38})`
        ctx.lineWidth = 0.6 + r() * 1.2
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + len, y + (r() - 0.5) * 1.5)
        ctx.stroke()
      }
    },
    { srgb: false },
  )
  _brushed.wrapS = _brushed.wrapT = THREE.RepeatWrapping
  _brushed.userData.shared = true
  return _brushed
}

let _speckle = null
// Grain céramique / fibre de verre pour les corps de résistance et les isolants.
export function speckleRough() {
  if (_speckle) return _speckle
  _speckle = canvasTex(
    128,
    128,
    (ctx, W, H) => {
      ctx.fillStyle = '#e2e2e2'
      ctx.fillRect(0, 0, W, H)
      const r = rng(23)
      for (let i = 0; i < 1400; i++) {
        const v = 150 + Math.floor(r() * 105)
        ctx.fillStyle = `rgba(${v},${v},${v},${0.35 + r() * 0.4})`
        ctx.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
      }
    },
    { srgb: false },
  )
  _speckle.wrapS = _speckle.wrapT = THREE.RepeatWrapping
  _speckle.userData.shared = true
  return _speckle
}

// Circuit imprimé : masque de soudure, pistes cuivre, pastilles dorées, trous et sérigraphie.
// Coordonnées normalisées (u, v) : u de gauche à droite, v de haut en bas.
export function pcbTex({
  w = 512,
  h = 512,
  color = '#1f4f9c',
  seed = 1,
  traces = 12,
  pads = [],
  holes = [],
  lines = [],
  texts = [],
  mask = '#eaf2ff',
} = {}) {
  return canvasTex(w, h, (ctx, W, H) => {
    const r = rng(seed)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, W, H)
    // Légères variations du masque de soudure.
    for (let i = 0; i < 26; i++) {
      const x = r() * W
      const y = r() * H
      const rad = (0.08 + r() * 0.22) * W
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.055)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // Pistes : cuivre sous le masque, liseré sombre puis reflet clair.
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let i = 0; i < traces; i++) {
      const horizontal = r() > 0.5
      const x = r() * W
      const y = r() * H
      const steps = 2 + Math.floor(r() * 3)
      const pts = [[x, y]]
      let cx = x
      let cy = y
      for (let s = 0; s < steps; s++) {
        const len = (0.07 + r() * 0.2) * W
        if ((s % 2 === 0) === horizontal) cx += (r() > 0.5 ? 1 : -1) * len
        else cy += (r() > 0.5 ? 1 : -1) * len
        pts.push([cx, cy])
      }
      for (const [col, lw] of [
        ['rgba(0,0,0,0.2)', 8 + r() * 3],
        ['rgba(255,255,255,0.17)', 4.5 + r() * 2],
      ]) {
        ctx.strokeStyle = col
        ctx.lineWidth = lw
        ctx.beginPath()
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
        ctx.stroke()
      }
      ctx.fillStyle = '#d9b36a'
      ctx.beginPath()
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0d1b33'
      ctx.beginPath()
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
    // Contours de composants en sérigraphie.
    ctx.strokeStyle = mask
    ctx.globalAlpha = 0.7
    ctx.lineWidth = 2.5
    for (const [x0, y0, x1, y1] of lines) ctx.strokeRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H)
    ctx.globalAlpha = 1
    // Pastilles dorées (broches, composants).
    for (const [u, v, rad = 9] of pads) {
      const x = u * W
      const y = v * H
      ctx.fillStyle = '#c9a25a'
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f0d79a'
      ctx.beginPath()
      ctx.arc(x - rad * 0.22, y - rad * 0.26, rad * 0.42, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0d1b33'
      ctx.beginPath()
      ctx.arc(x, y, rad * 0.36, 0, Math.PI * 2)
      ctx.fill()
    }
    // Trous de fixation : bague dorée et perçage sombre.
    for (const [u, v, rad = 14] of holes) {
      const x = u * W
      const y = v * H
      ctx.fillStyle = '#c9a25a'
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0b0d10'
      ctx.beginPath()
      ctx.arc(x, y, rad * 0.62, 0, Math.PI * 2)
      ctx.fill()
    }
    // Textes de sérigraphie.
    ctx.fillStyle = mask
    ctx.textBaseline = 'middle'
    for (const [str, u, v, size = 22, align = 'center', rot = 0] of texts) {
      ctx.save()
      ctx.translate(u * W, v * H)
      ctx.rotate(rot)
      ctx.font = `bold ${size}px monospace`
      ctx.textAlign = align
      ctx.fillText(str, 0, 0)
      ctx.restore()
    }
    // Bords légèrement assombris pour donner du volume à la carte.
    const edge = ctx.createLinearGradient(0, 0, 0, H)
    edge.addColorStop(0, 'rgba(0,0,0,0.14)')
    edge.addColorStop(0.07, 'rgba(0,0,0,0)')
    edge.addColorStop(0.93, 'rgba(0,0,0,0)')
    edge.addColorStop(1, 'rgba(0,0,0,0.14)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, W, H)
  })
}

/* ---------- Matériaux ---------- */

export function metal(color, rough = 0.25) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.85,
    roughness: rough,
    roughnessMap: brushedRough(),
    bumpMap: brushedRough(),
    bumpScale: 0.0015,
    envMapIntensity: 0.72,
  })
}

export function plastic(color, { rough = 0.72, clear = 0.04, clearRough = 0.48, ...opts } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    metalness: 0,
    clearcoat: clear,
    clearcoatRoughness: clearRough,
    roughnessMap: grainRough(),
    envMapIntensity: 0.45,
    ...opts,
  })
}

export function gloss(color, opts = {}) {
  return plastic(color, { rough: 0.22, clear: 0.55, clearRough: 0.14, ...opts })
}

export function rubber(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, roughnessMap: grainRough(), envMapIntensity: 0.3, ...opts })
}

export function ceramicMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, roughnessMap: speckleRough(), envMapIntensity: 0.4, ...opts })
}

export function pcbMat(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.34,
    roughnessMap: grainRough(),
    envMapIntensity: 0.5,
  })
}

export function epoxy(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.16,
    metalness: 0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
    emissive: color,
    emissiveIntensity: 0.18,
    ...opts,
  })
}

export const M = {
  gold: metal(0xe4bc5a, 0.25),
  tin: metal(0xd4dae2, 0.25),
  silver: metal(0xdce2ea, 0.24),
  steel: metal(0xc8d0da, 0.26),
  copper: metal(0xc68c52, 0.25),
  solder: metal(0xe2e8f0, 0.22),
  dark: plastic(0x161920, { rough: 0.74, clear: 0.03 }),
  black: plastic(0x12141a, { rough: 0.78, clear: 0.02 }),
  charcoal: plastic(0x1f242e, { rough: 0.76, clear: 0.03 }),
  pcbBlue: pcbMat(0x154a96),
  pcbDark: pcbMat(0x0f2447),
  pcbGreen: pcbMat(0x146c43),
  blue: plastic(0x2359c8, { rough: 0.68, clear: 0.05 }),
  relayBlue: plastic(0x1d4ed8, { rough: 0.58, clear: 0.08 }),
  red: plastic(0xc92a2a, { rough: 0.68, clear: 0.05 }),
  orange: plastic(0xd95914, { rough: 0.68, clear: 0.05 }),
  white: plastic(0xe5eaf0, { rough: 0.74, clear: 0.03 }),
  cream: plastic(0xdad4c6, { rough: 0.76, clear: 0.02 }),
  ceramic: ceramicMat(0xe5decb),
  rubber: rubber(0x14171d),
}
// Matériaux du kit partagés par toutes les pièces : jamais libérés par une scène.
for (const m of Object.values(M)) m.userData.shared = true

/* ---------- Formes de base ---------- */

export function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

export const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z)
export const rbox = (p, w, h, d, r, m, x, y, z, seg = 3) => add(p, new RoundedBoxGeometry(w, h, d, seg, r), m, x, y, z)
export const cyl = (p, rt, rb, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z)
export const ball = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const s = add(p, new THREE.SphereGeometry(r, 20, 14), m, x, y, z)
  s.scale.set(sx, sy, sz)
  return s
}

export function wire(p, pts, radius, m, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)))
  return add(p, new THREE.TubeGeometry(curve, seg, radius, 7, false), m)
}

let _filletGeo = null
// Ménisque de soudure (étain) autour d'une patte traversante carrée (0,05 de côté) : base
// étalée sur la pastille, gorge concave qui remonte le long de la patte (axe Y, base à y = 0).
export function solderFilletGeometry() {
  if (!_filletGeo) {
    const profile = [
      [0.062, 0],
      [0.052, 0.006],
      [0.044, 0.016],
      [0.039, 0.03],
      [0.036, 0.048],
      [0.035, 0.058],
    ]
    _filletGeo = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 12)
    _filletGeo.userData.shared = true
  }
  return _filletGeo
}

// Solide de révolution autour de l'axe Y : profil [rayon, hauteur] du bas vers le haut.
export function lathe(parent, profile, material, x = 0, y = 0, z = 0, seg = 32) {
  const geo = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)),
    seg,
  )
  return add(parent, geo, material, x, y, z)
}

// Forme 2D extrudée sur une épaisseur centrée (biseau léger pour des arêtes réalistes).
export function extrude(parent, shape, depth, material, x = 0, y = 0, z = 0, { bevel = 0.01, bevelSegments = 2, curveSegments = 12 } = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
    steps: 1,
  })
  geo.translate(0, 0, -depth / 2)
  return add(parent, geo, material, x, y, z)
}

/* ---------- Étiquettes et sérigraphie ---------- */

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function label(parent, tex, w, h, x, y, z, { rx = 0, ry = 0, rz = 0, transparent = false, rough = 0.5, emissive = 0, emissiveIntensity = 0, key = null } = {}) {
  // Avec `key`, le matériau et la géométrie sont mis en cache et partagés (texture déjà partagée
  // par l'appelant via sharedTex) : aucune recréation d'une scène à l'autre.
  const makeMat = () => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: rough,
      metalness: 0,
      transparent,
      depthWrite: !transparent,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
    if (emissive) {
      mat.emissive = new THREE.Color(0xffffff)
      mat.emissiveMap = tex
      mat.emissiveIntensity = emissiveIntensity
    }
    return mat
  }
  const mat = key ? sharedMat(`label:${key}`, makeMat) : makeMat()
  const geoKey = `plane:${w}x${h}`
  const geo = key ? sharedGeo(geoKey, () => new THREE.PlaneGeometry(w, h)) : new THREE.PlaneGeometry(w, h)
  const m = add(parent, geo, mat, x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = false
  return m
}

// Bande d'étiquettes de broches : une par cellule, alignée sur l'espacement des picots.
export function pinLabelTex(labels, { color = '#f4f1e8', w = 512, h = 96, size = 44 } = {}) {
  return canvasTex(w, h, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    labels.forEach((text, i) => {
      const cw = W / labels.length
      ctx.font = `bold ${Math.min(size, Math.floor(cw / (text.length * 0.62)))}px monospace`
      ctx.fillText(text, cw * (i + 0.5), H / 2 + 3)
    })
  })
}

export function pinLabels(g, labels, x0, spacing, y, z, { w = 512, h = 96, size = 44, rx = -Math.PI / 2, color = '#f4f1e8', key = null } = {}) {
  const makeTex = () => pinLabelTex(labels, { color, w, h, size })
  const tex = key ? sharedTex(`pinlabel:${key}`, makeTex) : makeTex()
  const width = spacing * labels.length
  const planeW = width
  const planeH = width * (h / w)
  return label(g, tex, planeW, planeH, x0 + (spacing * (labels.length - 1)) / 2, y, z, { rx, transparent: true, key: key ? `${key}:${planeW}x${planeH}` : null })
}

/* ---------- Circuits imprimés ---------- */

// Plaque de circuit horizontale + texture de circuit sur la face du dessus.
const pcbTopMat = (tex) =>
  new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })

export function pcbBoard(g, w, d, y, thickness, { color = 0x1f4f9c, tex = null, r = 0.03, key = null } = {}) {
  // Avec `key`, plaque et face sont des ressources partagées (créées une seule fois).
  const slabMat = key ? sharedMat(`${key}.slabMat`, () => pcbMat(color)) : pcbMat(color)
  const slabGeo = key ? sharedGeo(`${key}.slabGeo:${w}:${thickness}:${d}:${r}`, () => new RoundedBoxGeometry(w, thickness, d, 3, r)) : new RoundedBoxGeometry(w, thickness, d, 3, r)
  const slab = add(g, slabGeo, slabMat, 0, y, 0)
  if (tex) {
    const pw = w - 0.03
    const pd = d - 0.03
    const topGeo = key ? sharedGeo(`plane:${pw}x${pd}`, () => new THREE.PlaneGeometry(pw, pd)) : new THREE.PlaneGeometry(pw, pd)
    const topMat = key ? sharedMat(`${key}.topMat`, () => pcbTopMat(tex)) : pcbTopMat(tex)
    const top = add(g, topGeo, topMat, 0, y + thickness / 2 + 0.0015, 0)
    top.rotation.x = -Math.PI / 2
    top.castShadow = false
    top.receiveShadow = true
  }
  return slab
}

// Texture de circuit sur une face verticale tournée vers +Z.
export function pcbFace(g, w, h, x, y, z, tex, key = null) {
  const pw = w - 0.03
  const ph = h - 0.03
  const mat = key ? sharedMat(`${key}.faceMat`, () => pcbTopMat(tex)) : pcbTopMat(tex)
  const geo = key ? sharedGeo(`plane:${pw}x${ph}`, () => new THREE.PlaneGeometry(pw, ph)) : new THREE.PlaneGeometry(pw, ph)
  const m = add(g, geo, mat, x, y, z)
  m.castShadow = false
  m.receiveShadow = true
  return m
}

// Trous de fixation : perçage sombre et bague dorée sur la surface (yTop = dessus de la carte).
export function mountingHoles(g, pts, yTop, { ring = true, r = 0.045, key = null } = {}) {
  // Avec `key` : un InstancedMesh pour les perçages et un pour les bagues dorées.
  if (key) {
    const holeGeo = sharedGeo(`mhole:${r}`, () => new THREE.CylinderGeometry(r, r, 0.06, 14))
    instanced(g, holeGeo, M.dark, pts.map(([x, z]) => xform(x, yTop - 0.02, z)), { castShadow: false })
    if (ring) {
      const ringGeo = sharedGeo(`mring:${r}`, () => new THREE.RingGeometry(r * 0.95, r * 1.55, 20))
      instanced(g, ringGeo, M.gold, pts.map(([x, z]) => xform(x, yTop + 0.011, z, -Math.PI / 2, 0, 0)), { castShadow: false })
    }
    return
  }
  for (const [x, z] of pts) {
    const h = cyl(g, r, r, 0.06, M.dark, x, yTop - 0.02, z, 14)
    h.castShadow = false
    if (ring) {
      const rg = add(g, new THREE.RingGeometry(r * 0.95, r * 1.55, 20), M.gold, x, yTop + 0.011, z)
      rg.rotation.x = -Math.PI / 2
      rg.castShadow = false
    }
  }
}

// Barrette de broches : socle plastique noir, picots dorés à pointe chanfreinée, pattes en étain dessous.
export function pinHeader(g, xs, { z, yPcb, top = 0.11, up = 0.1, down = 0.28, pinW = 0.045, baseD = 0.12, tip = true } = {}) {
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  rbox(g, x1 - x0 + 0.13, top, baseD, 0.018, M.black, (x0 + x1) / 2, yPcb + top / 2, z, 2)
  for (const x of xs) {
    box(g, pinW, up, pinW, M.gold, x, yPcb + top + up / 2, z)
    if (tip) {
      const cone = add(g, new THREE.ConeGeometry(pinW * 0.72, pinW * 1.25, 4), M.gold, x, yPcb + top + up + pinW * 0.62, z)
      cone.rotation.y = Math.PI / 4
    }
    box(g, pinW, down, pinW, M.tin, x, yPcb - down / 2, z)
  }
}

// Petit composant traversant : résistance miniature avec anneaux de couleur.
// Géométries et matériaux partagés (cache par dimensions) ; corps, anneaux de même couleur et
// pattes sont fusionnés par matière : 5 appels de rendu au lieu de 8.
export function miniResistor(g, x, y, z, { len = 0.18, r = 0.035, rotY = 0, bands = [0xd83a2e, 0xd83a2e, 0x6b3f22, 0xc9a25a] } = {}) {
  const grp = new THREE.Group()
  grp.position.set(x, y, z)
  grp.rotation.y = rotY
  g.add(grp)
  const k = `${len}:${r}`
  // Corps céramique : cylindre et deux bouts bombés (même matière → un seul maillage).
  const bodyGeo = sharedGeo(`miniRes.body:${k}`, () =>
    mergeGeo([
      new THREE.CylinderGeometry(r, r, len, 14).rotateZ(Math.PI / 2),
      new THREE.SphereGeometry(r, 20, 14).scale(0.5, 1, 1).translate(-len / 2, 0, 0),
      new THREE.SphereGeometry(r, 20, 14).scale(0.5, 1, 1).translate(len / 2, 0, 0),
    ]),
  )
  add(grp, bodyGeo, M.ceramic)
  // Anneaux : un maillage par couleur (les anneaux identiques sont fusionnés).
  const n = bands.length
  const byColor = new Map()
  bands.forEach((c, i) => {
    const bx = -len * 0.32 + (i * len * 0.64) / Math.max(1, n - 1)
    if (!byColor.has(c)) byColor.set(c, [])
    byColor.get(c).push(bx)
  })
  for (const [c, xs] of byColor) {
    const bandGeo = sharedGeo(`miniRes.band:${k}:${c}:${xs.join(',')}`, () =>
      mergeGeo(xs.map((bx) => new THREE.CylinderGeometry(r * 1.04, r * 1.04, len * 0.09, 14).rotateZ(Math.PI / 2).translate(bx, 0, 0))),
    )
    // Anneau de tolérance doré : même métal que les autres anneaux dorés (M.gold).
    const bandMat = c === 0xc9a25a ? M.gold : sharedMat(`band:${c}`, () => plastic(c, { rough: 0.45, clear: 0.3 }))
    add(grp, bandGeo, bandMat)
  }
  // Pattes en étain (fusionnées).
  const legsGeo = sharedGeo(`miniRes.legs:${k}`, () =>
    mergeGeo(
      [-1, 1].map((s) => new THREE.CylinderGeometry(r * 0.42, r * 0.42, len * 0.5, 8).rotateZ(Math.PI / 2).translate(s * len * 0.72, 0, 0)),
    ),
  )
  add(grp, legsGeo, M.tin)
  return grp
}

// Condensateur électrolytique miniature : boîtier noir, manchon, dessus aluminium et croix de sécurité.
// Géométries et matériaux partagés (cache par dimensions) ; 3 maillages par condensateur.
export function miniCapacitor(g, x, y, z, { r = 0.09, h = 0.2, color = 0x1b1c21 } = {}) {
  const grp = new THREE.Group()
  grp.position.set(x, y, z)
  g.add(grp)
  const k = `${r}:${h}:${color}`
  const canGeo = sharedGeo(`miniCap.can:${k}`, () => new THREE.CylinderGeometry(r, r, h, 20).translate(0, h / 2, 0))
  const canMat = sharedMat(`cap.plastic:${color}`, () => plastic(color, { rough: 0.4, clear: 0.4 }))
  add(grp, canGeo, canMat)
  // Dessus aluminium + trait de polarité (même matière).
  const silverGeo = sharedGeo(`miniCap.silver:${k}`, () =>
    mergeGeo([
      new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.012, 20).translate(0, h + 0.006, 0),
      new THREE.BoxGeometry(r * 0.28, h * 0.86, 0.008).translate(-r * 0.72, h * 0.5, r * 0.72),
    ]),
  )
  add(grp, silverGeo, M.silver)
  // Croix de sécurité gravée sur le dessus (deux barres fusionnées).
  const crossGeo = sharedGeo(`miniCap.cross:${k}`, () =>
    mergeGeo([
      new THREE.BoxGeometry(r * 1.1, 0.006, 0.012).translate(0, h + 0.014, 0),
      new THREE.BoxGeometry(0.012, 0.006, r * 1.1).translate(0, h + 0.014, 0),
    ]),
  )
  add(grp, crossGeo, M.dark)
  return grp
}
