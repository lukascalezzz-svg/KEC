import '../styles/roulette.css';
import { h, svg, tween } from '../core/dom';
import { draw } from '../core/fair';
import { store } from '../core/store';
import { money } from '../core/format';
import { CHIP_VALUES, celebrate, chip, ensureFunds, gameShell, toast } from '../core/ui';
import { sfx } from '../core/audio';

const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (n: number) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');
const colorName = (n: number) => (n === 0 ? 'zeleno' : RED.has(n) ? 'crveno' : 'crno');

/** Brojevi koje pokriva opklada. */
export function covers(key: string): number[] {
  const all = Array.from({ length: 36 }, (_, i) => i + 1);
  if (key.startsWith('n:')) return [Number(key.slice(2))];
  switch (key) {
    case 'red':
      return all.filter((n) => RED.has(n));
    case 'black':
      return all.filter((n) => !RED.has(n));
    case 'even':
      return all.filter((n) => n % 2 === 0);
    case 'odd':
      return all.filter((n) => n % 2 === 1);
    case 'low':
      return all.filter((n) => n <= 18);
    case 'high':
      return all.filter((n) => n >= 19);
    case 'dz1':
    case 'dz2':
    case 'dz3': {
      const d = Number(key[2]) - 1;
      return all.filter((n) => n > d * 12 && n <= d * 12 + 12);
    }
    case 'col1':
    case 'col2':
    case 'col3': {
      const c = Number(key[3]) % 3; // col1 = 1,4,7…  col3 = 3,6,9…
      return all.filter((n) => n % 3 === c);
    }
  }
  return [];
}

/** Ukupan povraćaj (ulog + dobitak) — 36/k, što daje kućnu prednost 1/37. */
export const returnFor = (key: string) => 36 / covers(key).length;

