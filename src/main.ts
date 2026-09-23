import '@fontsource-variable/exo-2';
import '@fontsource-variable/exo-2/wght-italic.css';
import '@fontsource-variable/manrope';
import './styles/base.css';
import './styles/components.css';
import './styles/lobby.css';

import { h, svg, tween, easeOutCubic } from './core/dom';
import { store, REFILL_AMOUNT } from './core/store';
import { money, whole } from './core/format';
import { toast } from './core/ui';
import { brandMark, coinIcon } from './core/art';
import { openFairModal } from './core/fairModal';
import { openDaily, ageGate, startRealityCheck } from './core/modals';
import { sfx } from './core/audio';
import { GAMES, gameById } from './games/registry';
import { renderLobby } from './pages/lobby';
import { renderHistory } from './pages/history';
import { renderPrivacy, renderTerms, renderResponsible, fmtDuration } from './pages/legal';
import { mascot } from './core/art';

const app = document.getElementById('app')!;

/* --------------------------------- Zvezde --------------------------------- */

const stars = h('div.stars', { 'aria-hidden': 'true' });
for (let i = 0; i < 70; i++) {
  const s = h('i');
  const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1;
  s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${0.3 + Math.random() * 0.6};--t:${3 + Math.random() * 5}s;--d:${-Math.random() * 6}s`;
  stars.append(s);
}

/* --------------------------------- Topbar --------------------------------- */

const nav = h(
  'nav.nav',
  { 'aria-label': 'Igre' },
  h('a', { href: '#/' }, 'Salon'),
  ...GAMES.map((g) => h('a', { href: `#/${g.id}` }, g.name)),
  h('a', { href: '#/istorija' }, 'Istorija'),
);

