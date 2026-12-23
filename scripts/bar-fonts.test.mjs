// The shared bar and footer draw in Flisk Sans, served by the shared stylesheet. They never send a visitor to Google Fonts,
// register no font in JavaScript and keep no font copy. The old bar font files stay until the cached old bar.js has expired.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const bar = readFileSync('assets/bar.js', 'utf8');
const footer = readFileSync('assets/footer.js', 'utf8');

test('bar.js does not mention Google Fonts', () => {
  assert.doesNotMatch(bar, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test('bar.js links the shared Flisk Sans stylesheet unless the page has one, and registers no font itself', () => {
  assert.match(bar, /link\[href\*="flisk-sans\.css"\]/);
  assert.match(bar, /https:\/\/flisk\.si\/assets\/fonts\/flisk-sans\.css\?v=1/);
  assert.doesNotMatch(bar, /FontFace\(|fonts\/bar\//);
});

test('bar and footer no longer name Inter or Space Grotesk, and every menu stack starts with Flisk Sans', () => {
  for (const src of [bar, footer]) {
    assert.doesNotMatch(src, /Space Grotesk|\bInter\b/);
    for (const m of src.matchAll(/(?:^|[\s:])font: [^;]*?(ui-sans-serif|system-ui)/g)) {
      assert.match(m[0], /Flisk Sans/, m[0]);
    }
  }
});

test('headline-like text is weight 450 with letter-spacing -0.016em', () => {
  assert.match(bar, /\.pn \{[^}]*font: 450 1\.35rem[^}]*letter-spacing: -0\.016em/);
  assert.match(footer, /\.ghost \{[\s\S]*?font: 450 clamp[\s\S]*?letter-spacing: -0\.016em/);
});

test('the old bar font files stay until the cached old bar.js has expired', () => {
  for (const f of ['Inter', 'Space-Grotesk']) {
    for (const sub of ['latin', 'latin-ext']) assert.ok(existsSync(`assets/fonts/bar/${f}-${sub}.woff2`), `${f}-${sub}.woff2`);
  }
});
