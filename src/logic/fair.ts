/**
 * Provably fair jezgro: HMAC-SHA256(serverSeed, `${clientSeed}:${nonce}:${runda}`) → float-ovi u [0, 1).
 * Radi isto u browseru i u Node-u (Web Crypto), pa je proverljivo van sajta.
 */

const enc = new TextEncoder();

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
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

/** Fisher–Yates mešanje vođeno float-ovima (potrebno n-1 brojeva). */
export function shuffle<T>(items: T[], floats: number[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1, k = 0; i > 0; i--, k++) {
    const j = Math.floor(floats[k] * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

