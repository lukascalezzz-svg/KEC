import { svg } from './dom';
import type { GameId } from './store';

let uid = 0;
/** Svaki SVG dobija svoj id gradijenta — deljeni id puca kad je prvi primerak skriven. */
function uniq(markup: string) {
  const id = 'gg' + ++uid;
  return markup.replace(/url\(#gg\)/g, `url(#${id})`).replace('id="gg"', `id="${id}"`);
}

const GOLD = `<defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e6b0"/><stop offset=".5" stop-color="#d8b86e"/><stop offset="1" stop-color="#a37d3a"/></linearGradient></defs>`;

export const SPADE_PATH =
  'M32 8c-6 9.5-19 16.5-19 27 0 6 4.8 10.6 10.6 10.6 3 0 5.6-1.2 7.3-3.2-.5 5.3-2.4 9.5-6.1 12.6h14.4c-3.7-3.1-5.6-7.3-6.1-12.6 1.7 2 4.3 3.2 7.3 3.2C46.2 45.6 51 41 51 35c0-10.5-13-17.5-19-27z';

export function brandMark() {
  return svg(uniq(`<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true">${GOLD}
    <rect x="3" y="3" width="58" height="58" rx="14" fill="#0e0c09" stroke="url(#gg)" stroke-width="1.5"/>
    <rect x="7.5" y="7.5" width="49" height="49" rx="10" fill="none" stroke="rgba(212,178,106,.3)" stroke-width="1"/>
    <path d="${SPADE_PATH}" transform="translate(6.4 5.6) scale(.8)" fill="url(#gg)"/>
  </svg>`));
}

const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];

function wheelArt() {
  const cx = 160,
    cy = 130,
    r1 = 104,
    r2 = 78;
  let seg = '';
  ORDER.forEach((n, i) => {
    const a0 = (i / 37) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / 37) * Math.PI * 2 - Math.PI / 2;
    const p = (r: number, a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    const fill = n === 0 ? '#1f7a55' : RED.includes(n) ? '#a3202f' : '#15120e';
    seg += `<path d="M${p(r2, a0)} L${p(r1, a0)} A${r1},${r1} 0 0 1 ${p(r1, a1)} L${p(r2, a1)} A${r2},${r2} 0 0 0 ${p(r2, a0)}Z" fill="${fill}" stroke="rgba(212,178,106,.55)" stroke-width=".6"/>`;
  });
  return `<g class="spin-slow" style="transform-origin:${cx}px ${cy}px">${seg}</g>
    <circle cx="${cx}" cy="${cy}" r="${r1 + 8}" fill="none" stroke="url(#gg)" stroke-width="6"/>
    <circle cx="${cx}" cy="${cy}" r="${r2}" fill="#0c0a07" stroke="url(#gg)" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${r2 - 20}" fill="none" stroke="rgba(212,178,106,.35)"/>
    <path d="M${cx} ${cy - 30} L${cx + 5} ${cy} L${cx} ${cy + 30} L${cx - 5} ${cy}Z M${cx - 30} ${cy} L${cx} ${cy - 5} L${cx + 30} ${cy} L${cx} ${cy + 5}Z" fill="url(#gg)"/>
    <circle cx="${cx + 70}" cy="${cy - 62}" r="6" fill="#f6f1e6"/>`;
}

function miniCard(x: number, y: number, rot: number, rank: string, suit: string, red = false, w = 70) {
  const hgt = w * 1.4;
  const col = red ? '#b01f35' : '#16130f';
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="${-w / 2}" y="${-hgt / 2}" width="${w}" height="${hgt}" rx="7" fill="#f6efe0" stroke="rgba(0,0,0,.25)"/>
    <rect x="${-w / 2 + 4}" y="${-hgt / 2 + 4}" width="${w - 8}" height="${hgt - 8}" rx="4" fill="none" stroke="rgba(140,106,46,.25)"/>
    <text x="${-w / 2 + 8}" y="${-hgt / 2 + 22}" font-family="Cormorant Garamond,serif" font-weight="700" font-size="20" fill="${col}">${rank}</text>
    <text x="0" y="${w * 0.2}" text-anchor="middle" font-size="${w * 0.55}" fill="${col}">${suit}</text>
  </g>`;
}

const ART: Record<GameId, () => string> = {
  blackjack: () => `
    <ellipse cx="160" cy="250" rx="220" ry="120" fill="rgba(26,74,58,.55)"/>
    <path d="M10 200 Q160 110 310 200" fill="none" stroke="rgba(212,178,106,.35)" stroke-dasharray="2 5"/>
    ${miniCard(130, 128, -9, 'A', '♠')}
    ${miniCard(185, 122, 8, 'K', '♥', true)}
    <text x="160" y="218" text-anchor="middle" font-family="Cormorant Garamond,serif" font-style="italic" font-weight="700" font-size="38" fill="url(#gg)">21</text>`,
  rulet: wheelArt,
  poker: () => `
    ${miniCard(90, 140, -20, '10', '♠', false, 58)}
    ${miniCard(123, 128, -10, 'J', '♠', false, 58)}
    ${miniCard(160, 124, 0, 'Q', '♠', false, 58)}
    ${miniCard(197, 128, 10, 'K', '♠', false, 58)}
    ${miniCard(230, 140, 20, 'A', '♠', false, 58)}
    <text x="160" y="222" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="800" letter-spacing="4" font-size="11" fill="url(#gg)">ROJAL FLEŠ · ×800</text>`,
  mines: () => {
    let cells = '';
    const gem = [2, 6, 8, 12, 17];
    for (let i = 0; i < 25; i++) {
      const x = 85 + (i % 5) * 31,
        y = 45 + Math.floor(i / 5) * 31;
      const isGem = gem.includes(i),
        isMine = i === 13;
      cells += `<rect x="${x}" y="${y}" width="27" height="27" rx="5" fill="${isGem || isMine ? '#0c0a07' : '#221e17'}" stroke="${isGem ? 'rgba(212,178,106,.6)' : 'rgba(212,178,106,.15)'}"/>`;
      if (isGem) cells += `<path d="M${x + 13.5} ${y + 6}l7 6-7 10-7-10z" fill="url(#gg)"/>`;
      if (isMine) cells += `<circle cx="${x + 13.5}" cy="${y + 14.5}" r="7" fill="#b3263a"/><circle cx="${x + 11}" cy="${y + 12}" r="2" fill="#ffb3bd"/>`;
    }
    return cells;
  },
  penali: () => `
    <rect x="60" y="40" width="200" height="100" fill="none" stroke="#f3ebdd" stroke-width="4"/>
    <g stroke="rgba(243,235,221,.18)">${Array.from({ length: 12 }, (_, i) => `<line x1="${68 + i * 16}" y1="44" x2="${68 + i * 16}" y2="140"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<line x1="62" y1="${52 + i * 16}" x2="258" y2="${52 + i * 16}"/>`).join('')}</g>
    <path d="M40 140 H280" stroke="rgba(243,235,221,.4)"/>
    <path d="M160 238 Q150 150 225 70" fill="none" stroke="url(#gg)" stroke-width="2" stroke-dasharray="4 6"/>
    <circle cx="225" cy="70" r="11" fill="#f6f1e6"/><path d="M225 62l6 4-2 7h-8l-2-7z" fill="#15120e"/>
    <g transform="translate(120 88) rotate(-28)"><rect x="-8" y="-4" width="16" height="44" rx="7" fill="#d4b26a"/><circle cx="0" cy="-12" r="8" fill="#e8dcc4"/><rect x="-30" y="0" width="22" height="7" rx="3.5" fill="#d4b26a"/></g>
    <circle cx="160" cy="238" r="12" fill="#f6f1e6"/>`,
  kuglanje: () => {
    const pins = [
      [160, 70],
      [148, 90],
      [172, 90],
      [136, 110],
      [160, 110],
      [184, 110],
      [124, 130],
      [148, 130],
      [172, 130],
      [196, 130],
    ].reverse();
    return `<path d="M110 250 L140 30 H180 L210 250Z" fill="rgba(212,178,106,.08)" stroke="rgba(212,178,106,.25)"/>
    ${pins.map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="6" rx="6" ry="9" fill="#f6f1e6"/><circle cx="0" cy="-6" r="4" fill="#f6f1e6"/><rect x="-4.5" y="-2" width="9" height="2.4" fill="#b3263a"/></g>`).join('')}
    <circle cx="165" cy="215" r="20" fill="#15120e" stroke="url(#gg)" stroke-width="2"/><circle cx="159" cy="207" r="2.4" fill="#d4b26a"/><circle cx="167" cy="205" r="2.4" fill="#d4b26a"/><circle cx="163" cy="213" r="2.4" fill="#d4b26a"/>`;
  },
  slotovi: () => `
    <rect x="50" y="50" width="220" height="140" rx="16" fill="#0c0a07" stroke="url(#gg)" stroke-width="2"/>
    ${[0, 1, 2].map((i) => `<rect x="${64 + i * 66}" y="64" width="60" height="112" rx="8" fill="#f3ebdd"/><text x="${94 + i * 66}" y="140" text-anchor="middle" font-family="Cormorant Garamond,serif" font-weight="700" font-size="58" fill="#a3202f">7</text>`).join('')}
    <path d="M50 120 H270" stroke="#d4b26a" stroke-width="2" opacity=".8"/>
    <circle cx="290" cy="80" r="8" fill="#b3263a"/><path d="M290 88 V150" stroke="#d4b26a" stroke-width="3"/>`,
};

export function gameArt(id: GameId) {
  return svg(uniq(`<svg class="tile-art-svg" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${GOLD}${ART[id]()}</svg>`));
}
