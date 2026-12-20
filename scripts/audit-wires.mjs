// Agent de vérification du câblage 3D de tous les guides du catalogue.
// Il rejoue le routage de chaque guide (buildProjectScene), échantillonne chaque fil le long de
// sa courbe réelle (Catmull-Rom centripète, la même que la scène) et signale :
//   - collisions   : un fil passe dans une pièce (Arduino, breadboard, LCD, barrette du LCD, composant) ;
//   - contacts     : deux fils se touchent ou se croisent de trop près (< 2 × rayon du fil) ;
//   - superpositions : deux fils de même hauteur se chevauchent sur une longueur notable ;
//   - croisements  : deux fils à la même hauteur se coupent (vue de dessus) ;
//   - non résolus  : extrémités de fil que le résolveur n'a pas su reconnaître.
// Les jonctions (deux fils qui arrivent sur la même broche) sont comptées à part : ce ne sont
// pas des défauts. Les 0,16 premiers et derniers centimètres de chaque fil sont ignorés près
// des pièces (le fil entre dans la broche).
//
// Usage :
//   node scripts/audit-wires.mjs                  tableau récapitulatif de tous les guides
//   node scripts/audit-wires.mjs --guide=compteur  détail des paires en défaut d'un guide
//   node scripts/audit-wires.mjs --json           résultat complet au format JSON
//   node scripts/audit-wires.mjs --check          code de sortie 1 s'il reste une collision,
//                                                 une superposition ou un fil non résolu
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const mod = (p) => import(pathToFileURL(path.join(root, p)).href)

const args = process.argv.slice(2)
const json = args.includes('--json')
const check = args.includes('--check')
const only = args.find((a) => a.startsWith('--guide='))?.slice(8) || null

const { catalogGuides } = await mod('src/guides.js')
const { buildProjectScene, pieceBoxes, LCD_BOXES } = await mod('src/guide-scenes.js')
const THREE = await import(pathToFileURL(path.join(root, 'node_modules/three/build/three.module.js')).href)

const WIRE_R = 0.055 // rayon d'un fil dans la scène (scene3d-generic.js)
const TOUCH = 2 * WIRE_R - 0.003 // deux tubes se touchent sous 2 × rayon
const CLOSE = 0.17 // distance « à surveiller » (proche sans toucher)
const END = 0.17 // zone d'extrémité ignorée pour les contacts entre fils
const PAD = WIRE_R * 0.75 // marge de collision fil / pièce (le fil frôle la paroi)
const STEP = 0.035 // pas d'échantillonnage des courbes

// Boîtes 3D monde des pièces. Le LCD et sa barrette porteuse viennent de guide-scenes.js
// (LCD_BOXES, les mêmes que le routeur) ; les autres pièces sont projetées par pieceBoxes
// (mêmes boîtes que le routeur).
function worldBoxes(plan) {
  const out = []
  if (plan.lcd) out.push(...LCD_BOXES)
  for (const part of plan.parts) out.push(...pieceBoxes(part))
  return out
}

// Échantillonnage de la courbe réelle du fil (même type de courbe que scene3d-generic.js).
function samples(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5)
  const len = curve.getLength()
  return { pts: curve.getSpacedPoints(Math.max(4, Math.ceil(len / STEP))), len }
}

function segDist2(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0
  const dz = z1 - z0
  const l2 = dx * dx + dz * dz
  let t = l2 > 1e-12 ? ((px - x0) * dx + (pz - z0) * dz) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t))
}

function segSegDist2D(ax, az, bx, bz, cx, cz, dx, dz) {
  let best = Infinity
  for (let t = 0; t <= 1.0001; t += 0.1) best = Math.min(best, segDist2(ax + (bx - ax) * t, az + (bz - az) * t, cx, cz, dx, dz))
  return best
}

function segmentsCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px)
  return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < -1e-9 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < -1e-9
}

// Écart minimal entre deux boîtes englobantes 3D (0 si elles se touchent ou se recouvrent).
function boxGap(a, b) {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1)
  const dy = Math.max(0, a.y0 - b.y1, b.y0 - a.y1)
  const dz = Math.max(0, a.z0 - b.z1, b.z0 - a.z1)
  return Math.hypot(dx, dy, dz)
}

