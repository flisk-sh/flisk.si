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
const everything = readFileSync(new URL('../_includes/everything.html', import.meta.url), 'utf8');
const pageHead = readFileSync(new URL('../_includes/page_head.html', import.meta.url), 'utf8');
const top = readFileSync(new URL('../_includes/page_top.html', import.meta.url), 'utf8');
const foot = readFileSync(new URL('../_includes/page_foot.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/site.css', import.meta.url), 'utf8');
const header = top.slice(top.indexOf('<header class="top">'), top.indexOf('</header>'));
const picker = header.slice(header.indexOf('<details class="lang-pill">'), header.indexOf('</details>'));
const footerCodes = [...foot.slice(foot.indexOf('<p class="lang"')).matchAll(/data-lang="(\w+)"/g)].map((m) => m[1]);

// A tiny stand-in for the DOM that assets/site.js touches: the header picker, the footer list, the document and the cookie jar.
function el(extra = {}) {
  return {
    dataset: {}, open: false, focused: false, listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    focus() { this.focused = true; },
    ...extra,
  };
}

function loadSite({ pathname = '/', search = '', cookie = '', lang = 'en' } = {}) {
  const writes = [];
  const redirects = [];
  const docListeners = {};
  const pill = el();
  const summary = el();
  pill.querySelector = (sel) => (sel === 'summary' ? summary : null);
  const headerLinks = ['en', 'nl', 'de', 'uk', 'hi'].map((code) => el({ dataset: { lang: code } }));
  const footerLinks = ['en', 'nl', 'de', 'uk', 'hi'].map((code) => el({ dataset: { lang: code } }));
  pill.contains = (node) => node === pill || node === summary || headerLinks.includes(node);
  const document = {
    getElementById: () => null,
    querySelectorAll(sel) {
      if (sel.includes('data-lang')) return [...headerLinks, ...footerLinks];
      if (sel.includes('.lang-pill')) return [pill];
      return [];
    },
    addEventListener(type, fn) { (docListeners[type] ??= []).push(fn); },
    documentElement: { lang },
    set cookie(value) { writes.push(value); },
    get cookie() { return cookie; },
  };
  const location = { pathname, search, hash: '', protocol: 'https:', hostname: 'flisk.si', replace: (next) => redirects.push(next) };
  runInNewContext(site, { document, location });
  const fire = (listeners, event) => (listeners ?? []).forEach((fn) => fn(event));
  return {
    pill, summary, headerLinks, footerLinks, writes, redirects,
    clickRow: (link) => fire(link.listeners.click, { target: link }),
    keyOn: (node, key) => fire(node.listeners.keydown, { key, target: node }),
    clickDocument: (target) => fire(docListeners.click, { target }),
    // The cookie a browser would send on the next visit, taken from the last flisk_lang write.
    cookieAfterWrites: () => {
      const last = writes.filter((w) => w.startsWith('flisk_lang=')).pop();
      return last ? last.split(';')[0] : '';
    },
  };
}

test('language redirects preserve the query and fragment', () => {
  const page = loadSite({ pathname: '/', search: '?flisk_theme=forest&utm_source=flisk.sh', cookie: 'flisk_lang=nl' });
  assert.deepEqual(page.redirects, ['/nl/?flisk_theme=forest&utm_source=flisk.sh']);
});

test('a Hindi cookie sends the English home page to /hi/', () => {
  assert.deepEqual(loadSite({ cookie: 'flisk_lang=hi' }).redirects, ['/hi/']);
});

test('a Ukrainian cookie sends the English home page to /uk/', () => {
  assert.deepEqual(loadSite({ cookie: 'flisk_lang=uk' }).redirects, ['/uk/']);
});

test('the Hindi page itself is never redirected', () => {
  const page = loadSite({ pathname: '/hi/', cookie: 'flisk_lang=nl', lang: 'hi' });
  assert.deepEqual(page.redirects, []);
});

test('an explicit language query still skips the redirect', () => {
  assert.deepEqual(loadSite({ search: '?lang=en', cookie: 'flisk_lang=nl' }).redirects, []);
});

test('English is picked by address, so it works with scripts or cookies off', () => {
  for (const list of [picker, foot]) assert.match(list, /href="\/{{ include\.path }}\?lang=en" hreflang="en"/);
});

test('picking a language in the header remembers it, as the footer does', () => {
  const page = loadSite({ cookie: '' });
  page.clickRow(page.headerLinks[2]);
  assert.match(page.cookieAfterWrites(), /^flisk_lang=de$/);
});

