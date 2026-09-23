/**
 * Generator slika za deljenje i ikone aplikacije (koristi `npm run assets`).
 * Crta se istim SVG ilustracijama kao sajt, pa je brend uvek dosledan.
 */
import '@fontsource-variable/exo-2';
import '@fontsource-variable/exo-2/wght-italic.css';
import '@fontsource-variable/manrope';
import '../../src/styles/base.css';
import '../../src/styles/lobby.css';
import { brandMark, mascot, gameIcon } from '../../src/core/art';
import type { GameId } from '../../src/core/store';
import { h } from '../../src/core/dom';

const root = document.getElementById('root')!;
document.body.style.margin = '0';
document.body.style.background = 'transparent';

const css = document.createElement('style');
css.textContent = `
  .og { position: relative; width: 1200px; height: 630px; overflow: hidden; font-family: var(--display);
    background: radial-gradient(700px 500px at 80% 20%, rgba(122,60,255,.55), transparent 60%),
      radial-gradient(600px 500px at 0% 100%, rgba(63,123,255,.35), transparent 60%),
      radial-gradient(500px 400px at 60% 110%, rgba(255,63,160,.3), transparent 60%), #0a0722; color: #fff; }
  .og .star { position: absolute; border-radius: 50%; background: #fff; }
  .og .left { position: absolute; left: 80px; top: 110px; width: 600px; }
  .og .brand { display: flex; align-items: center; gap: 22px; }
  .og .brand-mark { width: 110px; height: 110px; filter: drop-shadow(0 16px 30px rgba(122,60,255,.7)); }
  .og h1 { font-size: 150px; font-weight: 900; font-style: italic; letter-spacing: .02em; line-height: 1;
    background: linear-gradient(180deg,#fff 30%,#c4b4ff); -webkit-background-clip: text; background-clip: text; color: transparent; margin: 0; }
  .og .tagline { margin-top: 26px; font-size: 40px; font-weight: 800; line-height: 1.15; }
  .og .tagline span { background: linear-gradient(90deg,#38d6ff,#b48cff 50%,#ff3fa0); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .og .chips { display: flex; gap: 12px; margin-top: 34px; }
  .og .chip2 { padding: 10px 18px; border-radius: 14px; font-size: 22px; font-weight: 800; background: rgba(255,255,255,.08); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.18); }
  .og .chip2.g { color: #3dffb0; }
  .og .mascot { position: absolute; right: 120px; top: 110px; width: 330px; height: auto; filter: drop-shadow(0 40px 50px rgba(0,0,0,.55)); }
  .og .gi { position: absolute; width: 120px; height: 120px; filter: drop-shadow(0 16px 20px rgba(0,0,0,.5)); }
  .icon { position: relative; overflow: hidden; display: grid; place-items: center;
    background: radial-gradient(120% 120% at 20% 10%, #6a3cff, #2a1470 70%); }
  .icon .brand-mark { filter: none; }
`;
document.head.append(css);

function og() {
  const el = h('div.og#og');
  for (let i = 0; i < 90; i++) {
    const s = h('i.star');
    const size = Math.random() < 0.2 ? 3 : 2;
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${0.2 + Math.random() * 0.6}`;
    el.append(s);
  }
  el.append(
    h(
      'div.left',
      h('div.brand', brandMark(), h('h1', 'KEC')),
      h('div.tagline', 'Game salon. ', h('span', 'Sedam igara,'), h('br'), 'jedan balans.'),
      h('div.chips', h('span.chip2.g', '✓ Provably fair'), h('span.chip2', 'Virtuelni žetoni'), h('span.chip2', '18+')),
    ),
  );
  const m = mascot('mascot');
  el.append(m);
  const spots: [GameId, number, number, number][] = [
    ['rulet', 760, 40, -10],
    ['slotovi', 1050, 70, 8],
    ['blackjack', 700, 420, -8],
    ['mines', 1060, 430, 10],
    ['penali', 900, 490, 0],
  ];
  for (const [id, x, y, r] of spots) {
    const g = gameIcon(id);
    g.classList.add('gi');
    g.style.left = x + 'px';
    g.style.top = y + 'px';
    g.style.transform = `rotate(${r}deg)`;
    el.append(g);
  }
  return el;
}

function icon(size: number, pad: number, id: string, round = 0) {
  const el = h('div.icon#' + id);
  el.style.cssText = `width:${size}px;height:${size}px;border-radius:${round}px`;
  const b = brandMark();
  b.style.width = b.style.height = `${size - pad * 2}px`;
  el.append(b);
  return el;
}

/** Ikona bez pozadine (favicon): samo znak. */
function bare(size: number, id: string) {
  const el = h('div#' + id);
  el.style.cssText = `width:${size}px;height:${size}px;display:grid;place-items:center`;
  const b = brandMark();
  b.style.cssText = `width:${size}px;height:${size}px;filter:none`;
  el.append(b);
  return el;
}

root.append(
  og(),
  bare(32, 'favicon-32'),
  icon(180, 18, 'apple-touch-icon'),
  icon(192, 16, 'icon-192'),
  icon(512, 40, 'icon-512'),
  // maskable: znak mora da stane u centralni krug od 80%
  icon(512, 110, 'icon-maskable-512'),
);
document.fonts.ready.then(() => document.body.setAttribute('data-ready', '1'));
