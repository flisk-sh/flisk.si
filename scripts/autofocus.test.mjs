// A visitor can type as soon as the page opens. One input a page, or the page would jump.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the Ask box has the cursor when the front page opens, and nothing else does', () => {
  const html = readFileSync(new URL('../_includes/home.html', import.meta.url), 'utf8');
  assert.equal(html.match(/<[^>]*\sautofocus[\s>]/g)?.length, 1);
  assert.match(html, /<input id="ask" name="q" type="text" autofocus /);
});
