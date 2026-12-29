// Démonstrations animées de l'étape finale (dernière étape du guide et aperçu 3D « montage fini »).
//
// Chaque projet a sa petite mise en scène, fidèle au comportement décrit par le code Arduino du
// guide (cycle du feu, gyrophare, jeu sur l'écran LCD, station météo déclenchée par le passage
// d'un personnage…). Les recettes sont purement temporelles : `update(t)` applique l'état à
// l'instant t (en secondes), sans aléatoire, et boucle.
//
// Les scènes appellent `createDemo` en entrant sur la dernière étape (et dans l'aperçu 3D), puis
// pilotent les images de démo SANS compter la démo dans `busy` de la qualité adaptative : en
// rendu logiciel, les images de démo restent nettes à la résolution native du repos, à cadence
// réduite (DEMO_FRAME_MS).
import * as THREE from 'three'
import { applyToonLook, toonGradient } from './iso-style.js'

// Cadence des images de démonstration en rendu logiciel (SwiftShader) : ~11 images/s, nettes.
export const DEMO_FRAME_MS = 85
export const DEMO_MIN_DT = 0.07

// Pas de temps de l'image en cours (s) : sert au lissage exponentiel des actions (LED, servos…).
let frameDt = 1 / 60
// Couleur de travail réutilisée par les LED (aucune allocation par image).
const ledTargetColor = new THREE.Color(0xffffff)

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const fract = (v) => v - Math.floor(v)

// Interpolation linéaire par morceaux : frames = [[t0, v0], [t1, v1], …].
function key(t, frames) {
  if (t <= frames[0][0]) return frames[0][1]
  for (let i = 1; i < frames.length; i++) {
    if (t <= frames[i][0]) {
      const [t0, v0] = frames[i - 1]
      const [t1, v1] = frames[i]
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1)
    }
  }
  return frames[frames.length - 1][1]
}

/* ---------- Écrans LCD (mêmes styles que les deux scènes) ---------- */

// LCD 1602 bleu des guides génériques (1024 × 288).
export function drawGenericLcd(ctx, W, H, lines) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#2a66ad')
  g.addColorStop(0.55, '#2f6cb0')
  g.addColorStop(1, '#245a9b')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255,255,255,0.045)'
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1.3)
  for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1.2, H)
  ctx.fillStyle = '#f6fbff'
  ctx.shadowColor = 'rgba(190,225,255,0.75)'
  ctx.shadowBlur = 9
  ctx.font = 'bold 62px monospace'
  ctx.textBaseline = 'middle'
  const list = Array.isArray(lines) && lines.length ? lines : ['PinPilot', 'Montage prêt']
  ctx.fillText(String(list[0] || '').slice(0, 16), 42, 92)
  ctx.fillText(String(list[1] || '').slice(0, 16), 42, 198)
  ctx.shadowBlur = 0
}

// LCD 1602 de la station météo (1024 × 288) : rétroéclairage bleu, grille de pixels et reflet.
export function drawStationLcd(ctx, W, H, line1, line2) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#2c69b0')
  g.addColorStop(0.55, '#3474bb')
  g.addColorStop(1, '#265d9f')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.62)
  vig.addColorStop(0, 'rgba(255,255,255,0.07)')
  vig.addColorStop(0.55, 'rgba(255,255,255,0)')
  vig.addColorStop(1, 'rgba(2,12,32,0.22)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1.3)
  for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1.2, H)
  const glare = ctx.createLinearGradient(0, 0, W, H)
  glare.addColorStop(0, 'rgba(255,255,255,0.2)')
  glare.addColorStop(0.22, 'rgba(255,255,255,0.04)')
  glare.addColorStop(0.5, 'rgba(255,255,255,0)')
  glare.addColorStop(1, 'rgba(0,0,0,0.1)')
  ctx.fillStyle = glare
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#f8fcff'
  ctx.shadowColor = 'rgba(180,220,255,0.85)'
  ctx.shadowBlur = 8
  ctx.font = 'bold 66px monospace'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(line1 || '').slice(0, 16), 42, 92)
  ctx.fillText(String(line2 || '').slice(0, 16), 42, 198)
  ctx.shadowBlur = 0
}

/* ---------- Afficheur 7 segments (afficheur 4 chiffres) ---------- */

const SEG_MAP = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
const SEG_PATHS = {
  a: [14, 12, 50, 12],
  b: [54, 16, 54, 58],
  c: [54, 70, 54, 112],
  d: [14, 116, 50, 116],
  e: [10, 70, 10, 112],
  f: [10, 16, 10, 58],
  g: [14, 64, 50, 64],
}
const SEG_RED = '#ff3a2c'
const SEG_DARK = '#3a1512'

export function drawSeg(ctx, W, H, text) {
  ctx.fillStyle = '#120c0b'
  ctx.fillRect(0, 0, W, H)
  ctx.lineCap = 'round'
  ctx.lineWidth = 10
  const chars = [...String(text ?? '').slice(0, 5)]
  const widths = chars.map((c) => (c === ':' || c === '.' ? 24 : 64))
  const total = widths.reduce((a, b) => a + b, 0)
  let ox = Math.max(8, Math.round((W - total) / 2))
  const oy = 8
  const sy = (H - 16) / 128
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === ':') {
      ctx.fillStyle = SEG_RED
      ctx.shadowColor = 'rgba(255,70,40,0.8)'
      ctx.shadowBlur = 8
      for (const cy of [42, 92]) {
        ctx.beginPath()
        ctx.arc(ox + 12, oy + cy * sy, 6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.shadowBlur = 0
    } else if (ch === '.') {
      ctx.fillStyle = SEG_RED
      ctx.shadowColor = 'rgba(255,70,40,0.85)'
      ctx.shadowBlur = 9
      ctx.beginPath()
      ctx.arc(ox + 12, oy + 114 * sy, 6.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    } else if (ch !== ' ' && (SEG_MAP[ch] || ch === '-')) {
      const lit = ch === '-' ? 'g' : SEG_MAP[ch]
      for (const seg of 'abcdefg') {
        const [x1, y1, x2, y2] = SEG_PATHS[seg]
        const on = lit.includes(seg)
        ctx.strokeStyle = on ? SEG_RED : SEG_DARK
        ctx.shadowColor = 'rgba(255,70,40,0.85)'
        ctx.shadowBlur = on ? 9 : 0
        ctx.beginPath()
        ctx.moveTo(ox + x1, oy + y1 * sy)
        ctx.lineTo(ox + x2, oy + y2 * sy)
        ctx.stroke()
      }
      ctx.shadowBlur = 0
    }
    ox += widths[i]
  }
}

/* ---------- Matériaux et acteurs (style planche technique toon + contours encre) ---------- */

const actorMats = new Map()
function actorMat(hex) {
  let m = actorMats.get(hex)
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGradient() })
    m.userData = { shared: true }
    actorMats.set(hex, m)
  }
  return m
}

