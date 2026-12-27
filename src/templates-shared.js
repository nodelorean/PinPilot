// Helpers partagés entre les gabarits Montages/Inventaire et Guide 3D/Modales.
import { icons } from './ui-art.js'

export function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Coloration simple du code Arduino (commentaires, chaînes, mots-clés, nombres).
export function highlightCode(code) {
  const TOKEN_RE =
    /("(?:[^"\\]|\\.)*")|\b(const|uint8_t|uint16_t|unsigned|long|float|bool|void|if|else|return|true|false|while|for|String|NAN|HIGH|LOW|OUTPUT|INPUT|DHT11)\b|\b(\d+(?:\.\d+)?)\b/g
  let inBlock = false

  return code
    .split('\n')
    .map((line) => {
      const trimmed = line.trim()
      if (inBlock) {
        if (line.includes('*/')) inBlock = false
        return `<span class="tok-com">${escapeHtml(line)}</span>`
      }
      if (trimmed.startsWith('/*')) {
        inBlock = !line.includes('*/')
        return `<span class="tok-com">${escapeHtml(line)}</span>`
      }
      if (trimmed.startsWith('#')) return `<span class="tok-pre">${escapeHtml(line)}</span>`

      let codePart = line
      let comment = ''
      const cIdx = line.indexOf('//')
      if (cIdx !== -1) {
        codePart = line.slice(0, cIdx)
        comment = line.slice(cIdx)
      }

      let out = ''
      let last = 0
      TOKEN_RE.lastIndex = 0
      let m
      while ((m = TOKEN_RE.exec(codePart)) !== null) {
        out += escapeHtml(codePart.slice(last, m.index))
        const cls = m[1] ? 'tok-str' : m[2] ? 'tok-key' : 'tok-num'
        out += `<span class="${cls}">${escapeHtml(m[0])}</span>`
        last = m.index + m[0].length
      }
      out += escapeHtml(codePart.slice(last))
      if (comment) out += `<span class="tok-com">${escapeHtml(comment)}</span>`
      return out
    })
    .join('\n')
}

// Rendus 3D pré-rendus (public/previews et public/thumbs) : chargement immédiat et relance non destructive.
export const PREVIEW_BASE = `${import.meta.env.BASE_URL}previews/`
export const THUMB_BASE = `${import.meta.env.BASE_URL}thumbs/`
export const hasThumb = (p) => p.art !== 'custom'
export const previewImg = (id, alt, { eager = false } = {}) =>
  `<img src="${PREVIEW_BASE}${escapeHtml(id)}.webp" alt="${escapeHtml(alt)}" width="960" height="640" decoding="async"${eager ? ' fetchpriority="high"' : ''} onerror="if(!this.dataset.retry){this.dataset.retry='1';this.src=this.src}" />`
export const thumbImg = (p, cls, lazy = false) =>
  hasThumb(p)
    ? `<img class="${cls}" src="${THUMB_BASE}${p.id}.webp" alt="" ${lazy ? 'loading="lazy" ' : ''}decoding="async" onerror="if(!this.dataset.retry){this.dataset.retry='1';this.src=this.src}" />`
    : ''

export function compatBadge(missing) {
  if (missing.length === 0) {
    return `<span class="compat compat--ok">${icons.check}<span>Compatible</span></span>`
  }
  return `<span class="compat compat--warn">${icons.info}<span>Manque ${missing.length} pièce${missing.length > 1 ? 's' : ''}</span></span>`
}
