// Product updates (docs/adr/0008): the encryption, what is accepted, and who gets what how often.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { authorization, encrypt, newKeys } from '../workers/updates/src/push.js';
import { problem, readSubscription } from '../workers/updates/src/rules.js';
import { BATCH, FEED, Store } from '../workers/updates/src/updates.js';
import { handle } from '../workers/updates/src/api.js';

const b64 = (b) => Buffer.from(b).toString('base64url');
function browser() {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const auth = randomBytes(16);
  return { ecdh, auth, p256dh: b64(ecdh.getPublicKey()), authText: b64(auth) };
}
const subscription = (b, n = 1) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: b.p256dh, auth: b.authText } });

test('a browser can read the message (RFC 8291), checked with node:crypto', async () => {
  const b = browser();
  const body = Buffer.from(await encrypt('hello, ünicode', b.p256dh, b.authText));
  const salt = body.subarray(0, 16), size = body.readUInt32BE(16), length = body[20];
  const theirs = body.subarray(21, 21 + length), sealed = body.subarray(21 + length);
  assert.equal(size, 4096);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), b.ecdh.getPublicKey(), theirs]);
  const ikm = Buffer.from(hkdfSync('sha256', b.ecdh.computeSecret(theirs), b.auth, info, 32));
  const key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
  const open = createDecipheriv('aes-128-gcm', key, nonce);
  open.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([open.update(sealed.subarray(0, -16)), open.final()]);
  assert.equal(plain.at(-1), 2);
  assert.equal(plain.subarray(0, -1).toString(), 'hello, ünicode');
});

test('the signature is a VAPID token for that push service only', async () => {
  const keys = await newKeys();
  const header = await authorization('https://fcm.googleapis.com/fcm/send/abc', keys, 0);
  const [, token, key] = header.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.equal(key, keys.publicKey);
  const [head, claims, signature] = token.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(claims, 'base64url')), { aud: 'https://fcm.googleapis.com', exp: 43200, sub: 'mailto:hello@flisk.sh' });
  const publicKey = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: keys.privateKey.x, y: keys.privateKey.y }, format: 'jwk' });
  assert.ok(verify('sha256', Buffer.from(`${head}.${claims}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
});

test('only the push service of a browser is accepted as an address', () => {
  const b = browser();
  const at = (endpoint) => readSubscription({ endpoint, keys: subscription(b).keys });
  for (const ok of ['https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.ok(at(ok), ok);
  for (const no of ['http://fcm.googleapis.com/x', 'https://example.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://fcm.googleapis.com:8443/x', 'https://u@fcm.googleapis.com/x', 'nonsense']) assert.equal(at(no), null, no);
  assert.equal(readSubscription({ endpoint: subscription(b).endpoint, keys: { p256dh: 'AAAA', auth: b.authText } }), null);
});

// The SQLite of a Durable Object, as far as the Store uses it.
const sqlite = () => { const db = new DatabaseSync(':memory:'); return { exec: (q, ...v) => db.prepare(q).all(...v) }; };

function setup(updates, answer = () => 201) {
  const sent = [];
  const clock = { now: Date.parse('2027-01-05T00:00:00Z') };
  const fetcher = async (url) => {
    if (url === FEED) return Response.json(updates);
    sent.push(url);
    return new Response(null, { status: answer(url) });
  };
  return { sent, clock, store: new Store(sqlite(), { fetcher, now: () => clock.now }) };
}
const one = { id: 'short-links', title: 'Short links', text: 'Ask for a short name.', url: 'https://ship.flisk.si', date: '2027-01-04T00:00:00Z' };

test('everyone gets an update once, in batches', async () => {
  const { store, sent } = setup([one]);
  const b = browser();
  for (let n = 0; n < BATCH + 5; n++) assert.equal(store.subscribe(subscription(b, n)), 204);
  assert.equal(await store.tick(), 60000);
  assert.equal(sent.length, BATCH);
  assert.equal(await store.tick(), 300000);
  await store.tick();
  assert.equal(sent.length, BATCH + 5);
  assert.equal(new Set(sent).size, BATCH + 5);
});

test('who subscribes later does not get an older update, and an old or broken one is never sent', async () => {
  const { store, sent } = setup([one, { ...one, id: 'old', date: '2026-12-01T00:00:00Z' }, { ...one, id: 'elsewhere', url: 'https://example.com/' }]);
  const b = browser();
  store.subscribe(subscription(b, 1));
  await store.tick();
  store.subscribe(subscription(b, 2));
  await store.tick();
  assert.deepEqual(sent, [subscription(b, 1).endpoint]);
});

test('a dead address is forgotten, and so is one that turns off', async () => {
  const { store } = setup([one], (url) => (url.endsWith('/1') ? 410 : 201));
  const b = browser();
  for (const n of [1, 2, 3]) store.subscribe(subscription(b, n));
  store.unsubscribe(subscription(b, 3).endpoint);
  await store.tick();
  assert.deepEqual(store.rows('SELECT endpoint FROM subs').map((r) => r.endpoint), [subscription(b, 2).endpoint]);
});

test('the API takes a subscription only from its own page, and keeps one key', async () => {
  const { store } = setup([]);
  const call = (path, { method = 'POST', origin = 'https://updates.flisk.si', body } = {}) =>
    handle(new Request(`https://updates.flisk.si${path}`, { method, headers: origin ? { origin } : {}, body }), store);
  const body = JSON.stringify(subscription(browser()));
  assert.equal((await call('/api/subscribe', { body, origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/api/subscribe', { body: 'x' })).status, 400);
  assert.equal((await call('/api/subscribe', { body })).status, 204);
  const key = async () => (await (await call('/api/key', { method: 'GET' })).json()).publicKey;
  assert.equal(await key(), await key());
});

test('every update file in the repository can be sent', () => {
  const folder = new URL('../_updates/', import.meta.url);
  for (const name of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.md')) : []) {
    const front = readFileSync(new URL(name, folder), 'utf8').split('---')[1];
    const field = (key) => front.match(new RegExp(`^${key}: *"?(.*?)"? *$`, 'm'))?.[1];
    assert.equal(problem({ id: name, title: field('title'), text: field('text'), url: field('url_to'), date: name.slice(0, 10) }), null, name);
  }
});
