// Logo, icônes d'interface et illustration de secours pour la vue 3D.

export const logoMark = `<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="pp-logo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6A16C"/>
      <stop offset="0.5" stop-color="#E87A3E"/>
      <stop offset="1" stop-color="#BF5A26"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="42" height="42" rx="13" fill="url(#pp-logo)"/>
  <rect x="1.6" y="1.6" width="40.8" height="40.8" rx="12.4" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.2"/>
  <path d="M12 30c0-7 5-7 10-7s10 0 10-8" fill="none" stroke="#180C06" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="12" cy="31" r="4" fill="#180C06"/>
  <circle cx="32" cy="13" r="3.6" fill="#180C06"/>
  <circle cx="22" cy="23" r="2" fill="#180C06"/>
</svg>`

const ic = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`

export const icons = {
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
  moon: ic('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>'),
  sun: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.1M12 19.3v2.1M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2.6 12h2.1M19.3 12h2.1M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5"/>'),
}

// Petite scène isométrique décorative : secours si la 3D ne démarre pas.
export function stageArt() {
  const ax = 60, ay = 132
  const ux = 136, uy = -38
  const vx = 70, vy = 34
  const pt = (t, s) => [ax + ux * t + vx * s, ay + uy * t + vy * s]

  let holes = ''
  for (const s of [0.16, 0.26, 0.64, 0.74]) {
    for (let t = 0.08; t <= 0.92; t += 0.085) {
      const [x, y] = pt(t, s)
      holes += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.7" ry="1.6" fill="#c6baa5" opacity="0.85"/>`
    }
  }

  return `<svg viewBox="0 0 320 210" aria-hidden="true" focusable="false">
    <ellipse cx="164" cy="170" rx="112" ry="16" fill="#8a6f45" opacity="0.13"/>
    <polygon points="96,60 140,86 140,94 96,68" fill="#1f6b70"/>
    <polygon points="140,86 240,57 240,65 140,94" fill="#1a5d62"/>
    <polygon points="96,52 196,25 240,49 140,78" fill="#2f8f95" stroke="#1f6b70" stroke-width="1.5"/>
    <path d="M112 58 L168 43" stroke="#2c2a27" stroke-width="5" stroke-linecap="round"/>
    <path d="M120 65 L160 54" stroke="#2c2a27" stroke-width="4" stroke-linecap="round"/>
    <path d="M172 36 L206 27" stroke="#e4e0d8" stroke-width="6" stroke-linecap="round" opacity="0.85"/>
    <circle cx="146" cy="59" r="3" fill="#ffd35c"/>
    <polygon points="60,143 130,175 130,184 60,152" fill="#e0d5c1"/>
    <polygon points="130,175 266,137 266,146 130,184" fill="#d4c7b0"/>
    <polygon points="60,132 196,94 266,128 130,166" fill="#fffdf8" stroke="#d5c8b2" stroke-width="2" stroke-linejoin="round"/>
    <line x1="${pt(0.05, 0.2)[0].toFixed(1)}" y1="${pt(0.05, 0.2)[1].toFixed(1)}" x2="${pt(0.95, 0.2)[0].toFixed(1)}" y2="${pt(0.95, 0.2)[1].toFixed(1)}" stroke="#d9695c" stroke-width="1.6" opacity="0.65"/>
    <line x1="${pt(0.05, 0.1)[0].toFixed(1)}" y1="${pt(0.05, 0.1)[1].toFixed(1)}" x2="${pt(0.95, 0.1)[0].toFixed(1)}" y2="${pt(0.95, 0.1)[1].toFixed(1)}" stroke="#6a93c9" stroke-width="1.6" opacity="0.65"/>
    ${holes}
    <path d="M150 76 C 160 98, 148 108, 156 123" fill="none" stroke="#d64b3f" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="150" cy="76" r="3" fill="#d64b3f"/>
    <circle cx="156" cy="123" r="3" fill="#d64b3f"/>
    <path d="M170 70 C 188 92, 176 102, 184 118" fill="none" stroke="#e0b23a" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="170" cy="70" r="3" fill="#e0b23a"/>
    <circle cx="184" cy="118" r="3" fill="#e0b23a"/>
    <path d="M190 64 C 208 84, 198 96, 212 112" fill="none" stroke="#35322e" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="190" cy="64" r="3" fill="#35322e"/>
    <circle cx="212" cy="112" r="3" fill="#35322e"/>
  </svg>`
}
