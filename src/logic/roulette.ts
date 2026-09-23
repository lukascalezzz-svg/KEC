/** Evropski rulet: raspored točka i opklade. Bez DOM-a. */

export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n: number) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');
export const colorName = (n: number) => (n === 0 ? 'zeleno' : RED.has(n) ? 'crveno' : 'crno');

/** Brojevi koje pokriva opklada. */
export function covers(key: string): number[] {
  const all = Array.from({ length: 36 }, (_, i) => i + 1);
  if (key.startsWith('n:')) return [Number(key.slice(2))];
  switch (key) {
    case 'red':
      return all.filter((n) => RED.has(n));
    case 'black':
      return all.filter((n) => !RED.has(n));
    case 'even':
      return all.filter((n) => n % 2 === 0);
    case 'odd':
      return all.filter((n) => n % 2 === 1);
    case 'low':
      return all.filter((n) => n <= 18);
    case 'high':
      return all.filter((n) => n >= 19);
    case 'dz1':
    case 'dz2':
    case 'dz3': {
      const d = Number(key[2]) - 1;
      return all.filter((n) => n > d * 12 && n <= d * 12 + 12);
    }
    case 'col1':
    case 'col2':
    case 'col3': {
      const c = Number(key[3]) % 3; // col1 = 1,4,7…  col3 = 3,6,9…
      return all.filter((n) => n % 3 === c);
    }
  }
  return [];
}

/** Ukupan povraćaj (ulog + dobitak) — 36/k, što daje kućnu prednost 1/37. */
export const returnFor = (key: string) => 36 / covers(key).length;

