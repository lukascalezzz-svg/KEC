import '../styles/poker.css';
import { h, wait } from '../core/dom';
import { type Card, cardEl, fullDeck, reveal, cardName } from '../core/cards';
import { draw, shuffle } from '../core/fair';
import { store } from '../core/store';
import { money } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell } from '../core/ui';
import { sfx } from '../core/audio';

export const PAYTABLE = [
  { id: 'royal', name: 'Rojal fleš', pay: 800 },
  { id: 'sflush', name: 'Skala u boji', pay: 50 },
  { id: 'quads', name: 'Poker', pay: 25 },
  { id: 'full', name: 'Ful', pay: 9 },
  { id: 'flush', name: 'Boja', pay: 6 },
  { id: 'straight', name: 'Kenta', pay: 4 },
  { id: 'trips', name: 'Triling', pay: 3 },
  { id: 'twopair', name: 'Dva para', pay: 2 },
  { id: 'jacks', name: 'Par žandara ili jači', pay: 1 },
] as const;

export type HandId = (typeof PAYTABLE)[number]['id'] | null;

export function evaluate(cards: Card[]): HandId {
  const ranks = cards.map((c) => c.r).sort((a, b) => a - b);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);
  const flush = cards.every((c) => c.s === cards[0].s);
  const unique = counts.size === 5;
  const wheel = ranks.join() === '1,2,3,4,5';
  const broadway = ranks.join() === '1,10,11,12,13';
  const straight = unique && (ranks[4] - ranks[0] === 4 || broadway || wheel);

  if (straight && flush && broadway) return 'royal';
  if (straight && flush) return 'sflush';
  if (groups[0] === 4) return 'quads';
  if (groups[0] === 3 && groups[1] === 2) return 'full';
  if (flush) return 'flush';
  if (straight) return 'straight';
  if (groups[0] === 3) return 'trips';
  if (groups[0] === 2 && groups[1] === 2) return 'twopair';
  if (groups[0] === 2) {
    const pairRank = [...counts].find(([, n]) => n === 2)![0];
    if (pairRank === 1 || pairRank >= 11) return 'jacks';
  }
  return null;
}

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'poker',
    kicker: 'Automat · Jacks or Better 9/6',
    title: 'Video poker',
    rtp: '99,5%',
    extra: 'Maks. ×800',
    rules: [
      'Ako izađeš pre povlačenja, zadržane karte ostaju, a ostale se menjaju automatski.',
      'Dobijaš pet karata. Klikni karte koje zadržavaš (ili tasteri <b>1–5</b>), pa povuci nove.',
      'Najslabija dobitna ruka je <b>par žandara</b> (J, Q, K ili A).',
      'Isplate su množioci uloga: rojal ×800, skala u boji ×50, poker ×25, ful ×9, boja ×6, kenta ×4, triling ×3, dva para ×2, par žandara+ ×1.',
      'Špil od 52 karte meša se jednom po ruci. Zamene dolaze redom iz istog, već promešanog špila, pa su određene pre nego što odlučiš šta zadržavaš.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('vp-stage');

  const bet = betInput('Ulog', 100);

  /* ----------------------------- Paytable ------------------------------ */
  const payRows = new Map<string, { row: HTMLElement; val: HTMLElement }>();
  const payTable = h(
    'div.vp-pay',
    ...PAYTABLE.map((p) => {
      const val = h('span.vp-val');
      const row = h('div.vp-row', h('span.vp-name', p.name), h('span.vp-mult', '×' + p.pay), val);
      payRows.set(p.id, { row, val });
      return row;
    }),
  );
  const syncPay = () => {
    for (const p of PAYTABLE) payRows.get(p.id)!.val.textContent = money(bet.value * p.pay);
  };
  bet.el.addEventListener('focusout', () => setTimeout(syncPay));
  bet.el.addEventListener('click', () => setTimeout(syncPay));

  const slots = h('div.vp-cards');
  const status = h('div.vp-status', 'Postavi ulog i podeli.');
  shell.stage.append(h('div.vp-machine', payTable, h('div.vp-screen', slots, status)));

  const actionBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Podeli', h('span.kbd', 'SPACE'));
  const holdInfo = h('b', '0 / 5');
  shell.panel.append(bet.el, actionBtn, h('hr'), h('div.stat-line', h('span.muted', 'Zadržano'), holdInfo));

  /* ------------------------------ State -------------------------------- */
  let phase: 'idle' | 'busy' | 'hold' = 'idle';
  let hand: Card[] = [];
  let spare: Card[] = [];
  let held = [false, false, false, false, false];
  let els: HTMLElement[] = [];
  let stake = 0;
  let meta = { nonce: 0, clientSeed: '', serverSeedHash: '' };
  let alive = true;

  // prazna mesta pre prve ruke
  for (let i = 0; i < 5; i++) slots.append(h('div.vp-slot', cardEl(null, { faceDown: true })));

  function mark(id: HandId) {
    for (const [k, v] of payRows) v.row.classList.toggle('on', k === id);
  }

  function sync() {
    if (!alive && phase === 'hold') queueMicrotask(() => void drawCards());
    actionBtn.firstChild!.textContent = phase === 'hold' ? 'Povuci karte' : 'Podeli';
    actionBtn.disabled = phase === 'busy';
    bet.disable(phase !== 'idle');
    holdInfo.textContent = `${held.filter(Boolean).length} / 5`;
    slots.classList.toggle('can-hold', phase === 'hold');
  }

  function toggleHold(i: number) {
    if (phase !== 'hold') return;
    held[i] = !held[i];
    sfx.click();
    slots.children[i].classList.toggle('held', held[i]);
    sync();
  }

  async function deal() {
    stake = bet.value;
    if (!ensureFunds(stake)) return;
    phase = 'busy';
    sync();
    store.debit(stake);
    sfx.chip();
    const d = await draw(51);
    meta = { nonce: d.nonce, clientSeed: d.clientSeed, serverSeedHash: d.serverSeedHash };
    const deck = shuffle(fullDeck(), d.floats);
    hand = deck.slice(0, 5);
    spare = deck.slice(5, 10);
    held = [false, false, false, false, false];
    mark(null);
    status.textContent = '';
    slots.replaceChildren();
    els = hand.map((c, i) => {
      const e = cardEl(c, { faceDown: true });
      const slot = h('button.vp-slot', { type: 'button', 'aria-label': `Karta ${i + 1}` }, e, h('span.vp-held', 'Zadržano'));
      slot.addEventListener('click', () => toggleHold(i));
      slots.append(slot);
      return e;
    });
    for (let i = 0; i < 5; i++) {
      await wait(110);
      reveal(els[i], hand[i]);
      sfx.flip();
    }
    await wait(300);
    const cur = evaluate(hand);
    mark(cur);
    status.textContent = cur ? `Već imaš: ${PAYTABLE.find((p) => p.id === cur)!.name}` : 'Izaberi karte koje zadržavaš.';
    phase = 'hold';
    sync();
  }

  async function drawCards() {
    phase = 'busy';
    sync();
    let k = 0;
    const swaps: number[] = [];
    for (let i = 0; i < 5; i++) if (!held[i]) swaps.push(i);
    for (const i of swaps) els[i].classList.add('down');
    if (swaps.length) {
      sfx.card();
      await wait(420);
    }
    for (const i of swaps) {
      hand[i] = spare[k++];
      const e = cardEl(hand[i], { faceDown: true });
      els[i].replaceWith(e);
      els[i] = e;
      await wait(60);
      reveal(e, hand[i]);
      sfx.flip();
      await wait(90);
    }
    await wait(250);
    const res = evaluate(hand);
    const entry = PAYTABLE.find((p) => p.id === res);
    const payout = entry ? stake * entry.pay : 0;
    mark(res);
    if (res) {
      const ranks = winningMask(hand, res);
      els.forEach((e, i) => e.classList.toggle(ranks[i] ? 'glow' : 'dim', true));
    } else els.forEach((e) => e.classList.add('dim'));
    status.textContent = entry ? entry.name : 'Bez dobitne kombinacije';
    store.credit(payout);
    store.record({ game: 'poker', bet: stake, payout, ...meta, note: `${entry?.name ?? 'Bez dobitka'} · ${hand.map(cardName).join(' ')}` });
    celebrate(shell.stage, stake, payout, entry?.name);
    slots.querySelectorAll('.vp-slot').forEach((s) => s.classList.remove('held'));
    phase = 'idle';
    sync();
  }

  actionBtn.addEventListener('click', () => void (phase === 'hold' ? drawCards() : phase === 'idle' ? deal() : null));
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, .modal')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      actionBtn.click();
    } else if (/^[1-5]$/.test(e.key)) toggleHold(Number(e.key) - 1);
  };
  document.addEventListener('keydown', onKey);
  const unsub = store.subscribe(() => phase === 'idle' && syncPay());
  syncPay();
  sync();

  return () => {
    alive = false;
    unsub();
    document.removeEventListener('keydown', onKey);
    sync();
  };
}

/** Koje karte čine dobitnu kombinaciju (za isticanje). */
function winningMask(cards: Card[], id: HandId): boolean[] {
  if (id === 'royal' || id === 'sflush' || id === 'flush' || id === 'straight' || id === 'full') return cards.map(() => true);
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(c.r, (counts.get(c.r) ?? 0) + 1);
  return cards.map((c) => (counts.get(c.r) ?? 0) >= 2);
}
