import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Card } from '../src/logic/cards.ts';
import { fullDeck } from '../src/logic/cards.ts';
import { score, isBlackjack, resolveHand, dealerHits, cardFromFloat } from '../src/logic/blackjack.ts';
import { evaluate, PAYTABLE } from '../src/logic/poker.ts';
import { ORDER, RED, covers, returnFor } from '../src/logic/roulette.ts';
import { minesMultiplier, TILES } from '../src/logic/mines.ts';
import { LADDER, SHOTS } from '../src/logic/penalty.ts';
import { STYLES, planFrame } from '../src/logic/bowling.ts';
import { REELS, evaluateLine, windowAt, evaluate as slotEval, type Sym } from '../src/logic/slots.ts';

const c = (r: number, s = 0): Card => ({ r, s });

/* ------------------------------- Blackjack ------------------------------- */

test('blackjack: meke i tvrde ruke', () => {
  assert.deepEqual(score([c(1), c(6)]), { total: 17, soft: true });
  assert.deepEqual(score([c(1), c(6), c(10)]), { total: 17, soft: false });
  assert.deepEqual(score([c(1), c(1), c(9)]), { total: 21, soft: true });
  assert.equal(score([c(13), c(12), c(2)]).total, 22);
  assert.ok(isBlackjack([c(1), c(11)]));
  assert.ok(!isBlackjack([c(7), c(7), c(7)]));
});

test('blackjack: diler staje na mekih 17', () => {
  assert.ok(dealerHits([c(10), c(6)]));
  assert.ok(!dealerHits([c(1), c(6)]));
  assert.ok(!dealerHits([c(10), c(7)]));
});

test('blackjack: isplate', () => {
  const bj = [c(1), c(13)];
  assert.deepEqual(resolveHand(bj, false, [c(10), c(8)], 100), { result: 'bj', pay: 250 });
  assert.deepEqual(resolveHand(bj, true, [c(10), c(8)], 100), { result: 'win', pay: 200 }, 'BJ posle splita je obično 21');
  assert.deepEqual(resolveHand(bj, false, [c(1), c(10)], 100), { result: 'push', pay: 100 });
  assert.deepEqual(resolveHand([c(10), c(9)], false, [c(1), c(10)], 100), { result: 'lose', pay: 0 });
  assert.deepEqual(resolveHand([c(10), c(9), c(5)], false, [c(10), c(6), c(10)], 100), { result: 'lose', pay: 0 }, 'igrač preko gubi i kad diler pređe');
  assert.deepEqual(resolveHand([c(10), c(8)], false, [c(10), c(6), c(10)], 100), { result: 'win', pay: 200 });
  assert.deepEqual(resolveHand([c(10), c(8)], false, [c(10), c(8)], 100), { result: 'push', pay: 100 });
});

test('blackjack: svaka karta iz float-a je validna', () => {
  for (const f of [0, 0.25, 0.5, 0.999999, 0.9999999999]) {
    const k = cardFromFloat(f);
    assert.ok(k.r >= 1 && k.r <= 13 && k.s >= 0 && k.s <= 3);
  }
});

/* ------------------------------ Video poker ------------------------------ */

test('poker: sve kombinacije', () => {
  const H = (...xs: [number, number][]) => xs.map(([r, s]) => c(r, s));
  assert.equal(evaluate(H([1, 0], [13, 0], [12, 0], [11, 0], [10, 0])), 'royal');
  assert.equal(evaluate(H([9, 1], [13, 1], [12, 1], [11, 1], [10, 1])), 'sflush');
  assert.equal(evaluate(H([1, 2], [2, 2], [3, 2], [4, 2], [5, 2])), 'sflush');
  assert.equal(evaluate(H([7, 0], [7, 1], [7, 2], [7, 3], [2, 0])), 'quads');
  assert.equal(evaluate(H([7, 0], [7, 1], [7, 2], [3, 3], [3, 0])), 'full');
  assert.equal(evaluate(H([2, 3], [9, 3], [5, 3], [11, 3], [13, 3])), 'flush');
  assert.equal(evaluate(H([1, 0], [2, 1], [3, 2], [4, 3], [5, 0])), 'straight');
  assert.equal(evaluate(H([10, 0], [11, 1], [12, 2], [13, 3], [1, 0])), 'straight');
  assert.equal(evaluate(H([11, 0], [12, 1], [13, 2], [1, 3], [2, 0])), null, 'nema kružne kente');
  assert.equal(evaluate(H([4, 0], [4, 1], [4, 2], [9, 3], [2, 0])), 'trips');
  assert.equal(evaluate(H([4, 0], [4, 1], [9, 2], [9, 3], [2, 0])), 'twopair');
  assert.equal(evaluate(H([11, 0], [11, 1], [9, 2], [3, 3], [2, 0])), 'jacks');
  assert.equal(evaluate(H([1, 0], [1, 1], [9, 2], [3, 3], [2, 0])), 'jacks');
  assert.equal(evaluate(H([10, 0], [10, 1], [9, 2], [3, 3], [2, 0])), null, 'par desetki ne plaća');
});

test('poker: 9/6 tabela', () => {
  assert.deepEqual(
    PAYTABLE.map((p) => p.pay),
    [800, 50, 25, 9, 6, 4, 3, 2, 1],
  );
  assert.equal(fullDeck().length, 52);
});

/* -------------------------------- Rulet --------------------------------- */

