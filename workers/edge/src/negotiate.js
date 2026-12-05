// Content negotiation and error helpers shared by the flisk.si edge Worker.
//
// The site itself is static and sits on GitHub Pages; this Worker fronts the
// domain, proxies the origin with fetch(request), and adds two things that a
// static host cannot: an `Accept: text/markdown` view of the home page, and
// structured 404s (Markdown for readers, JSON for /api/*). See the shared
// worker behaviour contract in the repository's task notes.

// The only published API endpoints are static files. Anything else under
// /api/ is not an API route.
export const KNOWN_API_ROUTES = new Set(['/api/site.json']);

// Parse an Accept header into [{ type, q }], in header order.
export function parseAccept(accept) {
  return String(accept || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [type, ...params] = part.split(';').map((s) => s.trim());
      let q = 1;
      for (const param of params) {
        const [key, value] = param.split('=').map((s) => s.trim());
        if (key.toLowerCase() === 'q') {
          const parsed = Number.parseFloat(value);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { type: type.toLowerCase(), q };
    });
}

// True when the Accept header prefers text/markdown: it lists text/markdown
// with q > 0, and text/html is absent or has a lower-or-equal q.
export function prefersMarkdown(accept) {
  const parsed = parseAccept(accept);
  const markdown = parsed.find((entry) => entry.type === 'text/markdown');
  if (!markdown || markdown.q <= 0) return false;

  const html = parsed.find((entry) => entry.type === 'text/html');
  if (!html) return true;
  if (html.q <= 0) return true;
  return markdown.q >= html.q;
}

// Merge a token into an existing Vary value without dropping any existing
// token. A `*` Vary stays `*`.
export function mergeVary(existing, token = 'Accept') {
  const tokens = String(existing || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (tokens.includes('*')) return '*';
  if (tokens.some((value) => value.toLowerCase() === token.toLowerCase())) {
    return tokens.join(', ');
  }
  return [...tokens, token].join(', ');
}

// Return a new Response with Vary: Accept merged into its headers.
export function withVary(response) {
  const headers = new Headers(response.headers);
  headers.set('Vary', mergeVary(headers.get('Vary'), 'Accept'));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Build the Markdown 404 body: explains the error and links docs, llms.txt and
// the sitemap on the same host the request came in on.
export function markdownNotFoundBody(host) {
  return [
    '# Page not found',
    '',
    `There is no page at this address on ${host}.`,
    '',
    '- [Docs](https://' + host + '/docs/)',
    '- [llms.txt](https://' + host + '/llms.txt)',
    '- [Sitemap](https://' + host + '/sitemap.xml)',
    '',
  ].join('\n');
}

// Markdown 404 response. Security and cache headers from the origin 404 page
// are kept; only the body and content type change.
export function markdownNotFound(host, originResponse) {
  const headers = new Headers(originResponse ? originResponse.headers : undefined);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('content-type');
  headers.set('content-type', 'text/markdown; charset=utf-8');
  return new Response(markdownNotFoundBody(host), { status: 404, headers });
}

// Structured JSON 404 for unknown or missing API routes. When the origin
// answered (a published route that is missing), keep its security headers.
export function jsonNotFound(path, host, originResponse) {
  const body = JSON.stringify({
    error: {
      code: 'not_found',
      message: `No API route at ${path}.`,
      hint: `See https://${host}/openapi.json for available endpoints.`,
    },
  });
  const headers = new Headers(originResponse ? originResponse.headers : undefined);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('content-type');
  headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(body, { status: 404, headers });
}

// Serve the Markdown home page in place of the HTML one. The status and the
// origin page's headers (CSP, HSTS, security headers) are preserved; the body
// and content type come from /index.md.
export function markdownFrom(markdownResponse, originResponse) {
  const headers = new Headers(originResponse.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('content-type');
  headers.set('content-type', 'text/markdown; charset=utf-8');
  return new Response(markdownResponse.body, {
    status: originResponse.status,
    statusText: originResponse.statusText,
    headers,
  });
}
