// Génère src/wire-routes.generated.js : les tracés des fils des 14 guides génériques,
// calculés et validés hors ligne par le routeur de src/guide-scenes.js.
//
// Pourquoi un fichier généré : le routage sans contact (A* sur 3 couches basses, plusieurs
// passes) coûte jusqu'à ~1,5 s par guide ; le calcul en direct au démarrage d'une scène
// bloquerait la première image. Les tracés sont donc figés ici, puis relus instantanément par
// buildProjectScene (empreinte from/to/step/color vérifiée à l'exécution ; si un guide change,
// le routeur en direct reprend la main automatiquement). Les fils « souples » (derniers
// recours posés sans tracé sans-contact) sont listés dans table.soft.
//
// Les tracés sont des polylignes orthogonales à plat (fils droits, virages arrondis, faisceaux
// parallèles, couches basses 0,34 / 0,47 / 0,60) : pas d'affaissement caténaire.
//
// Usage : node scripts/generate-wire-routes.mjs
// Vérification derrière : node scripts/audit-wires.mjs --check
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const mod = (p) => import(pathToFileURL(path.join(root, p)).href)

const { catalogGuides } = await mod('src/guides.js')
const { buildProjectScene } = await mod('src/guide-scenes.js')

const table = {}
const t0 = Date.now()
for (const g of catalogGuides) {
  const s = Date.now()
  const plan = buildProjectScene(g.id, g.steps, { live: true })
  if (!plan.parts.length) continue
  const keys = []
  const routes = []
  for (const w of plan.wires) {
    keys.push([w.from, w.to, w.step, w.color])
    routes.push(w.points.map((p) => p.map((v) => Math.round(v * 1000) / 1000)))
  }
  const soft = plan.routeInfo && plan.routeInfo.softWires ? plan.routeInfo.softWires.map((w) => w.i) : []
  table[g.id] = { keys, routes, soft }
  console.log(`${g.id.padEnd(20)} ${String(routes.length).padStart(2)} fils  soft=${soft.length}  ${((Date.now() - s) / 1000).toFixed(1)} s`)
}

const header = `// Généré par scripts/generate-wire-routes.mjs — ne pas modifier à la main.
// Routes pré-calculées des fils des 14 guides génériques (polylignes orthogonales à plat,
// virages arrondis, 3 couches basses), vérifiées par scripts/audit-wires.mjs. Chaque entrée
// est vérifiée par empreinte [from, to, step, color] à l'exécution ; si un guide change, le
// routeur en direct reprend la main. soft = index des fils posés en dernier recours.
`
const out = `${header}export const wireRoutes = ${JSON.stringify(table)}\n`
fs.writeFileSync(path.join(root, 'src', 'wire-routes.generated.js'), out)
console.log(`Écrit src/wire-routes.generated.js (${(out.length / 1024).toFixed(0)} Ko) en ${((Date.now() - t0) / 1000).toFixed(1)} s`)
