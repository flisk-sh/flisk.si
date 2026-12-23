// assets/fonts/flisk-sans.css: six Flisk Sans faces, each file pinned to one full flisk-themes commit (no copy in any repo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sheet = readFileSync('assets/fonts/flisk-sans.css', 'utf8');

test('six faces, each file from raw.githubusercontent.com at one full commit, with a unicode range', () => {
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
  assert.equal(shas.size, 1);
});
