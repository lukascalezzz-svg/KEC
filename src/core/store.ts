import { round2 } from './format';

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

interface State {
  balance: number;
  history: BetRecord[];
  sound: boolean;
  lastRefill: number;
  totals: { wagered: number; won: number; bets: number; best: number };
}

const KEY = 'kec.state.v1';
export const START_BALANCE = 10_000;
export const REFILL_AMOUNT = 5_000;
export const REFILL_BELOW = 100;
const HISTORY_CAP = 250;

function load(): State {
  const fresh: State = {
    balance: START_BALANCE,
    history: [],
    sound: true,
    lastRefill: 0,
    totals: { wagered: 0, won: 0, bets: 0, best: 0 },
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<State>;
    return { ...fresh, ...parsed, totals: { ...fresh.totals, ...parsed.totals } };
  } catch {
    return fresh;
  }
}

const state = load();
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
    emit();
    return full;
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
      totals: { wagered: 0, won: 0, bets: 0, best: 0 },
    });
    emit();
  },
};
