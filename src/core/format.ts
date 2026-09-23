const nf = new Intl.NumberFormat('sr-Latn-RS', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('sr-Latn-RS', { maximumFractionDigits: 0 });

/** 12.450,00 */
export const money = (v: number) => nf.format(round2(v));
/** 12.450 */
export const whole = (v: number) => nf0.format(Math.round(v));
/** ×2,45 */
export const mult = (v: number) => '×' + nf.format(v);

export const round2 = (v: number) => Math.round(v * 100) / 100;

export function compact(v: number): string {
  if (v >= 1_000_000) return nf.format(v / 1_000_000).replace(/,00$/, '') + 'M';
  if (v >= 1_000) return nf.format(v / 1_000).replace(/,?0+$/, '') + 'k';
  return nf0.format(v);
}

export function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'upravo';
  const m = Math.round(s / 60);
  if (m < 60) return `pre ${m} min`;
  const hh = Math.round(m / 60);
  if (hh < 24) return `pre ${hh} h`;
  return new Date(ts).toLocaleDateString('sr-Latn-RS');
}

/** Srpska množina: 1 polje, 2 polja, 5 polja · 1 mina, 3 mine, 7 mina */
export function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10;
  const dd = n % 100;
  if (d === 1 && dd !== 11) return one;
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return few;
  return many;
}