// Istorija preživljava navigaciju u okviru sesije
const lastNumbers: number[] = [];
let lastBets: [string, number][] = [];

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'rulet',
    kicker: 'Sto · jedna nula',
    title: 'Evropski rulet',
    rtp: '97,3%',
    extra: 'Maks. ×36',
    rules: [
      'Evropski točak: brojevi <b>0–36</b>, jedna nula. Kuća ima prednost od 2,7% na svaku opkladu.',
      'Pojedinačan broj plaća <b>35 na 1</b>. Tucet i kolona <b>2 na 1</b>.',
      'Crveno/crno, par/nepar, 1–18/19–36 plaćaju <b>1 na 1</b>. Na nulu gube.',
      'Izaberi žeton, pa klikni polje. Desni klik skida žeton sa polja.',
      'Ishod je jedan broj: ⌊float × 37⌋ na poziciji u redosledu 0–36.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('rl-stage');

  /* ------------------------------- Wheel -------------------------------- */
  const canvas = h('canvas.rl-wheel', { width: 720, height: 720, 'aria-label': 'Točak ruleta', role: 'img' });
  const ctx = canvas.getContext('2d')!;
  let wheelImg = renderWheel();
  // brojevi na točku koriste serif — precrtaj kad se font učita
  void document.fonts?.ready.then(() => {
    wheelImg = renderWheel();
    paint();
  });
  let wheelRot = 0;
  let ballRel: number | null = null; // ugao lopte u odnosu na točak
  let ballAbs = 0;
  let ballR = 0;
  let spinning = false;
  let idle = true;
  let alive = true;

  const readout = h('div.rl-readout', h('span.rl-read-n', '—'), h('span.rl-read-c', 'poslednji broj'));
  const strip = h('div.rl-strip', { 'aria-label': 'Poslednji brojevi' });
  const wheelWrap = h('div.rl-top', h('div.rl-wheel-wrap', canvas), h('div.rl-side', readout, h('p.kicker', 'Poslednji brojevi'), strip));

  function paint() {
    const S = 720;
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.rotate(wheelRot);
    ctx.drawImage(wheelImg, -S / 2, -S / 2);
    ctx.restore();
    if (ballRel !== null || spinning) {
      const a = ballRel !== null ? wheelRot + ballRel : ballAbs;
      const x = S / 2 + Math.cos(a) * ballR;
      const y = S / 2 + Math.sin(a) * ballR;
      const g = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, 11);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#e9e3d6');
      g.addColorStop(1, '#8d8677');
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fill();
      ctx.shadowColor = 'transparent';
    }
  }

  let raf = 0;
  const idleLoop = () => {
    if (idle) {
      wheelRot += 0.0025;
      paint();
    }
    raf = requestAnimationFrame(idleLoop);
  };
  raf = requestAnimationFrame(idleLoop);

  async function animateSpin(n: number) {
    const step = (Math.PI * 2) / 37;
    const idx = ORDER.indexOf(n);
    const target = idx * step - Math.PI / 2;
    idle = false;
    spinning = true;
    ballRel = null;
    const w0 = wheelRot;
    const wTurn = Math.PI * 2 * 1.6;
    const rel0 = Math.PI * 2 * 8 + Math.random() * Math.PI * 2;
    let lastTick = 0;
    await tween(6200, (t) => {
      // točak usporava ravnomerno, lopta brže — spušta se kad izgubi brzinu
      const we = 1 - Math.pow(1 - t, 2.2);
      wheelRot = w0 + wTurn * we;
      const be = 1 - Math.pow(1 - t, 3);
      const rel = target + rel0 * (1 - be);
      ballAbs = wheelRot + rel;
      const drop = Math.min(1, Math.max(0, (t - 0.55) / 0.3));
      const bounce = t > 0.72 && t < 0.92 ? Math.abs(Math.sin((t - 0.72) * 50)) * 10 * (1 - (t - 0.72) / 0.2) : 0;
      ballR = 300 - (300 - 222) * (drop * drop * (3 - 2 * drop)) + bounce;
      if (t - lastTick > 0.035 && t > 0.6 && t < 0.95) {
        lastTick = t;
        sfx.ball();
      }
      paint();
    });
    ballRel = target;
    ballR = 222;
    spinning = false;
    idle = true;
  }

  /* ------------------------------- Table -------------------------------- */
  const bets = new Map<string, number>();
  const history: [string, number][] = [];
  const cells = new Map<string, HTMLElement>();
  const board = h('div.rl-board', { role: 'grid', 'aria-label': 'Sto za klađenje' });
  let selChip = 100;

  function cell(key: string, label: string | Element, cls: string, area: string) {
    const el = h('button.rl-cell.' + cls, { type: 'button', 'data-key': key, style: `grid-area:${area}` }, h('span.rl-lbl', label));
    el.addEventListener('click', () => place(key, selChip));
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      remove(key);
    });
    el.addEventListener('mouseenter', () => highlight(key, true));
    el.addEventListener('mouseleave', () => highlight(key, false));
    cells.set(key, el);
    board.append(el);
  }

  cell('n:0', '0', 'green zero', '1 / 1 / 4 / 2');
  for (let n = 1; n <= 36; n++) {
    const col = Math.ceil(n / 3) + 1;
    const row = 3 - ((n - 1) % 3);
    cell('n:' + n, String(n), colorOf(n), `${row} / ${col} / ${row + 1} / ${col + 1}`);
  }
  cell('col3', '2:1', 'out col', '1 / 14 / 2 / 15');
  cell('col2', '2:1', 'out col', '2 / 14 / 3 / 15');
  cell('col1', '2:1', 'out col', '3 / 14 / 4 / 15');
  cell('dz1', '1. tucet', 'out', '4 / 2 / 5 / 6');
  cell('dz2', '2. tucet', 'out', '4 / 6 / 5 / 10');
  cell('dz3', '3. tucet', 'out', '4 / 10 / 5 / 14');
  cell('low', '1–18', 'out', '5 / 2 / 6 / 4');
  cell('even', 'Par', 'out', '5 / 4 / 6 / 6');
  const diamond = (fill: string) =>
    svg(`<svg class="rl-diamond" viewBox="0 0 40 22" aria-hidden="true"><path d="M20 1 39 11 20 21 1 11z" fill="${fill}" stroke="#fff" stroke-width="1.6"/></svg>`);
  cell('red', diamond('#ff4d6d'), 'out', '5 / 6 / 6 / 8');
  cell('black', diamond('#1b1640'), 'out', '5 / 8 / 6 / 10');
  cell('odd', 'Nepar', 'out', '5 / 10 / 6 / 12');
  cell('high', '19–36', 'out', '5 / 12 / 6 / 14');
  cells.get('red')!.setAttribute('aria-label', 'Crveno');
  cells.get('black')!.setAttribute('aria-label', 'Crno');

  function highlight(key: string, on: boolean) {
    if (key.startsWith('n:')) return;
    for (const n of covers(key)) cells.get('n:' + n)?.classList.toggle('hl', on);
  }

  const total = () => [...bets.values()].reduce((a, b) => a + b, 0);

  function renderChips() {
    for (const [key, el] of cells) {
      el.querySelector('.chip')?.remove();
      const v = bets.get(key);
      if (v) {
        const c = chip(v, 'md');
        c.classList.add('on-table');
        el.append(c);
      }
    }
    totalEl.textContent = money(total());
    spinBtn.disabled = spinning || total() === 0;
    undoBtn.disabled = clearBtn.disabled = spinning || total() === 0;
    dblBtn.disabled = spinning || total() === 0;
    repeatBtn.disabled = spinning || !lastBets.length || total() > 0;
  }

  function place(key: string, amount: number) {
    if (spinning) return;
    if (total() + amount > store.balance + 1e-9) return void toast('Ukupan ulog ne može biti veći od balansa.', 'warn');
    bets.set(key, (bets.get(key) ?? 0) + amount);
    history.push([key, amount]);
    sfx.chip();
    renderChips();
  }

  function remove(key: string) {
    if (spinning || !bets.has(key)) return;
    bets.delete(key);
    sfx.click();
    renderChips();
  }

  /* ------------------------------- Panel -------------------------------- */
  const rack = h(
    'div.chip-rack',
    ...CHIP_VALUES.map((v) => {
      const b = h('button.chip-pick', { type: 'button', 'aria-label': `Žeton ${v}`, 'aria-pressed': String(v === selChip) }, chip(v, 'md'));
      b.classList.toggle('sel', v === selChip);
      b.addEventListener('click', () => {
        selChip = v;
        sfx.chip();
        rack.querySelectorAll('.chip-pick').forEach((x) => {
          x.classList.toggle('sel', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
      });
      return b;
    }),
  );
  const totalEl = h('b.grad-text', money(0));
  const spinBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Zavrti točak', h('span.kbd', 'SPACE'));
  const undoBtn = h('button.btn.btn-sm', { type: 'button' }, 'Poništi');
  const clearBtn = h('button.btn.btn-sm', { type: 'button' }, 'Očisti');
  const dblBtn = h('button.btn.btn-sm', { type: 'button' }, 'Dupliraj');
  const repeatBtn = h('button.btn.btn-sm', { type: 'button' }, 'Ponovi');

  undoBtn.addEventListener('click', () => {
    const last = history.pop();
    if (!last) return;
    const v = (bets.get(last[0]) ?? 0) - last[1];
    if (v > 0) bets.set(last[0], v);
    else bets.delete(last[0]);
    sfx.click();
    renderChips();
  });
  clearBtn.addEventListener('click', () => {
    bets.clear();
    history.length = 0;
    sfx.click();
    renderChips();
  });
  dblBtn.addEventListener('click', () => {
    if (total() * 2 > store.balance) return void toast('Nema dovoljno za dupliranje.', 'warn');
    for (const [k, v] of bets) {
      bets.set(k, v * 2);
      history.push([k, v]);
    }
    sfx.chip();
    renderChips();
  });
  repeatBtn.addEventListener('click', () => {
    const sum = lastBets.reduce((a, [, v]) => a + v, 0);
    if (sum > store.balance) return void toast('Nema dovoljno za prošlu opkladu.', 'warn');
    for (const [k, v] of lastBets) {
      bets.set(k, v);
      history.push([k, v]);
    }
    sfx.chip();
    renderChips();
  });

  shell.panel.append(
    h('div', h('label.field-label', h('span', 'Žeton'), h('span.muted.small', 'desni klik skida')), rack),
    h('div.rl-tools', undoBtn, clearBtn, dblBtn, repeatBtn),
    h('hr'),
    h('div.stat-line', h('span.muted', 'Ukupan ulog'), totalEl),
    spinBtn,
  );

  shell.stage.append(wheelWrap, h('div.rl-board-wrap', board));

  function renderStrip() {
    readout.hidden = !lastNumbers.length;
    strip.replaceChildren(...lastNumbers.slice(0, 14).map((n, i) => h('span.rl-pill.' + colorOf(n) + (i === 0 ? '.first' : ''), String(n))));
    if (!lastNumbers.length) strip.append(h('span.muted.small', 'Još nema brojeva. Postavi žetone i zavrti.'));
    const n = lastNumbers[0];
    if (n !== undefined) {
      readout.querySelector('.rl-read-n')!.textContent = String(n);
      readout.className = 'rl-readout ' + colorOf(n);
      readout.querySelector('.rl-read-c')!.textContent = colorName(n) + (n ? (n % 2 ? ' · nepar' : ' · par') : '');
    }
  }
  renderStrip();

  async function spin() {
    const amount = total();
    if (spinning || !amount) return;
    if (!ensureFunds(amount)) return;
    store.debit(amount);
    spinning = true;
    board.classList.add('locked');
    cells.forEach((c) => c.classList.remove('win', 'lose-chip'));
    renderChips();
    const d = await draw(1);
    const n = Math.floor(d.floats[0] * 37);
    await animateSpin(n);

    let payout = 0;
    for (const [k, v] of bets) {
      if (covers(k).includes(n)) {
        payout += v * returnFor(k);
        cells.get(k)?.classList.add('win');
      } else cells.get(k)?.classList.add('lose-chip');
    }
    cells.get('n:' + n)?.classList.add('win', 'hit');
    lastNumbers.unshift(n);
    renderStrip();
    store.credit(payout);
    store.record({
      game: 'rulet',
      bet: amount,
      payout,
      nonce: d.nonce,
      clientSeed: d.clientSeed,
      serverSeedHash: d.serverSeedHash,
      note: `${n} ${colorName(n)} · ${bets.size} ${bets.size === 1 ? 'opklada' : 'opklade'}`,
    });
    celebrate(shell.stage, amount, payout, payout > 0 ? `${n} ${colorName(n)}` : `${n} ${colorName(n)}`);
    lastBets = [...bets];

    setTimeout(() => {
      if (!alive) return;
      cells.forEach((c) => c.classList.remove('win', 'hit', 'lose-chip'));
      bets.clear();
      history.length = 0;
      spinning = false;
      board.classList.remove('locked');
      renderChips();
    }, 2200);
  }

  spinBtn.addEventListener('click', () => void spin());
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, .modal')) return;
    if (e.key === ' ') {
      e.preventDefault();
      void spin();
    }
  };
  document.addEventListener('keydown', onKey);
  renderChips();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey);
  };
}

