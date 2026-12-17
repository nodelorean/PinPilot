// Illustrations SVG des pièces du kit (style plat, couleurs douces).
const INK = '#2b2620'
const SILVER = '#b9bec2'
const GOLD = '#d9b55a'

const svg = (inner) => `<svg viewBox="0 0 200 140" aria-hidden="true" focusable="false">${inner}</svg>`

// --- Arduino UNO R3 ---
function arduinoArt() {
  const topPins = Array.from({ length: 8 }, (_, i) => `<circle cx="${52 + i * 7.4}" cy="28.5" r="1.7" fill="${GOLD}"/>`).join('')
  const bottomPins = Array.from({ length: 8 }, (_, i) => `<circle cx="${52 + i * 8}" cy="111.5" r="1.7" fill="${GOLD}"/>`).join('')
  const sidePins = Array.from({ length: 6 }, (_, i) => `<circle cx="156.5" cy="${52 + i * 7.2}" r="1.7" fill="${GOLD}"/>`).join('')

  return svg(`
    <rect x="46" y="22" width="60" height="13" rx="2" fill="#2c2a27"/>
    <rect x="46" y="105" width="72" height="13" rx="2" fill="#2c2a27"/>
    <rect x="150" y="46" width="13" height="50" rx="2" fill="#2c2a27"/>
    ${topPins}${bottomPins}${sidePins}
    <rect x="30" y="33" width="146" height="74" rx="7" fill="#2f8f95" stroke="#226a70" stroke-width="2"/>
    <circle cx="38" cy="40" r="2.4" fill="#226a70"/>
    <circle cx="168" cy="101" r="2.4" fill="#226a70"/>
    <rect x="14" y="44" width="34" height="24" rx="3" fill="#cfd3d6" stroke="${INK}" stroke-width="2"/>
    <rect x="8" y="50" width="12" height="12" rx="2" fill="#b3b8bd" stroke="${INK}" stroke-width="2"/>
    <rect x="14" y="78" width="34" height="22" rx="4" fill="#35322e" stroke="${INK}" stroke-width="2"/>
    <circle cx="34" cy="89" r="5" fill="#1c1b19"/>
    <text x="118" y="56" font-size="11" font-weight="700" fill="#f8f4ea" text-anchor="middle" font-family="system-ui, sans-serif">UNO</text>
    <circle cx="138" cy="47" r="4" fill="#e4e0d8" stroke="${INK}" stroke-width="1.5"/>
    <circle cx="142" cy="59" r="2.2" fill="#ffd35c"/>
    <circle cx="148" cy="59" r="2.2" fill="#ffd35c"/>
    <rect x="84" y="74" width="44" height="17" rx="2" fill="#2b2a27"/>
    <rect x="92" y="63" width="22" height="8" rx="1.5" fill="#3a3835"/>
    <rect x="64" y="60" width="14" height="7" rx="1.5" fill="#3a3835"/>
    <rect x="64" y="84" width="12" height="10" rx="2" fill="#d8d2c4"/>
    <rect x="134" y="80" width="10" height="8" rx="2" fill="#d8d2c4"/>
  `)
}

// --- Breadboard 830 points ---
function breadboardArt() {
  const cols = Array.from({ length: 12 }, (_, i) => 36 + i * 11.6)
  const railDot = (x, y, color) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fffdf8" stroke="${color}" stroke-width="0.9"/>`
  const red = '#d9695c'
  const blue = '#6a93c9'

  let rails = ''
  for (const x of cols) {
    rails += railDot(x, 35, red) + railDot(x, 42, blue) + railDot(x, 106, red) + railDot(x, 112, blue)
  }

  let holes = ''
  for (const x of cols) {
    for (const y of [53, 59, 65, 85, 91, 97]) {
      holes += `<circle cx="${x}" cy="${y}" r="1.6" fill="#b9ad98"/>`
    }
  }

  return svg(`
    <rect x="12" y="22" width="176" height="96" rx="8" fill="#fffdf8" stroke="#d8ccb8" stroke-width="2"/>
    <line x1="22" y1="35" x2="178" y2="35" stroke="${red}" stroke-width="1.6"/>
    <line x1="22" y1="42" x2="178" y2="42" stroke="${blue}" stroke-width="1.6"/>
    <line x1="22" y1="106" x2="178" y2="106" stroke="${red}" stroke-width="1.6"/>
    <line x1="22" y1="112" x2="178" y2="112" stroke="${blue}" stroke-width="1.6"/>
    ${rails}
    ${holes}
    <rect x="20" y="71" width="160" height="8" rx="2" fill="#efe6d6"/>
    <line x1="28" y1="75" x2="172" y2="75" stroke="#d9cdb8" stroke-width="1" stroke-dasharray="3 4"/>
  `)
}

