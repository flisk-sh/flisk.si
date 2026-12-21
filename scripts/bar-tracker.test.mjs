import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// The bar adds Flisk Analytics only to a page that has no tracker tag of its own. a.js has no run-once guard,
// so if the bar missed a tag served from another host (analytics.flisk.si), every visit would be counted twice.
const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
const guard = bar.match(/if \(!document\.querySelector\('([^']+)'\)\) \{\s*const stat = document\.createElement\('script'\)/);

// The few attribute selectors the guard may use: [attr], [attr$="v"], [attr*="v"].
function matches(selector, attrs) {
  assert.match(selector, /^script(\[[a-z-]+(?:[$*]="[^"]*")?\])+$/, `unsupported selector ${selector}`);
  return [...selector.matchAll(/\[([a-z-]+)(?:([$*])="([^"]*)")?\]/g)].every(([, name, op, value]) => {
    const v = attrs[name];
    if (v === undefined) return false;
    if (op === '$') return v.endsWith(value);
    if (op === '*') return v.includes(value);
    return true;
  });
}

test('the bar finds its tracker guard', () => {
  assert.ok(guard, 'assets/bar.js must guard the a.js it adds with document.querySelector(...)');
});

test('a page with the tracker from analytics.flisk.si gets no second copy', () => {
  assert.ok(matches(guard[1], { 'data-domain': 'flisk.sh', 'data-api': 'https://flisk.sh/_f', src: 'https://analytics.flisk.si/a.js' }));
});

test('a page with the tracker from flisk.sh gets no second copy', () => {
  assert.ok(matches(guard[1], { 'data-domain': 'example.flisk.si', src: 'https://flisk.sh/a.js' }));
});

test('a page with no tracker gets one, and other scripts do not stop it', () => {
  assert.equal(matches(guard[1], { src: 'https://flisk.si/assets/bar.js', 'data-product': 'Flisk CLI' }), false);
  assert.equal(matches(guard[1], { src: 'https://cdn.example.com/a.js' }), false);
  assert.equal(matches(guard[1], { 'data-domain': 'x.com', src: 'https://plausible.io/js/script.js' }), false);
});
