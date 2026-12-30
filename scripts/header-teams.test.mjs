// The first page and the Everything page are where people arrive, so their header is the way to the Team page
// (account.flisk.si/teams, flisk-sh/connectors ADR 0176). On a phone the first two header links are hidden; this one must stay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the header leads to the Team page, also on a phone', () => {
  const nav = read('_includes/page_top.html').split('class="top-links"')[1].split('</nav>')[0];
  const links = [...nav.matchAll(/<a href="([^"]+)">/g)].map((m) => m[1]);
  assert.ok(links.indexOf('https://account.flisk.si/teams') >= 2);
});

test('every language names the Team page link', () => {
  for (const code of ['nl', 'de', 'uk', 'hi']) assert.match(read(`_data/i18n/${code}.yml`), /^ *nav_teams: ".+"$/m, code);
});
