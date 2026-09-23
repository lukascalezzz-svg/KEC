import { h, svg } from './dom';
import { money, mult, round2, compact } from './format';
import { store, type GameId } from './store';
import { coinIcon, gameIcon } from './art';
import { sfx } from './audio';

/* ---------------------------------- Toast --------------------------------- */

let toastHost: HTMLElement | null = null;
export function toast(text: string, kind: 'info' | 'win' | 'warn' = 'info') {
  if (!toastHost) {
    toastHost = h('div.toasts', { role: 'status', 'aria-live': 'polite' });
    document.body.append(toastHost);
  }
  const t = h('div.toast.' + kind, text);
  toastHost.append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3000);
}

/* ---------------------------------- Chip ---------------------------------- */

export const CHIP_VALUES = [10, 50, 100, 500, 1000, 5000] as const;
const chipTone: Record<number, string> = {
  10: 'ivory',
  50: 'red',
  100: 'green',
  500: 'onyx',
  1000: 'violet',
  5000: 'gold',
};
export function chipTone_(v: number) {
  let tone = 'ivory';
  for (const c of CHIP_VALUES) if (v >= c) tone = chipTone[c];
  return tone;
}
export function chip(value: number, size: 'sm' | 'md' | 'lg' = 'md') {
  return h('span.chip.' + chipTone_(value) + '.' + size, { 'aria-hidden': 'true' }, h('span.chip-face', compact(value)));
}

/* ------------------------------- Bet input -------------------------------- */

export interface BetInput {
  el: HTMLElement;
  readonly value: number;
  set(v: number): void;
  disable(d: boolean): void;
}

export function betInput(label = 'Ulog', initial = 100): BetInput {
  let value = initial;
  const input = h('input.bet-field', {
    type: 'text',
    inputmode: 'decimal',
    value: money(value),
    'aria-label': label,
  });
  const clamp = (v: number) => round2(Math.max(1, Math.min(v, Math.max(1, store.balance))));
  const set = (v: number) => {
    value = Number.isFinite(v) ? clamp(v) : value;
    input.value = money(value);
  };
  input.addEventListener('focus', () => {
    input.value = String(value).replace('.', ',');
    input.select();
  });
  input.addEventListener('blur', () => set(parseFloat(input.value.replace(/\./g, '').replace(',', '.'))));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });

  const btn = (text: string, fn: () => void, title: string) =>
    h('button.bet-mod', { type: 'button', title, onclick: () => (sfx.click(), fn()) }, text);

  const mods = [
    btn('½', () => set(value / 2), 'Prepolovi'),
    btn('2×', () => set(value * 2), 'Dupliraj'),
    btn('MAX', () => set(store.balance), 'Ceo balans'),
  ];
  const quick = h(
    'div.bet-quick',
    ...[10, 100, 500, 1000].map((v) =>
      h('button.bet-q', { type: 'button', onclick: () => (sfx.chip(), set(v)) }, chip(v, 'sm'), h('span', compact(v))),
    ),
  );

  const el = h(
    'div.bet',
    h('label.field-label', h('span', label), h('span.muted.small', 'žetoni')),
    h('div.bet-row', h('span.bet-glyph', coinIcon('bet-coin')), input, h('div.bet-mods', ...mods)),
    quick,
  );

  return {
    el,
    get value() {
      return value;
    },
    set,
    disable(d: boolean) {
      el.classList.toggle('is-disabled', d);
      input.disabled = d;
      el.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = d));
    },
  };
}

/* ------------------------------- Game shell ------------------------------- */

export interface Shell {
  root: HTMLElement;
  panel: HTMLElement;
  stage: HTMLElement;
}

export function gameShell(o: { id: GameId; title: string; kicker: string; rtp: string; rules: string[]; extra?: string }): Shell {
  const rules = h(
    'details.rules',
    h('summary', 'Pravila i isplate'),
    h('ul', ...o.rules.map((r) => h('li', { html: r }))),
  );
  const panel = h('aside.panel');
  const stage = h('section.stage');
  const root = h(
    'div.game.gm-' + o.id,
    h(
      'header.game-head',
      h(
        'div.game-id',
        h('div.game-ic', gameIcon(o.id)),
        h('div', h('a.back-link', { href: '#/' }, '← Salon'), h('h1.game-title', o.title), h('p.kicker', o.kicker)),
      ),
      h(
        'div.game-badges',
        h('span.badge', h('b', 'RTP'), ' ' + o.rtp),
        o.extra ? h('span.badge', o.extra) : null,
        h('button.badge.badge-btn', { type: 'button', onclick: () => document.dispatchEvent(new CustomEvent('kec:fair')) }, shieldGlyph(), 'Provably fair'),
      ),
    ),
    h('div.game-body', stage, h('div.panel-wrap', panel, rules)),
  );
  return { root, panel, stage };
}