// --- Fils mâle-mâle ou femelle-mâle ---
function wiresArt(fm = false) {
  const curve = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`
  const pinTip = (x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#2c2a27"/><circle cx="${x}" cy="${y}" r="1.4" fill="${GOLD}"/>`
  const socket = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-7" y="-5.5" width="14" height="11" rx="2.5" fill="#2c2a27"/><circle cx="3" cy="0" r="2.1" fill="#f5efe3"/></g>`

  const leftEnd = fm
    ? socket(36, 102, -55) + socket(50, 112, -45) + socket(78, 120, -35)
    : pinTip(38, 102) + pinTip(52, 112) + pinTip(78, 120)

  return svg(`
    ${curve('M38 102 C 50 46, 86 30, 116 42', '#d64b3f')}
    ${curve('M52 112 C 76 74, 112 54, 154 56', '#e0b23a')}
    ${curve('M78 120 C 108 102, 132 76, 170 84', '#35322e')}
    ${leftEnd}
    ${pinTip(116, 42)}${pinTip(154, 56)}${pinTip(170, 84)}
  `)
}

// --- Écran LCD 1602 ---
function lcdArt() {
  const pins = Array.from(
    { length: 16 },
    (_, i) => `<rect x="${32 + i * 9}" y="108" width="5" height="13" rx="1.5" fill="#c9a84c" stroke="#8d7430" stroke-width="0.8"/>`,
  ).join('')

  return svg(`
    ${pins}
    <rect x="22" y="16" width="156" height="92" rx="6" fill="#2d5c9c" stroke="#1f4273" stroke-width="2"/>
    <circle cx="33" cy="27" r="2.6" fill="#1f4273"/>
    <circle cx="167" cy="97" r="2.6" fill="#1f4273"/>
    <rect x="42" y="28" width="116" height="52" rx="4" fill="#211f1c"/>
    <rect x="48" y="34" width="104" height="40" rx="2" fill="#3f7fc0"/>
    <text x="100" y="52" font-size="12.5" font-weight="600" fill="#eef6ff" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace">T:22.5C H:48%</text>
    <text x="100" y="66" font-size="10.5" fill="#eef6ff" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace">Presence</text>
    <text x="100" y="99" font-size="8.5" font-weight="700" fill="#dce8f7" text-anchor="middle" font-family="system-ui, sans-serif" letter-spacing="1">LCD 1602</text>
    <rect x="58" y="91" width="12" height="9" rx="1.5" fill="#d8d2c4"/>
    <circle cx="150" cy="95" r="3" fill="#d8d2c4"/>
  `)
}

// --- Potentiomètre 10 kΩ ---
function potArt() {
  return svg(`
    <rect x="76" y="90" width="5" height="24" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="97.5" y="90" width="5" height="28" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="119" y="90" width="5" height="24" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="100" cy="62" r="36" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <circle cx="100" cy="62" r="24" fill="#ece5d5" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="100" cy="62" r="7" fill="#c9a84c" stroke="${INK}" stroke-width="1.4"/>
    <line x1="100" y1="42" x2="100" y2="52" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <text x="100" y="92" font-size="8" font-weight="700" fill="#e8eef8" text-anchor="middle" font-family="system-ui, sans-serif">10k</text>
  `)
}

// --- Capteur DHT11 ---
function dhtArt() {
  let grid = ''
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 4; row++) {
      grid += `<rect x="${79 + col * 10}" y="${36 + row * 10}" width="5.5" height="5.5" rx="1.2" fill="#2f6f9e"/>`
    }
  }
  const pins = [76, 97.5, 119]
    .map((x) => `<rect x="${x}" y="86" width="5" height="26" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>`)
    .join('')

  return svg(`
    ${pins}
    <rect x="56" y="20" width="88" height="68" rx="6" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <rect x="70" y="28" width="60" height="52" rx="4" fill="#63b8e6" stroke="${INK}" stroke-width="1.6"/>
    ${grid}
    <text x="100" y="97" font-size="8" font-weight="700" fill="#e8eef8" text-anchor="middle" font-family="system-ui, sans-serif">DHT11</text>
  `)
}

