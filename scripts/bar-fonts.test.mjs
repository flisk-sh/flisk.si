// The shared bar must not send a visitor to Google Fonts, and registers no font in JavaScript: it adds the one stylesheet
// https://flisk.si/assets/fonts/flisk-sans.css, whose @font-face rules point at flisk-themes on GitHub, pinned to a commit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bar = readFileSync('assets/bar.js', 'utf8');
const sheet = readFileSync('assets/fonts/flisk-sans.css', 'utf8');

test('bar.js does not mention Google Fonts and has no FontFace code', () => {
  assert.doesNotMatch(bar, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.doesNotMatch(bar, /new FontFace|document\.fonts\.add/);
});

test('bar.js links the shared Flisk Sans stylesheet once, unless the page has it', () => {
  assert.match(bar, /https:\/\/flisk\.si\/assets\/fonts\/flisk-sans\.css\?v=\d+/);
  assert.match(bar, /querySelector\('link\[href\*="\/assets\/fonts\/flisk-sans\.css"\]'\)/);
  assert.doesNotMatch(bar, /\bInter\b|Space Grotesk/);
});

test('the stylesheet has six Flisk Sans faces, each file pinned to a full flisk-themes commit and a unicode range', () => {
  const faces = sheet.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, 6);
  const shas = new Set();
  for (const f of faces) {
    const m = /src: url\(https:\/\/raw\.githubusercontent\.com\/flisk-sh\/flisk-themes\/([0-9a-f]{40})\/fonts\/flisk-sans\/flisk-sans-[a-z-]+\.woff2\) format\('woff2'\)/.exec(f);
    assert.ok(m, f);
    shas.add(m[1]);
    assert.match(f, /font-family: 'Flisk Sans'/);
    assert.match(f, /font-weight: 100 900/);
    assert.match(f, /font-display: swap/);
    assert.match(f, /unicode-range: U\+/);
  }
  assert.equal(shas.size, 1, 'one commit for all six files');
});
