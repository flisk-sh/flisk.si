// updates.flisk.si (docs/adr/0010): what goes out, who gets it, and that a browser can read it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { encrypt, newSigningKey, authorization, validSubscription } from '../workers/updates/src/push.js';
import { Sender } from '../workers/updates/src/feed.js';
import { handle } from '../workers/updates/src/app.js';
import { page, clientScript, serviceWorker, openapi, manifest } from '../workers/updates/src/page.js';
import { parseUpdate, readUpdates } from '../workers/updates/src/files.mjs';

// A browser's side, written with node:crypto and not with the code under test.
function browser(endpoint = `https://fcm.googleapis.com/fcm/send/${randomBytes(8).toString('hex')}`) {
  const ecdh = createECDH('prime256v1');
  const publicKey = ecdh.generateKeys();
  const auth = randomBytes(16);
  const read = (body) => {
    const buf = Buffer.from(body);
    const salt = buf.subarray(0, 16);
    assert.equal(buf.readUInt32BE(16), 4096);
    const sender = buf.subarray(21, 21 + buf[20]);
    const sealed = buf.subarray(21 + buf[20]);
    const h = (s, ikm, info, n) => Buffer.from(hkdfSync('sha256', ikm, s, info, n));
    const ikm = h(auth, ecdh.computeSecret(sender), Buffer.concat([Buffer.from('WebPush: info\0'), publicKey, sender]), 32);
    const d = createDecipheriv('aes-128-gcm', h(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), h(salt, ikm, 'Content-Encoding: nonce\0', 12));
    d.setAuthTag(sealed.subarray(-16));
    const plain = Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]);
    assert.equal(plain.at(-1), 2);
    return JSON.parse(plain.subarray(0, -1).toString());
  };
  return { endpoint, keys: { p256dh: publicKey.toString('base64url'), auth: auth.toString('base64url') }, read };
}

function storage() {
  const db = new DatabaseSync(':memory:');
  let alarm = null;
  return {
    sql: { exec: (q, ...p) => { const rows = db.prepare(q).all(...p); return { toArray: () => rows }; } },
    getAlarm: async () => alarm,
    setAlarm: async (at) => { alarm = at; },
    take: () => { const at = alarm; alarm = null; return at; },
  };
}

const NOW = Date.parse('2027-01-04T12:00:00Z');
const UPDATE = { id: '2027-01-04-short-links', date: '2027-01-04', title: 'Short links', text: 'Your app at name.flisk.sh', link: 'https://ship.flisk.si' };

function world({ updates = [UPDATE], status = () => 201 } = {}) {
  const posts = [];
  const store = storage();
  const fetchImpl = async (url, init) => { posts.push({ url, init }); return new Response(null, { status: status(url) }); };
  const sender = new Sender({ storage: store, updates, fetchImpl, now: () => NOW });
  const run = async () => { let n = 0; while (store.take() !== null && n++ < 100) await sender.alarm(); };
  return { sender, store, posts, run };
}

