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
