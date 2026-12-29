import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// A site without a header or footer of its own gets the shared one (docs/adr/0011), and no other site does.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const loader = new Function('document', 'window', `return ${read('assets/bar.js').match(/const loadParts = ([\s\S]*?\n {2}\}\));/)[1]}`);
const loads = (heads, foots, at, there = '', window = {}) => {
  const added = [];
  loader({ querySelector: (s) => (there && s.includes(there) ? {} : null), createElement: () => ({}), head: { appendChild: (s) => added.push(s.src) } }, window)(heads, foots, at);
  return added;
};
const HEAD = 'https://flisk.si/assets/head.js', FOOTER = 'https://flisk.si/assets/footer.js';

test('the bar loads the parts a listed site lacks', () => {
  assert.deepEqual(loads(['a.si'], ['a.si'], 'a.si'), [HEAD, FOOTER]);
  assert.deepEqual(loads(['a.si'], [], 'a.si'), [HEAD]);
  assert.deepEqual(loads([], ['a.si'], 'a.si'), [FOOTER]);
});
test('a site in neither list gets nothing', () => assert.deepEqual(loads(['a.si'], ['a.si'], 'b.si'), []));
test('a page that loads the footer itself does not get it twice', () => assert.deepEqual(loads([], ['a.si'], 'a.si', 'footer.js'), []));
test('a cabinet with the side menu gets no big footer', () => assert.deepEqual(loads([], ['a.si'], 'a.si', '', { fliskMenu: {} }), []));

// What head.js does on a page, with a page that is just enough for it.
const run = ({ at = 'a.si', side = false, own = 0, top = 70 } = {}) => {
  const placed = [], on = {};
  const node = () => ({ style: {}, setAttribute() {}, append() {}, attachShadow: () => ({ append() {} }), getBoundingClientRect: () => ({ height: 64 }), remove() { placed.length = 0; this.isConnected = false; } });
  const bar = { isConnected: true, getBoundingClientRect: () => ({ height: 65 }), after: (h) => { h.isConnected = true; placed.push(h); } };
  const page = { side, own };
  const document = {
    querySelector: (s) => (s === 'flisk-bar' ? bar : s.includes('flisk-side') && page.side ? {} : null),
    querySelectorAll: () => Array.from({ length: page.own }, () => ({ closest: () => null, getBoundingClientRect: () => ({ width: 50, height: 20, top }) })),
    createElement: node, body: {},
  };
  const window = { scrollY: 0, addEventListener: (name, f) => { on[name] = f; } };
  window.top = window.self = window;
  const heads = [{ host: 'a.si', name: 'A', links: [{ label: 'x', url: '/x' }] }];
  const code = read('assets/head.js').replace(/^---\n---\n/, '').replace(/\{\{.*?\}\}/, JSON.stringify(heads));
  new Function('window', 'document', 'location', code)(window, document, { hostname: at });
  return { placed, on, page, window };
};
test('a site with the bar only gets its header under the bar', () => assert.equal(run().placed.length, 1));
test('a site that is not listed gets none', () => assert.equal(run({ at: 'b.si' }).placed.length, 0));
test('a page with a header or a side menu of its own keeps only that', () => {
  assert.equal(run({ own: 2 }).placed.length, 0);
  assert.equal(run({ side: true }).placed.length, 0);
});
test('links further down the page are not a header', () => assert.equal(run({ own: 9, top: 330 }).placed.length, 1));
test('the row leaves when the page draws its own header later', () => {
  const { placed, on, page } = run();
  page.own = 3;
  on.load();
  assert.equal(placed.length, 0);
});
test('the row leaves as soon as the page asks for the side menu, and comes back on sign-out', () => {
  const { placed, on, window } = run();
  window.fliskMenu = { rows: [] };
  on['flisk:menu']();
  assert.equal(placed.length, 0);
  window.fliskMenu = null;
  on['flisk:menu']();
  assert.equal(placed.length, 1);
});