test('rulet: točak i boje', () => {
  assert.deepEqual([...ORDER].sort((a, b) => a - b), [...Array(37).keys()]);
  assert.equal(RED.size, 18);
});

test('rulet: svaka opklada ima istu prednost kuće (1/37)', () => {
  const keys = ['n:0', 'n:17', 'red', 'black', 'even', 'odd', 'low', 'high', 'dz1', 'dz2', 'dz3', 'col1', 'col2', 'col3'];
  for (const k of keys) {
    const ev = (covers(k).length / 37) * returnFor(k);
    assert.ok(Math.abs(ev - 36 / 37) < 1e-12, `${k}: EV ${ev}`);
  }
  assert.equal(returnFor('n:5'), 36);
  assert.equal(returnFor('red'), 2);
  assert.equal(returnFor('dz2'), 3);
  assert.ok(!covers('red').includes(0) && !covers('even').includes(0));
  assert.deepEqual(covers('col1').slice(0, 3), [1, 4, 7]);
});

/* -------------------------------- Mines --------------------------------- */

test('mines: množilac i RTP ≤ 99%', () => {
  assert.equal(minesMultiplier(1, 1), 1.03);
  assert.equal(minesMultiplier(24, 1), 24.75);
  assert.equal(minesMultiplier(3, 0), 1);
  for (let m = 1; m <= 24; m++) {
    let p = 1;
    for (let k = 1; k <= TILES - m; k++) {
      p *= (TILES - m - k + 1) / (TILES - k + 1);
      const ev = p * minesMultiplier(m, k);
      assert.ok(ev <= 0.99 + 1e-9, `m=${m} k=${k} EV=${ev}`);
      assert.ok(minesMultiplier(m, k) >= minesMultiplier(m, k - 1));
    }
  }
});

/* -------------------------------- Penali -------------------------------- */

test('penali: lestvica i RTP ≤ 97%', () => {
  assert.equal(LADDER.length, SHOTS);
  assert.deepEqual(LADDER, [1.45, 2.18, 3.27, 4.91, 7.36]);
  LADDER.forEach((m, i) => assert.ok((2 / 3) ** (i + 1) * m <= 0.97 + 1e-9));
});

/* ------------------------------- Kuglanje ------------------------------- */

test('kuglanje: tabele su potpune i RTP je 97%', () => {
  for (const s of STYLES) {
    const sumP = s.table.reduce((a, r) => a + r.p, 0);
    const rtp = s.table.reduce((a, r) => a + r.p * r.m, 0);
    assert.ok(Math.abs(sumP - 1) < 1e-9, s.name);
    assert.ok(Math.abs(rtp - 0.97) < 1e-9, `${s.name}: ${rtp}`);
  }
});

test('kuglanje: plan frejma je uvek konzistentan', () => {
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 20000; i++) {
    const style = STYLES[i % 3];
    const f = Array.from({ length: 14 }, rnd);
    const p = planFrame(style, f);
    assert.equal(p.standing1.length, 10 - p.n1);
    assert.equal(new Set(p.standing1).size, p.standing1.length);
    assert.equal(p.knock2.length, p.n2);
    assert.ok(p.knock2.every((n) => p.standing1.includes(n)));
    const total = p.n1 + p.n2;
    if (p.outcome === 'strike') assert.equal(p.n1, 10);
    if (p.outcome === 'spare') assert.ok(p.n1 < 10 && total === 10);
    if (p.outcome === 'nine') assert.equal(total, 9);
    if (p.outcome === 'rest') assert.ok(total <= 8 && p.n1 >= 3);
  }
});

/* -------------------------------- Slotovi ------------------------------- */

test('slotovi: džoker menja simbole, dobitak ide sleva', () => {
  const L = (s: string) => s.split('') as Sym[];
  assert.deepEqual(evaluateLine(L('WWWWW')), { sym: 'W', count: 5, pay: 1000 });
  assert.deepEqual(evaluateLine(L('CWCTT')), { sym: 'C', count: 3, pay: 30 });
  assert.equal(evaluateLine(L('TCCCC')).pay, 0, 'mora sa prve rolne');
  assert.deepEqual(evaluateLine(L('WWWTC')), { sym: 'W', count: 3, pay: 50 }, 'bira veću isplatu: 3 keca (50) > 4 trefa (15)');
  assert.deepEqual(evaluateLine(L('WWWCT')), { sym: 'C', count: 4, pay: 120 }, 'džokeri se računaju u 4 krune');
});

test('slotovi: tačan RTP je između 95% i 97%', () => {
  const syms: Sym[] = ['W', 'C', 'D', '7', 'P', 'H', 'R', 'T'];
  const probs = REELS.map((reel) => Object.fromEntries(syms.map((s) => [s, reel.filter((x) => x === s).length / reel.length])));
  let ev = 0;
  const combo: Sym[] = [];
  (function rec(i: number, p: number) {
    if (i === 5) return void (ev += p * evaluateLine(combo).pay);
    for (const s of syms) {
      if (!probs[i][s]) continue;
      combo[i] = s;
      rec(i + 1, p * probs[i][s]);
    }
  })(0, 1);
  assert.ok(ev > 0.95 && ev < 0.97, `RTP ${ev}`);
  assert.equal(slotEval(windowAt([0, 0, 0, 0, 0])).every((w) => w.pay > 0), true);
});
