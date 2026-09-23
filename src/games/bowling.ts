import '../styles/bowling.css';
import { h, tween, wait } from '../core/dom';
import { draw } from '../core/fair';
import { store } from '../core/store';
import { mult } from '../core/format';
import { betInput, celebrate, ensureFunds, gameShell } from '../core/ui';
import { sfx } from '../core/audio';

type Outcome = 'strike' | 'spare' | 'nine' | 'rest';
interface Style {
  id: string;
  name: string;
  hook: number;
  table: { o: Outcome; p: number; m: number }[];
}

export const STYLES: Style[] = [
  {
    id: 'pravo',
    name: 'Pravo',
    hook: 0,
    table: [
      { o: 'strike', p: 0.1, m: 2.2 },
      { o: 'spare', p: 0.3, m: 1.4 },
      { o: 'nine', p: 0.3, m: 0.9 },
      { o: 'rest', p: 0.3, m: 0.2 },
    ],
  },
  {
    id: 'klasik',
    name: 'Klasik',
    hook: 0.35,
    table: [
      { o: 'strike', p: 0.22, m: 2.5 },
      { o: 'spare', p: 0.28, m: 1.1 },
      { o: 'nine', p: 0.2, m: 0.56 },
      { o: 'rest', p: 0.3, m: 0 },
    ],
  },
  {
    id: 'kuka',
    name: 'Kuka',
    hook: 0.7,
    table: [
      { o: 'strike', p: 0.25, m: 3.88 },
      { o: 'spare', p: 0.25, m: 0 },
      { o: 'nine', p: 0.2, m: 0 },
      { o: 'rest', p: 0.3, m: 0 },
    ],
  },
];

const LABEL: Record<Outcome, string> = { strike: 'Strajk', spare: 'Sper', nine: 'Devet čunjeva', rest: '8 ili manje' };

/* ------------------------------ Geometrija ------------------------------ */

const W = 900;
const H = 560;
const HORIZON = -150;
const NEAR_Y = 548;
const HALF = 200;
const sz = (z: number) => 1 / (1 + z * 1.3);
const proj = (x: number, z: number) => {
  const s = sz(z);
  return { x: W / 2 + x * HALF * s, y: HORIZON + (NEAR_Y - HORIZON) * s, s };
};

// čunjevi 1–10, x u širinama staze (±1), z duž staze
const PINS = (() => {
  const out: { n: number; x: number; z: number }[] = [];
  let n = 1;
  for (let row = 0; row < 4; row++)
    for (let j = 0; j <= row; j++) out.push({ n: n++, x: (j - row / 2) * 0.44, z: 0.8 + row * 0.058 });
  return out;
})();

interface PinState {
  n: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rot: number;
  vr: number;
  fall: number;
  alpha: number;
  down: boolean;
  gone: boolean;
}

// koji čunjevi najčešće ostaju (uglovi i zadnji red)
const SURVIVE_WEIGHT: Record<number, number> = { 1: 0.2, 2: 1.6, 3: 1.6, 4: 3, 5: 0.8, 6: 3, 7: 5, 8: 2.4, 9: 2.4, 10: 5 };

function weightedPick(pool: number[], k: number, floats: number[]) {
  const left = pool.slice();
  const out: number[] = [];
  for (let i = 0; i < k && left.length; i++) {
    const total = left.reduce((s, n) => s + SURVIVE_WEIGHT[n], 0);
    let r = (floats[i % floats.length] ?? 0.5) * total;
    let idx = 0;
    for (; idx < left.length - 1; idx++) {
      r -= SURVIVE_WEIGHT[left[idx]];
      if (r <= 0) break;
    }
    out.push(left.splice(idx, 1)[0]);
  }
  return out;
}