const walletNum = h('span', money(store.balance));
const walletAmt = h('span.wallet-amt', coinIcon(), walletNum);
const refillBtn = h(
  'button.btn.btn-cash',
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
const giftBtn = h('button.btn.btn-primary', { type: 'button', 'aria-label': 'Dnevna nagrada', title: 'Dnevna nagrada', onclick: () => openDaily() }, '+');
const wallet = h('div.wallet', { 'aria-live': 'polite', title: 'Balans žetona' }, walletAmt, refillBtn, giftBtn);

const soundOn = () =>
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/><path d="M13 7a4 4 0 0 1 0 6M15 4.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  );
const soundOff = () =>
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/><path d="m13 8 4 4m0-4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  );
const soundBtn = h('button.icon-btn', {
  type: 'button',
  onclick: () => {
    store.sound = !store.sound;
    if (store.sound) sfx.click();
  },
});
const shieldSvg = () =>
  svg(
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2 3.5 4.5v5c0 4 2.8 7.3 6.5 8.5 3.7-1.2 6.5-4.5 6.5-8.5v-5L10 2z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m7 10 2 2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );
const fairBtn = h('button.icon-btn.hide-sm', { type: 'button', 'aria-label': 'Provably fair', title: 'Provably fair', onclick: () => void openFairModal() }, shieldSvg());

const topbar = h(
  'header.topbar',
  h(
    'div.container.topbar-in',
    h('a.brand', { href: '#/', 'aria-label': 'KEC — početna' }, brandMark(), h('span', h('span.brand-word', 'KEC'), h('span.brand-sub', 'Game salon'))),
    nav,
    h('div.top-actions', wallet, fairBtn, soundBtn),
  ),
);

/* -------------------------------- Tab bar -------------------------------- */

const ico = (d: string) => svg(`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`);
const tabbar = h(
  'nav.tabbar',
  { 'aria-label': 'Glavni meni' },
  h('a', { href: '#/', 'data-tab': '' }, ico('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill="currentColor"/>'), 'Salon'),
  h(
    'a',
    { href: '#/slotovi', 'data-tab': 'slotovi' },
    ico('<rect x="3" y="5" width="18" height="14" rx="4" fill="currentColor"/><path d="M8 9v6M12 9v6M16 9v6" stroke="#140f38" stroke-width="2" stroke-linecap="round"/>'),
    'Jackpot',
  ),
  h(
    'button',
    { type: 'button', onclick: () => openDaily() },
    ico('<rect x="4" y="10" width="16" height="10" rx="2" fill="currentColor"/><rect x="3" y="7" width="18" height="4" rx="1.5" fill="currentColor"/><path d="M12 7v13" stroke="#140f38" stroke-width="2"/><path d="M12 7c-2-4-6-4-5-1 1 2 5 1 5 1s4 1 5-1c1-3-3-3-5 1z" fill="currentColor"/>'),
    'Nagrada',
  ),
  h(
    'a',
    { href: '#/istorija', 'data-tab': 'istorija' },
    ico('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    'Istorija',
  ),
);

const main = h('main.page');
const footer = h(
  'footer.footer',
  h(
    'div.container.footer-in',
    h(
      'div',
      { style: 'display:flex;align-items:center;max-width:640px' },
      h('span.age', '18+'),
      h(
        'span',
        'KEC je demo sa virtuelnim žetonima. Žetoni nemaju novčanu vrednost i ne mogu se uplatiti ni isplatiti. Igre na sreću mogu da izazovu zavisnost. Ako igra prestane da bude zabava, napravi pauzu.',
      ),
    ),
    h(
      'div.footer-side',
      h(
        'nav.footer-links',
        { 'aria-label': 'Pravne informacije' },
        h('a', { href: '#/privatnost' }, 'Politika privatnosti'),
        h('a', { href: '#/uslovi' }, 'Uslovi korišćenja'),
        h('a', { href: '#/odgovorno-igranje' }, 'Odgovorno igranje'),
        h('button', { type: 'button', onclick: () => void openFairModal() }, 'Provably fair'),
      ),
      h('div', h('span.brand-word', { style: 'font-size:20px' }, 'KEC'), h('div', '© 2026 · Svi ishodi proverljivi preko HMAC-SHA256')),
    ),
  ),
);

app.append(stars, topbar, main, footer, tabbar);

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
  void tween(
    Math.min(900, 250 + Math.abs(target - from) / 20),
    (t) => {
      if (id !== anim) return;
      shown = from + (target - from) * t;
      walletNum.textContent = money(shown);
    },
    easeOutCubic,
  );
  refillBtn.hidden = !store.canRefill;
  giftBtn.hidden = store.canRefill;
  giftBtn.classList.toggle('ready', store.dailyIn === 0);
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

  for (const a of [...nav.querySelectorAll('a'), ...tabbar.querySelectorAll('a')]) {
    const href = a.getAttribute('href')!.replace(/^#\/?/, '');
    const on = href === path;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  nav.querySelector('a.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });

  const host = h('div.container.route');
  main.replaceChildren(host);
  window.scrollTo({ top: 0 });

  const game = gameById(path);
  if (game && store.pausedFor > 0) {
    document.title = 'Pauza — KEC';
    host.append(pauseScreen());
  } else if (game) {
    document.title = `${game.name} — KEC`;
    host.append(h('div.loading', h('span.loader')));
    try {
      const mod = await game.load();
      if (token !== routeToken) return;
      host.replaceChildren();
      cleanup = mod.mount(host);
    } catch {
      // najčešće: nova verzija sajta je objavljena, a stari fajl više ne postoji
      if (token !== routeToken) return;
      host.replaceChildren(errorScreen());
    }
  } else if (path === 'istorija') {
    document.title = 'Istorija opklada — KEC';
    cleanup = renderHistory(host);
  } else if (path === 'privatnost') {
    document.title = 'Politika privatnosti — KEC';
    cleanup = renderPrivacy(host);
  } else if (path === 'uslovi') {
    document.title = 'Uslovi korišćenja — KEC';
    cleanup = renderTerms(host);
  } else if (path === 'odgovorno-igranje') {
    document.title = 'Odgovorno igranje — KEC';
    cleanup = renderResponsible(host);
  } else {
    document.title = 'KEC — Game salon';
    cleanup = renderLobby(host);
  }
}

function pauseScreen() {
  return h(
    'div.state-screen',
    mascot('mascot'),
    h('p.kicker', 'Samoisključenje'),
    h('h1', 'Pauza je aktivna'),
    h('p.muted', `Igre su zaključane još ${fmtDuration(store.pausedFor)}. Tako si podesio i to poštujemo.`),
    h('div.state-actions', h('a.btn', { href: '#/odgovorno-igranje' }, 'Odgovorno igranje'), h('a.btn.btn-primary', { href: '#/' }, 'Nazad u salon')),
  );
}

function errorScreen() {
  return h(
    'div.state-screen',
    mascot('mascot'),
    h('p.kicker', 'Nešto je zapelo'),
    h('h1', 'Igra nije učitana'),
    h('p.muted', 'Verovatno je objavljena nova verzija sajta ili je veza prekinuta. Osveži stranicu i probaj ponovo.'),
    h('div.state-actions', h('button.btn.btn-primary', { type: 'button', onclick: () => location.reload() }, 'Osveži stranicu')),
  );
}

window.addEventListener('hashchange', route);
void route();
ageGate();
startRealityCheck();