/** Statičan točak se crta jednom u offscreen canvas, a zatim samo rotira. */
function renderWheel() {
  const S = 720;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const cx = S / 2;
  const step = (Math.PI * 2) / 37;
  g.translate(cx, cx);

  // spoljni drveni obod
  let grad = g.createRadialGradient(-80, -120, 60, 0, 0, 360);
  grad.addColorStop(0, '#6a4cff');
  grad.addColorStop(0.55, '#3a22b0');
  grad.addColorStop(1, '#170d5a');
  g.beginPath();
  g.arc(0, 0, 356, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();
  ring(g, 356, 5, '#ffc83d');
  ring(g, 336, 2, 'rgba(255,200,61,.7)');

  // staza lopte
  grad = g.createRadialGradient(0, 0, 270, 0, 0, 334);
  grad.addColorStop(0, '#0b0826');
  grad.addColorStop(1, '#1d1655');
  g.beginPath();
  g.arc(0, 0, 334, 0, Math.PI * 2);
  g.arc(0, 0, 272, 0, Math.PI * 2, true);
  g.fillStyle = grad;
  g.fill();
  ring(g, 272, 2.5, '#ffc83d');

  // polja sa brojevima
  ORDER.forEach((n, i) => {
    const a0 = i * step - Math.PI / 2 - step / 2;
    const a1 = a0 + step;
    g.beginPath();
    g.arc(0, 0, 272, a0, a1);
    g.arc(0, 0, 196, a1, a0, true);
    g.closePath();
    g.fillStyle = n === 0 ? '#16c98b' : RED.has(n) ? '#e8214d' : '#1b1640';
    g.fill();
    g.strokeStyle = '#ffd86b';
    g.lineWidth = 1.5;
    g.stroke();

    g.save();
    g.rotate(i * step);
    g.fillStyle = '#ffffff';
    // canvas ne zna za lining brojeve, pa na točku koristimo sans
    g.font = '700 21px "Manrope Variable", Manrope, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), 0, -248);
    g.restore();
  });

  // džepovi
  ring(g, 236, 1.5, '#ffd86b');
  for (let i = 0; i < 37; i++) {
    const a = i * step - Math.PI / 2 - step / 2;
    g.beginPath();
    g.moveTo(Math.cos(a) * 196, Math.sin(a) * 196);
    g.lineTo(Math.cos(a) * 236, Math.sin(a) * 236);
    g.strokeStyle = '#ffd86b';
    g.lineWidth = 3;
    g.stroke();
  }

  // unutrašnji konus
  grad = g.createRadialGradient(-40, -50, 10, 0, 0, 196);
  grad.addColorStop(0, '#8a6bff');
  grad.addColorStop(0.5, '#4a2fd0');
  grad.addColorStop(1, '#1c1270');
  g.beginPath();
  g.arc(0, 0, 196, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();
  ring(g, 196, 4, '#ffc83d');
  ring(g, 150, 1.5, 'rgba(255,255,255,.25)');

  // dijamanti na konusu
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4 + Math.PI / 8);
    g.beginPath();
    g.moveTo(0, -178);
    g.lineTo(7, -166);
    g.lineTo(0, -154);
    g.lineTo(-7, -166);
    g.closePath();
    g.fillStyle = '#38d6ff';
    g.fill();
    g.restore();
  }

  // kupola sa krstom
  const gold = g.createLinearGradient(0, -60, 0, 60);
  gold.addColorStop(0, '#fff1a8');
  gold.addColorStop(0.5, '#ffc83d');
  gold.addColorStop(1, '#e07a00');
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 2);
    g.beginPath();
    g.moveTo(-9, 0);
    g.lineTo(0, -108);
    g.lineTo(9, 0);
    g.closePath();
    g.fillStyle = gold;
    g.fill();
    g.beginPath();
    g.arc(0, -108, 9, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, 34, 0, Math.PI * 2);
  g.fillStyle = gold;
  g.fill();
  g.beginPath();
  g.arc(-8, -10, 10, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fill();
  return c;
}

function ring(g: CanvasRenderingContext2D, r: number, w: number, color: string) {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.lineWidth = w;
  g.strokeStyle = color;
  g.stroke();
}