/** Iz float-ova pravi konkretan frejm: koliko čunjeva u svakom bacanju i koji ostaju. */
export function planFrame(style: Style, f: number[]) {
  let acc = 0;
  let outcome: Outcome = 'rest';
  for (const row of style.table) {
    acc += row.p;
    if (f[0] < acc) {
      outcome = row.o;
      break;
    }
  }
  const pickFrom = <T>(arr: T[], x: number) => arr[Math.min(arr.length - 1, Math.floor(x * arr.length))];
  let n1 = 10;
  let n2 = 0;
  if (outcome === 'spare') {
    n1 = pickFrom([6, 7, 7, 8, 8, 8, 9, 9, 9, 9], f[1]);
    n2 = 10 - n1;
  } else if (outcome === 'nine') {
    n1 = pickFrom([7, 8, 8, 9, 9, 9], f[1]);
    n2 = 9 - n1;
  } else if (outcome === 'rest') {
    const total = pickFrom([5, 6, 7, 7, 8, 8, 8], f[1]);
    n1 = pickFrom(Array.from({ length: total - Math.max(3, total - 4) + 1 }, (_, i) => Math.max(3, total - 4) + i), f[2]);
    n2 = total - n1;
  }
  const all = PINS.map((p) => p.n);
  const standing1 = weightedPick(all, 10 - n1, f.slice(3, 13));
  // u drugom bacanju obaraju se čunjevi sa najmanjom "težinom preživljavanja" prvo — prirodan izgled
  const knock2 = standing1
    .slice()
    .sort((a, b) => SURVIVE_WEIGHT[a] - SURVIVE_WEIGHT[b] || a - b)
    .slice(0, n2);
  return { outcome, n1, n2, standing1, knock2 };
}