// --- Capteur HC-SR04 ---
function hcsrArt() {
  const pinX = [64, 88, 112, 136]
  const pins = pinX
    .map((x) => `<line x1="${x}" y1="98" x2="${x}" y2="120" stroke="${SILVER}" stroke-width="5" stroke-linecap="round"/>`)
    .join('')

  const mesh = (cx, cy) => {
    let dots = ''
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      dots += `<circle cx="${(cx + Math.cos(a) * 12).toFixed(1)}" cy="${(cy + Math.sin(a) * 12).toFixed(1)}" r="1.6" fill="#6c737b"/>`
    }
    return dots
  }

  return svg(`
    ${pins}
    <rect x="26" y="40" width="148" height="62" rx="7" fill="#2f5fa8" stroke="${INK}" stroke-width="2"/>
    <circle cx="68" cy="68" r="25" fill="#cfd4d9" stroke="${INK}" stroke-width="2"/>
    <circle cx="68" cy="68" r="17" fill="#7d848c"/>
    ${mesh(68, 68)}
    <circle cx="68" cy="68" r="5" fill="#5f666e"/>
    <circle cx="132" cy="68" r="25" fill="#cfd4d9" stroke="${INK}" stroke-width="2"/>
    <circle cx="132" cy="68" r="17" fill="#7d848c"/>
    ${mesh(132, 68)}
    <circle cx="132" cy="68" r="5" fill="#5f666e"/>
    <rect x="93" y="60" width="14" height="16" rx="5" fill="#cfd4d9" stroke="${INK}" stroke-width="1.4"/>
    <text x="100" y="99" font-size="7" font-weight="700" fill="#e8eef8" text-anchor="middle" font-family="system-ui, sans-serif" letter-spacing="0.6">HC-SR04</text>
  `)
}

// --- LED 5 mm ---
const LED_COLORS = {
  red: ['#e2574b', '#b54037'],
  green: ['#55b273', '#3d8755'],
  yellow: ['#eec64f', '#c79d31'],
  blue: ['#5b90d8', '#416fae'],
  rgb: ['url(#pp-rgb-led)', '#7a7488'],
}

function ledArt(color = 'red') {
  const [fill, rim] = LED_COLORS[color] || LED_COLORS.red
  const defs = color === 'rgb'
    ? `<defs><linearGradient id="pp-rgb-led" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2574b"/><stop offset="0.5" stop-color="#55b273"/><stop offset="1" stop-color="#5b90d8"/></linearGradient></defs>`
    : ''
  const legs = color === 'rgb'
    ? [74, 90, 110, 126].map((x, i) => `<path d="M${x} 90 V${i === 1 || i === 2 ? 114 : 122}" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`).join('')
    : `<path d="M86 90 V122" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/><path d="M114 90 V108 L120 114 V122" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`

  return svg(`
    ${defs}
    <path d="M70 82 V52 a30 30 0 0 1 60 0 V82 Z" fill="${fill}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M82 52 a18 18 0 0 1 20 -14" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
    <rect x="66" y="82" width="68" height="9" rx="3.5" fill="${rim}" stroke="${INK}" stroke-width="2.2"/>
    ${legs}
  `)
}

// --- Résistance ---
function resistorArt() {
  const band = (x, color) => `<rect x="${x}" y="52.5" width="7" height="35" fill="${color}"/>`
  return svg(`
    <g transform="rotate(-6 100 70)">
      <line x1="24" y1="70" x2="64" y2="70" stroke="#9a9fa5" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="136" y1="70" x2="176" y2="70" stroke="#9a9fa5" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="62" y="52" width="76" height="36" rx="16" fill="#e3cda1" stroke="${INK}" stroke-width="2.2"/>
      ${band(77, '#d64b3f')}${band(90, '#d64b3f')}${band(103, '#6b4a2f')}${band(121, '#d9a441')}
    </g>
  `)
}

// --- Buzzer ---
function buzzerArt() {
  return svg(`
    <line x1="86" y1="96" x2="86" y2="120" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="114" y1="96" x2="114" y2="112" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="64" y="52" width="72" height="42" rx="4" fill="#33312d" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="100" cy="94" rx="36" ry="12" fill="#2a2825" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="100" cy="52" rx="36" ry="13" fill="#45423d" stroke="${INK}" stroke-width="2"/>
    <circle cx="100" cy="52" r="6" fill="#191816"/>
  `)
}

