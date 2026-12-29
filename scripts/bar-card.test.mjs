import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Every Flisk site shows its own card in the bar, also when its script tag names no product (docs/adr/0003).
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const source = read('assets/bar.js').match(/const siteAt = ([\s\S]*?\[0\]);/);
assert.ok(source, 'assets/bar.js must have siteAt');
const siteAt = new Function(`return ${source[1]}`)();
const sites = [...read('_data/catalog.yml').matchAll(/- name: (.+)\n\s+url: (\S+)/g)].map(([, name, url]) => [name, url]);
const nameAt = (url) => { const u = new URL(url); return (siteAt(sites, u.hostname, u.pathname) || [])[0]; };

for (const [url, name] of Object.entries({
  'https://platform.flisk.si/': 'Platform',
  'https://business.flisk.si/': 'Flisk Business',
  'https://ship.flisk.si/': 'Ship',
  'https://build.flisk.si/': 'Build Me an App',
  'https://account.flisk.si/': 'Flisk Account',
  'https://login.flisk.si/': 'Flisk Login',
  'https://connectors.flisk.si/': 'Flisk Connectors',
  'https://badges.flisk.si/': 'Flisk Badges',
  'https://link-preview.flisk.si/': 'Link Preview',
  'https://mail-score.flisk.si/': 'Email Domain Score',
  'https://pin-check.flisk.si/': 'Actions Pin Check',
  'https://eol-check.flisk.si/': 'Still Supported',
  'https://real-package.flisk.si/': 'Real Package',
  'https://backtogreen.flisk.si/': 'backtogreen',
  'https://skill-news.flisk.si/': 'skill-news',
  'https://skills.flisk.si/listing/x': 'Awesome Claude Skills',
  'https://apps.flisk.si/': 'Awesome Claude Apps',
  'https://agents.flisk.si/': 'Awesome Claude Agents',
  'https://trends.flisk.si/on/play': 'Flisk Trends',
  'https://mcp.flisk.sh/': 'Build Me an App',
  'https://flisk-sh.github.io/': 'Flisk CLI',
  'https://flisk-sh.github.io/comparer/': 'Comparer',
  'https://flisk-sh.github.io/create-flisk/': 'Create Flisk',
})) test(`${url} shows the ${name} card`, () => assert.equal(nameAt(url), name));

test('an inner page belongs to its site', () => {
  assert.equal(nameAt('https://platform.flisk.si/services/ai'), 'Platform');
  assert.equal(nameAt('https://flisk-sh.github.io/comparer-old/'), 'Flisk CLI');
});
test('a host we do not own gets no card', () => assert.equal(nameAt('https://example.com/'), undefined));
