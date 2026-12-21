// Tapis de travail 3D partagé par les deux scènes (station météo et guides génériques).
// Papier texturé (nappes, fibres, grain), quadrillage fin tous les centimètres,
// majeur tous les 2 cm et croix cuivre aux croisements.
// Deux palettes : jour (papier clair) et « atelier de nuit » (encre et repères cuivre).
import * as THREE from 'three'
import { rng } from './parts3d-common.js'

export const TABLE_PALETTE = {
  light: {
    // Papier crème chaud façon planche technique : base unie (#f4efe6, identique au fond de scène),
    // trame beige-gris fine et régulière, repères cuivre très discrets.
    base: '#f4efe6',
    mottleWarm: 'rgba(214, 186, 142, 0.025)',
    mottleDark: 'rgba(112, 92, 62, 0.015)',
    fibreLight: 'rgba(255, 255, 250, 0.03)',
    fibreDark: 'rgba(96, 78, 52, 0.014)',
    fine: 'rgba(116, 100, 78, 0.11)',
    major: 'rgba(116, 100, 78, 0.19)',
    mark: 'rgba(190, 92, 48, 0.16)',
    speckLight: 0.01,
    speckDark: 0.01,
    speckDarkRgb: '96,78,54',
  },
  dark: {
    base: '#13201a',
    mottleWarm: 'rgba(236, 160, 104, 0.075)',
    mottleDark: 'rgba(0, 0, 0, 0.3)',
    fibreLight: 'rgba(188, 222, 204, 0.06)',
    fibreDark: 'rgba(0, 0, 0, 0.18)',
    fine: 'rgba(196, 224, 210, 0.06)',
    major: 'rgba(206, 232, 218, 0.14)',
    mark: 'rgba(240, 158, 108, 0.5)',
    speckLight: 0.05,
    speckDark: 0.16,
    speckDarkRgb: '0,0,0',
  },
}

export function paintTableTexture(ctx, W, H, p) {
  ctx.fillStyle = p.base
  ctx.fillRect(0, 0, W, H)
  const rnd = rng(5)
  // Nappes de matière : grandes taches douces qui cassent l'aplat.
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = 36 + rnd() * 90
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, rnd() > 0.5 ? p.mottleWarm : p.mottleDark)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Fibres de papier : traits courts dans le sens du grain.
  ctx.lineWidth = 1
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const len = 4 + rnd() * 16
    ctx.strokeStyle = rnd() > 0.5 ? p.fibreLight : p.fibreDark
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y + (rnd() - 0.5) * 3)
    ctx.stroke()
  }
  // Grain fin : mouchetures claires et sombres.
  for (let i = 0; i < 9000; i++) {
    const light = rnd() > 0.5
    ctx.fillStyle = light
      ? `rgba(255,253,247,${p.speckLight * (0.5 + rnd())})`
      : `rgba(${p.speckDarkRgb},${p.speckDark * (0.4 + rnd())})`
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 1 + rnd() * 2.5)
  }
  // Quadrillage : fin (1 cm) puis majeur (2 cm).
  ctx.strokeStyle = p.fine
  ctx.lineWidth = 1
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
  ctx.lineWidth = 1.6
  for (let i = 0; i <= 4; i++) {
    const q = (i / 4) * W
    ctx.beginPath()
    ctx.moveTo(q, 0)
    ctx.lineTo(q, H)
    ctx.moveTo(0, q)
    ctx.lineTo(W, q)
    ctx.stroke()
  }
  // Croix de repérage cuivre, comme sur un tapis de découpe.
  ctx.strokeStyle = p.mark
  ctx.lineWidth = 2.2
  for (let ix = 0; ix <= 4; ix++) {
    for (let iy = 0; iy <= 4; iy++) {
      const x = (ix / 4) * W
      const y = (iy / 4) * H
      ctx.beginPath()
      ctx.moveTo(x - 6, y)
      ctx.lineTo(x + 6, y)
      ctx.moveTo(x, y - 6)
      ctx.lineTo(x, y + 6)
      ctx.stroke()
    }
  }
}

function makeTableTexture(palette) {
  const canvas = document.createElement('canvas')
  // 1024 px (dessin à l'échelle 2 du motif 512) : trame et grain nets même en gros plan.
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

// Tapis « jour » : papier clair quadrillé.
export function tableTexture() {
  return makeTableTexture(TABLE_PALETTE.light)
}

// Tapis « atelier de nuit » : même trame, palette encre et repères cuivre.
export function tableTextureDark() {
  return makeTableTexture(TABLE_PALETTE.dark)
}