test('English can be picked from the header while a Hindi cookie exists', () => {
  // The failure case: the visitor chose Hindi earlier, then opens /hi/ and picks English in the header.
  const first = loadSite({ pathname: '/hi/', cookie: 'flisk_lang=hi', lang: 'hi' });
  first.clickRow(first.headerLinks[0]);
  const cookie = first.cookieAfterWrites();
  assert.equal(cookie, 'flisk_lang=en');
  // The browser now loads / with the new cookie: it must stay on English.
  const next = loadSite({ pathname: '/', cookie });
  assert.deepEqual(next.redirects, []);
});

test('a choice counts on every flisk.si site, and the older cookie of this site alone goes', () => {
  const page = loadSite({ cookie: 'flisk_lang=nl' });
  page.clickRow(page.headerLinks[2]);
  assert.deepEqual(page.writes, ['flisk_lang=; Path=/; Max-Age=0', 'flisk_lang=de; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.flisk.si; Secure']);
  assert.deepEqual(loadSite({ cookie: 'flisk_lang=nl; a=b; flisk_lang=de' }).redirects, ['/de/'], 'the shared one comes last');
  assert.deepEqual(loadSite({ cookie: 'flisk_lang=fr' }).redirects, [], 'a language flisk.si does not have');
});

test('the footer list still writes the cookie', () => {
  const page = loadSite({ cookie: '' });
  page.clickRow(page.footerLinks[4]);
  assert.equal(page.cookieAfterWrites(), 'flisk_lang=hi');
});

test('Escape with focus in the picker closes it and returns focus to the summary', () => {
  const page = loadSite();
  page.pill.open = true;
  page.keyOn(page.pill, 'Escape');
  assert.equal(page.pill.open, false);
  assert.equal(page.summary.focused, true);
});

test('other keys leave the picker open', () => {
  const page = loadSite();
  page.pill.open = true;
  page.keyOn(page.pill, 'ArrowDown');
  assert.equal(page.pill.open, true);
  assert.equal(page.summary.focused, false);
});

test('a click outside the picker closes it', () => {
  const page = loadSite();
  page.pill.open = true;
  page.clickDocument(el());
  assert.equal(page.pill.open, false);
});

test('a click inside the picker keeps it open', () => {
  const page = loadSite();
  page.pill.open = true;
  page.clickDocument(page.headerLinks[1]);
  assert.equal(page.pill.open, true);
});