test('the message can be read by the browser it is for, and the request is signed with our key', async () => {
  const b = browser();
  assert.deepEqual(b.read(await encrypt(JSON.stringify({ title: 'Привіт' }), b.keys)), { title: 'Привіт' });
  const signing = await newSigningKey();
  const header = await authorization(b.endpoint, signing, NOW);
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(header);
  const [head, claims, signature] = jwt.split('.');
  assert.equal(k, signing.public);
  const raw = Buffer.from(k, 'base64url');
  const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(verify('sha256', Buffer.from(`${head}.${claims}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(claims, 'base64url')).aud, 'https://fcm.googleapis.com');
});

test('only a browser maker\'s push service is accepted', () => {
  const b = browser();
  assert.ok(validSubscription(b));
  for (const endpoint of ['https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://wns2-db5p.notify.windows.com/w/?token=x']) assert.ok(validSubscription({ ...b, endpoint }), endpoint);
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://example.com/x', 'https://fcm.googleapis.com.evil.test/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'https://127.0.0.1/']) assert.ok(!validSubscription({ ...b, endpoint }), endpoint);
  assert.ok(!validSubscription({ ...b, keys: { p256dh: 'AAAA', auth: b.keys.auth } }));
  assert.ok(!validSubscription(null));
});

test('turning it on sends one notification to that browser only, once', async () => {
  const { sender, posts } = world({ updates: [] });
  const b = browser();
  assert.deepEqual(await sender.subscribe(b), { added: true });
  assert.deepEqual(await sender.subscribe(b), { added: false });
  assert.equal(posts.length, 1);
  assert.equal(b.read(posts[0].init.body).title, 'Product updates are on');
});

test('an update goes once to everyone, 40 a run, and a dead address is deleted', async () => {
  const all = Array.from({ length: 95 }, () => browser());
  const gone = all[7].endpoint;
  const { sender, posts, run } = world({ status: (url) => (url === gone ? 410 : 201) });
  for (const b of all) sender.rows('INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?)', b.endpoint, b.keys.p256dh, b.keys.auth, '2027-01-01');
  await sender.sync();
  await sender.alarm();
  assert.equal(posts.length, 40);
  await run();
  await sender.sync();
  await run();
  assert.equal(posts.length, 95);
  assert.equal(new Set(posts.map((p) => p.url)).size, 95);
  assert.deepEqual(all[94].read(posts.find((p) => p.url === all[94].endpoint).init.body), { title: 'Short links', body: 'Your app at name.flisk.sh', url: 'https://ship.flisk.si', tag: UPDATE.id });
  assert.equal(sender.rows('SELECT COUNT(*) AS n FROM subs')[0].n, 94);
});

test('an old file is not sent, and whoever joins later does not get an earlier update', async () => {
  const old = world({ updates: [{ ...UPDATE, id: '2026-12-01-old', date: '2026-12-01' }] });
  await old.sender.subscribe(browser());
  await old.sender.sync();
  await old.run();
  assert.equal(old.posts.length, 1, 'only the confirmation');
  const late = world();
  await late.sender.sync();
  await late.sender.subscribe(browser());
  await late.sender.sync();
  await late.run();
  assert.equal(late.posts.length, 1);
});

test('a broken key or a refused first message keeps nothing, and does not stop the others', async () => {
  const bad = browser();
  bad.keys.p256dh = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url');
  const { sender, posts, run } = world();
  assert.deepEqual(await sender.subscribe(bad), { refused: true });
  assert.deepEqual(await world({ status: () => 403 }).sender.subscribe(browser()), { refused: true });
  const good = browser();
  for (const b of [bad, good]) sender.rows('INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?)', b.endpoint, b.keys.p256dh, b.keys.auth, '2027-01-01');
  await sender.sync();
  await run();
  assert.deepEqual(posts.map((p) => p.url), [good.endpoint]);
  assert.equal(sender.rows('SELECT COUNT(*) AS n FROM subs')[0].n, 1);
});

test('only those the push service did not take are tried again', async () => {
  const [a, b] = [browser(), browser()];
  let slow = 1;
  const { sender, posts, run } = world({ status: (url) => (url === a.endpoint && slow-- > 0 ? 503 : 201) });
  for (const s of [a, b]) sender.rows('INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?)', s.endpoint, s.keys.p256dh, s.keys.auth, '2027-01-01');
  await sender.sync();
  await run();
  // Encryption takes its own time, so the order of the two first sends is not fixed (bun differs from node).
  assert.deepEqual(posts.map((p) => p.url).sort(), [a.endpoint, a.endpoint, b.endpoint].sort());
});

test('an update dated ahead waits for its day', async () => {
  const { sender, store, posts, run } = world({ updates: [{ ...UPDATE, date: '2027-01-20' }] });
  sender.rows('INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?)', ...Object.values((({ endpoint, keys }) => ({ endpoint, ...keys }))(browser())), '2027-01-01');
  await sender.sync();
  assert.equal(store.take(), Date.parse('2027-01-20'));
  sender.now = () => Date.parse('2027-01-20T00:00:01Z');
  await sender.alarm();
  await run();
  assert.equal(posts.length, 1);
});

test('a busy push service is tried three times, then given up', async () => {
  const { sender, posts, run } = world({ status: () => 503 });
  const b = browser();
  sender.rows('INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?)', b.endpoint, b.keys.p256dh, b.keys.auth, '2027-01-01');
  await sender.sync();
  await run();
  assert.equal(posts.length, 3);
});

test('only our own page can subscribe, and the routes answer', async () => {
  const calls = [];
  const feed = () => ({ sync: async () => {}, publicKey: async () => 'KEY', subscribe: async (s) => { calls.push(s); return { added: true }; }, unsubscribe: async (e) => calls.push(e) });
  const ask = (path, init) => handle(new Request(`https://updates.flisk.si${path}`, init), { updates: [{ ...UPDATE, date: '2026-12-01' }], feed, waitUntil: () => {} });
  const post = (body, origin = 'https://updates.flisk.si', method = 'POST') => ask('/v1/subscriptions', { method, headers: { origin, 'cf-connecting-ip': origin + method }, body: JSON.stringify(body) });
  assert.equal((await post(browser(), 'https://evil.test')).status, 403);
  assert.equal((await post({ endpoint: 'https://evil.test/', keys: {} })).status, 400);
  assert.equal((await post(browser())).status, 200);
  assert.equal((await post({ endpoint: 'x' }, undefined, 'DELETE')).status, 200);
  assert.equal(calls.length, 2);
  for (const path of ['/', '/sw.js', '/app.js', '/manifest.webmanifest', '/openapi.json', '/llms.txt', '/robots.txt', '/sitemap.xml', '/v1/updates', '/v1/key']) assert.equal((await ask(path)).status, 200, path);
  assert.equal((await ask('/nothing')).status, 404);
  let last;
  for (let i = 0; i < 12; i++) last = await post({ endpoint: 'x' }, undefined, 'DELETE');
  assert.equal(last.status, 429);
});

test('the page lists the updates safely, and its scripts parse', async () => {
  const html = page([{ ...UPDATE, title: '<img src=x>' }]);
  assert.ok(html.includes('&lt;img src=x&gt;') && !html.includes('<img src=x>'));
  assert.ok(html.includes('4 January 2027'));
  new Function(clientScript);
  new Function(serviceWorker);
  JSON.parse(openapi);
  JSON.parse(manifest);
});

test('the update files in the repository follow the rules', () => {
  readUpdates(fileURLToPath(new URL('../updates/', import.meta.url)));
  const good = '---\ntitle: Short links: your app at name.flisk.sh\ntext: Ask for one.\nlink: https://ship.flisk.si\n---\n';
  assert.equal(parseUpdate('2027-01-04-short-links.md', good).title, 'Short links: your app at name.flisk.sh');
  assert.throws(() => parseUpdate('2027-01-04-x.md', good.replace('https://ship.flisk.si', 'https://example.com')), /link/);
  assert.throws(() => parseUpdate('2027-01-04-x.md', good.replace('Ask for one.', 'a'.repeat(121))), /120/);
  assert.throws(() => parseUpdate('notes.md', good), /YYYY/);
});

test('a wrong address gets a page with the shared header and a way back, a program gets JSON', async () => {
  const ask = (path) => handle(new Request(`https://updates.flisk.si${path}`), { updates: [], feed: () => ({}), waitUntil: () => {} });
  const page = await ask('/gel-no-such-page');
  assert.equal(page.status, 404);
  assert.match(page.headers.get('content-type'), /html/);
  const body = await page.text();
  assert.match(body, /assets\/bar\.js/);
  assert.match(body, /<a href="\/">/);
  assert.match((await ask('/v1/nothing')).headers.get('content-type'), /json/);
});
