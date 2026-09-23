/** Čista logika automata "Zlatni kec" — bez DOM-a, da bi se RTP mogao izračunati u Node-u. */

export type Sym = 'W' | 'C' | 'D' | '7' | 'P' | 'H' | 'R' | 'T';

export const SYMBOLS: { id: Sym; name: string; pays: [number, number, number] }[] = [
  { id: 'W', name: 'Kec pik', pays: [50, 250, 1000] },
  { id: 'C', name: 'Kruna', pays: [30, 120, 600] },
  { id: 'D', name: 'Dijamant', pays: [20, 80, 400] },
  { id: '7', name: 'Sedmica', pays: [15, 60, 250] },
  { id: 'P', name: 'Potkovica', pays: [10, 40, 150] },
  { id: 'H', name: 'Herc', pays: [8, 25, 80] },
  { id: 'R', name: 'Karo', pays: [5, 20, 60] },
  { id: 'T', name: 'Tref', pays: [4, 15, 50] },
];

export const PAY: Record<Sym, [number, number, number]> = Object.fromEntries(SYMBOLS.map((s) => [s.id, s.pays])) as Record<
  Sym,
  [number, number, number]
>;

/** Trake: broj pojavljivanja simbola po rolni. Retki simboli su ređi na zadnjim rolnama. */
const COUNTS: Record<Sym, number[]> = {
  W: [2, 2, 3, 2, 2],
  C: [3, 3, 2, 2, 2],
  D: [3, 3, 3, 3, 3],
  '7': [4, 4, 4, 4, 4],
  P: [5, 5, 5, 5, 5],
  H: [6, 6, 6, 6, 7],
  R: [7, 7, 7, 8, 8],
  T: [7, 7, 8, 8, 8],
};

function buildReel(i: number): Sym[] {
  // rasporedi simbole ravnomerno: najređi prvi, pa popunjavaj praznine korakom
  const entries = (Object.keys(COUNTS) as Sym[]).map((s) => ({ s, n: COUNTS[s][i] })).sort((a, b) => a.n - b.n);
  const len = entries.reduce((a, e) => a + e.n, 0);
  const reel: (Sym | null)[] = Array(len).fill(null);
  let offset = i * 3;
  for (const { s, n } of entries) {
    for (let k = 0; k < n; k++) {
      let pos = Math.floor(offset + (k * len) / n) % len;
      while (reel[pos] !== null) pos = (pos + 1) % len;
      reel[pos] = s;
    }
    offset += 5;
  }
  return reel as Sym[];
}

export const REELS: Sym[][] = [0, 1, 2, 3, 4].map(buildReel);

export const LINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 0, 1, 0],
];

export const payFor = (s: Sym, n: number) => (n >= 3 ? PAY[s][n - 3] : 0);

export interface LineWin {
  line: number;
  sym: Sym;
  count: number;
  pay: number;
}

/** Vidljivi prozor: grid[reel][row] */
export function windowAt(stops: number[]): Sym[][] {
  return REELS.map((reel, i) => [0, 1, 2].map((r) => reel[(stops[i] + r) % reel.length]));
}

export function evaluateLine(syms: Sym[]): { sym: Sym; count: number; pay: number } {
  let wildRun = 0;
  while (wildRun < 5 && syms[wildRun] === 'W') wildRun++;
  const base = syms.find((s) => s !== 'W');
  let run = 0;
  if (base) while (run < 5 && (syms[run] === base || syms[run] === 'W')) run++;
  const wildPay = payFor('W', wildRun);
  const basePay = base ? payFor(base, run) : 0;
  return wildPay >= basePay ? { sym: 'W', count: wildRun, pay: wildPay } : { sym: base!, count: run, pay: basePay };
}

export function evaluate(grid: Sym[][]): LineWin[] {
  const wins: LineWin[] = [];
  LINES.forEach((rows, line) => {
    const r = evaluateLine(rows.map((row, reel) => grid[reel][row]));
    if (r.pay > 0) wins.push({ line, ...r });
  });
  return wins;
}

export const stopsFromFloats = (f: number[]) => REELS.map((reel, i) => Math.floor(f[i] * reel.length));
