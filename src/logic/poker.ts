/** Jacks or Better 9/6: tabela isplata i procena ruke. Bez DOM-a. */
import type { Card } from './cards.ts';

export const PAYTABLE = [
  { id: 'royal', name: 'Rojal fleš', pay: 800 },
  { id: 'sflush', name: 'Skala u boji', pay: 50 },
  { id: 'quads', name: 'Poker', pay: 25 },
  { id: 'full', name: 'Ful', pay: 9 },
  { id: 'flush', name: 'Boja', pay: 6 },
  { id: 'straight', name: 'Kenta', pay: 4 },
  { id: 'trips', name: 'Triling', pay: 3 },
  { id: 'twopair', name: 'Dva para', pay: 2 },
  { id: 'jacks', name: 'Par žandara ili jači', pay: 1 },
] as const;

export type HandId = (typeof PAYTABLE)[number]['id'] | null;

export function evaluate(cards: Card[]): HandId {
  const ranks = cards.map((c) => c.r).sort((a, b) => a - b);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);
  const flush = cards.every((c) => c.s === cards[0].s);
  const unique = counts.size === 5;
  const wheel = ranks.join() === '1,2,3,4,5';
  const broadway = ranks.join() === '1,10,11,12,13';
  const straight = unique && (ranks[4] - ranks[0] === 4 || broadway || wheel);

  if (straight && flush && broadway) return 'royal';
  if (straight && flush) return 'sflush';
  if (groups[0] === 4) return 'quads';
  if (groups[0] === 3 && groups[1] === 2) return 'full';
  if (flush) return 'flush';
  if (straight) return 'straight';
  if (groups[0] === 3) return 'trips';
  if (groups[0] === 2 && groups[1] === 2) return 'twopair';
  if (groups[0] === 2) {
    const pairRank = [...counts].find(([, n]) => n === 2)![0];
    if (pairRank === 1 || pairRank >= 11) return 'jacks';
  }
  return null;
}

