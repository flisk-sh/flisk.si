// Tests for the flisk.si edge Worker: content negotiation, Markdown and JSON
// 404s, HTML passthrough and Vary merging. Run with:
//   node --test scripts/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import worker from '../workers/edge/src/index.js';
import {
  KNOWN_API_ROUTES,
  mergeVary,
  prefersMarkdown,
} from '../workers/edge/src/negotiate.js';

function htmlResponse(status, body, headers = {}) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...headers },
  });
}

function markdownResponse(body) {
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}

// Replace global fetch for the duration of fn. `routes` maps a pathname to a
// handler returning a Response; every call is recorded.
async function withFetch(t, routes, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    const href =
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(href);
    calls.push(url.pathname);
    const handler = routes[url.pathname];
    if (!handler) throw new Error(`unexpected fetch for ${url.pathname}`);
    return handler(url);
  };
  t.after(() => {
    globalThis.fetch = original;
  });
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

test('prefersMarkdown follows the shared contract', () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown; charset=utf-8'), true);
  assert.equal(prefersMarkdown('text/html'), false);
  assert.equal(prefersMarkdown(''), false);
  assert.equal(prefersMarkdown(null), false);
  assert.equal(prefersMarkdown('text/html, text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html'), true);
  assert.equal(prefersMarkdown('text/markdown;q=0.9, text/html;q=0.5'), true);
  assert.equal(prefersMarkdown('text/markdown;q=0.5, text/html;q=0.9'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0, text/html'), false);
  assert.equal(prefersMarkdown('application/json'), false);
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'), false);
});

test('mergeVary keeps existing tokens and never duplicates Accept', () => {
  assert.equal(mergeVary(undefined), 'Accept');
  assert.equal(mergeVary(''), 'Accept');
  assert.equal(mergeVary('Accept-Encoding'), 'Accept-Encoding, Accept');
  assert.equal(mergeVary('Accept-Encoding, Accept'), 'Accept-Encoding, Accept');
  assert.equal(mergeVary('accept'), 'accept');
  assert.equal(mergeVary('*'), '*');
  assert.equal(mergeVary('Accept-Language, Accept-Encoding'), 'Accept-Language, Accept-Encoding, Accept');
});

test('the known API route set only lists the published static endpoints', () => {
  assert.deepEqual([...KNOWN_API_ROUTES], ['/api/site.json']);
});

test('a Markdown request for / returns /index.md with a markdown content type', async (t) => {
  await withFetch(
    t,
    {
      '/': () => htmlResponse(200, '<!doctype html><title>Flisk</title>'),
      '/index.md': () => markdownResponse('# Flisk\n\nEverything Flisk builds.'),
    },
    async (calls) => {
      const request = new Request('https://flisk.si/', {
        headers: { accept: 'text/markdown' },
      });
      const response = await worker.fetch(request);

      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /^text\/markdown; charset=utf-8$/);
      assert.match(response.headers.get('vary'), /(^|, )Accept(,|$)/);
      const body = await response.text();
      assert.match(body, /Everything Flisk builds\./);
      assert.ok(calls.includes('/index.md'), 'fetched the Markdown page from the same origin');
    },
  );
});

test('a Markdown 404 keeps status 404 and links docs, llms.txt and the sitemap', async (t) => {
  await withFetch(
    t,
    {
      '/missing': () => htmlResponse(404, '<h1>Not found</h1>', { 'x-security': 'kept' }),
    },
    async () => {
      const request = new Request('https://flisk.si/missing', {
        headers: { accept: 'text/markdown' },
      });
      const response = await worker.fetch(request);

      assert.equal(response.status, 404);
      assert.match(response.headers.get('content-type'), /^text\/markdown; charset=utf-8$/);
      assert.match(response.headers.get('vary'), /(^|, )Accept(,|$)/);
      const body = await response.text();
      assert.ok(body.length >= 20, 'Markdown body is at least 20 characters');
      assert.match(body, /https:\/\/flisk\.si\/docs\//);
      assert.match(body, /https:\/\/flisk\.si\/llms\.txt/);
      assert.match(body, /https:\/\/flisk\.si\/sitemap\.xml/);
    },
  );
});

test('an unknown /api/* path returns a structured JSON 404 without calling the origin', async (t) => {
  await withFetch(t, {}, async (calls) => {
    const request = new Request('https://flisk.si/api/unknown', {
      headers: { accept: 'application/json' },
    });
    const response = await worker.fetch(request);

    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type'), /^application\/json; charset=utf-8$/);
    assert.match(response.headers.get('vary'), /(^|, )Accept(,|$)/);
    const payload = await response.json();
    assert.equal(payload.error.code, 'not_found');
    assert.match(payload.error.message, /\/api\/unknown/);
    assert.match(payload.error.hint, /https:\/\/flisk\.si\/openapi\.json/);
    assert.equal(calls.length, 0, 'unknown API routes never reach the origin');
  });
});

test('a missing /api/site.json returns JSON even when Markdown is preferred', async (t) => {
  await withFetch(
    t,
    {
      '/api/site.json': () => htmlResponse(404, '<h1>Not found</h1>'),
    },
    async () => {
      const request = new Request('https://flisk.si/api/site.json', {
        headers: { accept: 'text/markdown, text/html;q=0.5' },
      });
      const response = await worker.fetch(request);

      assert.equal(response.status, 404);
      assert.match(response.headers.get('content-type'), /^application\/json; charset=utf-8$/);
      const payload = await response.json();
      assert.equal(payload.error.code, 'not_found');
      assert.match(payload.error.message, /\/api\/site\.json/);
      assert.match(payload.error.hint, /openapi\.json/);
    },
  );
});

test('an HTML request passes through and merges Vary', async (t) => {
  await withFetch(
    t,
    {
      '/': () => htmlResponse(200, '<!doctype html><p>hello</p>', { vary: 'Accept-Encoding' }),
    },
    async (calls) => {
      const request = new Request('https://flisk.si/', {
        headers: { accept: 'text/html' },
      });
      const response = await worker.fetch(request);

      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /^text\/html/);
      assert.equal(response.headers.get('vary'), 'Accept-Encoding, Accept-Language, Cookie, Accept');
      assert.match(await response.text(), /hello/);
      assert.deepEqual(calls, ['/'], 'no /index.md fetch for an HTML request');
    },
  );
});

test('an HTML 404 without a Markdown preference passes through untouched', async (t) => {
  await withFetch(
    t,
    {
      '/gone': () => htmlResponse(404, '<h1>Gone</h1>'),
    },
    async () => {
      const request = new Request('https://flisk.si/gone', {
        headers: { accept: 'text/html' },
      });
      const response = await worker.fetch(request);

      assert.equal(response.status, 404);
      assert.match(response.headers.get('content-type'), /^text\/html/);
      assert.match(await response.text(), /Gone/);
      assert.match(response.headers.get('vary'), /(^|, )Accept(,|$)/);
    },
  );
});
