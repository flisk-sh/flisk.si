import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Log out in the bar says which account the page was opened as. Without it, a tab from before a switch signs out the other account
// (flisk-sh/connectors ADR 0133, rule 3). This runs the bar's own ACCOUNT list, readLogin and logOut on a pretend page.
const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
const part = (from, to) => { const i = bar.indexOf(from), j = bar.indexOf(to, i); assert.ok(i > 0 && j > i, `assets/bar.js has no "${from}"`); return bar.slice(i, j); };
const SOURCE = `${part('const ACCOUNT = {', '  const esc = ')}
const acct = ACCOUNT[location.hostname];
${part('const readLogin = ', '  let shown;')}
logOut();`;

function press(host, { text = 'ada', as } = {}) {
  const went = { sent: null };
  const node = () => ({ children: [], appendChild(c) { this.children.push(c); }, submit() { went.sent = { url: this.action, fields: this.children.map((c) => [c.name, c.value]) }; } });
  const document = { querySelector: () => ({ textContent: text, dataset: as ? { fliskAs: as } : {} }), createElement: node, body: node() };
  const location = { hostname: host, origin: `https://${host}`, assign: (url) => { went.sent = { url }; } };
  new Function('document', 'location', SOURCE)(document, location);
  return went.sent;
}

test('a site whose page carries the account id gets it back', () => {
  for (const host of ['fleet.flisk.si', 'host.flisk.si', 'traces.flisk.si']) assert.equal(press(host, { as: '7' }).url, `https://${host}/auth/signout?as=7`);
  for (const [host, path] of [['analytics', '/logout'], ['ranker', '/logout'], ['voto', '/sign-out']]) assert.equal(press(`${host}.flisk.si`, { as: '7' }).url, `https://${host}.flisk.si${path}?as=7`);
});

test('Learn reads the name from the form, Chat from the address', () => {
  assert.deepEqual(press('learn.flisk.si').fields, [['as', 'ada']]);
  assert.equal(press('chat.flisk.si').url, 'https://chat.flisk.si/auth/signout?as=ada');
});

test('a site that does not say which account a page is for signs out as before', () => {
  assert.deepEqual(press('fleet.flisk.si'), { url: 'https://fleet.flisk.si/auth/signout', fields: [] });
  assert.equal(press('traces.flisk.si').url, 'https://traces.flisk.si/auth/signout');
});

test('Switch account shows only on a site that can tell an old tab from a new one, and is translated', () => {
  const list = new Function(`${part('const ACCOUNT = {', '  const esc = ')} return ACCOUNT;`)();
  const switching = Object.entries(list).filter(([, site]) => site.switchTo);
  assert.deepEqual(switching.map(([host]) => host).sort(), ['analytics', 'chat', 'fleet', 'grow', 'host', 'learn', 'ranker', 'traces', 'voto'].map((s) => `${s}.flisk.si`));
  for (const [host, site] of switching) assert.equal(new URL(site.switchTo, `https://${host}`).searchParams.get('switch'), '1');
  assert.equal(bar.match(/'Switch account': '/g).length, 4); // nl, de, hi, uk
});
