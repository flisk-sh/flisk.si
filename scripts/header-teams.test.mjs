// The first page and the Everything page are where people arrive, so their header is the way to the Team page
// (account.flisk.si/teams, flisk-sh/connectors ADR 0176) and to Usage (platform.flisk.si/usage, ADR 0177).
// On a phone the first two header links are hidden; these must stay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the header leads to the Team page and to Usage, also on a phone', () => {
  const nav = read('_includes/page_top.html').split('class="top-links"')[1].split('</nav>')[0];
  const links = [...nav.matchAll(/<a href="([^"]+)">/g)].map((m) => m[1]);
  for (const page of ['/blog/', 'https://account.flisk.si/teams', 'https://platform.flisk.si/usage']) assert.ok(links.indexOf(page) >= 2, page);
});

test('every language names both links', () => {
  for (const code of ['nl', 'de', 'uk', 'hi']) assert.match(read(`_data/i18n/${code}.yml`), /^ *nav_teams: ".+"\n *nav_usage: ".+"$/m, code);
});

test('the header has a way to what is trending today', () => {
  const nav = read('_includes/page_top.html').split('class="top-links"')[1].split('</nav>')[0];
  assert.match(nav, /<a href="\/blog\/">\{\{ ui\.nav_trending \| default: "Trending" \}\}<\/a>/);
});
