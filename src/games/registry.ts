import type { GameId } from '../core/store';

export type Mount = (root: HTMLElement) => () => void;

export interface GameMeta {
  id: GameId;
  name: string;
  line: string;
  rtp: string;
  group: 'Stolovi' | 'KEC Originali' | 'Automat';
  load: () => Promise<{ mount: Mount }>;
}

export const GAMES: GameMeta[] = [
  {
    id: 'blackjack',
    name: 'Blackjack',
    line: 'Diler staje na 17, blackjack plaća 3 na 2. Split i dupliranje.',
    rtp: '99,4%',
    group: 'Stolovi',
    load: () => import('./blackjack'),
  },
  {
    id: 'rulet',
    name: 'Evropski rulet',
    line: 'Jedna nula, 37 polja, točak koji stvarno usporava.',
    rtp: '97,3%',
    group: 'Stolovi',
    load: () => import('./roulette'),
  },
  {
    id: 'poker',
    name: 'Video poker',
    line: 'Jacks or Better 9/6. Zadrži, promeni, uhvati rojal za ×800.',
    rtp: '99,5%',
    group: 'Stolovi',
    load: () => import('./poker'),
  },
  {
    id: 'mines',
    name: 'Mines',
    line: '25 polja, ti biraš koliko mina. Uzmi dobitak kad poželiš.',
    rtp: '99%',
    group: 'KEC Originali',
    load: () => import('./mines'),
  },
  {
    id: 'penali',
    name: 'Penali',
    line: 'Pet šuteva, golman bira stranu. Svaki gol množi ulog.',
    rtp: '97%',
    group: 'KEC Originali',
    load: () => import('./penalty'),
  },
  {
    id: 'kuglanje',
    name: 'Kuglanje',
    line: 'Jedan frejm, tri stila bacanja. Strajk nosi najviše.',
    rtp: '97%',
    group: 'KEC Originali',
    load: () => import('./bowling'),
  },
  {
    id: 'slotovi',
    name: 'Zlatni kec',
    line: 'Pet rolni, deset linija. Kec pik zamenjuje sve simbole.',
    rtp: '95,8%',
    group: 'Automat',
    load: () => import('./slots'),
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
