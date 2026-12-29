// Logo, icônes d'interface et illustration de secours pour la vue 3D.

export const logoMark = `<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
  <rect x="1.5" y="1.5" width="41" height="41" rx="13" fill="#08090D" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>
  <path d="M12 30c0-7 5-7 10-7s10 0 10-8" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="12" cy="31" r="4" fill="#22D3EE"/>
  <circle cx="32" cy="13" r="3.8" fill="#A855F7"/>
  <circle cx="22" cy="23" r="2.1" fill="#000000" stroke="#FFFFFF" stroke-width="1.2"/>
</svg>`

const ic = (paths) =>
  `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`

export const icons = {
  search: ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>'),
  grid: ic('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>'),
  steps: ic('<path d="M9 6h11M9 12h11M9 18h8"/><circle cx="4.5" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.1" fill="currentColor" stroke="none"/>'),
  arrowRight: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  arrowLeft: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  minus: ic('<path d="M5 12h14"/>'),
  copy: ic('<rect x="9" y="9" width="10" height="10" rx="2.2"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>'),
  bulb: ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.6.5 1 1.2 1 2V16h5.4v-.3c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>'),
  sparkles: ic('<path d="M12 3l1.7 4.6L18 9.5l-4.3 1.9L12 16l-1.7-4.6L6 9.5l4.3-1.9L12 3Z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>'),
  cube: ic('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'),
  rotate: ic('<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>'),
  box: ic('<path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/>'),
  clock: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  gauge: ic('<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l3.5-4.5"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>'),
  tool: ic('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
  wire: ic('<path d="M4 17c4 0 4-10 8-10s4 10 8 10"/><circle cx="4" cy="17" r="1.6" fill="currentColor" stroke="none"/><circle cx="20" cy="17" r="1.6" fill="currentColor" stroke="none"/>'),
  listCheck: ic('<path d="M5 7l1.8 1.8L10.5 5M5 13l1.8 1.8 3.7-3.8M5 19l1.8 1.8 3.7-3.8"/><path d="M13 7h6M13 13h6M13 19h6"/>'),
  info: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none"/>'),
  reset: ic('<path d="M4 4v6h6"/><path d="M4.6 15a8 8 0 1 0 2-8.4L4 10"/>'),
  play: ic('<path d="M8 5.4v13.2L19 12 8 5.4Z" fill="currentColor" stroke="none"/>'),
  eye: ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'),
  layers: ic('<path d="M12 3l9 5-9 5-9-5 9-5Z"/><path d="M3 13l9 5 9-5"/>'),
  bolt: ic('<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8Z"/>'),
  qr: ic('<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="6.4" y="6.4" width="2.2" height="2.2" rx="0.5" fill="currentColor" stroke="none"/><rect x="15.4" y="6.4" width="2.2" height="2.2" rx="0.5" fill="currentColor" stroke="none"/><rect x="6.4" y="15.4" width="2.2" height="2.2" rx="0.5" fill="currentColor" stroke="none"/><path d="M14 14h2.6v2.6H14zM18 18h2v2h-2zM18 14h2v1.6h-2zM14 18h1.6v2H14z"/>'),
  chat: ic('<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V16A2.5 2.5 0 0 1 4 13.5v-6Z"/><path d="M8.5 8.7h7M8.5 11.7h4.5"/>'),
  send: ic('<path d="M21 3L10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z"/>'),
  printer: ic('<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>'),
  download: ic('<path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>'),
  upload: ic('<path d="M12 15V4m0 0-4 4m4-4 4 4"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>'),
  maximize: ic('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>'),
  note: ic('<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8.5 12h7M8.5 16h5"/>'),
}

// Scène isométrique de secours en thème Obsidian / Cyan & Violet.
export function stageArt() {
  const ax = 60, ay = 132
  const ux = 136, uy = -38
  const vx = 70, vy = 34
  const pt = (t, s) => [ax + ux * t + vx * s, ay + uy * t + vy * s]

  let holes = ''
  for (const s of [0.16, 0.26, 0.64, 0.74]) {
    for (let t = 0.08; t <= 0.92; t += 0.085) {
      const [x, y] = pt(t, s)
      holes += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.7" ry="1.6" fill="#040508" opacity="0.78"/>`
    }
  }

  return `<svg viewBox="0 0 320 210" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="pp-stage-glow" cx="50%" cy="48%" r="55%">
        <stop offset="0" stop-color="#22D3EE" stop-opacity="0.22"/>
        <stop offset="0.55" stop-color="#A855F7" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="pp-board-top" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0" stop-color="#0E3A4A"/>
        <stop offset="1" stop-color="#0B2230"/>
      </linearGradient>
    </defs>
    <ellipse cx="164" cy="170" rx="116" ry="18" fill="url(#pp-stage-glow)"/>
    <polygon points="96,60 140,86 140,94 96,68" fill="#0C2430"/>
    <polygon points="140,86 240,57 240,65 140,94" fill="#071720"/>
    <polygon points="96,52 196,25 240,49 140,78" fill="url(#pp-board-top)" stroke="#22D3EE" stroke-opacity="0.65" stroke-width="1.3"/>
    <path d="M112 58 L168 43" stroke="#040508" stroke-width="5" stroke-linecap="round"/>
    <path d="M120 65 L160 54" stroke="#040508" stroke-width="4" stroke-linecap="round"/>
    <path d="M172 36 L206 27" stroke="#D4D7DF" stroke-width="6" stroke-linecap="round" opacity="0.86"/>
    <circle cx="146" cy="59" r="3" fill="#34D399"/>
    <polygon points="60,143 130,175 130,184 60,152" fill="#12141C"/>
    <polygon points="130,175 266,137 266,146 130,184" fill="#0A0B0F"/>
    <polygon points="60,132 196,94 266,128 130,166" fill="#161922" stroke="#2D3342" stroke-width="1.4" stroke-linejoin="round"/>
    <line x1="${pt(0.05, 0.2)[0].toFixed(1)}" y1="${pt(0.05, 0.2)[1].toFixed(1)}" x2="${pt(0.95, 0.2)[0].toFixed(1)}" y2="${pt(0.95, 0.2)[1].toFixed(1)}" stroke="#A855F7" stroke-width="1.6" opacity="0.68"/>
    <line x1="${pt(0.05, 0.1)[0].toFixed(1)}" y1="${pt(0.05, 0.1)[1].toFixed(1)}" x2="${pt(0.95, 0.1)[0].toFixed(1)}" y2="${pt(0.95, 0.1)[1].toFixed(1)}" stroke="#22D3EE" stroke-width="1.6" opacity="0.72"/>
    ${holes}
    <path d="M150 76 C 160 98, 148 108, 156 123" fill="none" stroke="#A855F7" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="150" cy="76" r="3" fill="#D8B4FE"/>
    <circle cx="156" cy="123" r="3" fill="#D8B4FE"/>
    <path d="M170 70 C 188 92, 176 102, 184 118" fill="none" stroke="#22D3EE" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="170" cy="70" r="3" fill="#67E8F9"/>
    <circle cx="184" cy="118" r="3" fill="#67E8F9"/>
    <path d="M190 64 C 208 84, 198 96, 212 112" fill="none" stroke="#8B91A0" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="190" cy="64" r="3" fill="#D4D7DF"/>
    <circle cx="212" cy="112" r="3" fill="#D4D7DF"/>
  </svg>`
}
