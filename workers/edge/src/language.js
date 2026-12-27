// Which language the first page and the Everything page open in (docs/adr/0006, flisk-sh/.github ADR 0016).
// Order: the address (/nl/), else ?lang=, else the choice remembered in the flisk_lang cookie, else the browser's own list
// (Accept-Language), else English. The page is served in place, never by a redirect, and the country never decides the language.
import { mergeVary } from './negotiate.js';

export const LANGS = ['en', 'nl', 'de', 'uk', 'hi'];
// The addresses without a language in them. Each has a copy under /nl/, /de/, /uk/ and /hi/.
const PAGES = new Set(['/', '/everything/']);

const known = (tag) => {
  const code = String(tag || '').trim().toLowerCase().split('-')[0];
  return LANGS.includes(code) ? code : '';
};

// "nl-NL,nl;q=0.9,en;q=0.8" -> the supported language with the highest weight, '' when there is none.
export function fromBrowser(header) {
  const wanted = String(header || '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.split(';');
      const weight = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { code: known(tag), q: weight ? Number(weight.slice(2)) : 1 };
    })
    .filter(({ code, q }) => code && q > 0)
    .sort((a, b) => b.q - a.q);
  return wanted[0]?.code || '';
}

// True for a page whose language is ours to pick. www.flisk.si only forwards to flisk.si, so it is left alone.
export const picksLanguage = (request, url) =>
  (request.method === 'GET' || request.method === 'HEAD') && PAGES.has(url.pathname) && !url.hostname.startsWith('www.');

export function languageFor(request, url) {
  // An old cookie of flisk.si alone and the shared one can both be there: the newer, shared one comes last.
  const cookie = [...(request.headers.get('cookie') || '').matchAll(/(?:^|;\s*)flisk_lang=([a-z]{2})/g)].pop()?.[1];
  return known(url.searchParams.get('lang')) || known(cookie) || fromBrowser(request.headers.get('accept-language')) || 'en';
}

// Every language of a page is built in the same minute, so "not changed since" says nothing about which one the browser holds.
// These requests and answers go without validators, and only the visitor's own browser may keep the page.
export function pageRequest(request, url, lang) {
  const target = new URL(url);
  if (lang !== 'en') target.pathname = `/${lang}${url.pathname}`;
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  return new Request(target, { method: request.method, headers, redirect: 'manual' });
}

export function asPicked(response) {
  const res = new Response(response.body, response);
  res.headers.delete('etag');
  res.headers.delete('last-modified');
  res.headers.delete('expires');
  res.headers.set('Cache-Control', 'private, no-cache');
  res.headers.set('Vary', mergeVary(mergeVary(res.headers.get('Vary'), 'Accept-Language'), 'Cookie'));
  return res;
}
