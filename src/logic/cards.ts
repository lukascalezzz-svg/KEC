/** Karte: tipovi i špil. Bez DOM-a. */

export interface Card {
  /** 1 = as, 11 = žandar, 12 = dama, 13 = kralj */
  r: number;
  /** 0 ♠, 1 ♥, 2 ♦, 3 ♣ */
  s: number;
}

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const SUIT_NAMES = ['pik', 'herc', 'karo', 'tref'] as const;
export const RANK_LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const rankLabel = (r: number) => RANK_LABEL[r];
export const isRed = (c: Card) => c.s === 1 || c.s === 2;
export const cardName = (c: Card) => `${RANK_LABEL[c.r]}${SUITS[c.s]}`;

export function fullDeck(): Card[] {
  const d: Card[] = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ r, s });
  return d;
}

