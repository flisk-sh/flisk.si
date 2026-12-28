const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };

export async function handle(request, store) {
  const url = new URL(request.url);
  if (request.method === 'GET' && url.pathname === '/api/key') {
    return new Response(JSON.stringify({ publicKey: (await store.keys()).publicKey }), { headers: JSON_HEADERS });
  }
  if (request.method === 'POST' && (url.pathname === '/api/subscribe' || url.pathname === '/api/unsubscribe')) {
    if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });
    const raw = await request.text();
    let body;
    try { body = raw.length <= 3000 ? JSON.parse(raw) : null; } catch { body = null; }
    if (!body) return new Response(null, { status: 400 });
    return new Response(null, { status: url.pathname === '/api/subscribe' ? store.subscribe(body) : store.unsubscribe(body.endpoint) });
  }
  return new Response('Not found', { status: 404 });
}
