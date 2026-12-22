// The shared bar must not send a visitor to Google Fonts: its fonts are static files on flisk.si (SIL OFL, licences kept).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const bar = readFileSync('assets/bar.js', 'utf8');

test('bar.js does not mention Google Fonts', () => {
  assert.doesNotMatch(bar, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test('every font file bar.js asks for, and its licence, is in the repo', () => {
  assert.match(bar, /https:\/\/flisk\.si\/assets\/fonts\/bar\//);
  for (const f of ['Inter', 'Space-Grotesk']) {
    for (const sub of ['latin', 'latin-ext']) assert.ok(existsSync(`assets/fonts/bar/${f}-${sub}.woff2`), `${f}-${sub}.woff2`);
    assert.ok(existsSync(`assets/fonts/bar/${f}-OFL.txt`), `${f}-OFL.txt`);
  }
});

test('a host page that marks its own font link is left alone, and a blocked font is not an error', () => {
  assert.match(bar, /!document\.querySelector\('link\[data-flisk-bar-font\]'\)/);
  assert.match(bar, /face\.load\(\)\.catch\(/);
});
