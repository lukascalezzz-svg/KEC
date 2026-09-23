/** Mines: množilac posle k sigurnih polja. Bez DOM-a. */

export const TILES = 25;
export const EDGE = 0.99;

/** Fer množilac posle k sigurnih polja uz m mina, sa 1% prednosti kuće. */
export function minesMultiplier(mines: number, picks: number) {
  let m = 1;
  for (let i = 0; i < picks; i++) m *= (TILES - i) / (TILES - mines - i);
  return picks === 0 ? 1 : Math.floor(EDGE * m * 100) / 100;
}