function auditGuide(g) {
  const plan = buildProjectScene(g.id, g.steps)
  const base = { id: g.id, title: g.title, wires: plan.wires.length, unresolved: plan.unresolved.length }
  if (!plan.parts.length) return { ...base, missingLayout: true }
  const boxes = worldBoxes(plan)
  // Préparation de chaque fil : points de la courbe réelle, zone d'extrémité, milieu, segments
  // quasi horizontaux (superpositions et croisements) et boîte englobante.
  const ws = plan.wires.map((w, i) => {
    const s = samples(w.points)
    const a = w.points[0]
    const b = w.points[w.points.length - 1]
    const isEnd = (p) => Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) < END || Math.hypot(p.x - b[0], p.y - b[1], p.z - b[2]) < END
    const mid = s.pts.filter((p) => !isEnd(p))
    const hsegs = []
    for (let k = 1; k < s.pts.length; k++) {
      const p = s.pts[k - 1]
      const q = s.pts[k]
      if (isEnd(p) || isEnd(q)) continue
      if (Math.abs(p.y - q.y) > 0.03) continue
      hsegs.push([p, q])
    }
    const bb = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
    for (const p of s.pts) {
      bb.x0 = Math.min(bb.x0, p.x)
      bb.x1 = Math.max(bb.x1, p.x)
      bb.y0 = Math.min(bb.y0, p.y)
      bb.y1 = Math.max(bb.y1, p.y)
      bb.z0 = Math.min(bb.z0, p.z)
      bb.z1 = Math.max(bb.z1, p.z)
    }
    return { ...w, i, ...s, mid, hsegs, bb }
  })
  const info = { ...base, layoutParts: plan.parts.length, soft: plan.routeInfo?.soft ?? 0, layers: plan.routeInfo?.layers ?? [] }
  if (json) info.unresolvedList = plan.unresolved

  // 1. Collisions fil / pièce, hors zone d'extrémité (le fil entre dans sa broche).
  const collisions = []
  const byWire = new Map() // i → { coll, touch, over, cross, partners }
  const slot = (i) => {
    if (!byWire.has(i)) byWire.set(i, { coll: 0, touch: 0, over: 0, cross: 0, partners: [] })
    return byWire.get(i)
  }
  for (const w of ws) {
    const a = w.points[0]
    const b = w.points[w.points.length - 1]
    for (const p of w.pts) {
      if (Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) < 0.16) continue
      if (Math.hypot(p.x - b[0], p.y - b[1], p.z - b[2]) < 0.16) continue
      for (const box of boxes) {
        if (p.x > box.x0 - PAD && p.x < box.x1 + PAD && p.y > box.y0 - PAD && p.y < box.y1 + PAD && p.z > box.z0 - PAD && p.z < box.z1 + PAD) {
          collisions.push({ wire: w.i, from: w.from, to: w.to, part: box.key, at: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)] })
          slot(w.i).coll++
          break
        }
      }
    }
  }
  info.collisions = collisions.length
  info.collisionList = collisions

  // 2. Paires de fils : contact, proximité, superposition de même hauteur, croisement à la même hauteur.
  let touch = 0
  let close = 0
  let overlap = 0
  let cross = 0
  let junc = 0
  const pairs = []
  for (let a = 0; a < ws.length; a++) {
    for (let b = a + 1; b < ws.length; b++) {
      const A = ws[a]
      const B = ws[b]
      // Deux fils distants de plus que CLOSE ne peuvent ni se toucher, ni se croiser, ni se superposer.
      if (boxGap(A.bb, B.bb) >= CLOSE) continue
      let minD = Infinity
      let minAll = Infinity
      for (const p of A.pts) {
        for (const q of B.pts) {
          const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2
          if (d < minAll) minAll = d
        }
      }
      minAll = Math.sqrt(minAll)
      for (const p of A.mid) {
        let best = Infinity
        for (const q of B.mid) {
          const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2
          if (d < best) best = d
        }
        if (best < minD) minD = best
      }
      minD = Math.sqrt(minD)
      // Superposition : segments quasi horizontaux à la même hauteur dont l'écart horizontal < 2R.
      let flat = 0
      // Croisement : segments quasi horizontaux à la même hauteur qui se coupent (vue de dessus).
      let sameHeightCross = 0
      for (const [p, q] of A.hsegs) {
        for (const [r, s] of B.hsegs) {
          const dy = Math.abs((p.y + q.y) / 2 - (r.y + s.y) / 2)
          if (dy > 0.06) continue
          if (segSegDist2D(p.x, p.z, q.x, q.z, r.x, r.z, s.x, s.z) < TOUCH - 0.005) flat += STEP
          if (dy <= TOUCH - 0.001 && segmentsCross(p.x, p.z, q.x, q.z, r.x, r.z, s.x, s.z)) sameHeightCross++
        }
      }
      const touched = minD < TOUCH
      if (touched) touch++
      else if (minD < CLOSE) close++
      else if (minAll < TOUCH) junc++
      const overlapped = flat > 0.07
      if (overlapped) overlap++
      if (sameHeightCross > 0) cross++
      if (touched || overlapped || sameHeightCross) {
        const sa = slot(A.i)
        const sb = slot(B.i)
        if (touched) {
          sa.touch++
          sb.touch++
        }
        if (overlapped) {
          sa.over++
          sb.over++
        }
        if (sameHeightCross) {
          sa.cross++
          sb.cross++
        }
        sa.partners.push(B.i + 1)
        sb.partners.push(A.i + 1)
        pairs.push({
          a: A.i + 1,
          b: B.i + 1,
          aL: A.layer,
          bL: B.layer,
          aT: `${A.from} → ${A.to}`,
          bT: `${B.from} → ${B.to}`,
          minD: +minD.toFixed(3),
          overlapLen: +flat.toFixed(2),
          cross: sameHeightCross,
        })
      }
    }
  }
  info.touchPairs = touch
  info.closePairs = close
  info.overlapPairs = overlap
  info.crossSameHeight = cross
  info.junctionPairs = junc
  if (json) info.pairs = pairs
  info.wires_ = ws.map((w) => ({
    n: w.i + 1,
    from: w.from,
    to: w.to,
    layer: w.layer,
    len: +w.len.toFixed(2),
    issues: byWire.get(w.i) || { coll: 0, touch: 0, over: 0, cross: 0, partners: [] },
  }))
  return info
}

