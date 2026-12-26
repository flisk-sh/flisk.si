// flisk.si edge Worker.
//
// GitHub Pages serves flisk.si; this Worker sits in front of it and proxies
// the origin with fetch(request). It adds:
//   1. an `Accept: text/markdown` view of the home page, served from /index.md;
//   2. Markdown 404s for requests that prefer Markdown;
//   3. structured JSON 404s for unknown or missing /api/* routes;
//   4. `Vary: Accept` on every response;
//   5. a 5-minute browser cache for /assets/bar.js, which every Flisk site
//      loads from one fixed URL, so a fix reaches browsers in minutes, not 4 hours.
//      On flisk.si a zone rule does this now: /assets/* skips the Worker (see wrangler.toml).
//   6. the first page and /everything/ in the visitor's language, at the same address (language.js).
// Every other request and every existing header passes through untouched.

import {
  KNOWN_API_ROUTES,
  prefersMarkdown,
  withVary,
  markdownFrom,
  markdownNotFound,
  jsonNotFound,
} from './negotiate.js';
import { asPicked, languageFor, pageRequest, picksLanguage } from './language.js';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const wantsMarkdown = prefersMarkdown(request.headers.get('accept'));

    // An /api/ path that is not one of the published static endpoints cannot
    // exist, so answer without bothering the origin.
    if (url.pathname.startsWith('/api/') && !KNOWN_API_ROUTES.has(url.pathname)) {
      return withVary(jsonNotFound(url.pathname, url.host));
    }

    if (!wantsMarkdown && picksLanguage(request, url)) {
      const page = await globalThis.fetch(pageRequest(request, url, languageFor(request, url)));
      // Anything but the page itself falls through to the plain address below.
      if (page.status === 200) return withVary(asPicked(page));
    }

    const origin = await globalThis.fetch(request);

    if (origin.status === 404) {
      // A published API route that the origin is missing still gets the
      // structured JSON error, not an HTML or Markdown page.
      if (url.pathname.startsWith('/api/')) {
        return withVary(jsonNotFound(url.pathname, url.host, origin));
      }
      if (wantsMarkdown) {
        return withVary(markdownNotFound(url.host, origin));
      }
      return withVary(origin);
    }

    // The Markdown home page: fetch /index.md from the same origin, keep the
    // origin page's status and headers, swap in the Markdown body.
    if (wantsMarkdown && url.pathname === '/') {
      // The ?flisk-md query keeps this subrequest out of any stale cached 404 for the bare path.
      const markdown = await globalThis.fetch(new URL('/index.md?flisk-md=1', request.url), {
        headers: request.headers,
      });
      if (markdown.ok) {
        return withVary(markdownFrom(markdown, origin));
      }
    }

    if (url.pathname === '/assets/bar.js' && origin.ok) {
      const res = new Response(origin.body, origin);
      res.headers.set('Cache-Control', 'public, max-age=300');
      return withVary(res);
    }

    return withVary(origin);
  },
};
