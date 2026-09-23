import '../styles/blackjack.css';
import { h, svg, wait } from '../core/dom';
import { type Card, cardEl, reveal } from '../core/cards';
import { draw } from '../core/fair';
import { store } from '../core/store';
import { money } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell, toast } from '../core/ui';
import { sfx } from '../core/audio';

interface Hand {
  cards: Card[];
  bet: number;
  done: boolean;
  doubled: boolean;
  split: boolean;
  el: HTMLElement;
  row: HTMLElement;
  total: HTMLElement;
}

type Phase = 'bet' | 'busy' | 'player';

const cardValue = (c: Card) => (c.r >= 10 ? 10 : c.r);

export function score(cards: Card[]) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardValue(c);
    if (c.r === 1) aces++;
  }
  const soft = aces > 0 && total + 10 <= 21;
  return { total: soft ? total + 10 : total, soft };
}

const isBlackjack = (cards: Card[]) => cards.length === 2 && score(cards).total === 21;

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'blackjack',
    kicker: 'Sto · beskonačan špil',
    title: 'Blackjack',
    rtp: '99,4%',
    extra: 'Maks. ×2,5',
    rules: [
      'Cilj je zbir bliži <b>21</b> od dilerovog, bez prelaska.',
      '<b>Blackjack</b> (as + desetka iz prve dve karte) plaća <b>3 na 2</b>.',
      'Diler vuče do 16 i <b>staje na svih 17</b>, uključujući meku.',
      'Dupliranje na bilo koje dve karte. Jedan split po ruci; podeljeni asovi dobijaju po jednu kartu.',
      'Diler proverava blackjack kada pokazuje asa ili desetku. Bez osiguranja.',
      'Ako napustiš sto usred ruke, preostale ruke stoje i diler igra do kraja.',
      'Tastatura: <b>Space</b> deli, <b>H</b> karta, <b>S</b> stoj, <b>D</b> dupliraj, <b>P</b> podeli.',
    ],
  });
  root.append(shell.root);

  /* ------------------------------- Stage -------------------------------- */
  const arc = svg(`<svg class="bj-arc" viewBox="0 0 800 200" aria-hidden="true">
    <path id="bjArc" d="M60 40 Q400 230 740 40" fill="none"/>
    <path d="M40 30 Q400 250 760 30" fill="none" stroke="rgba(120,255,220,.4)" stroke-width="1"/>
    <path d="M40 38 Q400 258 760 38" fill="none" stroke="rgba(120,255,220,.2)" stroke-width="1"/>
    <text><textPath href="#bjArc" startOffset="50%" text-anchor="middle">BLACKJACK PLAĆA 3 NA 2 · DILER STAJE NA SVIH 17</textPath></text>
  </svg>`);
  const dealerCards = h('div.bj-cards');
  const dealerTotal = h('span.bj-total');
  const dealerRow = h('div.bj-dealer', h('div.bj-label', h('span', 'Diler'), dealerTotal), dealerCards);
  const hands = h('div.bj-hands');
  const shoe = h('div.bj-shoe', { 'aria-hidden': 'true' }, h('div.bj-shoe-card'), h('div.bj-shoe-card'), h('div.bj-shoe-card'));
  const hint = h('div.bj-hint', 'Postavi ulog i podeli.');
  const table = h('div.bj-table', arc, shoe, dealerRow, h('div.bj-center', hint), hands);
  shell.stage.classList.add('felt');
  shell.stage.append(table);

  /* ------------------------------- Panel -------------------------------- */
  const bet = betInput('Ulog', 100);
  const dealBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Podeli karte', h('span.kbd', 'SPACE'));
  const hitBtn = h('button.btn', { type: 'button' }, 'Karta', h('span.kbd', 'H'));
  const standBtn = h('button.btn', { type: 'button' }, 'Stoj', h('span.kbd', 'S'));
  const dblBtn = h('button.btn', { type: 'button' }, 'Dupliraj', h('span.kbd', 'D'));
  const splitBtn = h('button.btn', { type: 'button' }, 'Podeli', h('span.kbd', 'P'));
  const actions = h('div.btn-row', hitBtn, standBtn, dblBtn, splitBtn);
  const inPlay = h('b', money(0));
  shell.panel.append(bet.el, dealBtn, h('hr'), actions, h('div.stat-line', h('span.muted', 'U igri'), inPlay));

  /* ------------------------------- State -------------------------------- */
  let phase: Phase = 'bet';
  let player: Hand[] = [];
  let active = 0;
  let dealer: Card[] = [];
  let holeEl: HTMLElement | null = null;
  let queue: number[] = [];
  let meta = { nonce: 0, clientSeed: '', serverSeedHash: '' };
  let alive = true;

  const next = (): Card => {
    const f = queue.shift() ?? Math.random();
    const i = Math.floor(f * 52);
    return { r: (i % 13) + 1, s: Math.floor(i / 13) };
  };

  function sync() {
    // igrač je napustio sto usred ruke: preostale ruke stoje, diler igra do kraja
    if (!alive && phase === 'player') queueMicrotask(() => void stand());
    const h0 = player[active];
    const canAct = phase === 'player' && !!h0 && !h0.done;
    dealBtn.disabled = phase !== 'bet';
    bet.disable(phase !== 'bet');
    hitBtn.disabled = !canAct;
    standBtn.disabled = !canAct;
    dblBtn.disabled = !(canAct && h0.cards.length === 2 && store.canAfford(h0.bet));
    splitBtn.disabled = !(
      canAct &&
      player.length === 1 &&
      h0.cards.length === 2 &&
      cardValue(h0.cards[0]) === cardValue(h0.cards[1]) &&
      store.canAfford(h0.bet)
    );
    actions.classList.toggle('live', canAct);
    inPlay.textContent = money(player.reduce((s, x) => s + x.bet, 0));
    player.forEach((x, i) => x.el.classList.toggle('active', phase === 'player' && i === active && player.length > 1));
  }

  function totalLabel(cards: Card[], hideHole = false) {
    if (!cards.length) return '';
    if (hideHole) return String(score([cards[0]]).total);
    const s = score(cards);
    if (isBlackjack(cards)) return 'BJ';
    return s.soft && s.total !== 21 ? `${s.total - 10}/${s.total}` : String(s.total);
  }

  function renderTotals() {
    dealerTotal.textContent = totalLabel(dealer, !!holeEl?.classList.contains('down'));
    dealerTotal.classList.toggle('bust', score(dealer).total > 21);
    for (const x of player) {
      x.total.textContent = totalLabel(x.cards);
      x.total.classList.toggle('bust', score(x.cards).total > 21);
    }
  }

  function makeHand(b: number): Hand {
    const row = h('div.bj-cards');
    const total = h('span.bj-total');
    const betTag = h('span.bj-bet', money(b));
    const el = h('div.bj-hand', row, h('div.bj-label', total, betTag));
    return { cards: [], bet: b, done: false, doubled: false, split: false, el, row, total };
  }

  async function give(hand: Hand, faceDown = false) {
    const c = next();
    hand.cards.push(c);
    hand.row.append(cardEl(c, { from: [260, -320] }));
    sfx.card();
    renderTotals();
    await wait(faceDown ? 0 : 340);
  }

  async function giveDealer(faceDown = false) {
    const c = next();
    dealer.push(c);
    const el = cardEl(c, { from: [240, -60], faceDown });
    if (faceDown) holeEl = el;
    dealerCards.append(el);
    sfx.card();
    renderTotals();
    await wait(340);
  }

  async function deal() {
    if (phase !== 'bet') return;
    const amount = bet.value;
    if (!ensureFunds(amount)) return;
    phase = 'busy';
    store.debit(amount);
    sfx.chip();
    const d = await draw(52);
    queue = d.floats.slice();
    meta = { nonce: d.nonce, clientSeed: d.clientSeed, serverSeedHash: d.serverSeedHash };

    dealer = [];
    holeEl = null;
    dealerCards.replaceChildren();
    hands.replaceChildren();
    table.classList.remove('settled');
    hint.textContent = '';
    player = [makeHand(amount)];
    active = 0;
    hands.append(player[0].el);
    sync();

    await give(player[0]);
    await giveDealer();
    await give(player[0]);
    await giveDealer(true);

    const up = dealer[0];
    const dealerBJ = isBlackjack(dealer);
    if ((up.r === 1 || cardValue(up) === 10) && dealerBJ) {
      hint.textContent = 'Diler ima blackjack';
      await revealHole();
      return settle();
    }
    if (isBlackjack(player[0].cards)) {
      await revealHole();
      return settle();
    }
    phase = 'player';
    hint.textContent = '';
    sync();
  }

  async function revealHole() {
    if (holeEl && holeEl.classList.contains('down')) {
      reveal(holeEl, dealer[1]);
      sfx.flip();
      renderTotals();
      await wait(520);
    }
  }

  async function advance() {
    const cur = player[active];
    if (cur && !cur.done) return sync();
    if (active < player.length - 1) {
      active++;
      const h1 = player[active];
      if (h1.cards.length < 2) {
        phase = 'busy';
        sync();
        await give(h1);
        if (h1.cards[0].r === 1) h1.done = true; // podeljeni asovi: po jedna karta
        if (score(h1.cards).total === 21) h1.done = true;
        phase = 'player';
      }
      return advance();
    }
    await dealerTurn();
  }

  async function hit() {
    const cur = player[active];
    if (phase !== 'player' || !cur || cur.done) return;
    phase = 'busy';
    sync();
    await give(cur);
    const t = score(cur.cards).total;
    if (t >= 21) cur.done = true;
    if (t > 21) sfx.lose();
    phase = 'player';
    await advance();
  }

  async function stand() {
    const cur = player[active];
    if (phase !== 'player' || !cur) return;
    cur.done = true;
    sfx.click();
    await advance();
  }

  async function double() {
    const cur = player[active];
    if (phase !== 'player' || !cur || cur.cards.length !== 2) return;
    if (!store.debit(cur.bet)) return void toast('Nemaš dovoljno za dupliranje.', 'warn');
    sfx.chip();
    cur.bet *= 2;
    cur.doubled = true;
    cur.el.querySelector('.bj-bet')!.textContent = money(cur.bet);
    phase = 'busy';
    sync();
    await give(cur);
    cur.row.lastElementChild?.classList.add('sideways');
    cur.done = true;
    phase = 'player';
    await advance();
  }

  async function split() {
    const cur = player[0];
    if (phase !== 'player' || player.length !== 1 || cur.cards.length !== 2) return;
    if (!store.debit(cur.bet)) return void toast('Nemaš dovoljno za split.', 'warn');
    sfx.chip();
    phase = 'busy';
    const second = makeHand(cur.bet);
    second.split = cur.split = true;
    second.cards.push(cur.cards.pop()!);
    const moved = cur.row.lastElementChild!;
    second.row.append(moved);
    moved.classList.remove('dealt');
    hands.append(second.el);
    player.push(second);
    renderTotals();
    sync();
    await wait(260);
    await give(cur);
    if (cur.cards[0].r === 1 || score(cur.cards).total === 21) cur.done = true;
    phase = 'player';
    await advance();
  }

  async function dealerTurn() {
    phase = 'busy';
    sync();
    await revealHole();
    const anyAlive = player.some((x) => score(x.cards).total <= 21);
    if (anyAlive) {
      while (score(dealer).total < 17) {
        await giveDealer();
      }
    }
    settle();
  }

  function settle() {
    const d = score(dealer).total;
    const dBJ = isBlackjack(dealer);
    let payout = 0;
    const notes: string[] = [];
    for (const x of player) {
      const p = score(x.cards).total;
      const pBJ = isBlackjack(x.cards) && !x.split;
      let r: 'win' | 'push' | 'lose' | 'bj';
      if (pBJ && !dBJ) r = 'bj';
      else if (pBJ && dBJ) r = 'push';
      else if (dBJ) r = 'lose';
      else if (p > 21) r = 'lose';
      else if (d > 21 || p > d) r = 'win';
      else if (p === d) r = 'push';
      else r = 'lose';
      const pay = r === 'bj' ? x.bet * 2.5 : r === 'win' ? x.bet * 2 : r === 'push' ? x.bet : 0;
      payout += pay;
      x.el.classList.add('res-' + r);
      x.el.append(h('span.bj-res', { bj: 'Blackjack', win: 'Dobitak', push: 'Nerešeno', lose: p > 21 ? 'Preko' : 'Gubitak' }[r]));
      notes.push(pBJ ? 'BJ' : p > 21 ? `${p} preko` : String(p));
    }
    const totalBet = player.reduce((s, x) => s + x.bet, 0);
    store.credit(payout);
    store.record({
      game: 'blackjack',
      bet: totalBet,
      payout,
      ...meta,
      note: `${notes.join(' + ')} protiv ${dBJ ? 'BJ' : d > 21 ? d + ' (preko)' : d}`,
    });
    table.classList.add('settled');
    celebrate(shell.stage, totalBet, payout, isBlackjack(player[0].cards) && !player[0].split && payout > totalBet ? 'Blackjack' : undefined);
    phase = 'bet';
    hint.textContent = '';
    sync();
  }

  dealBtn.addEventListener('click', () => void deal());
  hitBtn.addEventListener('click', () => void hit());
  standBtn.addEventListener('click', () => void stand());
  dblBtn.addEventListener('click', () => void double());
  splitBtn.addEventListener('click', () => void split());

  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea, .modal')) return;
    const k = e.key.toLowerCase();
    if ((k === ' ' || k === 'enter') && phase === 'bet') {
      e.preventDefault();
      void deal();
    } else if (k === 'h') void hit();
    else if (k === 's') void stand();
    else if (k === 'd' && !dblBtn.disabled) void double();
    else if (k === 'p' && !splitBtn.disabled) void split();
  };
  document.addEventListener('keydown', onKey);
  const unsub = store.subscribe(sync);
  sync();

  return () => {
    alive = false;
    document.removeEventListener('keydown', onKey);
    unsub();
    sync();
  };
}
