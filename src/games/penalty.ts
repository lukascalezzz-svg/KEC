import '../styles/penalty.css';
import { h, svg, tween, wait, easeOutCubic, easeInOutCubic } from '../core/dom';
import { draw } from '../core/fair';
import { store } from '../core/store';
import { money, mult, plural } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell } from '../core/ui';
import { sfx } from '../core/audio';

const SHOTS = 5;
const EDGE = 0.97;
/** Golman pokriva jednu od tri kolone → gol sa verovatnoćom 2/3, pa je fer množilac 1,5 po golu. */
export const LADDER = Array.from({ length: SHOTS }, (_, i) => Math.floor(EDGE * Math.pow(1.5, i + 1) * 100) / 100);

// geometrija gola u viewBox 800×520
const G = { x0: 190, x1: 610, top: 120, ground: 318 };
const colX = (c: number) => G.x0 + ((c + 0.5) * (G.x1 - G.x0)) / 3;
const rowY = (r: number) => G.top + ((r + 0.5) * (G.ground - G.top)) / 2;

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'penali',
    kicker: 'KEC Original',
    title: 'Penali',
    rtp: '97%',
    extra: `Maks. ${mult(LADDER[SHOTS - 1])}`,
    rules: [
      'Imaš do <b>pet penala</b>. Klikni deo gola u koji šutiraš.',
      'Golman se baca u jednu od tri kolone: levo, sredina ili desno. Ako pogodi tvoju kolonu, brani.',
      'Svaki gol vodi na sledeću stepenicu: ' + LADDER.map((m) => mult(m)).join(' → ') + '.',
      'Posle svakog gola možeš da uzmeš dobitak ili da šutiraš dalje. Odbrana nosi ceo ulog.',
      'Ako napustiš igru posle gola, dobitak se isplaćuje automatski. Pre prvog šuta ulog se vraća.',
      'Svih pet skokova golmana određeno je pre prvog šuta: kolona = ⌊float × 3⌋.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('pk-stage');

  /* ------------------------------- Scene ------------------------------- */
  const crowd = Array.from({ length: 260 }, () => {
    const x = Math.random() * 800;
    const y = 18 + Math.random() * 70;
    const hue = ['#38d6ff', '#ffffff', '#ff3fa0', '#7a3cff', '#ffc83d'][Math.floor(Math.random() * 5)];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2 + Math.random() * 1.6).toFixed(1)}" fill="${hue}" opacity="${(0.25 + Math.random() * 0.45).toFixed(2)}"/>`;
  }).join('');
  const netV = Array.from({ length: 22 }, (_, i) => {
    const x = G.x0 + (i * (G.x1 - G.x0)) / 21;
    return `<line x1="${x}" y1="${G.top}" x2="${x + (x - 400) * 0.12}" y2="${G.ground - 6}"/>`;
  }).join('');
  const netH = Array.from({ length: 11 }, (_, i) => {
    const y = G.top + (i * (G.ground - G.top)) / 10;
    return `<line x1="${G.x0}" y1="${y}" x2="${G.x1}" y2="${y}"/>`;
  }).join('');
  const stripes = Array.from({ length: 9 }, (_, i) => {
    const y0 = 318 + i * 24 + i * i * 1.6;
    const y1 = 318 + (i + 1) * 24 + (i + 1) * (i + 1) * 1.6;
    return i % 2 ? '' : `<rect x="0" y="${y0}" width="800" height="${y1 - y0}" fill="rgba(255,255,255,.035)"/>`;
  }).join('');

  const scene = svg(`<svg class="pk-scene" viewBox="0 0 800 520" role="img" aria-label="Gol, golman i lopta">
    <defs>
      <radialGradient id="pkLight" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="rgba(160,200,255,.45)"/><stop offset="1" stop-color="rgba(160,200,255,0)"/></radialGradient>
      <linearGradient id="pkPitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1fa65e"/><stop offset="1" stop-color="#0b4a3a"/></linearGradient>
      <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0a33"/><stop offset="1" stop-color="#1c1466"/></linearGradient>
      <radialGradient id="pkBall" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e8e1d2"/><stop offset="1" stop-color="#9b9385"/></radialGradient>
      <linearGradient id="pkKit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ff6ff"/><stop offset=".5" stop-color="#38d6ff"/><stop offset="1" stop-color="#3f6dff"/></linearGradient>
    </defs>
    <rect width="800" height="330" fill="url(#pkSky)"/>
    <g>${crowd}</g>
    <rect x="0" y="96" width="800" height="22" fill="#0b0826"/>
    <g class="pk-boards">${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 100 + 4}" y="100" width="92" height="14" rx="2" fill="${i % 2 ? '#1b1640' : '#2a1f7a'}"/><text x="${i * 100 + 50}" y="111" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="800" font-size="8" letter-spacing="2" fill="${i % 2 ? '#38d6ff' : '#ff3fa0'}">${i % 2 ? 'KEC ORIGINAL' : 'KEC ♠'}</text>`).join('')}</g>
    <ellipse cx="120" cy="0" rx="260" ry="150" fill="url(#pkLight)"/>
    <ellipse cx="680" cy="0" rx="260" ry="150" fill="url(#pkLight)"/>
    <rect x="0" y="318" width="800" height="202" fill="url(#pkPitch)"/>
    ${stripes}
    <path d="M60 318 H740" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
    <path d="M140 318 L90 400 H710 L660 318" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
    <ellipse cx="400" cy="468" rx="7" ry="3" fill="rgba(255,255,255,.6)"/>
    <g class="pk-net" stroke="rgba(200,220,255,.25)" stroke-width="1">${netV}${netH}</g>
    <path d="M${G.x0} ${G.ground} V${G.top} H${G.x1} V${G.ground}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linejoin="round" style="filter:drop-shadow(0 0 10px rgba(160,200,255,.7))"/>
    <path d="M${G.x0} ${G.ground} V${G.top} H${G.x1} V${G.ground}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2" transform="translate(3 3)"/>
    <g class="pk-targets"></g>
    <g class="pk-keeper">
      <ellipse class="pk-shadow" cx="0" cy="0" rx="34" ry="6" fill="rgba(0,0,0,.45)"/>
      <g class="pk-body">
        <rect x="-15" y="-52" width="11" height="44" rx="5" fill="#1b1640"/>
        <rect x="4" y="-52" width="11" height="44" rx="5" fill="#1b1640"/>
        <rect x="-17" y="-66" width="34" height="20" rx="6" fill="#2a1f7a"/>
        <path d="M-22 -118 h44 a6 6 0 0 1 6 6 v46 h-56 v-46 a6 6 0 0 1 6 -6z" fill="url(#pkKit)"/>
        <text x="0" y="-80" text-anchor="middle" font-family="Exo 2 Variable,Exo 2,sans-serif" font-weight="900" font-size="22" fill="#1b1640">1</text>
        <g class="pk-arm-l"><rect x="-46" y="-116" width="26" height="11" rx="5.5" fill="url(#pkKit)"/><circle cx="-50" cy="-110.5" r="9" fill="#ff3fa0"/></g>
        <g class="pk-arm-r"><rect x="20" y="-116" width="26" height="11" rx="5.5" fill="url(#pkKit)"/><circle cx="50" cy="-110.5" r="9" fill="#ff3fa0"/></g>
        <circle cx="0" cy="-132" r="13" fill="#d9b48f"/>
        <path d="M-13 -136 a13 13 0 0 1 26 0 z" fill="#2a1d12"/>
      </g>
    </g>
    <g class="pk-ball">
      <ellipse class="pk-ball-shadow" cx="0" cy="16" rx="16" ry="4" fill="rgba(0,0,0,.4)"/>
      <g class="pk-ball-body"><circle r="17" fill="url(#pkBall)"/><path d="M0 -7 l6.7 4.9 -2.6 7.9 h-8.2 l-2.6 -7.9z" fill="#1b1640"/><path d="M0 -7 V-17 M6.7 -2.1 L16 -5.5 M4.1 5.8 L10 13.7 M-4.1 5.8 L-10 13.7 M-6.7 -2.1 L-16 -5.5" stroke="#1b1640" stroke-width="1.6"/></g>
    </g>
    <text class="pk-call" x="400" y="240" text-anchor="middle"></text>
  </svg>`);

  const targets = scene.querySelector('.pk-targets')!;
  const keeper = scene.querySelector<SVGGElement>('.pk-keeper')!;
  const body = scene.querySelector<SVGGElement>('.pk-body')!;
  const ball = scene.querySelector<SVGGElement>('.pk-ball')!;
  const ballBody = scene.querySelector<SVGGElement>('.pk-ball-body')!;
  const ballShadow = scene.querySelector<SVGEllipseElement>('.pk-ball-shadow')!;
  const net = scene.querySelector<SVGGElement>('.pk-net')!;
  const call = scene.querySelector<SVGTextElement>('.pk-call')!;

  const cw = (G.x1 - G.x0) / 3;
  const rh = (G.ground - G.top) / 2;
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'pk-zone');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `Šut ${['levo', 'sredina', 'desno'][c]} ${r ? 'dole' : 'gore'}`);
      g.innerHTML = `<rect x="${G.x0 + c * cw + 6}" y="${G.top + r * rh + 6}" width="${cw - 12}" height="${rh - 12}" rx="10"/>
        <g transform="translate(${colX(c)} ${rowY(r)})"><circle r="16"/><path d="M-24 0h14M10 0h14M0 -24v14M0 10v14"/></g>`;
      g.addEventListener('click', () => void shoot(c, r));
      g.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
          e.preventDefault();
          void shoot(c, r);
        }
      });
      targets.append(g);
    }

  const ladder = h(
    'ol.pk-ladder',
    ...LADDER.map((m, i) => h('li', { 'data-i': i }, h('span.pk-step', `${i + 1}. gol`), h('b', mult(m)))),
  );
  shell.stage.append(ladder, h('div.pk-scene-wrap', scene));

  /* ------------------------------- Panel ------------------------------- */
  const bet = betInput('Ulog', 100);
  const mainBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Izađi na penal');
  const info = h('p.muted.small.pk-info', 'Posle starta klikni deo gola.');
  const nextEl = h('b', mult(LADDER[0]));
  shell.panel.append(bet.el, mainBtn, h('hr'), h('div.stat-line', h('span.muted', 'Sledeći gol'), nextEl), info);

  /* ------------------------------- State ------------------------------- */
  let phase: 'idle' | 'aim' | 'busy' = 'idle';
  let keeperCols: number[] = [];
  let goals = 0;
  let stake = 0;
  let meta = { nonce: 0, clientSeed: '', serverSeedHash: '' };
  let alive = true;

  const setT = (el: SVGElement, t: string) => el.setAttribute('transform', t);
  function resetPositions() {
    setT(keeper, `translate(400 ${G.ground})`);
    setT(body, '');
    setT(ball, 'translate(400 452)');
    setT(ballBody, '');
    ballShadow.setAttribute('opacity', '1');
    setT(net, '');
  }
  resetPositions();

  function sync() {
    if (!alive && phase === 'aim') {
      if (goals) finish(stake * LADDER[goals - 1], `${goals} ${plural(goals, 'gol', 'gola', 'golova')}, uzeto pri izlasku`);
      else {
        phase = 'idle';
        store.refund(stake);
      }
      return;
    }
    const current = goals ? LADDER[goals - 1] : 0;
    mainBtn.textContent =
      phase === 'idle' ? 'Izađi na penal' : goals === 0 ? 'Izaberi ugao' : `Uzmi ${money(stake * current)}`;
    mainBtn.disabled = phase === 'busy' || (phase === 'aim' && goals === 0);
    mainBtn.classList.toggle('cash', phase !== 'idle' && goals > 0);
    bet.disable(phase !== 'idle');
    targets.classList.toggle('live', phase === 'aim');
    nextEl.textContent = goals < SHOTS ? mult(LADDER[goals]) : '—';
    ladder.querySelectorAll('li').forEach((li, i) => {
      li.classList.toggle('done', i < goals);
      li.classList.toggle('next', phase !== 'idle' && i === goals);
    });
  }

  async function start() {
    stake = bet.value;
    if (!ensureFunds(stake)) return;
    phase = 'busy';
    sync();
    store.debit(stake);
    sfx.chip();
    const d = await draw(SHOTS);
    meta = { nonce: d.nonce, clientSeed: d.clientSeed, serverSeedHash: d.serverSeedHash };
    keeperCols = d.floats.map((f) => Math.floor(f * 3));
    goals = 0;
    ladder.querySelectorAll('li').forEach((li) => li.classList.remove('miss'));
    resetPositions();
    say('');
    phase = 'aim';
    info.textContent = 'Klikni deo gola. Golman ne vidi gde ciljaš.';
    sync();
  }

  function say(text: string, kind = '') {
    call.textContent = text;
    call.setAttribute('class', 'pk-call ' + kind);
  }

  async function shoot(c: number, r: number) {
    if (phase !== 'aim') return;
    phase = 'busy';
    sync();
    say('');
    const kc = keeperCols[goals];
    const saved = kc === c;
    const tx = colX(c) + (Math.random() - 0.5) * 30;
    const ty = rowY(r) + (Math.random() - 0.5) * 16;

    // zalet
    sfx.kick();
    // golman kreće malo posle udarca
    const dive = (async () => {
      await wait(90);
      const dx = [-120, 0, 120][kc];
      const rot = [-72, 0, 72][kc];
      const lift = kc === 1 ? -44 : -28;
      await tween(
        420,
        (t) => {
          setT(keeper, `translate(${400 + dx * t} ${G.ground + lift * Math.sin(t * Math.PI * 0.9)})`);
          setT(body, `rotate(${rot * t})`);
        },
        easeOutCubic,
      );
    })();
    await tween(
      520,
      (t) => {
        const x = 400 + (tx - 400) * t;
        const y = 452 + (ty - 452) * t - Math.sin(t * Math.PI) * 60;
        const s = 1 - 0.45 * t;
        setT(ball, `translate(${x} ${y}) scale(${s})`);
        setT(ballBody, `rotate(${t * 720})`);
        ballShadow.setAttribute('opacity', String(1 - t));
      },
      easeInOutCubic,
    );
    await dive;

    if (saved) {
      // lopta se odbija nazad i u stranu
      const bx = tx + (c === 1 ? (Math.random() > 0.5 ? 1 : -1) * 140 : c === 0 ? -160 : 160);
      sfx.kick();
      await tween(
        600,
        (t) => {
          const x = tx + (bx - tx) * t;
          const y = ty + (360 - ty) * t - Math.sin(t * Math.PI) * 70;
          setT(ball, `translate(${x} ${y}) scale(${0.55 + t * 0.2})`);
          setT(ballBody, `rotate(${720 + t * 540})`);
        },
        easeOutCubic,
      );
      say('ODBRANA', 'miss');
      ladder.querySelector(`li[data-i="${goals}"]`)?.classList.add('miss');
      finish(0, `Odbranjen ${goals + 1}. penal`);
      return;
    }

    // gol — mreža se izbočava
    sfx.net();
    sfx.crowd();
    await tween(
      380,
      (t) => {
        const k = Math.sin(t * Math.PI);
        setT(net, `translate(${(tx - 400) * 0.02 * k} ${-4 * k}) scale(${1 + 0.012 * k})`);
      },
      easeOutCubic,
    );
    goals++;
    say(goals === SHOTS ? 'SAVRŠENA SERIJA' : 'GOOOL', 'goal');
    sync();
    if (goals === SHOTS) {
      await wait(400);
      return finish(stake * LADDER[SHOTS - 1], `5/5 golova`);
    }
    info.textContent = `Gol! Uzmi ${money(stake * LADDER[goals - 1])} ili šutiraj za ${mult(LADDER[goals])}.`;
    await wait(650);
    resetPositions();
    phase = 'aim';
    sync();
  }

  function finish(payout: number, note: string) {
    store.credit(payout);
    store.record({ game: 'penali', bet: stake, payout, ...meta, note });
    celebrate(shell.stage, stake, payout, payout ? `${goals} ${plural(goals, 'gol', 'gola', 'golova')}` : 'Odbrana');
    phase = 'idle';
    info.textContent = 'Posle starta klikni deo gola.';
    sync();
    setTimeout(() => {
      if (alive && phase === 'idle') {
        resetPositions();
        say('');
      }
    }, 1800);
  }

  mainBtn.addEventListener('click', () => {
    if (phase === 'idle') void start();
    else if (phase === 'aim' && goals > 0) finish(stake * LADDER[goals - 1], `${goals} ${plural(goals, 'gol', 'gola', 'golova')}, uzeto`);
  });

  sync();
  return () => {
    alive = false;
    sync();
  };
}
