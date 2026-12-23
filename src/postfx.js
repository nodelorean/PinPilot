// Post-traitement 3D léger (FXAA anti-aliasing + léger bloom sur les LED).
// Utilise EffectComposer -> RenderPass -> UnrealBloomPass (optionnel) -> OutputPass -> FXAAShader.
// Sur GPU logiciel / faible puissance, bascule automatiquement sur renderer.render() direct (0 surcoût).
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

export function createPostFx({
  renderer,
  scene,
  camera,
  bloom = false,
  bloomStrength = 0.24,
  bloomRadius = 0.35,
  bloomThreshold = 0.92,
  disabled = false,
} = {}) {
  if (disabled || !renderer || !scene || !camera) {
    return {
      render() {
        renderer.render(scene, camera)
      },
      resize() {},
      dispose() {},
    }
  }

  let composer = null
  let bloomPass = null
  let fxaaPass = null
  let rt = null

  try {
    const size = renderer.getSize(new THREE.Vector2())
    const pr = renderer.getPixelRatio() || 1
    const w = Math.max(1, Math.round(size.x))
    const h = Math.max(1, Math.round(size.y))

    rt = new THREE.WebGLRenderTarget(Math.round(w * pr), Math.round(h * pr), {
      type: THREE.HalfFloatType,
      samples: renderer.capabilities.isWebGL2 ? 4 : 0,
    })

    composer = new EffectComposer(renderer, rt)
    composer.setPixelRatio(pr)
    composer.setSize(w, h)

    composer.addPass(new RenderPass(scene, camera))

    if (bloom) {
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), bloomStrength, bloomRadius, bloomThreshold)
      composer.addPass(bloomPass)
    }

    composer.addPass(new OutputPass())

    fxaaPass = new ShaderPass(FXAAShader)
    fxaaPass.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr))
    composer.addPass(fxaaPass)
  } catch {
    composer = null
  }

  return {
    render() {
      if (composer) {
        composer.render()
      } else {
        renderer.render(scene, camera)
      }
    },
    resize(w, h) {
      if (!composer || !w || !h) return
      const pr = renderer.getPixelRatio() || 1
      composer.setPixelRatio(pr)
      composer.setSize(w, h)
      if (bloomPass) bloomPass.resolution.set(w, h)
      if (fxaaPass) fxaaPass.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr))
    },
    dispose() {
      if (composer) composer.dispose()
      if (rt) rt.dispose()
      composer = null
      rt = null
    },
  }
}
