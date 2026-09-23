/** Kuglanje: tabele isplata i plan frejma iz float-ova. Bez DOM-a. */

export type Outcome = 'strike' | 'spare' | 'nine' | 'rest';
export interface Style {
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

export const LABEL: Record<Outcome, string> = { strike: 'Strajk', spare: 'Sper', nine: 'Devet čunjeva', rest: '8 ili manje' };

// čunjevi 1–10, x u širinama staze (±1), z duž staze
export const PINS = (() => {
  const out: { n: number; x: number; z: number }[] = [];
  let n = 1;
  for (let row = 0; row < 4; row++)
    for (let j = 0; j <= row; j++) out.push({ n: n++, x: (j - row / 2) * 0.44, z: 0.8 + row * 0.058 });
  return out;
})();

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

