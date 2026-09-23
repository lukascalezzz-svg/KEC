import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import { floatsFor, sha256, shuffle } from '../src/logic/fair.ts';

test('float-ovi se poklapaju sa nezavisnim HMAC-SHA256 u Node-u', async () => {
  const server = 'a'.repeat(64);
  const client = 'kec-client';
  const nonce = 7;
  const floats = await floatsFor(server, client, nonce, 12);
  const expected: number[] = [];
  for (let round = 0; expected.length < 12; round++) {
    const buf = createHmac('sha256', server).update(`${client}:${nonce}:${round}`).digest();
    for (let i = 0; i + 4 <= buf.length && expected.length < 12; i += 4)
      expected.push(buf[i] / 256 + buf[i + 1] / 256 ** 2 + buf[i + 2] / 256 ** 3 + buf[i + 3] / 256 ** 4);
  }
  assert.deepEqual(floats, expected);
});

test('float-ovi su u [0, 1) i deterministični', async () => {
  const a = await floatsFor('seed', 'c', 1, 500);
  const b = await floatsFor('seed', 'c', 1, 500);
  assert.deepEqual(a, b);
  assert.ok(a.every((f) => f >= 0 && f < 1));
  const c = await floatsFor('seed', 'c', 2, 500);
  assert.notDeepEqual(a, c, 'drugi nonce daje druge brojeve');
});

test('sha256 odgovara Node implementaciji', async () => {
  assert.equal(await sha256('KEC'), createHash('sha256').update('KEC').digest('hex'));
});

test('shuffle je permutacija i ne menja ulaz', async () => {
  const items = [...Array(52).keys()];
  const f = await floatsFor('s', 'c', 0, 51);
  const out = shuffle(items, f);
  assert.equal(out.length, 52);
  assert.deepEqual([...out].sort((x, y) => x - y), items);
  assert.deepEqual(items, [...Array(52).keys()]);
});

import { sanitizeState, sanitizeFair, sanitizeBet } from '../src/logic/sanitize.ts';

const fresh = {
  balance: 10000,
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

test('sanitize: odbacuje pokvareno ili menjano stanje', () => {
  assert.deepEqual(sanitizeState('smeće', fresh, 250), fresh);
  assert.deepEqual(sanitizeState(null, fresh, 250), fresh);
  const s = sanitizeState(
    {
      balance: 'milion',
      history: [{ game: 'hack', bet: 1 }, { game: 'mines', bet: -5, payout: Infinity, note: '<img src=x onerror=alert(1)>', serverSeedHash: 'nije-hex' }],
      sound: 'da',
      lastDaily: Date.now() + 1e9,
      ageOk: 'true',
      records: { mines: { plays: 2.5, bestWin: NaN }, lažna: { plays: 1 } },
      totals: { wagered: -1, bets: 'x' },
    },
    fresh,
    250,
  );
  assert.equal(s.balance, 10000);
  assert.equal(s.history.length, 1, 'nepoznata igra se odbacuje');
  assert.equal(s.history[0].bet, 0);
  assert.equal(s.history[0].payout, 0);
  assert.equal(s.history[0].serverSeedHash, '');
  assert.equal(s.sound, true);
  assert.ok(s.lastDaily <= Date.now());
  assert.equal(s.ageOk, false, 'samo pravo true potvrđuje godine');
  assert.deepEqual(Object.keys(s.records), ['mines']);
  assert.equal(s.records.mines!.plays, 0);
  assert.equal(s.totals.wagered, 0);
});

test('sanitize: istorija je ograničena', () => {
  const many = Array.from({ length: 1000 }, (_, i) => ({ game: 'rulet', bet: 1, payout: 0, nonce: i }));
  assert.equal(sanitizeState({ history: many }, fresh, 250).history.length, 250);
  assert.equal(sanitizeBet({ game: 'rulet', note: 'x'.repeat(5000) })!.note.length, 200);
});

test('sanitize: fair stanje mora imati ispravan seed', () => {
  const ok = { serverSeed: 'a'.repeat(64), serverSeedHash: 'b'.repeat(64), clientSeed: 'moj', nonce: 3 };
  assert.deepEqual(sanitizeFair(ok), ok);
  assert.equal(sanitizeFair({ ...ok, serverSeed: 'kratak' }), null);
  assert.equal(sanitizeFair({ ...ok, clientSeed: '   ' }), null);
  assert.equal(sanitizeFair({ ...ok, nonce: -4 })!.nonce, 0);
});
