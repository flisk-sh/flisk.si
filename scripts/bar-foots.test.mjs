// A site whose own footer is one note without the legal links gets the shared footer from the bar (docs/adr/0011).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const catalog = readFileSync(new URL('../_data/catalog.yml', import.meta.url), 'utf8');
const foots = /^\s*foots: \[([^\]]*)\]/m.exec(catalog)[1].split(',').map((h) => h.trim());

test('the sites whose footer has no privacy link are given one', () => {
  for (const host of ['cilytics.flisk.si']) assert.ok(foots.includes(host), `${host} is not in bar.foots`);
});
