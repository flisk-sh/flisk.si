import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// The side menu's search and the guard on a site's own rows, read from the script itself.
const source = readFileSync(new URL('../assets/side.js', import.meta.url), 'utf8');
const rule = (name) => new Function('location', `return ${source.match(new RegExp(`const ${name} = (.*);`))[1]}`)(new URL('https://chat.flisk.si/'));
const rows = [{ label: 'Chat', about: 'Ask for anything' }, { label: 'Maps', about: 'Places and directions' }];

test('search finds a site by its name or its sentence', () => {
  assert.deepEqual(rule('found')(rows, ' place '), [rows[1]]);
  assert.deepEqual(rule('found')(rows, 'CHAT'), [rows[0]]);
});
test('a row may lead to a web address only', () => {
  assert.equal(rule('webLink')('/keys'), true);
  assert.equal(rule('webLink')('javascript:alert(1)'), false);
});
test('the menu is for a page that asks for it, so a public page never loads it', () => {
  const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
  const body = bar.match(/const loadSide = \(\) => \{([\s\S]*?)\n {2}\};/)[1];
  const added = [];
  const document = { querySelector: () => null, createElement: () => ({}), head: { appendChild: (s) => added.push(s) } };
  const load = (window) => new Function('window', 'document', body)(window, document);
  load({});
  load({ fliskMenu: null });
  assert.equal(added.length, 0);
  load({ fliskMenu: { rows: [] } });
  assert.equal(added[0].src, 'https://flisk.si/assets/side.js');
});
test('a site in none of the lists is named as its bar names it, not by the open page', () => {
  const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
  assert.match(bar, /window\.fliskHere = PRODUCT \? \{ name: PRODUCT, picture: OPT\.icon \} : null;/);
  assert.match(source, /const here = listed \|\| window\.fliskHere;/);
});
test('Ctrl K stays with a cabinet that starts folded, which has keys of its own', () => {
  const takes = (fliskMenu) => new Function('window', 'isOn', `return ${source.match(/const takesKey = (.*);/)[1]}`)({ fliskMenu }, () => !!fliskMenu)();
  assert.equal(takes({}), true);
  assert.equal(takes({ folded: true }), false);
  assert.equal(takes({ key: false }), false);
  assert.equal(takes(null), false);
});
test('the menu takes its colour again once the page has its styles, not only when the script starts', () => {
  assert.match(source, /addEventListener\('load', recolour\);/);
});

test('the menu stands as in the mock-up the owner approved (docs/adr/0008)', () => {
  const body = source.slice(source.indexOf("      : `${scope ?"), source.indexOf('if (html === drawn'));
  const at = ['scopePart(', 'own.map(', 'alertPart(', 'foot.map(', 'More from Flisk', 'accountPart('].map((part) => body.indexOf(part));
  assert.ok(at.every((i) => i > 0));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
});
test('a tone is one of three words, so a cabinet cannot put anything else in the page', () => {
  assert.equal(rule('toneOf')('bad'), 'bad');
  assert.equal(rule('toneOf')('"><img>'), '');
});
test('the menu knows the person from the bar, which signs out the account that the page was opened as', () => {
  const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
  assert.match(bar, /window\.fliskAccount = login \? \{ name: login, switchTo: acct\.switchTo, signOut: logOut \} : null;/);
});