function boxMesh(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  return m
}

function finishActor(g) {
  applyToonLook(g)
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return g
}

// Personnage simple (style figurine toon) : tête, bonnet, veste, jambes et bras articulés.
// Regarde vers +Z au repos ; `userData.rig` expose les membres à balancer.
function makePerson() {
  const g = new THREE.Group()
  const jacket = actorMat(0xe07a3a)
  const pants = actorMat(0x3a4a63)
  const shoe = actorMat(0x272c36)
  const skin = actorMat(0xf0c29a)
  const hair = actorMat(0x3d2b22)
  const cream = actorMat(0xf6e8ca)
  const dark = actorMat(0x232830)

  const legL = new THREE.Group()
  legL.position.set(-0.16, 0.95, 0)
  legL.add(boxMesh(0.21, 0.82, 0.26, pants, 0, -0.41, 0))
  legL.add(boxMesh(0.23, 0.14, 0.38, shoe, 0, -0.88, 0.06))
  const legR = new THREE.Group()
  legR.position.set(0.16, 0.95, 0)
  legR.add(boxMesh(0.21, 0.82, 0.26, pants, 0, -0.41, 0))
  legR.add(boxMesh(0.23, 0.14, 0.38, shoe, 0, -0.88, 0.06))

  g.add(legL, legR)
  g.add(boxMesh(0.62, 0.74, 0.34, jacket, 0, 1.34, 0))
  g.add(boxMesh(0.64, 0.11, 0.36, cream, 0, 1.65, 0))

  const armL = new THREE.Group()
  armL.position.set(-0.42, 1.62, 0)
  armL.add(boxMesh(0.17, 0.62, 0.22, jacket, 0, -0.3, 0))
  armL.add(boxMesh(0.15, 0.14, 0.2, skin, 0, -0.68, 0))
  const armR = new THREE.Group()
  armR.position.set(0.42, 1.62, 0)
  armR.add(boxMesh(0.17, 0.62, 0.22, jacket, 0, -0.3, 0))
  armR.add(boxMesh(0.15, 0.14, 0.2, skin, 0, -0.68, 0))
  g.add(armL, armR)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), skin)
  head.position.set(0, 2.03, 0)
  g.add(head)
  const bonnet = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), actorMat(0x2f7f8c))
  bonnet.position.set(0, 2.06, -0.01)
  g.add(bonnet)
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), cream)
  pom.position.set(0, 2.38, -0.02)
  g.add(pom)
  g.add(boxMesh(0.05, 0.07, 0.03, dark, -0.09, 2.03, 0.245))
  g.add(boxMesh(0.05, 0.07, 0.03, dark, 0.09, 2.03, 0.245))
  // Écharpe : petit bloc décoratif devant, pour distinguer le personnage du décor.
  g.add(boxMesh(0.4, 0.12, 0.06, cream, 0.2, 1.5, 0.2))

  g.userData.rig = { legL, legR, armL, armR }
  return finishActor(g)
}

// Petit obstacle (carton / caisse) pour les capteurs à ultrasons.
function makeBlock(color = 0xc9915a, w = 0.78, h = 0.62, d = 0.56) {
  const g = new THREE.Group()
  g.add(boxMesh(w, h, d, actorMat(color), 0, h / 2, 0))
  g.add(boxMesh(w * 0.22, 0.02, d * 0.9, actorMat(0xf3e2c2), 0, h + 0.005, 0))
  return finishActor(g)
}

// Mur de la station météo : grand panneau papier clair derrière le montage, avec plinthe.
// Assez large et haut pour que ses bords sortent du cadre de la vue d'ensemble.
function makeStationWall() {
  const g = new THREE.Group()
  g.add(boxMesh(26, 9, 0.16, actorMat(0x14171e), 1.0, 4.5, 0))
  g.add(boxMesh(26, 0.36, 0.24, actorMat(0x1f232c), 1.0, 0.18, 0.12))
  return finishActor(g)
}

/* ---------- Effets visuels (anneaux du buzzer, ondes du HC-SR04, halo des LED) ---------- */

let haloTexture = null
function getHaloTexture() {
  if (haloTexture) return haloTexture
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.52)')
  g.addColorStop(0.7, 'rgba(255,255,255,0.15)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  haloTexture = new THREE.CanvasTexture(c)
  haloTexture.colorSpace = THREE.SRGBColorSpace
  haloTexture.userData = { shared: true }
  return haloTexture
}

