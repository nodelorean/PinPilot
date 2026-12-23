// Compile tous les scripts sculta (scripts/sculta/*.sculta) en GLB étanches (public/models/sculta/*.glb).
// Enforce --strict --scene (étanchéité manifold stricte), contrôle le code retour 0 et affiche la
// taille en octets ainsi que les dimensions glTF Y-up vérifiées de chaque modèle exporté.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const srcDir = path.join(root, 'scripts/sculta')
const outDir = path.join(root, 'public/models/sculta')
const scultaBin = path.join(root, 'node_modules/.bin/sculta')

const EXPECTED = ['dupont-housing', 'hc-sr04', 'dht11', 'potentiometer', 'kit-chassis', 'servo-sg90', 'relay-5v', 'joystick-ky023', 'motor-dc', 'tactile-button', 'buzzer-active', 'buzzer-passive', 'ldr-gl5528', 'ir-vs1838b', 'ic-dip16']

fs.mkdirSync(outDir, { recursive: true })

function inspectGlb(filePath) {
  const buf = fs.readFileSync(filePath)
  if (buf.byteLength < 20 || buf.readUInt32LE(0) !== 0x46546c67) {
    throw new Error(`GLB invalide : ${filePath}`)
  }
  const jsonLen = buf.readUInt32LE(12)
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  const meshes = gltf.meshes || []
  const accessors = gltf.accessors || []
  const nodeNames = (gltf.nodes || []).map((n) => n.name).filter(Boolean)
  const matNames = (gltf.materials || []).map((m) => m.name).filter(Boolean)
  for (const mesh of meshes) {
    for (const prim of mesh.primitives || []) {
      const posIdx = prim.attributes?.POSITION
      if (posIdx === undefined) continue
      const acc = accessors[posIdx]
      if (!acc?.min || !acc?.max) continue
      for (let i = 0; i < 3; i++) {
        if (acc.min[i] < min[i]) min[i] = acc.min[i]
        if (acc.max[i] > max[i]) max[i] = acc.max[i]
      }
    }
  }
  const toMm = (v) => v.map((n) => +(n * 1000).toFixed(2))
  const toUnits = (v) => v.map((n) => +(n * 50).toFixed(3))
  const sizeM = max.map((v, i) => v - min[i])
  return {
    bytes: buf.byteLength,
    nodes: nodeNames,
    materials: matNames,
    minMm: toMm(min),
    maxMm: toMm(max),
    sizeMm: toMm(sizeM),
    sizeUnits: toUnits(sizeM),
  }
}

let failed = false
const summary = []

for (const name of EXPECTED) {
  const srcFile = path.join(srcDir, `${name}.sculta`)
  const outFile = path.join(outDir, `${name}.glb`)
  if (!fs.existsSync(srcFile)) {
    console.error(`[FAIL] Fichier source manquant : ${srcFile}`)
    failed = true
    continue
  }
  process.stdout.write(`→ Building ${name}.glb ... `)
  try {
    const stdout = execFileSync(scultaBin, ['eval', '--strict', '--scene', '--out', outFile, srcFile], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    if (stdout.includes('WT=FAIL') || stdout.includes('WT=open')) {
      throw new Error(`Manifold non étanche détecté :\n${stdout}`)
    }
    const info = inspectGlb(outFile)
    console.log(`OK (${info.bytes} o)`)
    console.log(`  dims (mm, Y-up): ${info.sizeMm.join(' × ')} | bbox Y:[${info.minMm[1]}, ${info.maxMm[1]}] Z:[${info.minMm[2]}, ${info.maxMm[2]}]`)
    console.log(`  dims (scène 1u=20mm): ${info.sizeUnits.join(' × ')} | nodes: ${info.nodes.join(', ')} | mats: ${info.materials.join(', ')}`)
    const wtLines = stdout.split('\n').filter((l) => l.startsWith('- '))
    for (const l of wtLines) console.log(`  ${l}`)
    summary.push({ name, ...info })
  } catch (err) {
    failed = true
    console.log('FAIL')
    if (err.stdout) console.error(err.stdout)
    if (err.stderr) console.error(err.stderr)
    else console.error(err.message)
  }
}

if (failed) {
  console.error('\nÉchec de la compilation sculta --strict.')
  process.exit(1)
}

console.log(`\nSuccès : ${summary.length}/${EXPECTED.length} modèles GLB étanches générés dans public/models/sculta/.`)
