// Opens real Flisk sites in Chrome and checks the shared header bar, product map and footer on them.
//   node scripts/bar-live-test.mjs --swap _site/assets   test a build: its bar.js, bar-map.js and footer.js replace the live ones
//   node scripts/bar-live-test.mjs                       test what is live now
// Writes <out>/results.json, <out>/summary.md and a picture per page. Exits 1 when a check fails.
// A site that answers with a bot check (Cloudflare "Just a moment...") is skipped, not failed, but at least four sites must run.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SWAP = arg('--swap', '');
const OUT = arg('--out', 'bar-live-out');
const require = createRequire(`${process.cwd()}/`);
const { chromium } = require('playwright-core');
mkdirSync(OUT, { recursive: true });

const ONLY = arg('--only', '');
const ALL = ['https://control.flisk.si/', 'https://pages.flisk.si/', 'https://chat.flisk.si/', 'https://founder.flisk.si/', 'https://grow.flisk.si/', 'https://flisk.sh/', 'https://flisk.si/',
  // Sites that name no product in their tag, so their card comes from the catalog (docs/adr/0003).
  'https://ship.flisk.si/', 'https://account.flisk.si/', 'https://connectors.flisk.si/', 'https://mail-score.flisk.si/'];
const SITES = ALL.filter((u) => !ONLY || u.includes(ONLY));
const SIZES = [[1440, 900, 'light'], [1440, 900, 'dark'], [1024, 768, 'dark'], [768, 1024, 'light'], [375, 812, 'light'], [375, 812, 'dark'], [320, 740, 'light']];
const FILES = ['bar.js', 'bar-map.js', 'footer.js'];
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);

const browser = await chromium.launch({ executablePath: CHROME, args: ['--disable-features=MacAppCodeSignClone', '--disable-3d-apis'] });
const rows = [], fails = [], warns = [], skipped = new Set(), links = new Set();
const fail = (where, what) => fails.push(`${where}: ${what}`);