function makeBuzzerFx(part, root, color = 0xf08a24) {
  const g = new THREE.Group()
  g.position.copy(part.obj.position)
  const geo = new THREE.TorusGeometry(0.3, 0.03, 8, 28)
  const rings = [0, 1].map((i) => {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
    const ring = new THREE.Mesh(geo, mat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(0, 0.9, 0.03)
    ring.visible = false
    ring.renderOrder = 3
    ring.userData.noInk = true
    ring.userData.noWireframe = true
    g.add(ring)
    return ring
  })
  root.add(g)
  return {
    group: g,
    set(active, t) {
      for (let i = 0; i < 2; i++) {
        const p = fract(t * 1.7 + i * 0.5)
        const ring = rings[i]
        ring.visible = active
        if (!active) continue
        ring.scale.setScalar(0.85 + p * 1.1)
        ring.position.y = 0.86 + p * 0.62
        ring.material.opacity = 0.8 * (1 - p)
      }
    },
  }
}

function makeSonarFx(part, root, color = 0x3b82f6) {
  const g = new THREE.Group()
  g.position.set(part.obj.position.x, part.obj.position.y + 1.13, part.obj.position.z + 0.42)
  const geo = new THREE.TorusGeometry(0.24, 0.026, 8, 24)
  const rings = [0, 1].map((i) => {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
    const ring = new THREE.Mesh(geo, mat)
    ring.position.set(0, 0, 0.15)
    ring.visible = false
    ring.renderOrder = 3
    ring.userData.noInk = true
    ring.userData.noWireframe = true
    g.add(ring)
    return ring
  })
  root.add(g)
  return {
    group: g,
    set(active, t) {
      for (let i = 0; i < 2; i++) {
        const p = fract(t * 1.15 + i * 0.5)
        const ring = rings[i]
        ring.visible = active
        if (!active) continue
        ring.position.z = 0.12 + p * 1.7
        ring.scale.setScalar(0.55 + p * 1.7)
        ring.material.opacity = 0.72 * (1 - p)
      }
    },
  }
}

/* ---------- Contrôleurs de pièces ---------- */

// LED : rétablit l'état d'origine (veilleuse teintée) ou allume la lentille + un halo doux.
function makeLedController(getObj, kind = 'plain') {
  let obj = null
  let mats = []
  let base = []
  let glow = null
  let curColor = new THREE.Color(0xffffff)
  let curLevel = 0
  let primed = false

  function disposeGlow() {
    if (!glow) return
    if (glow.parent) glow.parent.remove(glow)
    glow.geometry.dispose()
    glow.material.dispose()
    glow = null
  }

  function resolve() {
    const o = typeof getObj === 'function' ? getObj() : getObj
    if (!o || o === obj) return
    obj = o
    mats = []
    base = []
    const seen = new Set()
    const targetRoot = obj.getObjectByName('led_lens') || obj
    targetRoot.traverse((m) => {
      if (!m.isMesh || !m.material) return
      const list = Array.isArray(m.material) ? m.material : [m.material]
      list.forEach((mat, idx) => {
        if (!mat || !mat.emissive || seen.has(mat)) return
        let next = mat
        // Matériau partagé (époxy commun ou toon mis en cache) : on le clone avant de le piloter.
        if (next.userData && next.userData.shared) {
          next = mat.clone()
          next.userData = { ...(mat.userData || {}), shared: false }
          if (Array.isArray(m.material)) m.material[idx] = next
          else m.material = next
        }
        seen.add(next)
        mats.push(next)
        base.push({
          color: next.color.clone(),
          emissive: next.emissive.clone(),
          ei: next.emissiveIntensity ?? 1,
          opacity: next.opacity ?? 1,
        })
      })
    })
    disposeGlow()
    glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(),
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    )
    glow.position.set(0, 0.6, 0)
    glow.scale.setScalar(1.2)
    glow.renderOrder = 4
    glow.visible = false
    obj.add(glow)
  }

  function restore() {
    resolve()
    primed = false
    curLevel = 0
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i]
      const b = base[i]
      m.color.copy(b.color)
      m.emissive.copy(b.emissive)
      m.emissiveIntensity = b.ei
      m.opacity = b.opacity
    }
    if (glow) {
      glow.visible = false
      glow.material.opacity = 0
    }
  }

  // level = 0 : éteinte (lentille assombrie) ; level > 0 : allumée dans la teinte `hex`.
  // L'état est lissé exponentiellement (τ = 0,07 s) pour éviter les allumages/extinctions secs.
  function set(hex, level = 1) {
    resolve()
    const target = ledTargetColor.set(hex)
    const want = clamp01(level)
    if (!primed) {
      primed = true
      curLevel = want
      curColor.copy(target)
    } else {
      const k = 1 - Math.exp(-frameDt / 0.07)
      curLevel += (want - curLevel) * k
      if (want === 0 && curLevel < 0.004) curLevel = 0
      if (want === 0 && curLevel < 0.002) curColor.copy(target)
      else curColor.lerp(target, k)
    }
    const lv = curLevel
    const on = lv > 0.001
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i]
      const b = base[i]
      if (kind === 'rgb') {
        if (on) {
          m.color.setHex(0x737a84).lerp(curColor, lv)
          m.emissive.copy(curColor)
          m.emissiveIntensity = lv * 2.2
          m.opacity = 0.82 + 0.08 * lv
        } else {
          m.color.setHex(0x737a84)
          m.emissive.setHex(0x000000)
          m.emissiveIntensity = 0
          m.opacity = 0.82
        }
      } else {
        m.color.copy(b.color)
        if (on) m.color.lerp(curColor, 0.9 * lv)
        else m.color.multiplyScalar(0.55)
        m.emissive.copy(curColor)
        m.emissiveIntensity = (1 - lv) * Math.min(b.ei, 0.1) + lv * ((b.ei || 0.5) + 2.2)
        m.opacity = b.opacity
      }
    }
    if (glow) {
      glow.visible = on
      if (on) {
        glow.material.color.copy(curColor)
        glow.material.opacity = 0.82 * Math.min(1, lv)
      }
    }
  }

  return { set, restore, dispose: disposeGlow }
}

// Écran LCD : redessine la texture canvas de la scène quand le texte change.
function makeLcdController(def) {
  if (!def || !def.texture || !def.texture.image) return null
  const tex = def.texture
  const canvas = tex.image
  const ctx = canvas.getContext('2d')
  let current = null
  const defaults = def.defaultLines && def.defaultLines.length ? def.defaultLines : ['PinPilot', 'Montage prêt']
  function draw(lines) {
    const l1 = lines && lines[0] != null ? String(lines[0]) : ''
    const l2 = lines && lines[1] != null ? String(lines[1]) : ''
    const tag = `${l1}\n${l2}`
    if (tag === current) return
    current = tag
    if (def.kind === 'station') drawStationLcd(ctx, canvas.width, canvas.height, l1, l2)
    else drawGenericLcd(ctx, canvas.width, canvas.height, [l1, l2])
    tex.needsUpdate = true
  }
  return {
    set(lines) {
      draw(lines)
    },
    reset() {
      current = null
      draw(defaults)
    },
  }
}

