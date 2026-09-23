import { svg } from './dom';
import type { GameId } from './store';

/**
 * Sve ilustracije su ručno crtani SVG sa "glossy 3D" tretmanom:
 * osnovni gradijent + unutrašnji odsjaj + tamniji obod + meka senka.
 * Delovi imaju klase (.fx-*) da bi CSS mogao da ih animira.
 */

let uid = 0;
/** Svaki SVG dobija svoje id-jeve — deljeni id puca kada je prvi primerak skriven. */
function uniq(markup: string) {
  const n = ++uid;
  return markup.replace(/\b(id="|url\(#|href="#)([a-zA-Z][\w-]*)/g, (_, pre, id) => `${pre}${id}_${n}`);
}
const mk = (markup: string) => svg(uniq(markup));

export const SPADE_PATH =
  'M32 8c-6 9.5-19 16.5-19 27 0 6 4.8 10.6 10.6 10.6 3 0 5.6-1.2 7.3-3.2-.5 5.3-2.4 9.5-6.1 12.6h14.4c-3.7-3.1-5.6-7.3-6.1-12.6 1.7 2 4.3 3.2 7.3 3.2C46.2 45.6 51 41 51 35c0-10.5-13-17.5-19-27z';

/* ---------------------------------- Logo ---------------------------------- */

export function brandMark() {
  return mk(`<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5aa8ff"/><stop offset=".55" stop-color="#6a3cff"/><stop offset="1" stop-color="#ff3fa0"/></linearGradient>
      <linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d0ff"/></linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#bg)"/>
    <path d="M2 30 Q2 2 30 2 H34 Q62 2 62 30 Q40 22 2 30Z" fill="rgba(255,255,255,.22)"/>
    <path d="${SPADE_PATH}" transform="translate(7 6) scale(.78)" fill="url(#sp)"/>
    <rect x="2.5" y="2.5" width="59" height="59" rx="17.5" fill="none" stroke="rgba(255,255,255,.35)"/>
  </svg>`);
}

export function coinIcon(cls = 'coin-ic') {
  return mk(`<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">
    <defs>
      <radialGradient id="c" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#e07a00"/></radialGradient>
    </defs>
    <circle cx="20" cy="21.5" r="17" fill="#b35a00"/>
    <circle cx="20" cy="19.5" r="17" fill="url(#c)"/>
    <circle cx="20" cy="19.5" r="12.5" fill="none" stroke="rgba(160,80,0,.45)" stroke-width="2"/>
    <path d="${SPADE_PATH}" transform="translate(11.3 10.8) scale(.27)" fill="#c46400"/>
    <ellipse cx="14" cy="12" rx="5" ry="3" fill="rgba(255,255,255,.55)" transform="rotate(-30 14 12)"/>
  </svg>`);
}

/* --------------------------------- Maskota -------------------------------- */

/** "Keca": pik-duh sa krunom. Originalni lik brenda KEC. */
export function mascot(cls = 'mascot') {
  return mk(`<svg class="${cls}" viewBox="0 0 200 220" aria-hidden="true">
    <defs>
      <radialGradient id="body" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#9b6bff"/><stop offset=".5" stop-color="#5a2fe0"/><stop offset="1" stop-color="#23107a"/></radialGradient>
      <linearGradient id="crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#e07a00"/></linearGradient>
      <radialGradient id="gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffc2e4"/><stop offset=".5" stop-color="#ff3fa0"/><stop offset="1" stop-color="#a0105a"/></radialGradient>
      <radialGradient id="cheek" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(255,90,170,.7)"/><stop offset="1" stop-color="rgba(255,90,170,0)"/></radialGradient>
    </defs>
    <ellipse class="fx-shadow" cx="100" cy="210" rx="46" ry="7" fill="rgba(0,0,0,.35)"/>
    <g class="fx-float">
      <path d="M100 40c-20 28-66 48-66 88 0 22 17 38 38 38 11 0 20-4 26-11-2 17-8 29-19 38h42c-11-9-17-21-19-38 6 7 15 11 26 11 21 0 38-16 38-38 0-40-46-60-66-88z" fill="url(#body)"/>
      <path d="M100 48c-16 22-50 40-56 70 18-26 40-30 56-58z" fill="rgba(255,255,255,.28)"/>
      <path d="M100 40c-20 28-66 48-66 88 0 22 17 38 38 38 11 0 20-4 26-11-2 17-8 29-19 38h42c-11-9-17-21-19-38 6 7 15 11 26 11 21 0 38-16 38-38 0-40-46-60-66-88z" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
      <g class="fx-eyes">
        <ellipse cx="78" cy="118" rx="11" ry="14" fill="#fff"/>
        <ellipse cx="122" cy="118" rx="11" ry="14" fill="#fff"/>
        <circle cx="81" cy="121" r="6.5" fill="#150a45"/>
        <circle cx="125" cy="121" r="6.5" fill="#150a45"/>
        <circle cx="83" cy="118" r="2.3" fill="#fff"/>
        <circle cx="127" cy="118" r="2.3" fill="#fff"/>
      </g>
      <ellipse cx="64" cy="138" rx="10" ry="6" fill="url(#cheek)"/>
      <ellipse cx="136" cy="138" rx="10" ry="6" fill="url(#cheek)"/>
      <path d="M86 140 q14 14 28 0" fill="#150a45"/>
      <path d="M95 141 h10 v5 q-5 3 -10 0z" fill="#fff"/>
      <g class="fx-crown">
        <path d="M70 46 L64 18 L82 32 L100 10 L118 32 L136 18 L130 46 Z" fill="url(#crown)" stroke="#b35a00" stroke-width="2" stroke-linejoin="round"/>
        <rect x="68" y="42" width="64" height="10" rx="4" fill="url(#crown)" stroke="#b35a00" stroke-width="2"/>
        <circle cx="100" cy="34" r="7" fill="url(#gem)"/>
        <circle cx="64" cy="18" r="4" fill="url(#crown)"/><circle cx="100" cy="10" r="4" fill="url(#crown)"/><circle cx="136" cy="18" r="4" fill="url(#crown)"/>
        <path d="M74 38 L72 26 L80 33Z" fill="rgba(255,255,255,.5)"/>
      </g>
    </g>
  </svg>`);
}

/* ------------------------------- Game icons ------------------------------- */

const DEFS = `
  <radialGradient id="shine" cx=".3" cy=".25" r=".7"><stop offset="0" stop-color="rgba(255,255,255,.75)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></radialGradient>
  <linearGradient id="goldg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#e07a00"/></linearGradient>
  <linearGradient id="cardg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcd8ff"/></linearGradient>
  <filter id="ds" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#05001e" flood-opacity=".55"/></filter>`;

function card(x: number, y: number, rot: number, rank: string, suit: string, color: string, w = 44) {
  const hh = w * 1.38;
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="${-w / 2}" y="${-hh / 2 + 3}" width="${w}" height="${hh}" rx="8" fill="#8f86d6"/>
    <rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="8" fill="url(#cardg)"/>
    <text x="${-w / 2 + 6}" y="${-hh / 2 + 15}" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-size="14" fill="${color}">${rank}</text>
    <text x="0" y="${w * 0.28}" text-anchor="middle" font-size="${w * 0.62}" fill="${color}">${suit}</text>
  </g>`;
}

const ICONS: Record<GameId, string> = {
  blackjack: `
    <g class="fx-bob" filter="url(#ds)">
      ${card(46, 58, -14, 'A', '♠', '#2a1f7a', 46)}
      ${card(74, 54, 10, 'K', '♥', '#f0224f', 46)}
    </g>
    <g class="fx-chip" filter="url(#ds)">
      <ellipse cx="90" cy="96" rx="20" ry="8" fill="#a3102f"/>
      <ellipse cx="90" cy="91" rx="20" ry="8" fill="#ff3d6a"/>
      <ellipse cx="90" cy="91" rx="12" ry="4.6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>
    </g>`,
  rulet: `
    <g filter="url(#ds)">
      <circle cx="60" cy="62" r="46" fill="#b35a00"/>
      <circle cx="60" cy="58" r="46" fill="url(#goldg)"/>
      <g class="fx-spin">
        ${Array.from({ length: 12 }, (_, i) => {
          const a0 = (i / 12) * Math.PI * 2,
            a1 = ((i + 1) / 12) * Math.PI * 2;
          const p = (r: number, a: number) => `${(60 + r * Math.cos(a)).toFixed(2)},${(58 + r * Math.sin(a)).toFixed(2)}`;
          const fill = i === 0 ? '#16c98b' : i % 2 ? '#e0204a' : '#1b1640';
          return `<path d="M${p(20, a0)} L${p(36, a0)} A36,36 0 0 1 ${p(36, a1)} L${p(20, a1)} A20,20 0 0 0 ${p(20, a0)}Z" fill="${fill}" stroke="#ffe38a" stroke-width="1.2"/>`;
        }).join('')}
        <circle cx="60" cy="58" r="20" fill="url(#goldg)" stroke="#b35a00" stroke-width="1.5"/>
        <path d="M60 42 L64 58 L60 74 L56 58Z M44 58 L60 54 L76 58 L60 62Z" fill="#fff6c8"/>
      </g>
      <circle class="fx-ball" cx="88" cy="36" r="6" fill="#fff"/>
      <ellipse cx="44" cy="30" rx="14" ry="7" fill="url(#shine)" transform="rotate(-30 44 30)"/>
    </g>`,
  poker: `
    <g class="fx-fan" filter="url(#ds)">
      ${card(38, 64, -22, '10', '♠', '#2a1f7a', 38)}
      ${card(50, 58, -11, 'J', '♠', '#2a1f7a', 38)}
      ${card(62, 56, 0, 'Q', '♠', '#2a1f7a', 38)}
      ${card(74, 58, 11, 'K', '♠', '#2a1f7a', 38)}
      ${card(86, 64, 22, 'A', '♠', '#7a3cff', 38)}
    </g>
    <g class="fx-crown" filter="url(#ds)">
      <path d="M44 28 L40 10 L52 19 L60 6 L68 19 L80 10 L76 28Z" fill="url(#goldg)" stroke="#b35a00" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="60" cy="20" r="3.5" fill="#ff3fa0"/>
    </g>`,
  mines: `
    <defs><radialGradient id="bomb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#6b5bb5"/><stop offset=".5" stop-color="#2e2466"/><stop offset="1" stop-color="#0c0826"/></radialGradient></defs>
    <g filter="url(#ds)" class="fx-bob">
      <rect x="62" y="26" width="16" height="14" rx="3" fill="#4b3f8c" transform="rotate(35 70 33)"/>
      <path d="M76 24 q10 -14 22 -10" fill="none" stroke="#d9b37a" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="56" cy="66" r="36" fill="url(#bomb)"/>
      <ellipse cx="44" cy="50" rx="13" ry="8" fill="url(#shine)" transform="rotate(-30 44 50)"/>
      <path d="${SPADE_PATH}" transform="translate(43 52) scale(.42)" fill="rgba(255,255,255,.85)"/>
    </g>
    <g class="fx-spark">
      <circle cx="99" cy="14" r="7" fill="#ffc83d"/>
      <circle cx="99" cy="14" r="3.5" fill="#fff"/>
      <path d="M99 2 v6 M99 20 v6 M87 14 h6 M105 14 h6" stroke="#ffc83d" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g filter="url(#ds)" class="fx-gem">
      <path d="M86 78 h20 l8 9 -18 22 -18 -22z" fill="#6ff0ff"/>
      <path d="M86 78 h20 l-4 9 h-12z" fill="#dffcff"/><path d="M78 87 h36 l-18 22z" fill="#23b8e6"/>
    </g>`,
  penali: `
    <defs><radialGradient id="ball" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e3e1f5"/><stop offset="1" stop-color="#8f8ab8"/></radialGradient></defs>
    <g filter="url(#ds)">
      <path d="M12 84 V30 h72 v54" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
      <g stroke="rgba(255,255,255,.35)" stroke-width="1.2">${Array.from({ length: 6 }, (_, i) => `<line x1="${22 + i * 11}" y1="32" x2="${22 + i * 11}" y2="84"/>`).join('')}${Array.from({ length: 4 }, (_, i) => `<line x1="14" y1="${42 + i * 11}" x2="82" y2="${42 + i * 11}"/>`).join('')}</g>
    </g>
    <path class="fx-trail" d="M40 108 Q70 104 84 70" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>
    <g class="fx-ball" filter="url(#ds)">
      <circle cx="88" cy="66" r="24" fill="url(#ball)"/>
      <path d="M88 55 l10 7 -4 12 h-12 l-4 -12z" fill="#1b1640"/>
      <path d="M88 55 v-13 M98 62 l12 -4 M94 74 l7 10 M82 74 l-7 10 M78 62 l-12 -4" stroke="#1b1640" stroke-width="2.4"/>
      <ellipse cx="80" cy="54" rx="8" ry="5" fill="url(#shine)" transform="rotate(-30 80 54)"/>
    </g>`,
  kuglanje: `
    <defs>
      <linearGradient id="pin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d7d3f2"/><stop offset=".4" stop-color="#ffffff"/><stop offset="1" stop-color="#b8b2e0"/></linearGradient>
      <radialGradient id="bb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8fd0ff"/><stop offset=".45" stop-color="#3f6dff"/><stop offset="1" stop-color="#1a1070"/></radialGradient>
    </defs>
    <g class="fx-pin" filter="url(#ds)">
      <path d="M86 108 c-14 0 -16 -22 -10 -38 c4 -10 4 -16 2 -24 c-2 -10 2 -20 8 -20 s10 10 8 20 c-2 8 -2 14 2 24 c6 16 4 38 -10 38z" fill="url(#pin)"/>
      <rect x="78" y="42" width="16" height="4" rx="2" fill="#ff3d6a"/><rect x="79" y="49" width="14" height="3" rx="1.5" fill="#ff3d6a"/>
    </g>
    <g class="fx-roll" filter="url(#ds)">
      <circle cx="46" cy="76" r="34" fill="url(#bb)"/>
      <circle cx="38" cy="62" r="4.5" fill="#0f0a3a"/><circle cx="50" cy="58" r="4.5" fill="#0f0a3a"/><circle cx="46" cy="72" r="5" fill="#0f0a3a"/>
      <ellipse cx="32" cy="58" rx="12" ry="7" fill="url(#shine)" transform="rotate(-30 32 58)"/>
    </g>`,
  slotovi: `
    <defs><linearGradient id="cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6fb5"/><stop offset=".5" stop-color="#e0206e"/><stop offset="1" stop-color="#8a0c44"/></linearGradient></defs>
    <g filter="url(#ds)" class="fx-bob">
      <rect x="14" y="26" width="80" height="80" rx="16" fill="#6a0a36"/>
      <rect x="14" y="22" width="80" height="80" rx="16" fill="url(#cab)"/>
      <rect x="20" y="12" width="68" height="18" rx="9" fill="url(#goldg)"/>
      <text x="54" y="26" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-style="italic" font-size="12" fill="#8a3d00">JACKPOT</text>
      <rect x="22" y="40" width="64" height="40" rx="8" fill="#1b1640"/>
      ${[0, 1, 2].map((i) => `<rect x="${26 + i * 20}" y="44" width="16" height="32" rx="4" fill="#fff"/><text x="${34 + i * 20}" y="68" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-size="20" fill="#f0224f">7</text>`).join('')}
      <circle cx="54" cy="92" r="5" fill="url(#goldg)"/>
      <path d="M94 50 h8 v-20" fill="none" stroke="#c9c3e8" stroke-width="4" stroke-linecap="round"/>
      <circle class="fx-knob" cx="102" cy="26" r="7" fill="#ff3d6a"/>
      <ellipse cx="30" cy="32" rx="12" ry="5" fill="url(#shine)" transform="rotate(-20 30 32)"/>
    </g>`,
};

export function gameIcon(id: GameId) {
  return mk(`<svg class="gicon gicon-${id}" viewBox="0 0 120 120" aria-hidden="true"><defs>${DEFS}</defs>${ICONS[id]}</svg>`);
}

/* ------------------------------ Reward tiles ------------------------------ */

export function trophyIcon() {
  return mk(`<svg class="ricon" viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS}</defs>
    <g filter="url(#ds)">
      <path d="M30 18 h40 v18 a20 20 0 0 1 -40 0z" fill="url(#goldg)"/>
      <path d="M30 24 h-10 a10 10 0 0 0 10 18 M70 24 h10 a10 10 0 0 1 -10 18" fill="none" stroke="#ffc83d" stroke-width="5"/>
      <rect x="44" y="54" width="12" height="14" fill="#e07a00"/>
      <rect x="32" y="68" width="36" height="12" rx="4" fill="url(#goldg)"/>
      <path d="M50 24 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#fff6c8"/>
      <ellipse cx="38" cy="24" rx="6" ry="3" fill="url(#shine)"/>
    </g></svg>`);
}

export function giftIcon() {
  return mk(`<svg class="ricon" viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS}
    <linearGradient id="box" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#3f6dff"/></linearGradient></defs>
    <g filter="url(#ds)">
      <rect x="20" y="44" width="60" height="38" rx="6" fill="url(#box)"/>
      <rect x="16" y="32" width="68" height="16" rx="5" fill="#8fd0ff"/>
      <rect x="44" y="32" width="12" height="50" fill="#ff3fa0"/>
      <path class="fx-bow" d="M50 32 c-6 -14 -24 -14 -18 -4 c4 6 12 4 18 4 c6 0 14 2 18 -4 c6 -10 -12 -10 -18 4z" fill="#ff3fa0"/>
      <ellipse cx="30" cy="38" rx="7" ry="3" fill="url(#shine)"/>
    </g></svg>`);
}

export function helpIcon() {
  return mk(`<svg class="ricon" viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS}</defs>
    <g filter="url(#ds)">
      <path d="M14 22 h44 a8 8 0 0 1 8 8 v24 a8 8 0 0 1 -8 8 h-26 l-12 10 v-10 h-6 a8 8 0 0 1 -8 -8 v-24 a8 8 0 0 1 8 -8z" fill="url(#goldg)"/>
      <text x="36" y="54" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-size="30" fill="#8a3d00">?</text>
    </g>
    <g filter="url(#ds)" class="fx-bob">
      <path d="M48 40 h38 a8 8 0 0 1 8 8 v20 a8 8 0 0 1 -8 8 h-4 v10 l-12 -10 h-22 a8 8 0 0 1 -8 -8 v-20 a8 8 0 0 1 8 -8z" fill="#ff6fb5"/>
      <text x="67" y="68" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-size="26" fill="#fff">?</text>
    </g></svg>`);
}

export function shieldIcon() {
  return mk(`<svg class="ricon" viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS}
    <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6dffcb"/><stop offset="1" stop-color="#0ea879"/></linearGradient></defs>
    <g filter="url(#ds)">
      <path d="M50 10 L84 22 v26 c0 20 -14 34 -34 42 c-20 -8 -34 -22 -34 -42 v-26z" fill="url(#sh)"/>
      <path d="M34 50 l12 12 22 -24" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="36" cy="26" rx="10" ry="5" fill="url(#shine)"/>
    </g></svg>`);
}

export function clockIcon() {
  return mk(`<svg class="ricon" viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS}
    <radialGradient id="face" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d4ff"/></radialGradient></defs>
    <g filter="url(#ds)">
      <circle cx="50" cy="52" r="38" fill="#b35a00"/>
      <circle cx="50" cy="50" r="38" fill="url(#goldg)"/>
      <circle cx="50" cy="50" r="30" fill="url(#face)"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r1 = i % 3 ? 25 : 22;
        return `<line x1="${(50 + Math.sin(a) * r1).toFixed(1)}" y1="${(50 - Math.cos(a) * r1).toFixed(1)}" x2="${(50 + Math.sin(a) * 28).toFixed(1)}" y2="${(50 - Math.cos(a) * 28).toFixed(1)}" stroke="#2a1f7a" stroke-width="${i % 3 ? 1.5 : 3}" stroke-linecap="round"/>`;
      }).join('')}
      <path d="M50 50 V30 M50 50 L64 58" stroke="#7a3cff" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="4" fill="#ff3fa0"/>
      <ellipse cx="36" cy="30" rx="10" ry="5" fill="url(#shine)" transform="rotate(-30 36 30)"/>
    </g></svg>`);
}
