// Précompilation des shaders d'une scène avant son premier rendu.
//
// renderer.compileAsync() lie les programmes en parallèle (KHR_parallel_shader_compile) puis attend
// qu'ils soient prêts sans immobiliser le fil principal : la première image ne paie plus la
// compilation complète des matériaux PBR (souvent 0,5 à 1 s sur Windows/ANGLE).
// Le passage d'ombres utilise son propre matériau (MeshDepthMaterial, face arrière) : il est
// compilé en même temps grâce à un petit maillage temporaire, retiré aussitôt après.
import * as THREE from 'three'
import { isLowPower } from './low-power.js'

const warmGeometry = new THREE.BoxGeometry(0.01, 0.01, 0.01)
const warmDepthBack = new THREE.MeshDepthMaterial({ side: THREE.BackSide })
const warmDepthDouble = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })

export async function precompileScene(renderer, scene, camera) {
  // Rendu logiciel : compileAsync et la réflexion des uniformes n'apportent pas de gain mesurable
  // en SwiftShader et allongent l'attente avant la première image.
  if (isLowPower()) return
  const warm = new THREE.Group()
  warm.name = '__precompile'
  warm.add(new THREE.Mesh(warmGeometry, warmDepthBack), new THREE.Mesh(warmGeometry, warmDepthDouble))
  scene.add(warm)
  try {
    if (typeof renderer.compileAsync === 'function') await renderer.compileAsync(scene, camera)
    else renderer.compile(scene, camera)
  } catch {
    /* la compilation reste facultative : le premier rendu compilera ce qui manque */
  } finally {
    scene.remove(warm)
  }
  // La première utilisation d'un programme (getUniforms) énumère ses uniformes et attributs :
  // c'est coûteux pour les gros shaders PBR. On le fait ici, un programme par petite tâche,
  // pour que la première image ne porte pas ce coût d'un seul coup.
  try {
    const props = renderer.properties
    if (!props) return
    const seen = new Set()
    const programs = []
    scene.traverse((object) => {
      if (!object.isMesh || !object.material) return
      const mats = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of mats) {
        if (!material) continue
        const mp = props.get(material)
        const program = mp && mp.currentProgram
        if (program && !seen.has(program)) {
          seen.add(program)
          programs.push(program)
        }
      }
    })
    for (const program of programs) {
      try {
        program.getUniforms()
      } catch {
        /* ignoré */
      }
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  } catch {
    /* API interne indisponible : le premier rendu fera la réflexion comme avant */
  }
}