// Afficheur 7 segments : texture canvas dédiée qu'on redessine pour chaque valeur.
function makeSegController(part) {
  let mesh = null
  let isBlenderSeg = false
  const named = part.obj.getObjectByName('seg_display')
  if (named) {
    named.traverse((m) => {
      if (!mesh && m.isMesh && m.material) mesh = m
    })
    isBlenderSeg = Boolean(mesh)
  }
  if (!mesh) {
    part.obj.traverse((m) => {
      if (mesh || !m.isMesh || !m.material || !m.material.map) return
      const img = m.material.map.image
      if (img && typeof img.getContext === 'function' && img.width >= 64 && img.height >= 100 && img.height <= 200) mesh = m
    })
  }
  if (!mesh) return null
  const origMap = mesh.material.map
  const origMat = mesh.material
  const img = origMap?.image
  const hasCanvas = img && typeof img.getContext === 'function'
  const W = !isBlenderSeg && hasCanvas ? img.width : 296
  const H = !isBlenderSeg && hasCanvas ? img.height : 144
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.flipY = isBlenderSeg ? false : (origMap?.flipY ?? true)
  tex.anisotropy = 8
  const mat = origMat.clone()
  mat.map = tex
  if (isBlenderSeg) {
    mat.emissiveMap = tex
    mat.emissive.setHex(0xffffff)
    mat.emissiveIntensity = 0.72
  } else if (mat.emissiveMap) {
    mat.emissiveMap = tex
  }
  mat.userData = { ...(origMat.userData || {}), shared: false }
  mat.needsUpdate = true
  mesh.material = mat
  let current = null
  let active = false
  function draw(text) {
    const t = String(text ?? '')
    if (t === current) return
    current = t
    drawSeg(ctx, W, H, t)
    tex.needsUpdate = true
  }
  return {
    set(text) {
      active = true
      draw(text)
    },
    restore() {
      if (!active) return
      active = false
      current = null
      mesh.material = origMat
      mat.dispose()
      tex.dispose()
    },
    dispose() {
      this.restore()
    },
  }
}

/* ---------- Démonstrations par projet ---------- */

const C = {
  green: 0x2fd36a,
  yellow: 0xffc928,
  red: 0xff3b2e,
  blue: 0x3b86ff,
  orange: 0xf08a24,
}