const results = []
for (const g of catalogGuides) {
  if (g.id === 'station-meteo') continue // scène dédiée (scene3d.js), fils posés à la main
  if (only && g.id !== only) continue
  results.push(auditGuide(g))
}

if (json) {
  console.log(JSON.stringify(results, null, 1))
} else if (only) {
  const r = results[0]
  if (!r) {
    console.error(`Guide inconnu : ${only}`)
    process.exit(2)
  }
  console.log(`${r.title} (${r.id}) — ${r.wires} fils, ${r.layoutParts} pièces, ${r.soft} fils en mode souple`)
  console.log(`collisions ${r.collisions} · contacts ${r.touchPairs} · superpositions ${r.overlapPairs} · croisements ${r.crossSameHeight} · jonctions ${r.junctionPairs} · non résolus ${r.unresolved}`)
  const bad = r.wires_.filter((w) => w.issues.coll + w.issues.touch + w.issues.over + w.issues.cross > 0)
  for (const w of bad) {
    const it = w.issues
    console.log(`${String(w.n).padStart(3)}. L${w.layer} ${w.from} → ${w.to} : ${it.coll ? `${it.coll} collision(s) ` : ''}${it.touch ? `${it.touch} contact(s) ` : ''}${it.over ? `${it.over} superposition(s) ` : ''}${it.cross ? `${it.cross} croisement(s) ` : ''}`)
  }
  if (r.collisionList?.length) {
    console.log('Collisions :')
    for (const c of r.collisionList) console.log(`  fil ${c.wire + 1} × ${c.part} vers (${c.at.join(', ')}) — ${c.from} → ${c.to}`)
  }
  if (r.pairs?.length) {
    console.log('Paires en défaut (n° des fils) :')
    for (const p of r.pairs.slice(0, 40)) console.log(`  ${p.a} (L${p.aL}) × ${p.b} (L${p.bL}) : écart ${p.minD}, superposition ${p.overlapLen}, croisements ${p.cross}`)
  }
} else {
  const pad = (s, n) => String(s).padEnd(n)
  const num = (s, n) => String(s).padStart(n)
  console.log(pad('guide', 20), num('fils', 4), num('souple', 6), num('nonRes', 6), num('collis', 6), num('contact', 7), num('proche', 6), num('superp', 6), num('croisH', 6), num('jonct', 5))
  for (const r of results) {
    if (r.missingLayout) {
      console.log(pad(r.id, 20), 'PAS DE MISE EN PAGE 3D')
      continue
    }
    console.log(pad(r.id, 20), num(r.wires, 4), num(r.soft, 6), num(r.unresolved, 6), num(r.collisions, 6), num(r.touchPairs, 7), num(r.closePairs, 6), num(r.overlapPairs, 6), num(r.crossSameHeight, 6), num(r.junctionPairs, 5))
  }
  const tot = results
    .filter((r) => !r.missingLayout)
    .reduce(
      (a, r) => ({
        wires: a.wires + r.wires,
        coll: a.coll + r.collisions,
        touch: a.touch + r.touchPairs,
        over: a.over + r.overlapPairs,
        cross: a.cross + r.crossSameHeight,
        junc: a.junc + r.junctionPairs,
        unres: a.unres + r.unresolved,
      }),
      { wires: 0, coll: 0, touch: 0, over: 0, cross: 0, junc: 0, unres: 0 },
    )
  console.log('TOTAL', tot)
}

if (check) {
  const bad = results.filter((r) => !r.missingLayout && (r.collisions > 0 || r.overlapPairs > 0 || r.unresolved > 0))
  if (bad.length) {
    console.error(`\n${bad.length} guide(s) avec collision, superposition ou fil non résolu : ${bad.map((r) => r.id).join(', ')}`)
    process.exit(1)
  }
}
