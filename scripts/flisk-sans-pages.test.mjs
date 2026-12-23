// Flisk Sans is the one typeface of flisk.si (flisk-sh/flisk-themes, docs/adr/0001). The site serves the shared stylesheet itself
// (assets/fonts/flisk-sans.css), so every page kind links it from its own origin and no Mona Sans file is left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const link = '<link rel="stylesheet" href="/assets/fonts/flisk-sans.css?v=2"';

test('every page kind links the Flisk Sans stylesheet before the site stylesheet', () => {
  for (const f of ['_includes/page_head.html', '_layouts/legal.html']) {
    const html = read(f);
    assert.ok(html.includes(link), f);
    assert.ok(html.indexOf(link) < html.indexOf('/assets/site.css'), `${f}: font link comes first`);
  }
  assert.ok(read('sitemap.xsl').includes('<link rel="stylesheet" href="/assets/fonts/flisk-sans.css?v=2"/>'));
});

test('the site stylesheet names Flisk Sans, sets headlines to 450 and has no Mona Sans', () => {
  const css = read('assets/site.css');
  assert.match(css, /font: 400 1rem\/1\.55 "Flisk Sans"/);
  assert.match(css, /h1, h2, h3 \{ font-weight: 450; letter-spacing: -0\.016em;/);
  assert.doesNotMatch(css, /Mona/);
  assert.doesNotMatch(css, /@font-face/);
});

test('the Mona Sans file, its licence and its preload are gone', () => {
  assert.ok(!existsSync(new URL('../assets/fonts/Mona-Sans.woff2', import.meta.url)));
  assert.doesNotMatch(read('_includes/page_head.html'), /Mona/);
});

test('the shared privacy notice says GitHub receives the IP address for the typeface', () => {
  assert.match(read('privacy.md'), /Flisk Sans: its files load from raw\.githubusercontent\.com .*so GitHub receives your IP address/);
});
