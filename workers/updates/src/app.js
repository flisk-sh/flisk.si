// Routes. `feed()` is the Durable Object, so the tests can run this without Cloudflare.
import { validSubscription } from './push.js';
import { page, notFound, serviceWorker, clientScript, manifest, openapi, llms } from './page.js';

const answer = (body, type, extra = {}) => new Response(body, {
  headers: {
    'content-type': `${type}; charset=utf-8`,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-frame-options': 'DENY',
    'strict-transport-security': 'max-age=31536000',
    'cache-control': 'public, max-age=300',
    ...extra,
  },
});
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

// Per Worker instance, so a flood from one address is slowed, not stopped. The push services limit us too.
const seen = new Map();
export function tooMany(ip, now = Date.now()) {
  if (seen.size > 5000) seen.clear();
  const entry = seen.get(ip);
  if (!entry || now - entry.since > 60000) {
    seen.set(ip, { since: now, n: 1 });
    return false;
  }
  return ++entry.n > 10;
}

export async function handle(request, { updates: all, feed, waitUntil }) {
  const updates = all.filter((u) => Date.parse(u.date) <= Date.now());
  const url = new URL(request.url);
  const read = request.method === 'GET' || request.method === 'HEAD';

  if (read) {
    switch (url.pathname) {
      case '/':
        // A new update is sent even if nobody opens the page again: the deploy's own live check comes here.
        waitUntil(feed().sync());
        return answer(page(updates), 'text/html');
      case '/sw.js': return answer(serviceWorker, 'text/javascript', { 'cache-control': 'no-cache' });
      case '/app.js': return answer(clientScript, 'text/javascript');
      case '/manifest.webmanifest': return answer(manifest, 'application/manifest+json');
      case '/openapi.json': return answer(openapi, 'application/json', { 'access-control-allow-origin': '*' });
      case '/llms.txt': return answer(llms(updates), 'text/plain');
      case '/robots.txt': return answer('User-agent: *\nAllow: /\nSitemap: https://updates.flisk.si/sitemap.xml\n', 'text/plain');
      case '/sitemap.xml': return answer('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://updates.flisk.si/</loc></url></urlset>\n', 'application/xml');
      case '/v1/updates': return new Response(JSON.stringify({ updates }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });
      case '/v1/key': return json({ publicKey: await feed().publicKey() });
    }
    // A program asks under /v1/ and reads JSON. A person who followed a wrong address gets a page with a way back.
    if (url.pathname.startsWith('/v1/')) return json({ error: 'not found' }, 404);
    const gone = answer(notFound, 'text/html', { 'cache-control': 'no-store' });
    return new Response(gone.body, { status: 404, headers: gone.headers });
  }

  if (url.pathname !== '/v1/subscriptions' || !['POST', 'DELETE'].includes(request.method)) return json({ error: 'not found' }, 404);
  // Only our own page turns notifications on or off.
  if (request.headers.get('origin') !== url.origin) return json({ error: 'wrong origin' }, 403);
  if (tooMany(request.headers.get('cf-connecting-ip') || '')) return json({ error: 'too many requests, wait a minute' }, 429);
  if (Number(request.headers.get('content-length') || 0) > 4000) return json({ error: 'too large' }, 413);
  let body;
  try {
    body = JSON.parse((await request.text()).slice(0, 4000));
  } catch {
    return json({ error: 'not JSON' }, 400);
  }

  if (request.method === 'DELETE') {
    if (typeof body?.endpoint !== 'string') return json({ error: 'no endpoint' }, 400);
    await feed().unsubscribe(body.endpoint);
    return json({ on: false });
  }
  if (!validSubscription(body)) return json({ error: 'not a push subscription' }, 400);
  const result = await feed().subscribe({ endpoint: body.endpoint, keys: { p256dh: body.keys.p256dh, auth: body.keys.auth } });
  if (result.full) return json({ error: 'the list is full' }, 503);
  if (result.refused) return json({ error: 'your browser\'s notification service did not take it, try again later' }, 502);
  return json({ on: true, ...result });
}
