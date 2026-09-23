import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource/cormorant-garamond/700-italic.css';
import '@fontsource-variable/manrope';
import './styles/base.css';
import './styles/components.css';
import './styles/lobby.css';

import { h, svg, tween, easeOutCubic } from './core/dom';
import { store, REFILL_AMOUNT } from './core/store';
import { money, whole } from './core/format';
import { coinGlyph, toast } from './core/ui';
import { brandMark } from './core/art';
import { openFairModal } from './core/fairModal';
import { sfx } from './core/audio';
import { GAMES, gameById } from './games/registry';
import { renderLobby } from './pages/lobby';
import { renderHistory } from './pages/history';

const app = document.getElementById('app')!;

/* --------------------------------- Topbar --------------------------------- */

const nav = h(
  'nav.nav',
  { 'aria-label': 'Igre' },
  h('a', { href: '#/' }, 'Salon'),
  ...GAMES.map((g) => h('a', { href: `#/${g.id}` }, g.name)),
  h('a', { href: '#/istorija' }, 'Istorija'),
);

const walletAmt = h('span.wallet-amt', coinGlyph(), h('span', money(store.balance)));
const refillBtn = h(
  'button.btn.btn-gold.btn-sm',
  {
    type: 'button',
    onclick: () => {
      if (store.refill()) {
        sfx.win();
        toast(`Dopunjeno ${whole(REFILL_AMOUNT)} žetona. Igraj odgovorno.`, 'win');
      }
    },
  },
  'Dopuni',
);
const wallet = h('div.wallet', { 'aria-live': 'polite', title: 'Balans žetona' }, walletAmt, refillBtn);

const soundOn = () =>
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/><path d="M13 7a4 4 0 0 1 0 6M15 4.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  );
const soundOff = () =>
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/><path d="m13 8 4 4m0-4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  );
const soundBtn = h('button.icon-btn', {
  type: 'button',
  onclick: () => {
    store.sound = !store.sound;
    if (store.sound) sfx.click();
  },
});
const fairBtn = h(
  'button.icon-btn.hide-sm',
  { type: 'button', 'aria-label': 'Provably fair', title: 'Provably fair', onclick: () => void openFairModal() },
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2 3.5 4.5v5c0 4 2.8 7.3 6.5 8.5 3.7-1.2 6.5-4.5 6.5-8.5v-5L10 2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m7 10 2 2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  ),
);

const topbar = h(
  'header.topbar',
  h(
    'div.container.topbar-in',
    h('a.brand', { href: '#/', 'aria-label': 'KEC — početna' }, brandMark(), h('span', h('span.brand-word.gold-text', 'KEC'), h('span.brand-sub', 'kazino salon'))),
    nav,
    h('div.top-actions', wallet, fairBtn, soundBtn),
  ),
);

const main = h('main.page');
const footer = h(
  'footer.footer',
  h(
    'div.container.footer-in',
    h(
      'div',
      { style: 'display:flex;align-items:center;max-width:620px' },
      h('span.age', '18+'),
      h(
        'span',
        'KEC je demo sa virtuelnim žetonima. Žetoni nemaju novčanu vrednost i ne mogu se uplatiti ni isplatiti. Igre na sreću mogu da izazovu zavisnost. Ako ti igra prestane da bude zabava, napravi pauzu.',
      ),
    ),
    h('div', h('span.brand-word.gold-text', { style: 'font-size:20px' }, 'KEC'), h('div', '© 2026 · Sve igre proverljive preko HMAC-SHA256')),
  ),
);

app.append(topbar, main, footer);

/* ------------------------------ Wallet sync ------------------------------- */

let shown = store.balance;
let anim = 0;
function syncWallet() {
  const target = store.balance;
  const from = shown;
  wallet.classList.remove('bump', 'dip');
  void wallet.offsetWidth;
  if (target !== from) wallet.classList.add(target > from ? 'bump' : 'dip');
  const id = ++anim;
  const label = walletAmt.lastElementChild as HTMLElement;
  void tween(
    Math.min(900, 250 + Math.abs(target - from) / 20),
    (t) => {
      if (id !== anim) return;
      shown = from + (target - from) * t;
      label.textContent = money(shown);
    },
    easeOutCubic,
  );
  refillBtn.hidden = !store.canRefill;
  soundBtn.replaceChildren(store.sound ? soundOn() : soundOff());
  soundBtn.setAttribute('aria-label', store.sound ? 'Isključi zvuk' : 'Uključi zvuk');
}
store.subscribe(syncWallet);
syncWallet();

document.addEventListener('kec:fair', () => void openFairModal());

/* --------------------------------- Router --------------------------------- */

let cleanup: (() => void) | null = null;
let routeToken = 0;

async function route() {
  const token = ++routeToken;
  const path = location.hash.replace(/^#\/?/, '').split('?')[0];
  cleanup?.();
  cleanup = null;

  nav.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href')!.replace(/^#\/?/, '');
    a.classList.toggle('active', href === path);
    if (href === path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  nav.querySelector('a.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });

  const host = h('div.container.route');
  main.replaceChildren(host);
  window.scrollTo({ top: 0 });

  const game = gameById(path);
  if (game) {
    document.title = `${game.name} — KEC`;
    host.append(h('div.loading', h('span.loader')));
    const mod = await game.load();
    if (token !== routeToken) return;
    host.replaceChildren();
    cleanup = mod.mount(host);
  } else if (path === 'istorija') {
    document.title = 'Istorija opklada — KEC';
    cleanup = renderHistory(host);
  } else {
    document.title = 'KEC — Kazino salon';
    cleanup = renderLobby(host);
  }
}

window.addEventListener('hashchange', route);
void route();