// --- Bouton poussoir ---
function buttonArt() {
  return svg(`
    <line x1="74" y1="46" x2="74" y2="30" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="126" y1="46" x2="126" y2="30" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="74" y1="102" x2="74" y2="118" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="126" y1="102" x2="126" y2="118" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="58" y="46" width="84" height="56" rx="7" fill="#2f2d2a" stroke="${INK}" stroke-width="2"/>
    <rect x="65" y="53" width="70" height="42" rx="5" fill="#3c3935" stroke="#56524b" stroke-width="1.5"/>
    <circle cx="100" cy="74" r="19" fill="#c9ced4" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="100" cy="74" r="12" fill="#3d4a5e"/>
    <path d="M90 69 a12 12 0 0 1 12 -4" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
  `)
}

// --- Servomoteur SG90 ---
function servoArt() {
  return svg(`
    <path d="M58 86 C 42 90, 32 102, 24 112" stroke="#6b4a2f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M58 91 C 44 97, 36 106, 28 117" stroke="#d64b3f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M58 96 C 47 103, 41 111, 34 122" stroke="#e09a3c" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <rect x="34" y="82" width="132" height="10" rx="3" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <rect x="56" y="52" width="88" height="68" rx="6" fill="#3a7fc4" stroke="${INK}" stroke-width="2"/>
    <circle cx="100" cy="50" r="22" fill="#3a7fc4" stroke="${INK}" stroke-width="2"/>
    <g transform="rotate(-16 100 48)">
      <rect x="84" y="43" width="72" height="10" rx="5" fill="#f6f1e6" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="100" cy="48" r="9" fill="#fffdf8" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="100" cy="48" r="3.2" fill="${INK}"/>
      <circle cx="145" cy="48" r="2.2" fill="${INK}"/>
    </g>
    <text x="100" y="110" font-size="8.5" font-weight="700" fill="#e8eef8" text-anchor="middle" font-family="system-ui, sans-serif">SG90</text>
  `)
}

// --- Module relais 5 V ---
function relayArt() {
  const screws = [56, 67, 78]
    .map((y) => `<circle cx="44" cy="${y}" r="5" fill="#cfd4d9" stroke="${INK}" stroke-width="1.4"/><line x1="41" y1="${y}" x2="47" y2="${y}" stroke="${INK}" stroke-width="1.2"/>`)
    .join('')
  const pins = [82, 108, 134]
    .map((x) => `<line x1="${x}" y1="100" x2="${x}" y2="118" stroke="${SILVER}" stroke-width="5" stroke-linecap="round"/>`)
    .join('')

  return svg(`
    ${pins}
    <rect x="32" y="42" width="24" height="46" rx="3" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    ${screws}
    <rect x="54" y="34" width="110" height="66" rx="5" fill="#2c5fa8" stroke="${INK}" stroke-width="2"/>
    <text x="109" y="62" font-size="9.5" font-weight="700" fill="#e8eef8" text-anchor="middle" font-family="system-ui, sans-serif">SRD-05VDC</text>
    <text x="109" y="76" font-size="7.5" fill="#c9d8ef" text-anchor="middle" font-family="system-ui, sans-serif">10 A · 250 V~</text>
    <rect x="84" y="84" width="50" height="7" rx="2" fill="#1f4273"/>
  `)
}

// --- Afficheur 7 segments ---
function segDigit(x, y, s, color) {
  const seg = (rx, ry, rw, rh) => `<rect x="${(x + rx * s).toFixed(1)}" y="${(y + ry * s).toFixed(1)}" width="${(rw * s).toFixed(1)}" height="${(rh * s).toFixed(1)}" rx="${((Math.min(rw, rh) * s) / 2).toFixed(1)}" fill="${color}"/>`
  return seg(3, 0, 18, 5) + seg(18, 3, 5, 19) + seg(18, 25, 5, 19) + seg(3, 42, 18, 5) + seg(1, 25, 5, 19) + seg(1, 3, 5, 19) + seg(3, 21, 18, 5)
}

