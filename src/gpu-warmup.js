// Démarrage du processus GPU hors du fil principal + détection du rendu logiciel.
//
// Le tout premier contexte WebGL d'une page peut coûter 200 à 500 ms (démarrage du processus GPU
// et d'ANGLE, surtout sous Windows). Un petit contexte jetable créé dans un Web Worker
// (OffscreenCanvas) amorce ce démarrage sans bloquer l'interface : les contextes créés ensuite
// côté page sont immédiats. Le Worker renvoie aussi le nom du renderer (WEBGL_debug_renderer_info) :
// s'il s'agit d'un rendu logiciel (SwiftShader, llvmpipe, WARP…), le mode « low-power » est activé
// tout de suite, sans créer de contexte jetable sur le fil principal.
import { isLowPower, isSoftwareRendererName, markLowPower } from './low-power.js'

let warmPromise = null

// Confirmation sur le fil principal, uniquement si le Worker n'a pas obtenu de contexte :
// certains navigateurs limitent WebGL dans les Workers alors que la page le permet. Dans ce
// cas seulement, un petit contexte est créé puis libéré aussitôt.
function probeMainWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return { webgl: false, renderer: '' }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : ''
    const lose = gl.getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
    return { webgl: true, renderer }
  } catch {
    return { webgl: false, renderer: '' }
  }
}

// Résout { webgl: boolean|null, renderer: string, software: boolean } (null = inconnu).
export function warmUpGpu() {
  if (warmPromise) return warmPromise
  // Navigateur sans Web Worker / OffscreenCanvas (anciens Safari, WebView) : une seule sonde
  // sur la page, sans three.js, pour détecter quand même le rendu logiciel ou l'absence de WebGL.
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    const main = typeof document !== 'undefined' ? probeMainWebGL() : { webgl: null, renderer: '' }
    const software = main.webgl === true && isSoftwareRendererName(main.renderer)
    if (software) markLowPower('renderer')
    else if (main.webgl === false) markLowPower('no-webgl')
    warmPromise = Promise.resolve({ webgl: main.webgl, renderer: main.renderer, software })
    return warmPromise
  }
  warmPromise = new Promise((resolve) => {
    let worker = null
    let url = ''
    let settled = false
    let timer = 0
    const finish = (info) => {
      if (settled) return
      settled = true
      if (timer) window.clearTimeout(timer)
      try {
        if (worker) worker.terminate()
      } catch {
        /* ignoré */
      }
      try {
        if (url) URL.revokeObjectURL(url)
      } catch {
        /* ignoré */
      }
      let webgl = info && typeof info.webgl === 'boolean' ? info.webgl : null
      let renderer = info && typeof info.renderer === 'string' ? info.renderer : ''
      if (webgl !== true) {
        // Le Worker n'a pas obtenu de contexte (WebGL limité dans les Workers, erreur ou délai
        // dépassé) : on vérifie sur la page avant de conclure.
        const main = probeMainWebGL()
        webgl = main.webgl
        if (main.renderer) renderer = main.renderer
      }
      const software = webgl === true && isSoftwareRendererName(renderer)
      if (software) markLowPower('renderer')
      else if (webgl === false) markLowPower('no-webgl')
      resolve({ webgl, renderer, software })
    }
    try {
      // Le Worker crée le contexte, lit le renderer, le libère puis répond.
      const src =
        'self.onmessage=function(){var info={webgl:null,renderer:""};try{var c=new OffscreenCanvas(32,32);var gl=c.getContext("webgl2")||c.getContext("webgl");if(gl){info.webgl=true;try{var ext=gl.getExtension("WEBGL_debug_renderer_info");if(ext)info.renderer=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||"")}catch(e){}try{var lose=gl.getExtension("WEBGL_lose_context");if(lose)lose.loseContext()}catch(e){}}else{info.webgl=false}}catch(e){}try{self.postMessage(info)}catch(e){}self.close()};'
      url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
      worker = new Worker(url)
      worker.onmessage = (event) => finish(event && event.data)
      worker.onerror = () => finish(null)
      worker.postMessage(0)
      // Filet : un navigateur sans WebGL dans un Worker laisse le worker en vie sans réponse.
      timer = window.setTimeout(() => finish(null), 5000)
    } catch {
      finish(null)
    }
  })
  return warmPromise
}

// Détecte un rendu logiciel (SwiftShader, llvmpipe, WARP, Basic Render Driver…) sur le contexte
// du vrai renderer, sans créer de contexte WebGL jetable supplémentaire.
export function isSoftwareRenderer(renderer) {
  try {
    const gl = renderer.getContext()
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    if (isSoftwareRendererName(name)) {
      markLowPower('renderer')
      return true
    }
    return isLowPower()
  } catch {
    return isLowPower()
  }
}
