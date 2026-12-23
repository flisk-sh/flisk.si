// assets/fonts/flisk-sans.css: the Flisk Sans and JetBrains Mono faces, each file pinned to one full flisk-themes commit (no copy in any repo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sheet = readFileSync('assets/fonts/flisk-sans.css', 'utf8');

test('every face comes from raw.githubusercontent.com at one full commit, with a unicode range', () => {
  const faces = sheet.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  const shas = new Set();
  const families = {};
  for (const f of faces) {
    const m = /src: url\(https:\/\/raw\.githubusercontent\.com\/flisk-sh\/flisk-themes\/([0-9a-f]{40})\/fonts\/flisk-sans\/flisk-[a-z-]+\.woff2\) format\('woff2'\)/.exec(f);
    assert.ok(m, f);
    shas.add(m[1]);
    const family = /font-family: '([^']+)'/.exec(f)[1];
    families[family] = (families[family] ?? 0) + 1;
    assert.match(f, /font-display: swap/);
    assert.match(f, /unicode-range: U\+/);
  }
  // Six language subsets, the fill file and four single signs, for each family.
  assert.deepEqual(families, { 'Flisk Sans': 11, 'JetBrains Mono': 11 });
  assert.equal(shas.size, 1);
});
