// Établi / tapis antistatique ESD mat réaliste partagé par les scènes 3D et la visionneuse.
// Texture mate texturée (grain caoutchouc/atelier anthracite chaud, repères métriques discrets
// sans lignes lumineuses) + carte de micro-relief / rugosité (bumpMap / roughnessMap).
import * as THREE from 'three'
import { rng } from './parts3d-common.js'

export const TABLE_PALETTE = {
  light: {
    base: '#ebe5d9',
    mottleWarm: 'rgba(196, 174, 138, 0.03)',
    mottleDark: 'rgba(98, 84, 62, 0.02)',
    fibreLight: 'rgba(255, 255, 250, 0.025)',
    fibreDark: 'rgba(86, 72, 50, 0.018)',
    fine: 'rgba(104, 92, 74, 0.08)',
    major: 'rgba(104, 92, 74, 0.14)',
    mark: 'rgba(140, 102, 68, 0.14)',
    speckLight: '255,252,246',
    speckLightAlpha: 0.015,
    speckDarkRgb: '82,68,48',
    speckDarkAlpha: 0.018,
  },
  dark: {
    // Tapis antistatique / établi d'électronique anthracite mat neutre (sans teinte néon bleue)
    base: '#16191f',
    mottleWarm: 'rgba(46, 52, 64, 0.14)',
    mottleDark: 'rgba(8, 10, 14, 0.24)',
    fibreLight: 'rgba(210, 216, 226, 0.016)',
    fibreDark: 'rgba(6, 8, 11, 0.14)',
    fine: 'rgba(255, 255, 255, 0.022)',
    major: 'rgba(255, 255, 255, 0.042)',
    mark: 'rgba(255, 255, 255, 0.07)',
    speckLight: '220,226,236',
    speckLightAlpha: 0.016,
    speckDarkRgb: '6,8,12',
    speckDarkAlpha: 0.12,
  },
}

export function paintTableTexture(ctx, W, H, p) {
  ctx.fillStyle = p.base
  ctx.fillRect(0, 0, W, H)
  const rnd = rng(5)

  // Variations subtiles de densité de surface d'établi
  for (let i = 0; i < 28; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = 42 + rnd() * 96
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, rnd() > 0.5 ? p.mottleWarm : p.mottleDark)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Micro-veinage horizontal très doux (aspect bois sombre / tapis laminé mat)
  ctx.lineWidth = 1
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const len = 8 + rnd() * 26
    ctx.strokeStyle = rnd() > 0.5 ? p.fibreLight : p.fibreDark
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y + (rnd() - 0.5) * 1.4)
    ctx.stroke()
  }

  // Micro-grain mat antistatique
  for (let i = 0; i < 11000; i++) {
    const light = rnd() > 0.5
    ctx.fillStyle = light
      ? `rgba(${p.speckLight},${p.speckLightAlpha * (0.4 + rnd())})`
      : `rgba(${p.speckDarkRgb},${p.speckDarkAlpha * (0.4 + rnd())})`
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.8, 1 + rnd() * 1.8)
  }

  // Repères métriques d'établi très discrets (non lumineux)
  ctx.strokeStyle = p.fine
  ctx.lineWidth = 0.8
  for (let i = 1; i < 8; i += 2) {
    const q = (i / 8) * W
    ctx.beginPath()
    ctx.moveTo(q, 0)
    ctx.lineTo(q, H)
    ctx.moveTo(0, q)
    ctx.lineTo(W, q)
    ctx.stroke()
  }

  ctx.strokeStyle = p.major
  ctx.lineWidth = 1.0
  for (let i = 0; i <= 4; i++) {
    const q = (i / 4) * W
    ctx.beginPath()
    ctx.moveTo(q, 0)
    ctx.lineTo(q, H)
    ctx.moveTo(0, q)
    ctx.lineTo(W, q)
    ctx.stroke()
  }

  ctx.strokeStyle = p.mark
  ctx.lineWidth = 1.2
  for (let ix = 0; ix <= 4; ix++) {
    for (let iy = 0; iy <= 4; iy++) {
      const x = (ix / 4) * W
      const y = (iy / 4) * H
      ctx.beginPath()
      ctx.moveTo(x - 4, y)
      ctx.lineTo(x + 4, y)
      ctx.moveTo(x, y - 4)
      ctx.lineTo(x, y + 4)
      ctx.stroke()
    }
  }
}

function makeTableTexture(palette) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  paintTableTexture(ctx, 512, 512, palette)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(11, 7.5)
  return tex
}

export function tableTexture() {
  return makeTableTexture(TABLE_PALETTE.light)
}

export function tableTextureDark() {
  return makeTableTexture(TABLE_PALETTE.dark)
}

// Carte de micro-relief et de rugosité élevée (valeurs 210..250 -> roughness ~ 0.85..0.96)
export function tableBumpTexture() {
  const W = 256
  const H = 256
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, H)
  const rnd = rng(31)
  for (let i = 0; i < W * H; i++) {
    const v = 212 + Math.floor(rnd() * 40)
    img.data[i * 4] = v
    img.data[i * 4 + 1] = v
    img.data[i * 4 + 2] = v
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(22, 15)
  return tex
}