function segArt(kind = 'seg1') {
  const red = '#ff6a4a'
  if (kind === 'seg4') {
    const topPins = Array.from({ length: 6 }, (_, i) => `<line x1="${50 + i * 20}" y1="38" x2="${50 + i * 20}" y2="46" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
    const botPins = Array.from({ length: 6 }, (_, i) => `<line x1="${50 + i * 20}" y1="96" x2="${50 + i * 20}" y2="106" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
    const digits = [58, 88, 116, 144].map((cx) => segDigit(cx - 9.8, 53, 0.82, red)).join('')
    return svg(`
      ${topPins}${botPins}
      <rect x="28" y="46" width="144" height="50" rx="6" fill="#2a2825" stroke="${INK}" stroke-width="2"/>
      ${digits}
      <circle cx="103" cy="62" r="2.2" fill="${red}"/>
      <circle cx="103" cy="76" r="2.2" fill="${red}"/>
    `)
  }

  const topPins = Array.from({ length: 5 }, (_, i) => `<line x1="${76 + i * 12}" y1="13" x2="${76 + i * 12}" y2="22" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
  const botPins = Array.from({ length: 5 }, (_, i) => `<line x1="${76 + i * 12}" y1="118" x2="${76 + i * 12}" y2="128" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
  return svg(`
    ${topPins}${botPins}
    <rect x="62" y="22" width="76" height="96" rx="6" fill="#2a2825" stroke="${INK}" stroke-width="2"/>
    ${segDigit(86, 34, 1, red)}
    <circle cx="114" cy="76" r="2.6" fill="${red}"/>
  `)
}

// --- Joystick ---
function joystickArt() {
  const pins = [60, 80, 100, 120, 140]
    .map((x) => `<line x1="${x}" y1="108" x2="${x}" y2="122" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>`)
    .join('')
  return svg(`
    ${pins}
    <rect x="42" y="64" width="116" height="46" rx="6" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <rect x="52" y="52" width="22" height="15" rx="3" fill="#2c2a27" stroke="${INK}" stroke-width="1.6"/>
    <rect x="126" y="52" width="22" height="15" rx="3" fill="#2c2a27" stroke="${INK}" stroke-width="1.6"/>
    <rect x="78" y="56" width="44" height="13" rx="4" fill="#2c2a27" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="100" cy="42" rx="27" ry="17" fill="#3a3835" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="100" cy="40" rx="16" ry="9" fill="#4c4944"/>
    <path d="M84 36 a16 9 0 0 1 14 -6" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.4"/>
  `)
}

// --- Récepteur infrarouge + télécommande ---
function irArt() {
  const buttons = []
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const isRed = row === 1 && col === 1
      buttons.push(`<circle cx="${126 + col * 14}" cy="${54 + row * 12}" r="3.6" fill="${isRed ? '#d64b3f' : '#e8e0cf'}"/>`)
    }
  }
  return svg(`
    <rect x="26" y="70" width="58" height="34" rx="5" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <rect x="40" y="104" width="5" height="16" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="52.5" y="104" width="5" height="20" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="65" y="104" width="5" height="16" rx="2" fill="${SILVER}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M44 70 v-6 a11 11 0 0 1 22 0 v6 z" fill="#2c2a27" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <g transform="rotate(-8 140 70)">
      <rect x="112" y="26" width="56" height="88" rx="11" fill="#2f2d2a" stroke="${INK}" stroke-width="2"/>
      <circle cx="140" cy="38" r="4" fill="#d64b3f"/>
      ${buttons.join('')}
    </g>
  `)
}

// --- Moteur DC + hélice ---
function motorArt() {
  const blades = [0, 120, 240]
    .map((deg) => `<ellipse cx="0" cy="-18" rx="7.5" ry="18" fill="#f0c15a" stroke="${INK}" stroke-width="1.8" transform="rotate(${deg})"/>`)
    .join('')
  return svg(`
    <path d="M40 68 C 30 66, 24 62, 18 58" stroke="#d64b3f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M40 84 C 30 86, 24 90, 18 94" stroke="#2f2c28" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <rect x="36" y="64" width="14" height="26" rx="4" fill="#aeb4ba" stroke="${INK}" stroke-width="2"/>
    <rect x="46" y="58" width="74" height="38" rx="8" fill="#c9ced4" stroke="${INK}" stroke-width="2"/>
    <path d="M56 66 h50" stroke="#eef1f3" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    <line x1="120" y1="77" x2="142" y2="77" stroke="#8c9298" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(144 77)">${blades}</g>
    <circle cx="144" cy="77" r="7" fill="#e09a3c" stroke="${INK}" stroke-width="2"/>
  `)
}

