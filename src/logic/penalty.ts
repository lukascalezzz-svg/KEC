/** Penali: lestvica množilaca. Bez DOM-a. */

export const SHOTS = 5;
export const EDGE = 0.97;
/** Golman pokriva jednu od tri kolone → gol sa verovatnoćom 2/3, pa je fer množilac 1,5 po golu. */
export const LADDER = Array.from({ length: SHOTS }, (_, i) => Math.floor(EDGE * Math.pow(1.5, i + 1) * 100) / 100);

