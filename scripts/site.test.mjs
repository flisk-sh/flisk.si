import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const site = readFileSync(new URL('../assets/site.js', import.meta.url), 'utf8');

function redirectsFrom(url) {
  const { pathname, search, hash } = new URL(url, 'https://flisk.si');
  const redirects = [];
  runInNewContext(site, {
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      cookie: 'flisk_lang=nl',
      documentElement: { lang: 'en' },
    },
    location: { pathname, search, hash, replace: (next) => redirects.push(next) },
  });
  return redirects;
}

test('language redirects preserve the query and fragment', () => {
  assert.deepEqual(redirectsFrom('/?flisk_theme=forest&utm_source=flisk.sh#catalog'), [
    '/nl/?flisk_theme=forest&utm_source=flisk.sh#catalog',
  ]);
});

test('a Hindi cookie sends the English home page to /hi/', () => {
  const redirects = [];
  runInNewContext(site, {
    document: { getElementById: () => null, querySelectorAll: () => [], cookie: 'flisk_lang=hi', documentElement: { lang: 'en' } },
    location: { pathname: '/', search: '', hash: '', replace: (next) => redirects.push(next) },
  });
  assert.deepEqual(redirects, ['/hi/']);
});

test('the Hindi page itself is never redirected', () => {
  const redirects = [];
  runInNewContext(site, {
    document: { getElementById: () => null, querySelectorAll: () => [], cookie: 'flisk_lang=nl', documentElement: { lang: 'hi' } },
    location: { pathname: '/hi/', search: '', hash: '', replace: (next) => redirects.push(next) },
  });
  assert.deepEqual(redirects, []);
});

test('an explicit language query still skips the redirect', () => {
  assert.deepEqual(redirectsFrom('/?lang=en#catalog'), []);
});

const home = readFileSync(new URL('../_includes/home.html', import.meta.url), 'utf8');
const header = home.slice(home.indexOf('<header class="top">'), home.indexOf('</header>'));
const picker = header.slice(header.indexOf('<details class="lang-pill">'), header.indexOf('</details>'));
const footerCodes = [...home.slice(home.indexOf('<p class="lang"')).matchAll(/data-lang="(\w+)"/g)].map((m) => m[1]);

test('the header picker sits in the header and lists exactly the served languages, English first', () => {
  assert.notEqual(picker, '', 'the picker is inside the header');
  const codes = [...picker.matchAll(/hreflang="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(codes, ['en', 'nl', 'de', 'hi']);
  assert.deepEqual(codes, footerCodes);
  for (const code of codes) {
    const row = picker.split('\n').find((line) => line.includes(`hreflang="${code}"`));
    assert.match(row, new RegExp(`\\{% if code == "${code}" %\\} aria-current="true"`), `${code} row is marked when current`);
  }
});

test('the header picker is a details/summary labelled Language and has no chevron', () => {
  assert.match(picker, /<summary aria-label="\{\{ ui\.language \| default: 'Language' \}\}">/);
  assert.doesNotMatch(picker, /chevron/i);
});

test('the site never redirects by browser language', () => {
  for (const source of [site, home, picker]) {
    assert.doesNotMatch(source, /navigator\.language|Accept-Language/);
  }
});
