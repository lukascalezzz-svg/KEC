/**
 * Provably fair — isti princip kao kod velikih kripto kazina:
 *   float_i = HMAC_SHA256(serverSeed, `${clientSeed}:${nonce}:${runda}`) → po 4 bajta
 * Hash server seed-a je poznat unapred; sam seed se otkriva pri rotaciji,
 * pa svako može da proveri da ishodi nisu menjani posle opklade.
 *
 * U ovoj demo verziji seed živi u browseru. U produkciji bi bio na serveru.
 */

const KEY = 'kec.fair.v1';

interface FairState {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  previous?: { serverSeed: string; serverSeedHash: string; clientSeed: string; lastNonce: number };
}

const enc = new TextEncoder();

function randomHex(bytes: number) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let state: FairState | null = null;
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((f) => f());
}

async function ensure(): Promise<FairState> {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw) as FairState;
  } catch {
    /* ignore */
  }
  if (!state?.serverSeed) {
    const serverSeed = randomHex(32);
    state = { serverSeed, serverSeedHash: await sha256(serverSeed), clientSeed: randomHex(8), nonce: 0 };
    persist();
  }
  return state;
}

export async function floatsFor(serverSeed: string, clientSeed: string, nonce: number, count: number) {
  const key = await crypto.subtle.importKey('raw', enc.encode(serverSeed), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const out: number[] = [];
  for (let round = 0; out.length < count; round++) {
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${clientSeed}:${nonce}:${round}`)));
    for (let i = 0; i + 4 <= sig.length && out.length < count; i += 4) {
      // 4 bajta → float u [0,1): b0/256 + b1/256² + b2/256³ + b3/256⁴
      out.push(sig[i] / 256 + sig[i + 1] / 256 ** 2 + sig[i + 2] / 256 ** 3 + sig[i + 3] / 256 ** 4);
    }
  }
  return out;
}

export interface Draw {
  floats: number[];
  nonce: number;
  clientSeed: string;
  serverSeedHash: string;
}

/** Troši jedan nonce i vraća `count` proverljivih brojeva u [0,1). */
export async function draw(count: number): Promise<Draw> {
  const s = await ensure();
  const nonce = s.nonce++;
  persist();
  const floats = await floatsFor(s.serverSeed, s.clientSeed, nonce, count);
  return { floats, nonce, clientSeed: s.clientSeed, serverSeedHash: s.serverSeedHash };
}

/** Fisher–Yates mešanje vođeno float-ovima (potrebno n-1 brojeva). */
export function shuffle<T>(items: T[], floats: number[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1, k = 0; i > 0; i--, k++) {
    const j = Math.floor(floats[k] * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fair = {
  async info() {
    const s = await ensure();
    return { serverSeedHash: s.serverSeedHash, clientSeed: s.clientSeed, nonce: s.nonce, previous: s.previous };
  },
  async setClientSeed(seed: string) {
    const s = await ensure();
    const clean = seed.trim().slice(0, 64);
    if (!clean || clean === s.clientSeed) return;
    await this.rotate(clean);
  },
  /** Otkriva trenutni server seed i uvodi novi. */
  async rotate(nextClientSeed?: string) {
    const s = await ensure();
    const serverSeed = randomHex(32);
    state = {
      previous: {
        serverSeed: s.serverSeed,
        serverSeedHash: s.serverSeedHash,
        clientSeed: s.clientSeed,
        lastNonce: s.nonce - 1,
      },
      serverSeed,
      serverSeedHash: await sha256(serverSeed),
      clientSeed: nextClientSeed ?? s.clientSeed,
      nonce: 0,
    };
    persist();
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
