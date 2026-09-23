/** Blackjack pravila: vrednosti ruku i ishod. Bez DOM-a. */
import type { Card } from './cards.ts';

export const cardValue = (c: Card) => (c.r >= 10 ? 10 : c.r);

export function score(cards: Card[]) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardValue(c);
    if (c.r === 1) aces++;
  }
  const soft = aces > 0 && total + 10 <= 21;
  return { total: soft ? total + 10 : total, soft };
}

export const isBlackjack = (cards: Card[]) => cards.length === 2 && score(cards).total === 21;

/** Beskonačan špil: svaka karta je nezavisan izbor jedne od 52. */
export function cardFromFloat(f: number): Card {
  const i = Math.min(51, Math.floor(f * 52));
  return { r: (i % 13) + 1, s: Math.floor(i / 13) };
}

export type HandResult = 'bj' | 'win' | 'push' | 'lose';

/**
 * Ishod jedne ruke protiv dilera. Blackjack posle splita se računa kao obično 21.
 * Vraća i ukupnu isplatu (ulog + dobitak): BJ 2,5×, dobitak 2×, nerešeno 1×.
 */
export function resolveHand(player: Card[], fromSplit: boolean, dealer: Card[], bet: number): { result: HandResult; pay: number } {
  const p = score(player).total;
  const d = score(dealer).total;
  const pBJ = isBlackjack(player) && !fromSplit;
  const dBJ = isBlackjack(dealer);
  let result: HandResult;
  if (pBJ && !dBJ) result = 'bj';
  else if (pBJ && dBJ) result = 'push';
  else if (dBJ) result = 'lose';
  else if (p > 21) result = 'lose';
  else if (d > 21 || p > d) result = 'win';
  else if (p === d) result = 'push';
  else result = 'lose';
  const pay = result === 'bj' ? bet * 2.5 : result === 'win' ? bet * 2 : result === 'push' ? bet : 0;
  return { result, pay };
}

/** Diler vuče do 16 i staje na svih 17 (uključujući meku). */
export const dealerHits = (cards: Card[]) => score(cards).total < 17;