// Chaque recette reçoit le kit (helpers ci-dessus) et renvoie { update(t) } avec t en secondes.
const RECIPES = {
  /* ----- Station météo murale : un passant déclenche la station (code Arduino : présence < 1 m,
     maintien 5 s, LED verte en plage de confort, jaune hors plage). ----- */
  'station-meteo': (kit) => {
    const P = 17
    const SENSOR_X = 4.175
    const NEAR = 1.35
    const HOLD = 1.8
    const START_X = 1.0
    const END_X = 5.9
    const TURN_START = 7.0
    const TURN_END = 7.4
    const SPEED = (END_X - START_X) / TURN_START
    const person = makePerson()
    // Le passant marche devant le montage, sur le devant de la table (il ne masque pas l'écran).
    kit.addActor(person, [START_X, 0, 3.4], Math.PI / 2)
    kit.addActor(makeStationWall(), [0, 0, -2.05], 0)
    const rig = person.userData.rig
    let lastNear = -1e9
    let prevT = -1

    function personAt(t) {
      if (t < TURN_START) return { x: START_X + SPEED * t, moving: true, rotY: Math.PI / 2 }
      if (t < TURN_END) {
        const k = (t - TURN_START) / (TURN_END - TURN_START)
        return { x: END_X, moving: false, rotY: Math.PI / 2 - Math.PI * k }
      }
      if (t < 14.4) return { x: END_X - SPEED * (t - TURN_END), moving: true, rotY: -Math.PI / 2 }
      // Pause au point de départ puis demi-tour sur place avant la boucle : la rotation reste
      // continue au raccord (t = 17 s → 0 s).
      if (t < 16.4) return { x: START_X, moving: false, rotY: -Math.PI / 2 }
      if (t < 16.8) {
        const k = (t - 16.4) / 0.4
        return { x: START_X, moving: false, rotY: -Math.PI / 2 + Math.PI * k }
      }
      return { x: START_X, moving: false, rotY: Math.PI / 2 }
    }

    return {
      update(time) {
        const t = time % P
        if (t < prevT) lastNear = -1e9
        prevT = t
        const pos = personAt(t)
        const dist = Math.abs(pos.x - SENSOR_X)
        const near = dist < NEAR
        if (near) lastNear = t
        const reveil = t - lastNear < HOLD

        // Personnage : marche (jambes et bras balancés) ou pause pour faire demi-tour.
        person.position.x = pos.x
        person.rotation.y = pos.rotY
        const swing = pos.moving ? Math.sin(t * 8.2) : 0
        rig.legL.rotation.x = swing * 0.55
        rig.legR.rotation.x = -swing * 0.55
        rig.armL.rotation.x = -swing * 0.45
        rig.armR.rotation.x = swing * 0.45
        person.position.y = pos.moving ? Math.abs(Math.sin(t * 8.2)) * 0.045 : 0

        // Le HC-SR04 émet ses ultrasons vers le passage.
        kit.sonar('hcsr', Math.abs(pos.x - SENSOR_X) < NEAR + 0.2, t)

        // Écran et LED, comme dans loop() : veille → mesures + diagnostic de température.
        const hot = reveil && t >= 3.7 && t < 4.9
        const cold = reveil && t >= 9.2 && t < 10.4
        if (!reveil) {
          kit.lcd(['Station meteo', 'En veille'])
          kit.ledOff('led-green')
          kit.ledOff('led-yellow')
        } else if (hot) {
          kit.lcd(['T:28.4C H:47%', 'Trop chaud !'])
          kit.ledOff('led-green')
          kit.led('led-yellow', C.yellow, 1)
        } else if (cold) {
          kit.lcd(['T:16.2C H:52%', 'Trop frais !'])
          kit.ledOff('led-green')
          kit.led('led-yellow', C.yellow, 1)
        } else {
          kit.lcd(['T:22.5C H:48%', 'Presence detectee'])
          kit.led('led-green', C.green, 1)
          kit.ledOff('led-yellow')
        }
      },
    }
  },

  /* ----- Feu tricolore : vert → orange (bouton piéton) → rouge long. ----- */
  feu: (kit) => {
    const P = 10.5
    return {
      update(time) {
        const t = time % P
        kit.press('button', 0, t > 2.5 && t < 2.9 ? 1 : 0)
        const green = t < 2.6 || t >= 8.6
        const yellow = t >= 2.6 && t < 4.2
        const red = t >= 4.2 && t < 8.6
        if (green) kit.led('led-green', C.green, 1)
        else kit.ledOff('led-green')
        if (yellow) kit.led('led-yellow', C.yellow, 1)
        else kit.ledOff('led-yellow')
        if (red) kit.led('led-red', C.red, 1)
        else kit.ledOff('led-red')
      },
    }
  },

  /* ----- Gyrophare : bouton → LED rouge et jaune alternées, buzzer avec la rouge. ----- */
  gyrophare: (kit) => {
    const P = 6.6
    const HALF = 0.32
    return {
      update(time) {
        const t = time % P
        kit.press('button', 0, (t > 0.4 && t < 0.75) || (t > 5.2 && t < 5.55) ? 1 : 0)
        const active = t >= 0.8 && t < 5.2
        const redPhase = active && Math.floor((t - 0.8) / HALF) % 2 === 0
        const yellowPhase = active && !redPhase
        if (redPhase) kit.led('led-red', C.red, 1)
        else kit.ledOff('led-red')
        if (yellowPhase) kit.led('led-yellow', C.yellow, 1)
        else kit.ledOff('led-yellow')
        kit.buzzer('buzzer-on', redPhase, t)
      },
    }
  },

  /* ----- Compteur binaire : chaque appui incrémente, LED verte=1, jaune=2, rouge=4. ----- */
  'compteur-binaire': (kit) => {
    const STEP = 0.95
    const P = STEP * 9
    return {
      update(time) {
        const t = time % P
        const idx = Math.floor(t / STEP) % 9
        const count = idx % 8
        kit.press('button', 0, t % STEP > 0.62 ? 1 : 0)
        if (count & 1) kit.led('led-green', C.green, 1)
        else kit.ledOff('led-green')
        if (count & 2) kit.led('led-yellow', C.yellow, 1)
        else kit.ledOff('led-yellow')
        if (count & 4) kit.led('led-red', C.red, 1)
        else kit.ledOff('led-red')
      },
    }
  },

  /* ----- Radar de recul : un obstacle approche, la LED rouge s'allume sous 30 cm,
     le buzzer accélère puis sonne en continu tout près. ----- */
  radar: (kit) => {
    const P = 8
    const block = makeBlock(0xc9915a)
    const sensor = kit.pos('hcsr')
    kit.addActor(block, [sensor[0], 0, 3.2], 0)
    return {
      update(time) {
        const t = time % P
        const d01 = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / P) // 0 loin → 1 tout près
        block.position.set(sensor[0], 0, 1.95 + (1 - d01) * 1.25)
        kit.sonar('hcsr', true, t)
        if (d01 > 0.6) kit.led('led-red', C.red, 1)
        else kit.ledOff('led-red')
        let beep
        if (d01 > 0.9) beep = true
        else {
          const period = 0.95 - 0.72 * d01
          beep = fract(t / period) < 0.34
        }
        kit.buzzer('buzzer-on', beep, t)
      },
    }
  },

  /* ----- Boîte à musique : bouton → mélodie, les trois LED s'allument tour à tour. ----- */
  'boite-musique': (kit) => {
    const P = 9.6
    const NOTE = 0.42
    const leds = [
      ['led-red', C.red],
      ['led-green', C.green],
      ['led-blue', C.blue],
    ]
    return {
      update(time) {
        const t = time % P
        kit.press('button', 0, t > 0.4 && t < 0.75 ? 1 : 0)
        const melody = t >= 0.8 && t < 6.0
        const note = melody ? Math.floor((t - 0.8) / NOTE) : -1
        for (let i = 0; i < 3; i++) {
          if (melody && note % 3 === i) kit.led(leds[i][0], leds[i][1], 1)
          else kit.ledOff(leds[i][0])
        }
        const beep = melody && fract((t - 0.8) / NOTE) < 0.66
        kit.buzzer('buzzer-passive', beep, t)
      },
    }
  },

  /* ----- Bras articulé au joystick : le joystick oscille, le servo suit (0 à 180°). ----- */
  'servo-joystick': (kit) => {
    const P = 6
    return {
      update(time) {
        const t = time % P
        const s = Math.sin((2 * Math.PI * t) / P)
        kit.joystick('joystick', 0, s, 0)
        kit.servo('servo', 0, 0.5 + 0.45 * s)
      },
    }
  },

  /* ----- Veilleuse : il fait sombre → le relais colle et la LED bleue s'allume. ----- */
  veilleuse: (kit) => {
    const P = 9
    return {
      update(time) {
        const t = time % P
        const dark = t >= 2.8 && t < 7.2
        if (dark) {
          kit.led('led-blue', C.blue, 1)
          kit.relay('relay', 0, true)
        } else {
          kit.ledOff('led-blue')
          kit.relay('relay', 0, false)
        }
      },
    }
  },

  /* ----- Thermomètre d'appoint : l'afficheur donne la température, LED bleue sous 20 °C,
     LED rouge au-dessus de 27 °C. ----- */
  'thermo-appoint': (kit) => {
    const P = 12
    return {
      update(time) {
        const t = time % P
        const cool = t >= 3 && t < 6
        const warm = t >= 9
        kit.seg('seg4', cool ? '17.2' : warm ? '29.1' : '23.4')
        if (cool) kit.led('led-blue', C.blue, 1)
        else kit.ledOff('led-blue')
        if (warm) kit.led('led-red', C.red, 1)
        else kit.ledOff('led-red')
      },
    }
  },

  /* ----- Lampe RVB : chaque appui sur la télécommande change de mode. ----- */
  'lampe-rgb': (kit) => {
    const P = 11.2
    const switches = [0, 1.8, 3.6, 5.4, 7.2, 9.8]
    return {
      update(time) {
        const t = time % P
        let hex = C.red
        let level = 1
        if (t < 1.8) hex = 0xe23b2e
        else if (t < 3.6) hex = 0x2fa84f
        else if (t < 5.4) hex = 0x2c74d6
        else if (t < 7.2) hex = 0xf6f2e8
        else if (t < 9.8) hex = new THREE.Color().setHSL(fract((t - 7.2) / 2.6), 0.85, 0.55).getHex()
        else level = 0
        kit.led('led-rgb', hex, level)
        let tilt = 0
        for (const s of switches) {
          const d = t - s
          if (d >= 0 && d < 0.45) tilt = Math.max(tilt, Math.sin(d * 22) * 0.16 * Math.exp(-d * 7))
        }
        kit.remote('ir', tilt)
      },
    }
  },

  /* ----- Compteur de passages : trois passages devant le HC-SR04, bip à chaque fois,
     l'afficheur compte puis le bouton remet à zéro. ----- */
  compteur: (kit) => {
    const P = 11
    const PASSES = [1.8, 5.2, 8.6]
    const block = makeBlock(0x7d9d6a, 0.72, 0.74, 0.5)
    const sensor = kit.pos('hcsr')
    kit.addActor(block, [sensor[0], 0, 3.17], 0)
    return {
      update(time) {
        const t = time % P
        let near = 0
        for (const p of PASSES) near = Math.max(near, Math.max(0, 1 - Math.abs(t - p) / 1.5))
        block.position.set(sensor[0], 0, 1.92 + (1 - near) * 1.25)
        kit.sonar('hcsr', true, t)
        const count = PASSES.filter((p) => t >= p).length
        const shown = t > 10.0 ? 0 : count
        kit.seg('seg4', String(shown).padStart(4, '0'))
        let beep = false
        for (const p of PASSES) if (t >= p && t < p + 0.3) beep = true
        kit.buzzer('buzzer-on', beep, t)
        kit.press('button', 0, t > 9.95 && t < 10.3 ? 1 : 0)
      },
    }
  },

  /* ----- Minuteur : appui long → décompte 00:05 → 00:00, l'afficheur clignote et le buzzer
     sonne ; un appui court arrête et revient à 05:00. ----- */
  minuteur: (kit) => {
    const P = 12.5
    return {
      update(time) {
        const t = time % P
        let text
        let buzzerOn = false
        if (t < 1.0) text = '05:00'
        else if (t < 6.0) text = `00:0${5 - Math.floor(t - 1.0)}`
        else if (t < 9.0) {
          const blink = Math.floor((t - 6.0) / 0.24) % 2 === 0
          text = blink ? '00:00' : '    '
          buzzerOn = fract((t - 6.0) / 0.36) < 0.2
        } else text = '05:00'
        kit.seg('seg4', text)
        kit.buzzer('buzzer-on', buzzerOn, t)
        kit.press('button', 0, (t > 0.5 && t < 0.85) || (t > 9.05 && t < 9.4) ? 1 : 0)
      },
    }
  },

  /* ----- Ventilateur thermo-contrôlé : au-dessus de 28 °C le relais colle, le moteur ventile
     et la LED rouge s'allume ; sous 26 °C, retour à la LED verte ; entre les deux, maintien. ----- */
  ventilateur: (kit) => {
    const P = 12
    return {
      update(time) {
        const t = time % P
        const hot = t >= 2.6 && t < 9.2
        if (hot) {
          kit.led('led-red', C.red, 1)
          kit.ledOff('led-green')
          kit.relay('relay', 0, true)
          kit.motor('motor', 0, 1, t)
        } else {
          kit.led('led-green', C.green, 1)
          kit.ledOff('led-red')
          kit.relay('relay', 0, false)
          kit.motor('motor', 0, 0, 0)
        }
      },
    }
  },

  /* ----- Mini console de réflexe : le joystick déplace le curseur « > », la cible « * » change
     de place, score +1, flash de la LED verte et bip du buzzer à chaque capture. ----- */
  'console-lcd': (kit) => {
    const P = 12
    const CATCHES = [2.15, 4.25, 5.75]
    const cursorAt = (tt) => Math.round(key(tt, [[0, 2], [0.5, 2], [2.0, 12], [2.5, 12], [3.9, 5], [4.5, 5], [5.4, 8], [11.9, 8]]))
    const targetAt = (tt) => (tt < 2.15 ? 12 : tt < 4.25 ? 5 : tt < 5.75 ? 8 : Math.floor((tt - 5.75) / 1.5) % 2 ? 5 : 11)
    return {
      update(time) {
        const t = time % P
        const cur = Math.max(0, Math.min(15, cursorAt(t)))
        const target = targetAt(t)
        let score = 0
        let flash = false
        for (const ct of CATCHES) {
          if (t >= ct) score++
          const d = t - ct
          if (d >= 0 && d < 0.32) flash = true
        }
        let field = ''
        for (let i = 0; i < 16; i++) field += i === cur ? '>' : i === target ? '*' : '.'
        const remain = 20 - Math.floor(t)
        kit.lcd([`Score: ${score}    ${remain}s`, field])
        if (flash) kit.led('led-green', C.green, 1)
        else kit.ledOff('led-green')
        kit.buzzer('buzzer-on', flash, t)
        const v = cursorAt(Math.min(P - 0.01, t + 0.08)) - cursorAt(Math.max(0, t - 0.08))
        kit.joystick('joystick', 0, Math.max(-1, Math.min(1, v * 1.6)), 0)
      },
    }
  },

  /* ----- Bras robotisé programmable : PRET (LED verte, joystick → servos), ENREGISTRE (LED jaune
     clignotante, mémo toutes les 0,5 s), REJOUER (LED rouge clignotante, séquence en boucle). ----- */
  'bras-programmable': (kit) => {
    const P = 16
    const live = (tt) => {
      const x = 0.75 * Math.sin((tt * 2 * Math.PI) / 2.4)
      const y = 0.45 * Math.sin((tt * 2 * Math.PI) / 1.6)
      return [x, y]
    }
    return {
      update(time) {
        const t = time % P
        const mode = t < 3.2 ? 'pret' : t < 6.2 ? 'rec' : t < 6.6 ? 'gap' : t < 12.6 ? 'play' : 'pret'
        const recPress = (t >= 3.2 && t < 3.5) || (t >= 6.2 && t < 6.5)
        const playPress = (t >= 6.6 && t < 6.9) || (t >= 12.6 && t < 12.9)
        kit.pressLabel('Enregistrer', 0, recPress ? 1 : 0)
        kit.pressLabel('Rejouer', 1, playPress ? 1 : 0)

        const blink = Math.floor(t / 0.4) % 2 === 0
        if (mode === 'pret') {
          kit.led('led-green', C.green, 1)
          kit.ledOff('led-yellow')
          kit.ledOff('led-red')
        } else if (mode === 'rec') {
          kit.ledOff('led-green')
          if (blink) kit.led('led-yellow', C.yellow, 1)
          else kit.ledOff('led-yellow')
          kit.ledOff('led-red')
        } else if (mode === 'play') {
          kit.ledOff('led-green')
          kit.ledOff('led-yellow')
          if (blink) kit.led('led-red', C.red, 1)
          else kit.ledOff('led-red')
        } else {
          kit.ledOff('led-green')
          kit.ledOff('led-yellow')
          kit.ledOff('led-red')
        }

        let l1 = 'BRAS PRET       '
        let l2 = 'Memo 0/0'
        if (mode === 'pret') {
          const [x, y] = live(t)
          kit.joystick('joystick', 0, x, 0)
          kit.servoLabel('épaule', 0, 0.5 + 0.42 * x)
          kit.servoLabel('pince', 1, 0.5 - 0.35 * y)
          l2 = `X:${Math.round(90 + 75 * x)} Y:${Math.round(90 + 60 * y)}`
        } else if (mode === 'rec') {
          const [x, y] = live(t - 3.2)
          kit.joystick('joystick', 0, x, 0)
          kit.servoLabel('épaule', 0, 0.5 + 0.42 * x)
          kit.servoLabel('pince', 1, 0.5 - 0.35 * y)
          const n = Math.min(20, Math.floor((t - 3.2) / 0.5) + 1)
          l1 = 'ENREGISTRE      '
          l2 = `Memo ${n}/20`
        } else if (mode === 'play') {
          const [x, y] = live((t - 6.6) % 3.0)
          kit.joystick('joystick', 0, 0, 0)
          kit.servoLabel('épaule', 0, 0.5 + 0.42 * x)
          kit.servoLabel('pince', 1, 0.5 - 0.35 * y)
          l1 = 'REJOUER         '
          l2 = `Sequence ${Math.floor((t - 6.6) / 0.5) % 6}/6`
        } else {
          kit.joystick('joystick', 0, 0, 0)
          l2 = 'Memo 6/6'
        }
        kit.lcd([l1, l2])
        const beep = [3.2, 6.2, 6.6, 12.6].some((s) => t >= s && t < s + 0.12)
        kit.buzzer('buzzer-on', beep, t)
      },
    }
  },
}