// --- Module d'alimentation ---
function powerArt() {
  const pins = [70, 100, 130]
    .map((x) => `<line x1="${x}" y1="98" x2="${x}" y2="114" stroke="${SILVER}" stroke-width="5" stroke-linecap="round"/>`)
    .join('')
  const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#cfd4d9" stroke="${INK}" stroke-width="1.4"/><line x1="${x - 2.4}" y1="${y}" x2="${x + 2.4}" y2="${y}" stroke="${INK}" stroke-width="1.2"/>`
  return svg(`
    ${pins}
    <rect x="36" y="46" width="128" height="52" rx="6" fill="#2f68b0" stroke="${INK}" stroke-width="2"/>
    <rect x="28" y="52" width="24" height="40" rx="3" fill="#2c5a9e" stroke="${INK}" stroke-width="2"/>
    ${screw(40, 62)}${screw(40, 72)}${screw(40, 82)}
    <rect x="148" y="52" width="24" height="40" rx="3" fill="#2c5a9e" stroke="${INK}" stroke-width="2"/>
    ${screw(160, 62)}${screw(160, 72)}${screw(160, 82)}
    <rect x="84" y="58" width="30" height="17" rx="2" fill="#2b2a27"/>
    <circle cx="66" cy="76" r="7" fill="#2b2a27"/>
    <circle cx="128" cy="76" r="7" fill="#2b2a27"/>
    <circle cx="109" cy="86" r="3" fill="#ffd35c"/>
  `)
}

// --- Circuit 74HC595 ---
function chipArt() {
  let pins = ''
  for (let i = 0; i < 8; i++) {
    const y = 49 + i * 6.5
    pins += `<line x1="44" y1="${y}" x2="64" y2="${y}" stroke="${SILVER}" stroke-width="4" stroke-linecap="round"/>`
    pins += `<line x1="136" y1="${y}" x2="156" y2="${y}" stroke="${SILVER}" stroke-width="4" stroke-linecap="round"/>`
  }
  return svg(`
    ${pins}
    <rect x="64" y="40" width="72" height="62" rx="4" fill="#2c2a27" stroke="${INK}" stroke-width="2"/>
    <path d="M64 64 a7 7 0 0 1 0 14" fill="#efe7d7" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="75" cy="49" r="2.2" fill="${GOLD}"/>
    <text x="100" y="77" font-size="8.5" font-weight="700" fill="#d9d2c4" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace">74HC595</text>
    <line x1="84" y1="46" x2="84" y2="96" stroke="#3d3a34" stroke-width="1.4"/>
  `)
}

// --- Photorésistance ---
function ldrArt() {
  return svg(`
    <path d="M86 86 L70 122" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M114 86 L130 122" stroke="${SILVER}" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="100" cy="62" r="28" fill="#f4ecda" stroke="${INK}" stroke-width="2"/>
    <circle cx="100" cy="62" r="21" fill="none" stroke="#cdbb95" stroke-width="1.6"/>
    <path d="M80 64 q5 -10 10 0 t10 0 t10 0 t10 0" fill="none" stroke="#d97a3e" stroke-width="3" stroke-linecap="round"/>
  `)
}

// --- Pièce libre ajoutée par l'utilisateur ---
function customArt() {
  return svg(`
    <rect x="58" y="32" width="84" height="74" rx="10" fill="#f3ead9" stroke="#b9a98c" stroke-width="2" stroke-dasharray="6 5"/>
    <circle cx="100" cy="60" r="15" fill="#fffdf8" stroke="#b9a98c" stroke-width="2"/>
    <path d="M100 52v16M92 60h16" stroke="#C46A4A" stroke-width="3" stroke-linecap="round"/>
    <text x="100" y="94" font-size="8" font-weight="700" fill="#857c6b" text-anchor="middle" font-family="system-ui, sans-serif">PIÈCE LIBRE</text>
  `)
}

const ART = {
  custom: customArt,
  arduino: arduinoArt,
  breadboard: breadboardArt,
  wires: () => wiresArt(false),
  wiresFm: () => wiresArt(true),
  lcd: lcdArt,
  pot: potArt,
  dht: dhtArt,
  hcsr: hcsrArt,
  resistor: resistorArt,
  buzzer: buzzerArt,
  button: buttonArt,
  servo: servoArt,
  relay: relayArt,
  seg1: () => segArt('seg1'),
  seg4: () => segArt('seg4'),
  joystick: joystickArt,
  ir: irArt,
  motor: motorArt,
  power: powerArt,
  chip: chipArt,
  ldr: ldrArt,
}

export function partArt(part) {
  if (part.art === 'led') return ledArt(part.color)
  const fn = ART[part.art] || ART.chip
  return fn()
}
