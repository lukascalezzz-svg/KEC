import '../styles/slots.css';
import { h, svg, wait } from '../core/dom';
import { draw } from '../core/fair';
import { store } from '../core/store';
import { money, whole } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell, toast, quickBar } from '../core/ui';
import { sfx } from '../core/audio';
import { LINES, REELS, SYMBOLS, type Sym, evaluate, stopsFromFloats, windowAt } from '../logic/slots';

const ICON: Record<Sym, string> = {
  W: `<rect x="14" y="8" width="72" height="84" rx="10" fill="#f6efe0" stroke="url(#sg)" stroke-width="4"/>
      <rect x="20" y="14" width="60" height="72" rx="6" fill="none" stroke="rgba(140,106,46,.35)"/>
      <path d="M50 22c-7 11-20 17-20 28 0 7 5 11 11 11 3.5 0 6-1.4 8-3.6-.6 6-2.7 10.7-6.9 14.3h15.8c-4.2-3.6-6.3-8.3-6.9-14.3 2 2.2 4.5 3.6 8 3.6 6 0 11-4 11-11 0-11-13-17-20-28z" fill="url(#spd)"/>
      <text x="50" y="86" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-style="italic" font-size="12" letter-spacing="2" fill="#7a3cff">KEC</text>`,
  C: `<path d="M16 70 L12 30 L32 48 L50 18 L68 48 L88 30 L84 70 Z" fill="url(#sg)" stroke="#6b4e1c" stroke-width="2" stroke-linejoin="round"/>
      <rect x="16" y="70" width="68" height="12" rx="3" fill="url(#sg)" stroke="#6b4e1c" stroke-width="2"/>
      <circle cx="50" cy="56" r="6" fill="#b3263a"/><circle cx="32" cy="60" r="4" fill="#1f7a55"/><circle cx="68" cy="60" r="4" fill="#1f7a55"/>
      <circle cx="12" cy="30" r="4" fill="url(#sg)"/><circle cx="50" cy="18" r="4" fill="url(#sg)"/><circle cx="88" cy="30" r="4" fill="url(#sg)"/>`,
  D: `<path d="M28 20h44l18 20-40 46L10 40z" fill="#dff1f7"/>
      <path d="M28 20h44l-9 20H37z" fill="#ffffff"/><path d="M10 40h80L50 86z" fill="#a9d3e2"/><path d="M37 40h26L50 86z" fill="#c9e7f1"/>
      <path d="M28 20h44l18 20-40 46L10 40zM10 40h80M28 20l9 20 13-20 13 20 9-20M37 40l13 46 13-46" fill="none" stroke="url(#sg)" stroke-width="2.4" stroke-linejoin="round"/>`,
  '7': `<text x="50" y="84" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-style="italic" font-size="90" fill="#ff2d5f" stroke="url(#sg)" stroke-width="4" paint-order="stroke">7</text>`,
  P: `<path d="M26 84 L22 46 A28 28 0 0 1 78 46 L74 84 L60 84 L63 48 A13 13 0 0 0 37 48 L40 84Z" fill="url(#sg)" stroke="#6b4e1c" stroke-width="2" stroke-linejoin="round"/>
      ${[[29, 74], [27, 60], [30, 44], [71, 74], [73, 60], [70, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#3a2a10"/>`).join('')}`,
  H: `<circle cx="50" cy="50" r="38" fill="#241d66" stroke="url(#sg)" stroke-width="3"/><text x="50" y="68" text-anchor="middle" font-size="50" fill="#d9384f">♥</text>`,
  R: `<circle cx="50" cy="50" r="38" fill="#241d66" stroke="url(#sg)" stroke-width="3"/><text x="50" y="68" text-anchor="middle" font-size="50" fill="#e6c579">♦</text>`,
  T: `<circle cx="50" cy="50" r="38" fill="#241d66" stroke="url(#sg)" stroke-width="3"/><text x="50" y="68" text-anchor="middle" font-size="50" fill="#3fbf87">♣</text>`,
};

const DEFS = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#e07a00"/></linearGradient><linearGradient id="spd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b6bff"/><stop offset="1" stop-color="#3f2ad6"/></linearGradient></defs>`;
const LINE_COLORS = ['#f4dfa0', '#e0707e', '#7fdcaa', '#8fb8ff', '#d9a2ff', '#ffb36b', '#6be3e3', '#ff8fc2', '#c8e67a', '#ffffff'];

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'slotovi',
    kicker: 'Automat · 5 rolni · 10 linija',
    title: 'Zlatni kec',
    rtp: '95,8%',
    extra: 'Do ×1.000 po liniji',
    rules: [
      'Ulog se deli na <b>10 linija</b>. Isplata je množilac uloga po liniji.',
      'Dobitak se računa sa leve strane, najmanje <b>tri ista simbola</b> zaredom.',
      '<b>Kec pik</b> je džoker: menja sve simbole i sam plaća najviše.',
      'Svaka rolna staje na poziciji ⌊float × dužina trake⌋. RTP od 95,8% je izračunat tačno, nabrajanjem svih kombinacija.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('sl-stage');

  /* ------------------------------ Machine ------------------------------ */
  const symEl = (s: Sym) => h('div.sl-sym.s-' + s, { 'data-s': s }, svg(`<svg viewBox="0 0 100 100" aria-hidden="true">${DEFS}${ICON[s]}</svg>`));
  const reelEls: HTMLElement[] = [];
  const strips: HTMLElement[] = [];
  let stops = [0, 7, 14, 21, 28];
  const reels = h('div.sl-reels');
  for (let i = 0; i < 5; i++) {
    const strip = h('div.sl-strip');
    const reel = h('div.sl-reel', strip);
    strips.push(strip);
    reelEls.push(reel);
    reels.append(reel);
  }
  const lineLayer = svg(`<svg class="sl-lines" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true"></svg>`);
  const winLabel = h('div.sl-winlabel');
  const marquee = h('div.sl-marquee', h('span', 'ZLATNI'), h('b.grad-text', 'KEC'), h('span', '♠ ♥ ♦ ♣'));
  const lineMarkers = (side: 'l' | 'r') =>
    h(
      'div.sl-markers.' + side,
      ...LINES.map((rows, i) => {
        const m = h('span', String(i + 1));
        m.style.top = `${((rows[side === 'l' ? 0 : 4] + 0.5) / 3) * 100}%`;
        m.style.setProperty('--c', LINE_COLORS[i]);
        m.style.marginTop = `${(i % 4) * 7 - 10}px`;
        return m;
      }),
    );
  const windowEl = h('div.sl-window', lineMarkers('l'), h('div.sl-glass', reels, lineLayer), lineMarkers('r'));
  const payStrip = h(
    'div.sl-paytable',
    ...SYMBOLS.map((s) =>
      h('div.sl-pay', h('div.sl-pay-ic', svg(`<svg viewBox="0 0 100 100">${DEFS}${ICON[s.id]}</svg>`)), h('div', h('b', s.name), h('span', s.pays.map((p) => '×' + whole(p)).join(' · ')))),
    ),
  );
  shell.stage.append(h('div.sl-cabinet', marquee, windowEl, winLabel), h('details.sl-paywrap', h('summary', 'Tabela isplata (× ulog po liniji, za 3 · 4 · 5)'), payStrip));

  function setWindow(i: number, stop: number) {
    const reel = REELS[i];
    strips[i].replaceChildren(...[0, 1, 2].map((r) => symEl(reel[(stop + r) % reel.length])));
    strips[i].style.transform = '';
  }
  stops.forEach((s, i) => setWindow(i, s));

  /* ------------------------------- Panel ------------------------------- */
  const bet = betInput('Ukupan ulog', 100);
  const perLine = h('span.muted.small');
  const spinBtn = h('button.btn.btn-primary.btn-lg.btn-block.sl-spin', { type: 'button' }, 'Zavrti', h('span.kbd', 'SPACE'));
  let turbo = false;
  let autoLeft = 0;
  const turboBtn = h('button', { type: 'button' }, 'Turbo');
  const autoSeg = h(
    'div.seg',
    ...[0, 10, 25, 50].map((n) =>
      h('button', { type: 'button', 'data-n': n, class: n === 0 ? 'on' : '' }, n ? `${n}×` : 'Ručno'),
    ),
  );
  const lastWin = h('b', money(0));
  shell.panel.append(
    bet.el,
    perLine,
    spinBtn,
    h('div', h('label.field-label', h('span', 'Automatski spinovi')), autoSeg),
    h('div.seg', turboBtn),
    h('hr'),
    h('div.stat-line', h('span.muted', 'Poslednji dobitak'), lastWin),
  );
  const syncPerLine = () => (perLine.textContent = `${money(bet.value / 10)} po liniji × 10 linija`);
  bet.el.addEventListener('click', () => setTimeout(syncPerLine));
  bet.el.addEventListener('focusout', () => setTimeout(syncPerLine));
  syncPerLine();

  turboBtn.addEventListener('click', () => {
    turbo = !turbo;
    turboBtn.classList.toggle('on', turbo);
    sfx.click();
  });
  let autoChoice = 0;
  autoSeg.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      autoChoice = Number((b as HTMLElement).dataset.n);
      autoSeg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      sfx.click();
    }),
  );

  /* ------------------------------- Spin -------------------------------- */
  let busy = false;
  let alive = true;
  let cycleTimer = 0;

  function clearWins() {
    window.clearInterval(cycleTimer);
    lineLayer.replaceChildren();
    winLabel.textContent = '';
    winLabel.classList.remove('on');
    reels.querySelectorAll('.sl-sym').forEach((s) => s.classList.remove('win', 'dim'));
  }

  async function spinReel(i: number, target: number, duration: number) {
    const reel = REELS[i];
    const extra = 18 + i * 4;
    // traka: nasumični "filer" iznad, zatim ciljni prozor — animiramo translateY
    const filler: Sym[] = Array.from({ length: extra }, (_, k) => reel[(target + 3 + k * 5) % reel.length]);
    const cells = [...[0, 1, 2].map((r) => reel[(target + r) % reel.length]), ...filler.reverse(), ...[0, 1, 2].map((r) => reel[(stops[i] + r) % reel.length])];
    strips[i].replaceChildren(...cells.map(symEl));
    // translateY u % se odnosi na visinu cele trake, ne jednog polja
    const startY = -((cells.length - 3) / cells.length) * 100;
    strips[i].style.transition = 'none';
    strips[i].style.transform = `translateY(${startY}%)`;
    reelEls[i].classList.add('spinning');
    void strips[i].offsetWidth;
    strips[i].style.transition = `transform ${duration}ms cubic-bezier(.25,.1,.25,1.08)`;
    strips[i].style.transform = 'translateY(0%)';
    await wait(duration);
    reelEls[i].classList.remove('spinning');
    sfx.reelStop();
    setWindow(i, target);
  }

  async function spin() {
    if (busy) return;
    const stake = bet.value;
    if (!ensureFunds(stake)) {
      autoLeft = 0;
      spinBtn.firstChild!.textContent = 'Zavrti';
      return;
    }
    busy = true;
    spinBtn.disabled = true;
    bet.disable(true);
    clearWins();
    store.debit(stake);
    sfx.chip();
    const d = await draw(5);
    const target = stopsFromFloats(d.floats);
    const base = turbo ? 380 : 900;
    const gap = turbo ? 90 : 260;
    await Promise.all(target.map((t, i) => spinReel(i, t, base + i * gap)));
    stops = target;

    const grid = windowAt(target);
    const wins = evaluate(grid);
    const lineBet = stake / 10;
    const payout = wins.reduce((s, w) => s + w.pay * lineBet, 0);
    store.credit(payout);
    store.record({
      game: 'slotovi',
      bet: stake,
      payout,
      nonce: d.nonce,
      clientSeed: d.clientSeed,
      serverSeedHash: d.serverSeedHash,
      note: wins.length ? wins.map((w) => `${w.count}× ${SYMBOLS.find((s) => s.id === w.sym)!.name}`).join(', ') : 'Bez dobitka',
    });
    lastWin.textContent = money(payout);
    if (wins.length) showWins(wins, lineBet);
    if (payout > 0) celebrate(shell.stage, stake, payout, payout / stake >= 10 ? 'Veliki dobitak' : undefined);
    busy = false;
    spinBtn.disabled = false;
    bet.disable(false);

    if (autoLeft > 0) {
      autoLeft--;
      spinBtn.firstChild!.textContent = autoLeft ? `Stop (${autoLeft})` : 'Zavrti';
      if (payout / stake >= 25) {
        autoLeft = 0;
        toast('Auto spinovi zaustavljeni posle velikog dobitka.', 'win');
      }
      if (autoLeft > 0) {
        await wait(payout > 0 ? 1100 : turbo ? 150 : 450);
        if (alive && autoLeft > 0) void spin();
      } else spinBtn.firstChild!.textContent = 'Zavrti';
    }
  }

  function showWins(wins: ReturnType<typeof evaluate>, lineBet: number) {
    const cellsAt = (reel: number, row: number) => strips[reel].children[row] as HTMLElement;
    reels.querySelectorAll('.sl-sym').forEach((s) => s.classList.add('dim'));
    const paths = wins.map((w) => {
      const pts = LINES[w.line].map((row, reel) => `${reel * 100 + 50},${row * 100 + 50}`).join(' ');
      const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', pts);
      pl.setAttribute('stroke', LINE_COLORS[w.line]);
      lineLayer.append(pl);
      for (let r = 0; r < w.count; r++) {
        const c = cellsAt(r, LINES[w.line][r]);
        c.classList.remove('dim');
        c.classList.add('win');
      }
      return pl;
    });
    // kruži kroz dobitne linije
    let k = 0;
    const show = () => {
      const w = wins[k % wins.length];
      paths.forEach((p, i) => p.classList.toggle('focus', i === k % wins.length));
      winLabel.textContent = `Linija ${w.line + 1} · ${w.count}× ${SYMBOLS.find((s) => s.id === w.sym)!.name} · ${money(w.pay * lineBet)}`;
      winLabel.classList.add('on');
      k++;
    };
    show();
    if (wins.length > 1) cycleTimer = window.setInterval(show, 1400);
  }

  spinBtn.addEventListener('click', () => {
    if (autoLeft > 0) {
      autoLeft = 0;
      spinBtn.firstChild!.textContent = 'Zavrti';
      return;
    }
    if (autoChoice > 0) {
      autoLeft = autoChoice - 1;
      spinBtn.firstChild!.textContent = `Stop (${autoLeft})`;
    }
    void spin();
  });
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, .modal')) return;
    if (e.key === ' ') {
      e.preventDefault();
      if (!busy) spinBtn.click();
    }
  };
  document.addEventListener('keydown', onKey);
  quickBar(shell.root, [spinBtn]);

  return () => {
    alive = false;
    autoLeft = 0;
    window.clearInterval(cycleTimer);
    document.removeEventListener('keydown', onKey);
  };
}
