// Tests for the language the edge Worker picks (docs/adr/0006). Run with: node --test scripts/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import worker from '../workers/edge/src/index.js';
import { fromBrowser } from '../workers/edge/src/language.js';

// Answers like GitHub Pages: the body is the path that was asked for.
async function visit(t, path, headers = {}, { missing = [], host = 'flisk.si' } = {}) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const seen = [];
  globalThis.fetch = async (request) => {
    seen.push(request);
    const { pathname } = new URL(request.url);
    return new Response(pathname, {
      status: missing.includes(pathname) ? 404 : 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'max-age=600', etag: '"abc"', 'last-modified': 'Sat, 26 Dec 2026 12:18:48 GMT', vary: 'Accept-Encoding' },
    });
  };
  const response = await worker.fetch(new Request(`https://${host}${path}`, { headers }));
  return { response, body: await response.text(), seen };
}

test('the browser language is read by weight, and unknown languages are skipped', () => {
  assert.equal(fromBrowser('nl-NL,nl;q=0.9,en;q=0.8'), 'nl');
  assert.equal(fromBrowser('en;q=0.5, de;q=0.9'), 'de');
  assert.equal(fromBrowser('fr,de;q=0.4'), 'de');
  assert.equal(fromBrowser('nl;q=0,en'), 'en');
  assert.equal(fromBrowser('fr'), '');
  assert.equal(fromBrowser(null), '');
});

test('the first page opens in the browser language at the same address', async (t) => {
  const { response, body } = await visit(t, '/', { 'accept-language': 'de-DE,de;q=0.9' });
  assert.equal(response.status, 200);
  assert.equal(body, '/de/');
  assert.equal((await visit(t, '/', { 'accept-language': 'uk-UA,uk;q=0.9,en;q=0.8' })).body, '/uk/');
});

test('/everything/ follows the same rule', async (t) => {
  assert.equal((await visit(t, '/everything/', { 'accept-language': 'hi' })).body, '/hi/everything/');
});

test('a crawler that names no language gets English', async (t) => {
  assert.equal((await visit(t, '/')).body, '/');
});

test('an earlier choice wins over the browser, and ?lang= over both', async (t) => {
  const headers = { cookie: 'a=b; flisk_lang=en', 'accept-language': 'nl' };
  assert.equal((await visit(t, '/', headers)).body, '/');
  assert.equal((await visit(t, '/?lang=de', headers)).body, '/de/');
  assert.equal((await visit(t, '/?lang=en', { cookie: 'flisk_lang=nl' })).body, '/');
});

test('the shared cookie wins over an older one of flisk.si alone, and a language it lacks leaves the browser to decide', async (t) => {
  assert.equal((await visit(t, '/', { cookie: 'flisk_lang=nl; a=b; flisk_lang=hi' })).body, '/hi/');
  assert.equal((await visit(t, '/', { cookie: 'flisk_lang=fr', 'accept-language': 'de' })).body, '/de/');
});

test('an address with a language, and every other page, is left alone', async (t) => {
  for (const path of ['/hi/', '/terms/', '/llms.txt']) {
    const { response, body } = await visit(t, path, { 'accept-language': 'nl' });
    assert.equal(body, path);
    assert.equal(response.headers.get('cache-control'), 'max-age=600');
  }
});

test('www only forwards to flisk.si, so no language is added there', async (t) => {
  assert.equal((await visit(t, '/', { 'accept-language': 'nl' }, { host: 'www.flisk.si' })).body, '/');
});

test('one language is never answered from another one kept in a cache', async (t) => {
  const { response, seen } = await visit(t, '/', { 'accept-language': 'nl', 'if-modified-since': 'Sat, 26 Dec 2026 12:18:48 GMT', 'if-none-match': '"abc"' });
  assert.equal(seen[0].headers.get('if-modified-since'), null);
  assert.equal(seen[0].headers.get('if-none-match'), null);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('last-modified'), null);
  assert.equal(response.headers.get('cache-control'), 'private, no-cache');
  assert.equal(response.headers.get('vary'), 'Accept-Encoding, Accept-Language, Cookie, Accept');
});

test('a missing translation falls back to the English page', async (t) => {
  const { response, body } = await visit(t, '/', { 'accept-language': 'nl' }, { missing: ['/nl/'] });
  assert.equal(response.status, 200);
  assert.equal(body, '/');
});
