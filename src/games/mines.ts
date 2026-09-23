import '../styles/mines.css';
import { h, svg, wait } from '../core/dom';
import { draw, shuffle } from '../core/fair';
import { store } from '../core/store';
import { money, mult, plural } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell } from '../core/ui';
import { sfx } from '../core/audio';

const TILES = 25;
const EDGE = 0.99;

/** Fer množilac posle k sigurnih polja uz m mina, sa 1% prednosti kuće. */
export function minesMultiplier(mines: number, picks: number) {
  let m = 1;
  for (let i = 0; i < picks; i++) m *= (TILES - i) / (TILES - mines - i);
  return picks === 0 ? 1 : Math.floor(EDGE * m * 100) / 100;
}

const gemSvg = () =>
  svg(`<svg viewBox="0 0 64 64" class="mn-gem" aria-hidden="true">
    <path d="M20 10h24l12 14-24 32L8 24z" fill="#6ff0ff"/>
    <path d="M20 10h24l-6 14H26z" fill="#e6feff"/>
    <path d="M8 24h48L32 56z" fill="#1fb4e6"/>
    <path d="M26 24h12L32 56z" fill="#5fe0ff"/>
    <path d="M20 10h24l12 14-24 32L8 24z M8 24h48" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M14 20 l4 -5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`);