export function mount(root: HTMLElement) {
  const shell = gameShell({
    id: 'kuglanje',
    kicker: 'KEC Original',
    title: 'Kuglanje',
    rtp: '97%',
    extra: 'Maks. ×3,88',
    rules: [
      'Jedna opklada je <b>jedan frejm</b>: do dva bacanja na deset čunjeva.',
      'Stil bacanja određuje šanse i isplate. Tabela u panelu pokazuje tačne verovatnoće, bez skrivenih brojeva.',
      '<b>Pravo</b> ima nizak rizik i vraća deo uloga i na slabom frejmu. <b>Kuka</b> plaća samo strajk, ali ×3,88.',
      'Ishod frejma je prvi float. Ostali float-ovi biraju koji čunjevi ostaju, samo radi prikaza.',
    ],
  });
  root.append(shell.root);
  shell.stage.classList.add('bw-stage');

  const canvas = h('canvas.bw-canvas', { width: W * 2, height: H * 2, role: 'img', 'aria-label': 'Staza za kuglanje' });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  let lane = renderLane();

  const box1 = h('span.bw-box');
  const box2 = h('span.bw-box');
  const boxT = h('span.bw-total', '');
  const frame = h('div.bw-frame', h('span.bw-frame-n', 'Frejm'), h('div.bw-boxes', box1, box2), boxT);
  const verdict = h('div.bw-verdict');
  shell.stage.append(h('div.bw-wrap', canvas, h('div.bw-hud', frame, verdict)));

  /* ------------------------------- Panel ------------------------------- */
  const bet = betInput('Ulog', 100);
  let style = STYLES[1];
  const seg = h('div.seg');
  const table = h('div.bw-table');
  function renderStyle() {
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === style.id));
    table.replaceChildren(
      ...style.table.map((r) =>
        h(
          'div.bw-row' + (r.m === 0 ? '.zero' : ''),
          h('span', LABEL[r.o]),
          h('span.muted', Math.round(r.p * 100) + '%'),
          h('b', r.m ? mult(r.m) : '—'),
        ),
      ),
    );
  }
  for (const s of STYLES) {
    seg.append(
      h(
        'button',
        {
          type: 'button',
          'data-id': s.id,
          onclick: () => {
            if (busy) return;
            style = s;
            sfx.click();
            renderStyle();
            paint();
          },
        },
        s.name,
      ),
    );
  }
  renderStyle();
  const rollBtn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' }, 'Baci kuglu', h('span.kbd', 'SPACE'));
  shell.panel.append(bet.el, h('div', h('label.field-label', h('span', 'Stil bacanja')), seg), table, rollBtn);

  /* ------------------------------- State ------------------------------- */
  let pins: PinState[] = [];
  let ball: { x: number; z: number; spin: number; visible: boolean } = { x: 0, z: 0, spin: 0, visible: false };
  let busy = false;

  function rackPins() {
    pins = PINS.map((p) => ({ ...p, vx: 0, vz: 0, rot: 0, vr: 0, fall: 0, alpha: 1, down: false, gone: false }));
  }
  rackPins();

  function paint() {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(lane, 0, 0, W, H);
    // pre kugle crtamo daleke čunjeve, pa kuglu ako je bliža
    const items: { z: number; draw: () => void }[] = pins.filter((p) => !p.gone).map((p) => ({ z: p.z, draw: () => drawPin(p) }));
    if (ball.visible) items.push({ z: ball.z, draw: drawBall });
    items.sort((a, b) => b.z - a.z).forEach((i) => i.draw());
  }

  function drawPin(p: PinState) {
    const { x, y, s } = proj(p.x, p.z);
    const hgt = 128 * s;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    // senka
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, hgt * 0.2, hgt * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    // pad: skraćivanje po visini simulira naginjanje ka kameri
    ctx.scale(1, Math.cos(p.fall * (Math.PI / 2)) * 0.85 + 0.15);
    const w = hgt * 0.19;
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, '#cfc6b4');
    g.addColorStop(0.35, '#ffffff');
    g.addColorStop(1, '#bdb3a0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w * 0.55, 0);
    ctx.bezierCurveTo(-w * 1.25, -hgt * 0.25, -w * 1.1, -hgt * 0.45, -w * 0.45, -hgt * 0.62);
    ctx.bezierCurveTo(-w * 0.3, -hgt * 0.7, -w * 0.85, -hgt * 0.9, 0, -hgt);
    ctx.bezierCurveTo(w * 0.85, -hgt * 0.9, w * 0.3, -hgt * 0.7, w * 0.45, -hgt * 0.62);
    ctx.bezierCurveTo(w * 1.1, -hgt * 0.45, w * 1.25, -hgt * 0.25, w * 0.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b3263a';
    ctx.fillRect(-w * 0.44, -hgt * 0.7, w * 0.88, hgt * 0.035);
    ctx.fillRect(-w * 0.4, -hgt * 0.755, w * 0.8, hgt * 0.03);
    ctx.restore();
  }

  function drawBall() {
    const { x, y, s } = proj(ball.x, ball.z);
    const r = 50 * s;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.05, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    const cy = y - r * 0.92;
    const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.1, x, cy, r);
    g.addColorStop(0, '#9fdcff');
    g.addColorStop(0.45, '#3f6dff');
    g.addColorStop(1, '#1a1070');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.stroke();
    // rupe za prste rotiraju sa kuglom
    ctx.fillStyle = '#0f0a3a';
    for (let i = 0; i < 3; i++) {
      const a = ball.spin + i * 0.55;
      const hx = x + Math.sin(a) * r * 0.45;
      const hy = cy + Math.cos(a * 0.8) * r * 0.25 - r * 0.2 + i * r * 0.12;
      if (Math.cos(a) > -0.2) {
        ctx.beginPath();
        ctx.arc(hx, hy, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  async function roll(knock: number[], standingBefore: number[]) {
    // meta: sredina čunjeva koje obaramo; promašaj → kanal
    const targets = PINS.filter((p) => knock.includes(p.n));
    const strike = knock.length === 10;
    let aimX: number;
    if (targets.length === 0) {
      const avg = PINS.filter((p) => standingBefore.includes(p.n)).reduce((s, p) => s + p.x, 0) / Math.max(1, standingBefore.length);
      aimX = avg > 0 ? -1.12 : 1.12; // kugla odlazi u kanal
    } else aimX = strike ? 0.12 : targets.reduce((s, p) => s + p.x, 0) / targets.length;
    const startX = style.hook ? Math.max(-0.7, Math.min(0.7, aimX + style.hook * 0.9)) : aimX * 0.6;
    ball = { x: startX, z: 0.02, spin: 0, visible: true };
    sfx.roll();
    const endZ = targets.length ? Math.min(...targets.map((p) => p.z)) - 0.01 : 1.02;
    let hitDone = false;
    await tween(1650, (t) => {
      const e = 1 - Math.pow(1 - t, 1.35);
      ball.z = 0.02 + (endZ + 0.12 - 0.02) * e;
      const k = Math.pow(Math.min(1, e * 1.05), 2.4);
      ball.x = startX + (aimX - startX) * k;
      ball.spin += 0.16;
      if (!hitDone && ball.z >= endZ) {
        hitDone = true;
        sfx.pins();
        scatter(knock, ball.x);
      }
      stepPins(1 / 60);
      paint();
    });
    ball.visible = false;
    // pusti čunjeve da padnu do kraja
    await tween(700, () => {
      stepPins(1 / 60);
      paint();
    });
  }

  function scatter(knock: number[], bx: number) {
    for (const p of pins) {
      if (!knock.includes(p.n)) continue;
      const dir = p.x - bx + (Math.random() - 0.5) * 0.3;
      p.down = true;
      p.vx = dir * 2.2 + (Math.random() - 0.5) * 0.6;
      p.vz = 0.25 + Math.random() * 0.35;
      p.vr = (dir >= 0 ? 1 : -1) * (4 + Math.random() * 6);
    }
  }

  function stepPins(dt: number) {
    for (const p of pins) {
      if (!p.down || p.gone) continue;
      p.x += p.vx * dt;
      p.z += p.vz * dt * 0.4;
      p.vx *= 0.97;
      p.vz *= 0.97;
      p.rot += p.vr * dt * 0.4;
      p.vr *= 0.96;
      p.fall = Math.min(1, p.fall + dt * 2.4);
      if (p.fall >= 1) p.alpha = Math.max(0, p.alpha - dt * 1.4);
      if (p.alpha <= 0 || Math.abs(p.x) > 1.4) p.gone = true;
    }
  }

  const mark = (n: number, prev: number | null) => {
    if (prev === null && n === 10) return 'X';
    if (prev !== null && prev + n === 10) return '/';
    return n === 0 ? '–' : String(n);
  };

  async function play() {
    if (busy) return;
    const stake = bet.value;
    if (!ensureFunds(stake)) return;
    busy = true;
    rollBtn.disabled = true;
    bet.disable(true);
    seg.querySelectorAll('button').forEach((b) => (b.disabled = true));
    store.debit(stake);
    sfx.chip();
    const d = await draw(14);
    const plan = planFrame(style, d.floats);
    rackPins();
    box1.textContent = box2.textContent = boxT.textContent = '';
    frame.classList.remove('strike', 'spare');
    verdict.textContent = '';
    paint();
    await wait(200);

    const all = PINS.map((p) => p.n);
    const knock1 = all.filter((n) => !plan.standing1.includes(n));
    await roll(knock1, all);
    box1.textContent = mark(plan.n1, null);
    if (plan.n1 < 10) {
      // mašina skuplja oborene čunjeve
      pins.forEach((p) => p.down && (p.gone = true));
      paint();
      await wait(450);
      await roll(plan.knock2, plan.standing1);
      box2.textContent = mark(plan.n2, plan.n1);
    }
    boxT.textContent = String(plan.n1 + plan.n2);
    if (plan.outcome === 'strike') frame.classList.add('strike');
    if (plan.outcome === 'spare') frame.classList.add('spare');

    const row = style.table.find((r) => r.o === plan.outcome)!;
    const payout = stake * row.m;
    verdict.textContent = LABEL[plan.outcome];
    store.credit(payout);
    store.record({
      game: 'kuglanje',
      bet: stake,
      payout,
      nonce: d.nonce,
      clientSeed: d.clientSeed,
      serverSeedHash: d.serverSeedHash,
      note: `${style.name} · ${LABEL[plan.outcome]} (${plan.n1}${plan.n1 < 10 ? '+' + plan.n2 : ''})`,
    });
    celebrate(shell.stage, stake, payout, LABEL[plan.outcome]);
    await wait(900);
    rackPins();
    paint();
    busy = false;
    rollBtn.disabled = false;
    bet.disable(false);
    seg.querySelectorAll('button').forEach((b) => (b.disabled = false));
  }

  rollBtn.addEventListener('click', () => void play());
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, .modal')) return;
    if (e.key === ' ') {
      e.preventDefault();
      void play();
    }
  };
  document.addEventListener('keydown', onKey);
  paint();
  void document.fonts?.ready.then(() => {
    // natpis na maski koristi serif — precrtaj kad se font učita
    lane = renderLane();
    paint();
  });

  return () => {
    document.removeEventListener('keydown', onKey);
  };

  function renderLane() {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);

    // okruženje: tamno drvo i svetlo iznad staze
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b0826');
    bg.addColorStop(1, '#1a1250');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    const quad = (x0: number, x1: number, z0: number, z1: number) => {
      const a = proj(x0, z0),
        b = proj(x1, z0),
        c2 = proj(x1, z1),
        d = proj(x0, z1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.lineTo(c2.x, c2.y);
      g.lineTo(d.x, d.y);
      g.closePath();
    };

    // susedne staze u polumraku — scena ne sme da izgleda kao jedna traka u praznom
    for (const off of [-2.6, 2.6]) {
      quad(off - 1.3, off + 1.3, 0, 1.08);
      g.fillStyle = '#0c0a2a';
      g.fill();
      for (let i = 0; i < 39; i++) {
        const x0 = off - 1 + (2 * i) / 39;
        quad(x0, x0 + 2 / 39, 0, 1.0);
        const tone = (0.9 + ((i * 7919) % 13) / 100) * 0.34;
        g.fillStyle = `rgb(${Math.round(214 * tone)},${Math.round(170 * tone)},${Math.round(112 * tone)})`;
        g.fill();
      }
      for (let r = 0; r < 4; r++)
        for (let j = 0; j <= r; j++) {
          const p = proj(off + (j - r / 2) * 0.44, 0.8 + r * 0.058);
          g.fillStyle = 'rgba(243,235,221,.18)';
          g.beginPath();
          g.ellipse(p.x, p.y - 30 * p.s, 5 * p.s, 30 * p.s, 0, 0, Math.PI * 2);
          g.fill();
        }
    }
    // razdelnici između staza
    for (const x of [-1.3, 1.25]) {
      quad(x, x + 0.05, 0, 1.08);
      g.fillStyle = '#5a3cff';
      g.fill();
    }
    // kanali
    quad(-1.25, -1, 0, 1.08);
    const gut = g.createLinearGradient(0, 0, 0, H);
    gut.addColorStop(0, '#1a1650');
    gut.addColorStop(1, '#2a2270');
    g.fillStyle = gut;
    g.fill();
    quad(1, 1.25, 0, 1.08);
    g.fill();

    // daske
    const boards = 39;
    for (let i = 0; i < boards; i++) {
      const x0 = -1 + (2 * i) / boards;
      const x1 = x0 + 2 / boards;
      quad(x0, x1, 0, 1.0);
      const tone = 0.9 + ((i * 7919) % 13) / 100;
      g.fillStyle = `rgb(${Math.round(214 * tone)},${Math.round(170 * tone)},${Math.round(112 * tone)})`;
      g.fill();
    }
    // sjaj ulja: svetlo koje se reflektuje duž staze
    quad(-1, 1, 0, 1.0);
    const sheen = g.createLinearGradient(0, proj(0, 1).y, 0, NEAR_Y);
    sheen.addColorStop(0, 'rgba(255,245,220,.25)');
    sheen.addColorStop(0.35, 'rgba(255,245,220,.05)');
    sheen.addColorStop(0.7, 'rgba(0,0,0,.05)');
    sheen.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = sheen;
    g.fill();
    const center = g.createLinearGradient(proj(-1, 0).x, 0, proj(1, 0).x, 0);
    center.addColorStop(0, 'rgba(0,0,0,.25)');
    center.addColorStop(0.5, 'rgba(255,240,210,.12)');
    center.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = center;
    g.fill();

    // linija prekršaja, tačke i strelice
    quad(-1, 1, 0.0, 0.006);
    g.fillStyle = '#15110c';
    g.fill();
    g.fillStyle = 'rgba(30,20,10,.75)';
    for (let i = -3; i <= 3; i++) {
      const p = proj(i * 0.2, 0.06);
      g.beginPath();
      g.ellipse(p.x, p.y, 3.2 * p.s, 1.4 * p.s, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = -3; i <= 3; i++) {
      const zz = 0.24 + Math.abs(i) * 0.02;
      const tip = proj(i * 0.26, zz + 0.03);
      const l = proj(i * 0.26 - 0.035, zz);
      const r = proj(i * 0.26 + 0.035, zz);
      g.beginPath();
      g.moveTo(tip.x, tip.y);
      g.lineTo(r.x, r.y);
      g.lineTo(l.x, l.y);
      g.closePath();
      g.fillStyle = 'rgba(40,24,10,.8)';
      g.fill();
    }
    // podloga za čunjeve
    quad(-1, 1, 0.76, 1.0);
    g.fillStyle = 'rgba(255,240,210,.12)';
    g.fill();
    // jama i maska sa logom
    quad(-4, 4, 1.0, 1.08);
    g.fillStyle = '#05031a';
    g.fill();
    const top = proj(0, 1.08).y;
    const mg = g.createLinearGradient(0, 0, 0, top);
    mg.addColorStop(0, '#0d0a2e');
    mg.addColorStop(1, '#241a78');
    g.fillStyle = mg;
    g.fillRect(0, 0, W, top);
    g.strokeStyle = 'rgba(56,214,255,.8)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, top - 0.5);
    g.lineTo(W, top - 0.5);
    g.stroke();
    // neon natpis
    const tg = g.createLinearGradient(W / 2 - 200, 0, W / 2 + 200, 0);
    tg.addColorStop(0, '#38d6ff');
    tg.addColorStop(0.5, '#b48cff');
    tg.addColorStop(1, '#ff3fa0');
    g.fillStyle = tg;
    g.textAlign = 'center';
    g.font = 'italic 900 38px "Exo 2 Variable", "Exo 2", sans-serif';
    g.shadowColor = 'rgba(180,140,255,.9)';
    g.shadowBlur = 18;
    g.fillText('KEC ♠ LANES', W / 2, top - 60);
    g.shadowBlur = 0;
    // vinjeta
    const vig = g.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, W * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    return c;
  }
}