test('the header picker sits in the header and lists exactly the served languages, English first', () => {
  assert.notEqual(picker, '', 'the picker is inside the header');
  const codes = [...picker.matchAll(/hreflang="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(codes, ['en', 'nl', 'de', 'uk', 'hi']);
  assert.deepEqual(codes, footerCodes);
  for (const code of codes) {
    const row = picker.split('\n').find((line) => line.includes(`hreflang="${code}"`));
    assert.match(row, new RegExp(`data-lang="${code}"`), `${code} row is wired to the cookie`);
    assert.match(row, new RegExp(`lang="${code}"`), `${code} row carries lang`);
    assert.match(row, new RegExp(`\\{% if code == "${code}" %\\} aria-current="true"`), `${code} row is marked when current`);
  }
});

test('the header picker is a details/summary labelled exactly Language, with no chevron', () => {
  assert.match(picker, /<summary aria-label="Language">/);
  assert.doesNotMatch(picker, /chevron/i);
});

test('the header picker never wraps or shrinks, so it cannot push the other header items off the bar', () => {
  const rule = (selector) => {
    const start = css.indexOf(`${selector} {`);
    assert.notEqual(start, -1, `${selector} has a rule`);
    return css.slice(start, css.indexOf('}', start));
  };
  assert.match(rule('.lang-pill'), /flex: 0 0 auto/);
  assert.match(rule('.lang-pill > summary'), /white-space: nowrap/);
  assert.match(rule('.top'), /justify-content: space-between/);
  assert.doesNotMatch(rule('.top'), /flex-wrap/);
  assert.match(css, /\.top-links \{ white-space: nowrap; \}/);
});

// The stylesheet is cached for four hours and the HTML for ten minutes, so an unversioned URL pairs new markup with old styles.
test('every page loads the stylesheet with the build version', () => {
  const legal = readFileSync(new URL('../_layouts/legal.html', import.meta.url), 'utf8');
  for (const source of [pageHead, legal]) {
    assert.ok(source.includes(`href="/assets/site.css?v={{ site.time | date: '%s' }}"`));
  }
});

test('Ask AI is the one filled button on the first page, and the one that Enter presses', () => {
  assert.equal([...home.matchAll(/class="button primary"/g)].length, 1);
  const form = home.slice(home.indexOf('<form class="ask"'), home.indexOf('</form>'));
  assert.match(form, /action="https:\/\/chat\.flisk\.si\/" method="get"/);
  assert.match(form, /<input id="ask" name="q"/);
  const buttons = [...form.matchAll(/<button [^>]*>/g)].map((m) => m[0]);
  assert.equal(buttons.length, 2);
  assert.doesNotMatch(buttons[0], /formaction/, 'the first button goes to Chat');
  assert.match(buttons[0], /name="submit" value="1"/, 'Chat sends the question at once');
  assert.doesNotMatch(buttons[1], /name=/);
  assert.match(buttons[1], /formaction="https:\/\/search\.flisk\.si\/"/);
  // A form is no link, so Analytics sees the two buttons only by their name (docs/adr/0007).
  assert.deepEqual(buttons.map((b) => b.match(/data-flisk-event="([^"]+)"/)?.[1]), ['ask_ai', 'ask_search']);
  assert.match(css, /\.button\.primary \{[^}]*background: var\(--ink\);[^}]*color: #fff;/);
});

function movedTo({ pathname = '/', search = '', hash = '', lang = 'en', cookie = '' }) {
  const redirects = [];
  runInNewContext(site, {
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      querySelector: () => ({ dataset: { moved: 'catalog chat publish' } }),
      cookie,
      documentElement: { lang },
    },
    location: { pathname, search, hash, replace: (next) => redirects.push(next) },
  });
  return redirects;
}

test('an old link to a section of the list goes to the Everything page', () => {
  assert.deepEqual(movedTo({ hash: '#publish', search: '?utm_source=x' }), ['/everything/?utm_source=x#publish']);
  assert.deepEqual(movedTo({ pathname: '/nl/', lang: 'nl', hash: '#catalog' }), ['/nl/everything/#catalog']);
  assert.deepEqual(movedTo({ hash: '#publish', cookie: 'flisk_lang=de' }), ['/de/#publish'], 'the language comes first, once');
  assert.deepEqual(movedTo({ hash: '#ask' }), []);
  assert.deepEqual(movedTo({}), []);
});

test('the site never redirects by browser language', () => {
  for (const source of [site, home, everything, pageHead, picker]) {
    assert.doesNotMatch(source, /navigator\.language|Accept-Language/);
  }
});

// The lab switch: the main list leaves out the early, niche and paused entries, and the Lab button shows only them.
function filterDom(rows) {
  const input = { value: '', addEventListener(_event, fn) { this.oninput = fn; } };
  const empty = { hidden: true, dataset: { all: 'all text', lab: 'lab text' }, textContent: '' };
  const group = { hidden: false, querySelectorAll: () => rows };
  const phases = ['all', 'lab'].map((phase) => ({
    dataset: { phase },
    attrs: {},
    addEventListener(_event, fn) { this.onclick = fn; },
    setAttribute(name, value) { this.attrs[name] = value; },
    click() { this.onclick(); },
    pressed() { return this.attrs['aria-pressed']; },
  }));
  runInNewContext(site, {
    document: {
      getElementById: (id) => (id === 'filter' ? input : empty),
      querySelectorAll: (selector) => (selector === '[data-group]' ? [group] : selector === '[data-phase]' ? phases : []),
      addEventListener() {},
      cookie: '',
      documentElement: { lang: 'en' },
    },
    location: { pathname: '/', search: '', hash: '', replace() {} },
  });
  return { rows, empty, phases, input };
}

const row = (text, lab) => ({ hidden: false, dataset: lab ? { text, lab: '1' } : { text } });

test('the main list hides the lab rows, and the Lab button shows only them', () => {
  const rows = [row('github  public', false), row('games  play', true)];
  const { empty, phases } = filterDom(rows);
  assert.deepEqual(rows.map((r) => r.hidden), [false, true], 'lab row is hidden by default');
  assert.equal(empty.hidden, true, 'the empty message stays hidden while rows are shown');
  assert.equal(phases[0].pressed(), 'true');

  phases[1].click();
  assert.deepEqual(rows.map((r) => r.hidden), [true, false], 'only the lab row stays');
  assert.equal(phases[1].pressed(), 'true');
  assert.equal(phases[0].pressed(), 'false');
  assert.equal(empty.textContent, 'lab text');

  phases[0].click();
  assert.deepEqual(rows.map((r) => r.hidden), [false, true]);
  assert.equal(empty.textContent, 'all text');
});

test('a search looks in the lab too, so a lab item is never silently missing', () => {
  const rows = [row('github  public', false), row('games  play', true)];
  const { input } = filterDom(rows);
  assert.deepEqual(rows.map((r) => r.hidden), [false, true], 'the lab row is hidden while browsing');

  input.value = 'games';
  input.oninput();
  assert.deepEqual(rows.map((r) => r.hidden), [true, false], 'searching finds the lab item anyway');

  input.value = '';
  input.oninput();
  assert.deepEqual(rows.map((r) => r.hidden), [false, true], 'clearing the search goes back to browsing');
});

// A tiny catalogue with two sections, their links in the side column and the list they sit in.
function sectionDom({ listTop = 100 } = {}) {
  const rows = { chat: [row('chat  ask', false)], play: [row('games  play', true)] };
  const groups = Object.entries(rows).map(([id, list]) => ({ id, hidden: false, querySelectorAll: () => list }));
  const jumps = Object.keys(rows).map((id) => {
    const span = { textContent: '1' };
    return { dataset: { jump: id }, hidden: false, span, querySelector: () => span };
  });
  const scrolls = [];
  const parentElement = { getBoundingClientRect: () => ({ top: listTop }), scrollIntoView: (how) => scrolls.push(how) };
  const input = { value: '', addEventListener(_event, fn) { this.oninput = fn; } };
  const empty = { hidden: true, dataset: {}, textContent: '', parentElement };
  runInNewContext(site, {
    document: {
      getElementById: (id) => (id === 'filter' ? input : empty),
      querySelectorAll: (selector) => (selector === '[data-group]' ? groups : selector === '[data-jump]' ? jumps : []),
      addEventListener() {},
      cookie: '',
      documentElement: { lang: 'en' },
    },
    location: { pathname: '/', search: '', hash: '', replace() {} },
  });
  return { input, jumps, scrolls };
}

test('a section with nothing to show has no link, and the counts follow the filter', () => {
  const { input, jumps } = sectionDom();
  assert.deepEqual(jumps.map((j) => [j.hidden, j.span.textContent]), [[false, '1'], [true, '0']], 'the lab-only section');
  input.value = 'games';
  input.oninput();
  assert.deepEqual(jumps.map((j) => [j.hidden, j.span.textContent]), [[true, '0'], [false, '1']]);
});

test('filtering from below the top of the list goes back to its first result', () => {
  const below = sectionDom({ listTop: -400 });
  assert.equal(below.scrolls.length, 0, 'loading the page never scrolls');
  below.input.value = 'chat';
  below.input.oninput();
  assert.equal(below.scrolls.length, 1);

  const above = sectionDom({ listTop: 200 });
  above.input.value = 'chat';
  above.input.oninput();
  assert.equal(above.scrolls.length, 0, 'the page stays still while the list top is on screen');
});

// The filter with its status line, and the page's one key handler.
function keysDom() {
  let onKey;
  const input = { value: '', focused: 0, focus() { this.focused += 1; }, addEventListener(_event, fn) { this.oninput = fn; } };
  const empty = { hidden: true, dataset: {}, textContent: 'Nothing matches.' };
  const found = { dataset: { label: 'Links shown' }, textContent: '' };
  const rows = [row('chat  ask', false), row('pages  publish', false)];
  runInNewContext(site, {
    document: {
      getElementById: (id) => ({ filter: input, empty, found })[id],
      querySelectorAll: (selector) => (selector === '[data-group]' ? [{ id: 'all', hidden: false, querySelectorAll: () => rows }] : []),
      addEventListener(event, fn) { if (event === 'keydown') onKey = fn; },
      activeElement: null,
      cookie: '',
      documentElement: { lang: 'en' },
    },
    location: { pathname: '/', search: '', hash: '', replace() {} },
  });
  const press = (keys) => onKey({ key: '/', ctrlKey: false, metaKey: false, altKey: false, preventDefault() {}, ...keys });
  return { input, found, press };
}

test('"/" goes to the filter, a shortcut with Ctrl or Cmd does not', () => {
  const { input, press } = keysDom();
  press({ ctrlKey: true });
  press({ metaKey: true });
  assert.equal(input.focused, 0);
  press({});
  press({ ctrlKey: true, altKey: true }); // AltGr
  assert.equal(input.focused, 2);
});

test('a screen reader is told what the filter found, and nothing on load', () => {
  const { input, found } = keysDom();
  assert.equal(found.textContent, '');
  input.value = 'pages';
  input.oninput();
  assert.equal(found.textContent, 'Links shown: 1');
  input.value = 'zzz';
  input.oninput();
  assert.equal(found.textContent, 'Nothing matches.');
});

test('the focused skip link is drawn above the shared bar', () => {
  const z = Number(css.match(/\.skip:focus \{[^}]*z-index: (\d+)/)[1]);
  assert.ok(z > 2147483000, `the bar is at 2147483000, the link at ${z}`);
});

test('the shared bar opens the full list on the Everything page', () => {
  const bar = readFileSync(new URL('../assets/bar.js', import.meta.url), 'utf8');
  const links = [...bar.matchAll(/class="every(?:-link)?"[^>]*?carry\(HOME \+ '([^']*)'\)/g)].map((m) => m[1]);
  assert.equal(links.length, 4);
  assert.ok(links.every((path) => path === '/everything/'), links.join(', '));
});