const mineSvg = () =>
  svg(`<svg viewBox="0 0 64 64" class="mn-mine" aria-hidden="true">
    <defs><radialGradient id="mb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7a6bd0"/><stop offset=".5" stop-color="#2e2466"/><stop offset="1" stop-color="#0c0826"/></radialGradient></defs>
    <path d="M40 16 q6 -9 14 -6" fill="none" stroke="#d9b37a" stroke-width="3" stroke-linecap="round"/>
    <circle cx="55" cy="9" r="5" fill="#ffc83d"/><circle cx="55" cy="9" r="2.4" fill="#fff"/>
    <rect x="34" y="14" width="10" height="9" rx="2" fill="#4b3f8c" transform="rotate(35 39 18)"/>
    <circle cx="30" cy="38" r="21" fill="url(#mb)"/>
    <ellipse cx="23" cy="29" rx="7" ry="4.5" fill="rgba(255,255,255,.55)" transform="rotate(-30 23 29)"/>
  </svg>`);

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'mines',
    kicker: 'KEC Original',
    title: 'Mines',
    rtp: '99%',
    extra: 'Maks. ×5,1 mil.',
    rules: [
      'Na tabli 5×5 skriveno je onoliko mina koliko izabereš (1–24).',
      'Svako sigurno polje podiže množilac. Pogodiš minu i gubiš ulog.',
      'Dobitak možeš da uzmeš <b>posle bilo kog polja</b>.',
      'Množilac = 0,99 × ∏ (25 − i) / (25 − mine − i). Više mina znači brži rast i veći rizik.',
      'Ako napustiš igru, dobitak se isplaćuje automatski. Bez otvorenog polja ulog se vraća.',
      'Položaj mina se određuje mešanjem 25 polja <b>pre prvog klika</b>.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('mn-stage');

  /* ------------------------------- Board ------------------------------- */
  const grid = h('div.mn-grid', { role: 'grid', 'aria-label': 'Tabla sa minama' });
  const tiles: HTMLButtonElement[] = [];
  for (let i = 0; i < TILES; i++) {
    const t = h('button.mn-tile', { type: 'button', 'aria-label': `Polje ${i + 1}` }, h('span.mn-face'));
    t.style.setProperty('--d', `${(i % 5) * 30 + Math.floor(i / 5) * 30}ms`);
    t.addEventListener('click', () => void pick(i));
    tiles.push(t);
    grid.append(t);
  }
  const hudMult = h('b', '×1,00');
  const hudNext = h('b', '—');
  const hudWin = h('b', money(0));
  const hud = h(
    'div.mn-hud',
    h('div', h('span', 'Trenutni množilac'), hudMult),
    h('div', h('span', 'Sledeće polje'), hudNext),
    h('div', h('span', 'Dobitak'), hudWin),
  );
  shell.stage.append(hud, h('div.mn-board', grid));

  /* ------------------------------- Panel ------------------------------- */
  const bet = betInput('Ulog', 100);
  let mines = 3;
  const minesOut = h('b', '3');
  const range = h('input.range', { type: 'range', min: 1, max: 24, value: mines, 'aria-label': 'Broj mina' });
  const presets = h(
    'div.seg',
    ...[1, 3, 5, 10, 24].map((n) =>
      h('button', { type: 'button', 'data-n': n, onclick: () => setMines(n) }, String(n)),
    ),
  );
  const oddsEl = h('span.muted.small');
  function setMines(n: number) {
    if (phase !== 'idle') return;
    mines = n;
    range.value = String(n);
    minesOut.textContent = String(n);
    presets.querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.n) === n));
    oddsEl.textContent = `Prvo polje: ${(((TILES - n) / TILES) * 100).toFixed(0)}% šanse · ${mult(minesMultiplier(n, 1))}`;
    range.style.setProperty('--p', `${((n - 1) / 23) * 100}%`);
    hudNext.textContent = mult(minesMultiplier(n, 1));
  }
  range.addEventListener('input', () => {
    setMines(Number(range.value));
    sfx.tick();
  });

  const startBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Započni igru');
  const randomBtn = h('button.btn.btn-block', { type: 'button' }, 'Nasumično polje');
  shell.panel.append(
    bet.el,
    h('div', h('label.field-label', h('span', 'Mine'), minesOut), presets, range, oddsEl),
    startBtn,
    randomBtn,
  );

  /* ------------------------------- State ------------------------------- */
  let phase: 'idle' | 'play' | 'busy' = 'idle';
  let layout: boolean[] = [];
  let revealed = new Set<number>();
  let stake = 0;
  let meta = { nonce: 0, clientSeed: '', serverSeedHash: '' };
  let alive = true;

  function sync() {
    if (!alive && phase === 'play') {
      if (revealed.size) cashout();
      else {
        phase = 'idle';
        store.refund(stake);
      }
      return;
    }
    const k = revealed.size;
    const cur = minesMultiplier(mines, k);
    hudMult.textContent = mult(cur);
    hudNext.textContent = k < TILES - mines ? mult(minesMultiplier(mines, k + 1)) : '—';
    hudWin.textContent = money(phase === 'idle' ? 0 : stake * cur);
    startBtn.textContent = phase === 'idle' ? 'Započni igru' : k === 0 ? 'Otvori bar jedno polje' : `Uzmi ${money(stake * cur)}`;
    startBtn.disabled = phase === 'busy' || (phase === 'play' && k === 0);
    startBtn.classList.toggle('cash', phase === 'play' && k > 0);
    randomBtn.disabled = phase !== 'play';
    bet.disable(phase !== 'idle');
    range.disabled = phase !== 'idle';
    presets.querySelectorAll('button').forEach((b) => (b.disabled = phase !== 'idle'));
    grid.classList.toggle('live', phase === 'play');
    hud.classList.toggle('live', phase === 'play' && k > 0);
  }

  async function start() {
    stake = bet.value;
    if (!ensureFunds(stake)) return;
    phase = 'busy';
    sync();
    store.debit(stake);
    sfx.chip();
    const d = await draw(TILES - 1);
    meta = { nonce: d.nonce, clientSeed: d.clientSeed, serverSeedHash: d.serverSeedHash };
    const order = shuffle([...Array(TILES).keys()], d.floats);
    layout = Array(TILES).fill(false);
    for (let i = 0; i < mines; i++) layout[order[i]] = true;
    revealed = new Set();
    tiles.forEach((t) => {
      t.className = 'mn-tile';
      t.querySelector('.mn-face')!.replaceChildren();
      t.disabled = false;
    });
    grid.classList.add('fresh');
    setTimeout(() => grid.classList.remove('fresh'), 700);
    phase = 'play';
    sync();
  }

  async function pick(i: number) {
    if (phase !== 'play' || revealed.has(i)) return;
    const t = tiles[i];
    if (layout[i]) {
      phase = 'busy';
      t.classList.add('open', 'mine', 'hit');
      t.querySelector('.mn-face')!.append(mineSvg());
      sfx.boom();
      shell.stage.classList.add('shake');
      setTimeout(() => shell.stage.classList.remove('shake'), 500);
      await wait(450);
      finish(0, `Mina na ${revealed.size + 1}. polju · ${mines} ${plural(mines, 'mina', 'mine', 'mina')}`);
      return;
    }
    revealed.add(i);
    t.classList.add('open', 'gem');
    t.querySelector('.mn-face')!.append(gemSvg());
    sfx.gem();
    t.style.setProperty('--pitch', String(revealed.size));
    sync();
    if (revealed.size === TILES - mines) void cashout();
  }

  function cashout() {
    if (phase !== 'play' || revealed.size === 0) return;
    const m = minesMultiplier(mines, revealed.size);
    finish(stake * m, `${revealed.size} ${plural(revealed.size, 'polje', 'polja', 'polja')} · ${mines} ${plural(mines, 'mina', 'mine', 'mina')}`);
  }

  function finish(payout: number, note: string) {
    phase = 'busy';
    // otkrij ostatak table, prigušeno
    tiles.forEach((t, j) => {
      t.disabled = true;
      if (t.classList.contains('open')) return;
      t.classList.add('open', 'ghost', layout[j] ? 'mine' : 'gem');
      t.querySelector('.mn-face')!.append(layout[j] ? mineSvg() : gemSvg());
    });
    store.credit(payout);
    store.record({ game: 'mines', bet: stake, payout, ...meta, note });
    celebrate(shell.stage, stake, payout, payout ? undefined : 'Mina');
    phase = 'idle';
    revealed = new Set();
    sync();
    hudWin.textContent = money(payout);
  }

  startBtn.addEventListener('click', () => (phase === 'idle' ? void start() : cashout()));
  randomBtn.addEventListener('click', () => {
    const free = tiles.map((_, i) => i).filter((i) => !revealed.has(i));
    void pick(free[Math.floor(Math.random() * free.length)]);
  });

  setMines(3);
  sync();
  return () => {
    alive = false;
    sync();
  };
}
