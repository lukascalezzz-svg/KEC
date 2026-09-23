/**
 * Sve što se čita iz localStorage-a je nepouzdano: korisnik ga može ručno menjati,
 * drugi tab može da ga prepiše, a stara verzija aplikacije da ga ostavi u drugom obliku.
 * Ove funkcije vraćaju samo ispravne vrednosti — sve ostalo zamenjuju podrazumevanim.
 */

export const GAME_IDS = ['blackjack', 'rulet', 'poker', 'slotovi', 'mines', 'penali', 'kuglanje'] as const;
export type SafeGameId = (typeof GAME_IDS)[number];

const MAX_MONEY = 1e12;
const HEX64 = /^[0-9a-f]{64}$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function num(v: unknown, def: number, min = 0, max = MAX_MONEY): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
}

export function int(v: unknown, def: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : def;
}

export function str(v: unknown, def: string, maxLen = 200): string {
  return typeof v === 'string' ? v.slice(0, maxLen) : def;
}

const isGame = (v: unknown): v is SafeGameId => typeof v === 'string' && (GAME_IDS as readonly string[]).includes(v);

export interface SafeBet {
  id: string;
  game: SafeGameId;
  bet: number;
  payout: number;
  time: number;
  nonce: number;
  clientSeed: string;
  serverSeedHash: string;
  note: string;
}

export function sanitizeBet(v: unknown): SafeBet | null {
  if (!isObj(v) || !isGame(v.game)) return null;
  const hash = str(v.serverSeedHash, '', 64);
  return {
    id: str(v.id, Math.random().toString(36).slice(2, 10), 16),
    game: v.game,
    bet: num(v.bet, 0),
    payout: num(v.payout, 0),
    time: num(v.time, 0, 0, Date.now() + 60_000),
    nonce: int(v.nonce, 0),
    clientSeed: str(v.clientSeed, '', 64),
    serverSeedHash: HEX64.test(hash) ? hash : '',
    note: str(v.note, '', 200),
  };
}

export interface SafeState {
  balance: number;
  history: SafeBet[];
  sound: boolean;
  lastRefill: number;
  lastDaily: number;
  ageOk: boolean;
  /** Samoisključenje: igre su zaključane do ovog trenutka (ms). */
  pauseUntil: number;
  /** Podsetnik na vreme igranja u minutima (0 = isključeno). */
  realityMins: number;
  records: Partial<Record<SafeGameId, { plays: number; bestWin: number; bestMult: number }>>;
  totals: { wagered: number; won: number; bets: number; best: number };
}

export function sanitizeState(raw: unknown, fresh: SafeState, historyCap: number): SafeState {
  if (!isObj(raw)) return fresh;
  const now = Date.now();
  const history = Array.isArray(raw.history)
    ? raw.history.slice(0, historyCap).map(sanitizeBet).filter((b): b is SafeBet => b !== null)
    : [];
  const records: SafeState['records'] = {};
  if (isObj(raw.records)) {
    for (const id of GAME_IDS) {
      const r = raw.records[id];
      if (isObj(r)) records[id] = { plays: int(r.plays, 0), bestWin: num(r.bestWin, 0), bestMult: num(r.bestMult, 0, 0, 1e7) };
    }
  }
  const t = isObj(raw.totals) ? raw.totals : {};
  return {
    balance: num(raw.balance, fresh.balance),
    history,
    sound: typeof raw.sound === 'boolean' ? raw.sound : fresh.sound,
    // vreme iz budućnosti bi zauvek blokiralo nagradu — ne verujemo mu
    lastRefill: num(raw.lastRefill, 0, 0, now),
    lastDaily: num(raw.lastDaily, 0, 0, now),
    ageOk: raw.ageOk === true,
    // pauza se ne može skratiti izmenom — ali ni produžiti preko 1 godine
    pauseUntil: num(raw.pauseUntil, 0, 0, now + 366 * 24 * 3600 * 1000),
    realityMins: [0, 15, 30, 60].includes(raw.realityMins as number) ? (raw.realityMins as number) : fresh.realityMins,
    records,
    totals: {
      wagered: num(t.wagered, 0),
      won: num(t.won, 0),
      bets: int(t.bets, 0),
      best: num(t.best, 0),
    },
  };
}

export interface SafeFair {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  previous?: { serverSeed: string; serverSeedHash: string; clientSeed: string; lastNonce: number };
}

/** Vraća null ako stanje nije validno — tada se generiše novi seed. */
export function sanitizeFair(raw: unknown): SafeFair | null {
  if (!isObj(raw)) return null;
  const seed = str(raw.serverSeed, '', 64);
  const hash = str(raw.serverSeedHash, '', 64);
  const client = str(raw.clientSeed, '', 64).trim();
  if (!HEX64.test(seed) || !HEX64.test(hash) || !client) return null;
  const out: SafeFair = { serverSeed: seed, serverSeedHash: hash, clientSeed: client, nonce: int(raw.nonce, 0, 0, 1e12) };
  const p = raw.previous;
  if (isObj(p) && HEX64.test(str(p.serverSeed, '', 64)) && HEX64.test(str(p.serverSeedHash, '', 64))) {
    out.previous = {
      serverSeed: p.serverSeed as string,
      serverSeedHash: p.serverSeedHash as string,
      clientSeed: str(p.clientSeed, '', 64),
      lastNonce: int(p.lastNonce, -1, -1, 1e12),
    };
  }
  return out;
}
