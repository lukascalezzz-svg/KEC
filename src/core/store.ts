import { round2 } from './format';
import { sanitizeState } from '../logic/sanitize';

export type GameId = 'blackjack' | 'rulet' | 'poker' | 'slotovi' | 'mines' | 'penali' | 'kuglanje';

export interface BetRecord {
  id: string;
  game: GameId;
  bet: number;
  payout: number;
  time: number;
  nonce: number;
  clientSeed: string;
  serverSeedHash: string;
  /** Kratak ljudski opis ishoda, npr. "21 protiv 19" ili "Crveno 32". */
  note: string;
}

export interface GameRecord {
  plays: number;
  bestWin: number;
  bestMult: number;
}

interface State {
  balance: number;
  history: BetRecord[];
  sound: boolean;
  lastRefill: number;
  lastDaily: number;
  ageOk: boolean;
  pauseUntil: number;
  realityMins: number;
  records: Partial<Record<GameId, GameRecord>>;
  totals: { wagered: number; won: number; bets: number; best: number };
}

const KEY = 'kec.state.v1';
export const START_BALANCE = 10_000;
export const REFILL_AMOUNT = 5_000;
export const REFILL_BELOW = 100;
const HISTORY_CAP = 250;
export const DAILY_AMOUNT = 1_000;
export const DAILY_COOLDOWN = 24 * 60 * 60 * 1000;

function load(): State {
  const fresh: State = {
    balance: START_BALANCE,
    history: [],
    sound: true,
    lastRefill: 0,
    lastDaily: 0,
    ageOk: false,
    pauseUntil: 0,
    realityMins: 30,
    records: {},
    totals: { wagered: 0, won: 0, bets: 0, best: 0 },
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh;
    return sanitizeState(JSON.parse(raw), fresh, HISTORY_CAP);
  } catch {
    return fresh;
  }
}

const state = load();

// Drugi tab je promenio stanje: preuzmi ga, da se tabovi ne bi međusobno prepisivali
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  Object.assign(state, load());
  listeners.forEach((fn) => fn());
});
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* privatni prozor ili pun storage — igra radi i bez čuvanja */
  }
}

function emit() {
  persist();
  listeners.forEach((fn) => fn());
}

export const store = {
  get balance() {
    return state.balance;
  },
  get history(): readonly BetRecord[] {
    return state.history;
  },
  get totals() {
    return state.totals;
  },
  get sound() {
    return state.sound;
  },
  set sound(v: boolean) {
    state.sound = v;
    emit();
  },

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  canAfford(amount: number) {
    return amount > 0 && amount <= state.balance + 1e-9;
  },

  /** Skida ulog. Vraća false ako nema dovoljno žetona. */
  debit(amount: number): boolean {
    amount = round2(amount);
    if (!this.canAfford(amount)) return false;
    state.balance = round2(state.balance - amount);
    state.totals.wagered = round2(state.totals.wagered + amount);
    emit();
    return true;
  },

  /** Poništava opkladu koja nije odigrana (npr. igrač izašao pre prvog poteza). */
  refund(amount: number) {
    amount = round2(amount);
    state.balance = round2(state.balance + amount);
    state.totals.wagered = round2(Math.max(0, state.totals.wagered - amount));
    emit();
  },

  credit(amount: number) {
    if (amount <= 0) return;
    state.balance = round2(state.balance + amount);
    state.totals.won = round2(state.totals.won + amount);
    emit();
  },

  record(rec: Omit<BetRecord, 'id' | 'time'>) {
    const full: BetRecord = {
      ...rec,
      bet: round2(rec.bet),
      payout: round2(rec.payout),
      id: Math.random().toString(36).slice(2, 10),
      time: Date.now(),
    };
    state.history.unshift(full);
    if (state.history.length > HISTORY_CAP) state.history.length = HISTORY_CAP;
    state.totals.bets += 1;
    state.totals.best = Math.max(state.totals.best, full.payout - full.bet);
    const r = (state.records[full.game] ??= { plays: 0, bestWin: 0, bestMult: 0 });
    r.plays += 1;
    r.bestWin = Math.max(r.bestWin, full.payout - full.bet);
    if (full.bet > 0) r.bestMult = Math.max(r.bestMult, round2(full.payout / full.bet));
    emit();
    return full;
  },

  get ageOk() {
    return state.ageOk;
  },

  confirmAge() {
    state.ageOk = true;
    emit();
  },

  /** Milisekunde do kraja samoisključenja (0 = nema pauze). */
  get pausedFor() {
    return Math.max(0, state.pauseUntil - Date.now());
  },

  /** Zaključava igre na zadati period. Pauza se ne može skratiti, samo produžiti. */
  pause(ms: number) {
    state.pauseUntil = Math.max(state.pauseUntil, Date.now() + ms);
    emit();
  },

  get realityMins() {
    return state.realityMins;
  },

  set realityMins(v: number) {
    state.realityMins = [0, 15, 30, 60].includes(v) ? v : 30;
    emit();
  },

  /**
   * Briše sve što KEC čuva u ovom browseru. Aktivna pauza (samoisključenje) je
   * zaštitna mera koju je igrač sam uključio, pa ostaje do isteka.
   */
  wipeAll() {
    const keepPause = state.pauseUntil > Date.now() ? state.pauseUntil : 0;
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('kec.'))
        .forEach((k) => localStorage.removeItem(k));
      if (keepPause) localStorage.setItem(KEY, JSON.stringify({ pauseUntil: keepPause, ageOk: state.ageOk }));
    } catch {
      /* ignore */
    }
  },

  get records() {
    return state.records;
  },

  /** Milisekunde do sledeće dnevne nagrade (0 = može odmah). */
  get dailyIn() {
    return Math.max(0, state.lastDaily + DAILY_COOLDOWN - Date.now());
  },

  claimDaily(): boolean {
    if (this.dailyIn > 0) return false;
    state.balance = round2(state.balance + DAILY_AMOUNT);
    state.lastDaily = Date.now();
    emit();
    return true;
  },

  get canRefill() {
    return state.balance < REFILL_BELOW;
  },

  refill(): boolean {
    if (!this.canRefill) return false;
    state.balance = round2(state.balance + REFILL_AMOUNT);
    state.lastRefill = Date.now();
    emit();
    return true;
  },

  reset() {
    Object.assign(state, load(), {
      balance: START_BALANCE,
      history: [],
      records: {},
      totals: { wagered: 0, won: 0, bets: 0, best: 0 },
    });
    emit();
  },
};
