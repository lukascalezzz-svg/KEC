import { h } from './dom';

export interface Card {
  /** 1 = as, 11 = žandar, 12 = dama, 13 = kralj */
  r: number;
  /** 0 ♠, 1 ♥, 2 ♦, 3 ♣ */
  s: number;
}

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const SUIT_NAMES = ['pik', 'herc', 'karo', 'tref'] as const;
const RANK_LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const rankLabel = (r: number) => RANK_LABEL[r];
export const isRed = (c: Card) => c.s === 1 || c.s === 2;
export const cardName = (c: Card) => `${RANK_LABEL[c.r]}${SUITS[c.s]}`;

export function fullDeck(): Card[] {
  const d: Card[] = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ r, s });
  return d;
}

/** Raspored pipova za 2–10 (x u %, y u %, okrenut). */
const PIPS: Record<number, [number, number, boolean?][]> = {
  2: [[50, 18], [50, 82, true]],
  3: [[50, 18], [50, 50], [50, 82, true]],
  4: [[30, 18], [70, 18], [30, 82, true], [70, 82, true]],
  5: [[30, 18], [70, 18], [50, 50], [30, 82, true], [70, 82, true]],
  6: [[30, 18], [70, 18], [30, 50], [70, 50], [30, 82, true], [70, 82, true]],
  7: [[30, 18], [70, 18], [50, 34], [30, 50], [70, 50], [30, 82, true], [70, 82, true]],
  8: [[30, 18], [70, 18], [50, 34], [30, 50], [70, 50], [50, 66, true], [30, 82, true], [70, 82, true]],
  9: [[30, 16], [70, 16], [30, 38], [70, 38], [50, 50], [30, 62, true], [70, 62, true], [30, 84, true], [70, 84, true]],
  10: [[30, 16], [70, 16], [50, 28], [30, 38], [70, 38], [30, 62, true], [70, 62, true], [50, 72, true], [30, 84, true], [70, 84, true]],
};

function face(c: Card) {
  const suit = SUITS[c.s];
  const corner = () => h('span.cc', h('b', RANK_LABEL[c.r]), h('i', suit));
  let center: HTMLElement;
  if (c.r === 1) {
    center = h('div.card-center.ace' + (c.s === 0 ? '.ace-spade' : ''), h('span', suit));
    if (c.s === 0) center.append(h('small', 'KEC'));
  } else if (c.r > 10) {
    center = h('div.card-center.court', h('span.court-letter', RANK_LABEL[c.r]), h('span.court-suit', suit));
  } else {
    center = h(
      'div.card-center.pips' + (c.r >= 9 ? '.dense' : ''),
      ...PIPS[c.r].map(([x, y, flip]) => {
        const p = h('span.pip', suit);
        p.style.left = x + '%';
        p.style.top = y + '%';
        if (flip) p.classList.add('flip');
        return p;
      }),
    );
  }
  return h('div.card-face.front', corner(), center, h('span.cc.cc-b', h('b', RANK_LABEL[c.r]), h('i', suit)));
}

/**
 * Karta sa prednjom i zadnjom stranom (za 3D okretanje).
 * `from` pomera početnu poziciju animacije deljenja (u px, relativno).
 */
export function cardEl(c: Card | null, opts: { faceDown?: boolean; from?: [number, number]; delay?: number } = {}) {
  const el = h('div.pcard' + (c && isRed(c) ? '.red' : ''), {
    role: 'img',
    'aria-label': c && !opts.faceDown ? cardName(c) : 'karta licem nadole',
  });
  const inner = h('div.pcard-inner');
  if (c) inner.append(face(c));
  inner.append(h('div.card-face.back', h('span.back-mark', '♠')));
  el.append(inner);
  if (opts.faceDown || !c) el.classList.add('down');
  if (opts.from) {
    el.classList.add('dealt');
    el.style.setProperty('--fx', opts.from[0] + 'px');
    el.style.setProperty('--fy', opts.from[1] + 'px');
    if (opts.delay) el.style.animationDelay = opts.delay + 'ms';
  }
  return el;
}

export function reveal(el: HTMLElement, c: Card) {
  const inner = el.querySelector('.pcard-inner')!;
  if (!inner.querySelector('.front')) inner.prepend(face(c));
  el.classList.toggle('red', isRed(c));
  el.setAttribute('aria-label', cardName(c));
  el.classList.remove('down');
}
