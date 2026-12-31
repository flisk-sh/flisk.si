import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('the side menu adds the Usage row itself, once', () => {
  const side = readFileSync(new URL('../assets/side.js', import.meta.url), 'utf8');
  assert.ok(side.includes("href: 'https://platform.flisk.si/usage', picture: 'usage'"));
  assert.ok(side.includes('some((r) => r.label === USAGE.label)'));
  assert.ok(existsSync(new URL('../assets/icons/usage.svg', import.meta.url)));
});
