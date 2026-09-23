/**
 * Proračun RTP-a za igre čiji se RTP ne vidi na prvi pogled.
 * Pokretanje: npm test
 */
import { REELS, evaluateLine, evaluate, windowAt, type Sym } from '../src/games/slotsLogic.ts';

const SYMS: Sym[] = ['W', 'C', 'D', '7', 'P', 'H', 'R', 'T'];

// Slotovi: svaka linija nezavisno vidi po jedan simbol sa svake rolne, pa je
// očekivana isplata linije ista za svih 10 linija → RTP = E[isplata jedne linije].
const probs = REELS.map((reel) => Object.fromEntries(SYMS.map((s) => [s, reel.filter((x) => x === s).length / reel.length])));
let ev = 0;
const combo: Sym[] = [];
(function rec(i: number, p: number) {
  if (i === 5) {
    ev += p * evaluateLine(combo).pay;
    return;
  }
  for (const s of SYMS) {
    const q = probs[i][s];
    if (!q) continue;
    combo[i] = s;
    rec(i + 1, p * q);
  }
})(0, 1);

// Učestalost dobitka po spinu (Monte Carlo)
let hits = 0;
const N = 200_000;
for (let k = 0; k < N; k++) {
  const stops = REELS.map((r) => Math.floor(Math.random() * r.length));
  if (evaluate(windowAt(stops)).length) hits++;
}

console.log(`Slotovi: RTP = ${(ev * 100).toFixed(3)}%  ·  dobitak na ${((hits / N) * 100).toFixed(1)}% spinova  ·  dužine traka ${REELS.map((r) => r.length).join('/')}`);

// Penali: 0,97 × 1,5^k zaokruženo naniže
const ladder = Array.from({ length: 5 }, (_, i) => Math.floor(0.97 * 1.5 ** (i + 1) * 100) / 100);
ladder.forEach((m, i) => console.log(`Penali: ${i + 1} gol(a) ×${m} → RTP ${((2 / 3) ** (i + 1) * m * 100).toFixed(2)}%`));

// Kuglanje: tabele su direktno u kodu, ovde samo provera
const bowling = {
  Pravo: [[0.1, 2.2], [0.3, 1.4], [0.3, 0.9], [0.3, 0.2]],
  Klasik: [[0.22, 2.5], [0.28, 1.1], [0.2, 0.56], [0.3, 0]],
  Kuka: [[0.25, 3.88], [0.25, 0], [0.2, 0], [0.3, 0]],
};
for (const [name, rows] of Object.entries(bowling)) {
  const sumP = rows.reduce((a, [p]) => a + p, 0);
  const rtp = rows.reduce((a, [p, m]) => a + p * m, 0);
  console.log(`Kuglanje ${name}: RTP ${(rtp * 100).toFixed(2)}%  (zbir verovatnoća ${sumP.toFixed(2)})`);
}

const bad = !(ev > 0.95 && ev < 0.975);
if (bad) {
  console.error('RTP slotova je van ciljanog opsega 95–97,5%');
  process.exit(1);
}