export function shieldGlyph() {
  return svg(
    `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 2 3.5 4.5v5c0 4 2.8 7.3 6.5 8.5 3.7-1.2 6.5-4.5 6.5-8.5v-5L10 2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m7 10 2 2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );
}

/* --------------------------- Result celebration --------------------------- */

export function celebrate(stage: HTMLElement, bet: number, payout: number, label?: string) {
  stage.querySelector('.result-flash')?.remove();
  const profit = payout - bet;
  const multiplier = bet > 0 ? payout / bet : 0;
  const kind = payout > bet ? 'win' : payout > 0 && payout >= bet ? 'push' : 'lose';
  const big = multiplier >= 5;
  const node = h(
    'div.result-flash.' + kind + (big ? '.big' : ''),
    h('div.rf-label', label ?? (kind === 'win' ? 'Dobitak' : kind === 'push' ? 'Nerešeno' : 'Bez dobitka')),
    kind !== 'lose' ? h('div.rf-amount', (profit > 0 ? '+' : '') + money(profit || payout)) : null,
    kind === 'win' ? h('div.rf-mult', mult(multiplier)) : null,
  );
  stage.append(node);
  if (kind === 'win') {
    sfx.win(big);
    if (big) sparkle(stage);
  } else if (kind === 'lose') sfx.lose();
  setTimeout(() => node.classList.add('out'), big ? 2600 : 1700);
  setTimeout(() => node.remove(), big ? 3100 : 2200);
}

export function sparkle(host: HTMLElement, n = 36) {
  const layer = h('div.sparkles', { 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) {
    const s = h('i');
    s.style.setProperty('--x', `${(Math.random() - 0.5) * 520}px`);
    s.style.setProperty('--y', `${-80 - Math.random() * 280}px`);
    s.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    s.style.setProperty('--d', `${Math.random() * 0.25}s`);
    s.style.left = `${40 + Math.random() * 20}%`;
    layer.append(s);
  }
  host.append(layer);
  setTimeout(() => layer.remove(), 2200);
}

/** Zajednička provera pre opklade. */
export function ensureFunds(amount: number): boolean {
  if (amount <= 0) {
    toast('Unesi ulog veći od nule.', 'warn');
    return false;
  }
  if (!store.canAfford(amount)) {
    toast(store.canRefill ? 'Nemaš dovoljno žetona. Dopuni balans u zaglavlju.' : 'Ulog je veći od balansa.', 'warn');
    return false;
  }
  return true;
}

/* ------------------------------- Quick bar -------------------------------- */

/**
 * Na telefonu je panel ispod stola, pa bi igrač skrolovao za svaku rundu.
 * Traka pri dnu ekrana preslikava glavna dugmad (tekst, stanje, boju) i pojavljuje se
 * samo dok originali nisu vidljivi. Klik na kopiju klikće original.
 */
export function quickBar(host: HTMLElement, sources: HTMLButtonElement[]) {
  const bar = h('div.quickbar.off');
  const proxies = sources.map((src) => {
    const b = h('button', { type: 'button', tabindex: '-1', 'aria-hidden': 'true' });
    b.addEventListener('click', () => src.click());
    bar.append(b);
    return b;
  });
  const label = (s: HTMLButtonElement) => (s.firstChild?.nodeType === Node.TEXT_NODE ? s.firstChild.textContent : s.textContent) ?? '';
  const sync = () => {
    const enabled = sources.filter((s) => !s.disabled);
    const visible = enabled.length ? enabled : sources.slice(0, 1);
    proxies.forEach((p, i) => {
      const s = sources[i];
      p.hidden = !visible.includes(s);
      p.className = s.className.replace(/\bbtn-(block|lg)\b/g, '') + ' qb';
      p.disabled = s.disabled;
      p.textContent = label(s).trim();
    });
  };
  const mo = new MutationObserver(sync);
  for (const s of sources) mo.observe(s, { attributes: true, childList: true, characterData: true, subtree: true });
  const io = new IntersectionObserver(([e]) => bar.classList.toggle('off', e.isIntersecting), { threshold: 0.6 });
  io.observe(sources[0]);
  sync();
  host.append(bar);
}
