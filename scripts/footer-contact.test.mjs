// The shared footer shows the contact address of the domain it is on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const line = readFileSync('assets/footer.js', 'utf8').match(/const CONTACT = (.*);/)[1];
const contact = (hostname) => new Function('location', `return ${line}`)({ hostname });

test('flisk.sh keeps hello@flisk.sh, every other site shows hello@flisk.si', () => {
  for (const host of ['flisk.sh', 'www.flisk.sh']) assert.equal(contact(host), 'hello@flisk.sh');
  for (const host of ['flisk.si', 'ship.flisk.si', 'bucketle.com', 'notflisk.sh']) assert.equal(contact(host), 'hello@flisk.si');
});