/* ---------- Assemblage du kit et cycle de vie de la démo ---------- */

function disposeTree(node) {
  const geos = new Set()
  const mats = new Set()
  node.traverse((o) => {
    if (!o.isMesh && !o.isLine && !o.isSprite) return
    if (o.geometry) geos.add(o.geometry)
    const list = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of list) if (m && !(m.userData && m.userData.shared)) mats.add(m)
  })
  for (const g of geos) g.dispose?.()
  for (const m of mats) m.dispose?.()
}

// `opts` : { projectId, scene, software, lcd: { texture, defaultLines, kind } | null,
//            leds: [{ id, getObj }], parts: [{ id, obj, pos, rot, label }] }
export function createDemo(opts) {
  const { projectId, scene, lcd, leds = [], parts = [] } = opts
  const recipe = RECIPES[projectId]
  if (!recipe) return null

  const root = new THREE.Group()
  root.name = 'scene-demo'
  scene.add(root)

  const resetters = []
  const owned = []
  const ledCtrls = new Map()
  const partCtrls = new Map()
  const fx = new Map()
  const lcdCtrl = makeLcdController(lcd)
  if (lcdCtrl) resetters.push(() => lcdCtrl.reset())

  const findParts = (id) => parts.filter((p) => p.id === id)
  function partAt(id, index = 0) {
    return findParts(id)[index] || null
  }
  function partByLabel(id, label, fallbackIndex) {
    const list = findParts(id)
    return list.find((p) => p.label && p.label.includes(label)) || list[fallbackIndex] || null
  }
  function ledCtrl(id) {
    let c = ledCtrls.get(id)
    if (!c) {
      const def = leds.find((l) => l.id === id)
      if (!def) return null
      c = makeLedController(def.getObj, id === 'led-rgb' ? 'rgb' : 'plain')
      ledCtrls.set(id, c)
      resetters.push(() => c.restore())
    }
    return c
  }

  const kit = {
    addActor(obj, pos, rotY = 0) {
      root.add(obj)
      if (pos) obj.position.set(pos[0], pos[1], pos[2])
      obj.rotation.y = rotY
      owned.push(obj)
      return obj
    },
    pos(id, index = 0) {
      const p = partAt(id, index)
      return p ? [p.obj.position.x, p.obj.position.y, p.obj.position.z] : [0, 0, 0]
    },
    led(id, hex, level = 1) {
      ledCtrl(id)?.set(hex, level)
    },
    ledOff(id) {
      ledCtrl(id)?.set(0x000000, 0)
    },
    lcd(lines) {
      lcdCtrl?.set(lines)
    },
    seg(id, text) {
      let c = partCtrls.get(`seg:${id}`)
      if (!c) {
        const p = partAt(id)
        if (!p) return
        c = makeSegController(p)
        if (!c) return
        partCtrls.set(`seg:${id}`, c)
        resetters.push(() => c.restore())
      }
      c.set(text)
    },
    press(id, index, v) {
      const p = partAt(id, index)
      if (!p) return
      p.obj.scale.y = 1 - 0.075 * clamp01(v)
      if (!p._pressReset) {
        p._pressReset = true
        resetters.push(() => {
          p.obj.scale.y = 1
        })
      }
    },
    pressLabel(label, fallbackIndex, v) {
      const p = partByLabel('button', label, fallbackIndex)
      if (!p) return
      p.obj.scale.y = 1 - 0.075 * clamp01(v)
      if (!p._pressReset) {
        p._pressReset = true
        resetters.push(() => {
          p.obj.scale.y = 1
        })
      }
    },
    servo(id, index, angle01) {
      const key = `servo:${id}:${index}`
      let s = partCtrls.get(key)
      const target = clamp01(angle01)
      if (!s) {
        const p = partAt(id, index)
        const horn = p && (p.obj.userData.hornPivot || p.obj.children.find((c) => c.isGroup))
        if (!horn) return
        s = { horn, base: horn.rotation.clone(), shown: target }
        partCtrls.set(key, s)
        resetters.push(() => horn.rotation.copy(s.base))
      }
      // Le bras pivote de façon continue (lissage exponentiel, τ = 0,09 s) au lieu de sauter.
      const k = 1 - Math.exp(-frameDt / 0.09)
      s.shown += (target - s.shown) * k
      if (Math.abs(target - s.shown) < 0.002) s.shown = target
      s.horn.rotation.y = s.base.y + (s.shown - 0.5) * 2.3
    },
    servoLabel(label, fallbackIndex, angle01) {
      const list = findParts('servo')
      const p = partByLabel('servo', label, fallbackIndex)
      const index = list.indexOf(p)
      if (index >= 0) kit.servo('servo', index, angle01)
    },
    joystick(id, index, x, y) {
      const key = `joy:${id}:${index}`
      let s = partCtrls.get(key)
      if (!s) {
        const p = partAt(id, index)
        const stick = p && (p.obj.userData.stickPivot || p.obj.children.find((c) => c.isGroup))
        if (!stick) return
        s = { stick, base: stick.rotation.clone() }
        partCtrls.set(key, s)
        resetters.push(() => stick.rotation.copy(s.base))
      }
      const tx = Math.max(-1, Math.min(1, x))
      const ty = Math.max(-1, Math.min(1, y))
      s.stick.rotation.z = s.base.z - tx * 0.28
      s.stick.rotation.x = s.base.x + ty * 0.28
    },
    motor(id, index, speed, t) {
      const key = `motor:${id}:${index}`
      let s = partCtrls.get(key)
      if (!s) {
        const p = partAt(id, index)
        const prop = p && (p.obj.userData.propPivot || p.obj.children.find((c) => c.isGroup))
        if (!prop) return
        s = { prop, base: prop.rotation.clone(), angle: 0 }
        partCtrls.set(key, s)
        resetters.push(() => prop.rotation.copy(s.base))
      }
      // Intègre la vitesse : l'hélice ne saute plus quand la consigne change.
      s.angle += (Number(speed) || 0) * frameDt * 24
      s.prop.rotation.z = s.base.z + s.angle
    },
    relay(id, index, on) {
      const key = `relay:${id}:${index}`
      let s = partCtrls.get(key)
      if (!s) {
        const p = partAt(id, index)
        if (!p) return
        let ledMat = null
        const cloneMat = (m) => {
          let mat = m.material
          if (mat.userData && mat.userData.shared) {
            mat = mat.clone()
            mat.userData = { ...(m.material.userData || {}), shared: false }
            m.material = mat
          }
          return mat
        }
        const namedLed = p.obj.getObjectByName('status_led')
        if (namedLed) {
          namedLed.traverse((m) => {
            if (!ledMat && m.isMesh && m.material && m.material.emissive) ledMat = cloneMat(m)
          })
        }
        if (!ledMat) {
          p.obj.traverse((m) => {
            if (ledMat || !m.isMesh || !m.material || !m.material.emissive) return
            const e = m.material.emissive
            if (e.r + e.g + e.b > 0.05) ledMat = cloneMat(m)
          })
        }
        if (!ledMat) return
        s = { mat: ledMat, base: ledMat.emissiveIntensity ?? 0.8 }
        partCtrls.set(key, s)
        resetters.push(() => {
          s.mat.emissiveIntensity = s.base
        })
      }
      s.mat.emissiveIntensity = on ? 2.6 : 0.12
    },
    remote(id, rz) {
      const key = `remote:${id}`
      let s = partCtrls.get(key)
      if (!s) {
        const p = partAt(id)
        if (!p) return
        let remote = p.obj.userData.remotePivot || null
        if (!remote) {
          const groups = p.obj.children.filter((c) => c.isGroup)
          const cand = groups[groups.length - 1]
          if (cand && cand !== groups[0]) remote = cand
        }
        if (!remote) return
        s = { remote, base: remote.rotation.clone() }
        partCtrls.set(key, s)
        resetters.push(() => remote.rotation.copy(s.base))
      }
      s.remote.rotation.z = s.base.z + rz
    },
    buzzer(id, active, t, index = 0, color = 0xf08a24) {
      const key = `buzzer:${id}:${index}`
      let f = fx.get(key)
      if (!f) {
        const p = partAt(id, index)
        if (!p) return
        f = makeBuzzerFx(p, root, color)
        fx.set(key, f)
      }
      f.set(Boolean(active), t)
    },
    sonar(id, active, t, index = 0) {
      const key = `sonar:${id}:${index}`
      let f = fx.get(key)
      if (!f) {
        const p = partAt(id, index)
        if (!p) return
        f = makeSonarFx(p, root)
        fx.set(key, f)
      }
      f.set(Boolean(active), t)
    },
  }

  const rig = recipe(kit)
  if (!rig) {
    scene.remove(root)
    return null
  }
  let t = 0
  let active = true
  try {
    rig.update(0)
  } catch {
    /* une recette ne doit jamais casser la scène */
  }

  return {
    get active() {
      return active
    },
    update(dt) {
      if (!active) return
      const step = Math.min(0.3, Math.max(0, dt))
      t += step
      frameDt = Math.max(0.001, Math.min(0.2, step))
      try {
        rig.update(t)
      } catch {
        /* ignoré : la scène continue de s'afficher */
      }
    },
    stop() {
      if (!active) return
      active = false
      for (const r of resetters) {
        try {
          r()
        } catch {
          /* ignoré */
        }
      }
      for (const f of fx.values()) {
        root.remove(f.group)
        disposeTree(f.group)
      }
      fx.clear()
      for (const c of ledCtrls.values()) {
        try {
          c.dispose()
        } catch {
          /* ignoré */
        }
      }
      for (const p of parts) p._pressReset = false
      for (const o of owned) root.remove(o)
      owned.length = 0
      disposeTree(root)
      scene.remove(root)
    },
  }
}