async function open(url, w, h, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' }); // heavy page animations and 3D starve the checks
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  const errors = [];
  p.on('pageerror', (e) => { if (/bar(-map)?\.js|footer\.js|flisk-(bar|footer)/.test(`${e.stack || e.message}`)) errors.push(e.message); });
  p.on('console', (m) => { if (m.type() === 'error' && /flisk\.si\/assets\//.test(m.text())) errors.push(m.text().slice(0, 200)); });
  // Test visits are not counted by the sites' analytics.
  await p.route(/flisk\.sh\/a\.js|analytics\.flisk\.si/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  if (SWAP) for (const f of FILES) {
    if (!existsSync(`${SWAP}/${f}`)) continue;
    await p.route(new RegExp(`^https://flisk\\.si/assets/${f.replace('.', '\\.')}(\\?.*)?$`), (r) => r.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' }, body: readFileSync(`${SWAP}/${f}`) }));
  }
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await p.waitForLoadState('load', { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(1200);
  return { ctx, p, errors };
}
// Runs a check inside the bar. Plain functions, not code strings: the sites forbid eval in their security headers.
// fn gets the <flisk-bar> element; its parts are in fn's first argument's shadowRoot.
const inBar = (p, fn, arg) => p.locator('flisk-bar').first().evaluate(fn, arg);

// Two sites at a time; the sizes of one site run one after another.
const queue = [...SITES];
await Promise.all([0, 1].map(async () => { for (let url; (url = queue.shift());) await site(url); }));
async function site(url) {
  const host = new URL(url).hostname;
  for (const [w, h, scheme] of SIZES) {
    if (skipped.has(host)) break;
    const name = `${host}-${w}-${scheme}`;
    let page; const t0 = Date.now();
    try {
      page = await open(url, w, h, scheme);
      const { p, errors } = page;
      if (/^Just a moment/.test(await p.title())) { skipped.add(host); break; }
      const info = await p.evaluate(() => {
        const bar = document.querySelector('flisk-bar'), nav = bar && bar.shadowRoot.querySelector('nav'), de = document.documentElement;
        const edge = nav ? nav.getBoundingClientRect().right : 0;
        const over = nav ? [...nav.querySelectorAll('a, button')].filter((e) => !e.closest('.panel, .peek, [hidden]') && e.getBoundingClientRect().width && e.getBoundingClientRect().right > edge + 0.5).length : 0;
        // The width without the shared header and footer tells their overflow from the page's own.
        const sw = de.scrollWidth, shared = [...document.querySelectorAll('flisk-bar, flisk-footer')], was = shared.map((e) => e.style.display);
        shared.forEach((e) => { e.style.display = 'none'; });
        const own = de.scrollWidth;
        shared.forEach((e, i) => { e.style.display = was[i]; });
        return { own, bars: document.querySelectorAll('flisk-bar').length, feet: document.querySelectorAll('flisk-footer').length, card: (nav && nav.querySelector('.card .pn') || {}).textContent || '', barH: bar ? Math.round(bar.getBoundingClientRect().height) : 0, sw, vw: de.clientWidth, over };
      });
      const row = { name, ...info, checks: [] };
      if (info.bars !== 1) fail(name, `${info.bars} header bars`);
      if (!info.card) fail(name, 'the bar does not show the product name');
      if (![41, 65].includes(info.barH)) fail(name, `bar is ${info.barH}px high`);
      // At 320px a page's own wide content is its repository's to fix: here it only warns, and the shared parts still fail.
      if (info.sw > info.vw) {
        const what = `page scrolls sideways (${info.sw}px in a ${info.vw}px window)`;
        if (w === 320 && info.sw <= info.own) warns.push(`${name}: ${what}, also without the header and footer`); else fail(name, what);
      }
      if (info.over) fail(name, `${info.over} bar controls run past the right edge`);
      // The list: opens, finds "maps", Escape clears the search, Escape again closes it and gives focus back.
      if (w === 1440 || w === 375) {
        // A keyboard visitor has pressed keys by the time focus is here. Without one, a page that readies its own box on open
        // (Chat does, for 2.5 s) can take the focus back between the next two lines.
        await p.keyboard.press('Shift');
        await inBar(p, (h) => [...h.shadowRoot.querySelectorAll('.all-menu > button')].find((x) => x.offsetParent).focus());
        await p.keyboard.press('Enter'); await p.waitForTimeout(250);
        const list = await inBar(p, (h) => {
          const r = h.shadowRoot, b = [...r.querySelectorAll('.all-menu > button')].find((x) => x.offsetParent);
          const panel = r.getElementById(b.getAttribute('aria-controls')), box = panel.getBoundingClientRect();
          return { id: panel.id, open: !panel.hidden, inside: box.left >= 0 && box.right <= innerWidth + 0.5, search: !!panel.querySelector('.find input') };
        });
        if (!list.open) fail(name, 'the product list does not open');
        else if (!list.inside) fail(name, 'the product list runs past the window');
        if (list.search) {
          await inBar(p, (h, id) => h.shadowRoot.querySelector(`#${id} .find input`).focus(), list.id);
          await p.keyboard.type('maps'); await p.waitForTimeout(250);
          // A page with type-anywhere shortcuts can pull focus out of the bar. That is the page's bug, so it warns, not fails.
          const kept = await inBar(p, (h) => h.shadowRoot.activeElement && h.shadowRoot.activeElement.tagName === 'INPUT');
          if (!kept) warns.push(`${name}: typing in the bar's search moves focus out to the page`);
          const found = await inBar(p, (h, id) => [...h.shadowRoot.querySelectorAll(`#${id} .item`)].filter((x) => x.offsetParent).length, list.id);
          if (!found) fail(name, 'searching the list for "maps" finds nothing');
          await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
          const back = await inBar(p, (h, id) => { const r = h.shadowRoot; return { closed: r.getElementById(id).hidden, focus: r.activeElement && r.activeElement.getAttribute('aria-controls') }; }, list.id);
          if (!back.closed) fail(name, 'Escape does not close the product list');
          else if (kept && back.focus !== list.id) fail(name, 'Escape does not give focus back to the list button');
        }
        row.checks.push('list');
      }
      // The map: shown on windows 760px and wider, loads on first touch of the bar, opens with every product linked.
      const hasMap = await inBar(p, (h) => { const m = h.shadowRoot.querySelector('.map-menu'); return !!m && getComputedStyle(m).display !== 'none'; });
      if (w >= 760 && !hasMap) fail(name, 'no map icon');
      if (w < 760 && hasMap) fail(name, 'map icon shown on a narrow window');
      if (hasMap && w >= 1024) {
        await p.hover('flisk-bar >> .map-menu > button'); await p.waitForTimeout(2500);
        const map = await inBar(p, (h) => {
          const panel = h.shadowRoot.getElementById('mmap');
          return { open: !panel.hidden, loaded: panel.classList.contains('fmp'), products: panel.querySelectorAll('a.fm-a').length, hrefs: [...panel.querySelectorAll('a[href]')].map((a) => new URL(a.getAttribute('href'), location.href).href) };
        });
        if (!map.open) fail(name, 'the map does not open on hover');
        else if (!map.loaded) fail(name, 'the map script did not load');
        else if (map.products < 30) fail(name, `the map has only ${map.products} products`);
        map.hrefs.forEach((u) => links.add(u.split('?')[0]));
        row.checks.push('map');
      }
      if (info.feet === 1) {
        const hrefs = await p.evaluate(() => { const f = document.querySelector('flisk-footer'); return [...(f.shadowRoot || f).querySelectorAll('a[href]')].map((a) => a.href); });
        hrefs.forEach((u) => links.add(u.split('?')[0]));
      }
      if (errors.length) fail(name, `console errors from the bar or footer: ${errors[0]}`);
      await p.screenshot({ path: `${OUT}/${name}.png` });
      rows.push(row);
      console.log(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    } catch (e) {
      fail(name, `could not test: ${e.message.split('\n')[0]}`);
    } finally {
      if (page) await page.ctx.close();
    }
  }
}

// Every link in the map and footer answers. A bot check (403 from Cloudflare) counts as a warning only.
for (const u of [...links].filter((x) => /^https?:/.test(x))) {
  let code = 0;
  for (let i = 0; i < 2 && !(code >= 200 && code < 400); i++) {
    try { const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (flisk-bar-live-test)' }, signal: AbortSignal.timeout(15000) }); code = r.status; if (code === 403 && /cloudflare/i.test(r.headers.get('server') || '')) { code = -403; break; } } catch { code = 0; }
  }
  if (code === -403) warns.push(`${u} answers with a bot check`);
  else if (!(code >= 200 && code < 400)) fail('links', `${u} answers ${code || 'nothing'}`);
}
await browser.close();

const ran = SITES.map((u) => new URL(u).hostname).filter((hst) => !skipped.has(hst));
if (ran.length < Math.min(4, SITES.length)) fail('sites', `only ${ran.length} sites could be tested (bot checks on ${[...skipped].join(', ')})`);
const md = [
  `## Shared header and footer on live sites${SWAP ? ' (this build swapped in)' : ' (live files)'}`,
  '',
  fails.length ? `**${fails.length} failed**` : `**All checks passed** on ${rows.length} pages.`,
  '',
  `Sites: ${ran.join(', ')}${skipped.size ? `. Skipped (bot check): ${[...skipped].join(', ')}` : ''}. Sizes: ${SIZES.map((s) => `${s[0]} ${s[2]}`).join(', ')}. Links checked: ${links.size}.`,
  '',
  ...fails.map((f) => `- ❌ ${f}`),
  ...warns.map((x) => `- ⚠️ ${x}`),
].join('\n');
writeFileSync(`${OUT}/summary.md`, `${md}\n`);
writeFileSync(`${OUT}/results.json`, JSON.stringify({ swap: !!SWAP, pages: rows, fails, warns, skipped: [...skipped], links: links.size }, null, 1));
console.log(md);
process.exit(fails.length ? 1 : 0);
