---
---
/* The Flisk footer: the same category nav as the home page footer, for every Flisk site. Add it with one line:
     <script src="https://flisk.si/assets/footer.js" defer></script>
   It is built from the `bar:` block and `sections` of _data/catalog.yml, so the footer and the bar never drift, and a
   change to the catalog here updates every site that loads it on its next load. It adds itself at the end of the page
   unless the page already has a footer.foot or a flisk-footer. It is one framed card on a quiet band: on the left the
   name, one sentence and one button to the flagship; on the right every product in four columns; below, the legal row.
   It takes the colour of the page it sits on, light or dark, like the bar. Its styles stay in its own shadow root. */
(function () {
  if (window.top !== window.self || document.querySelector('flisk-footer, footer.foot')) return;

  const MENUS = {{ site.data.catalog.bar.menus | jsonify }};
  const SECTIONS = {{ site.data.catalog.sections | jsonify }};
  const SITE = {{ site.url | jsonify }};
  const FIRST = {{ site.data.catalog.bar.first | jsonify }};
  const FIRST_LABEL = {{ site.data.catalog.bar.first_label | default: site.data.catalog.bar.first | jsonify }};
  const FIRST_TITLE = {{ site.data.catalog.bar.first_title | jsonify }};

  // Each domain has its own contact address: pages on flisk.sh keep theirs, every other Flisk site uses flisk.si.
  const CONTACT = /(^|\.)flisk\.sh$/.test(location.hostname) ? 'hello@flisk.sh' : 'hello@flisk.si';

  const byName = {};
  for (const s of SECTIONS) for (const it of s.items || []) byName[it.name] = it;

  const el = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    for (const k of kids || []) n.append(k);
    return n;
  };
  const link = (item) => el('a', { href: item.url }, [item.name]);
  const list = (items) => el('ul', {}, items.filter(Boolean).map((it) => el('li', {}, [link(it)])));

  // Every menu of the bar is one group here, in the same order. They flow down four columns of about the same height.
  const nav = el('nav', { class: 'cats', 'aria-label': 'Explore Flisk' }, []);
  for (const menu of MENUS) {
    const items = (menu.items || []).map((n) => byName[n]);
    nav.append(el('div', { class: 'col' }, [el('h2', {}, [menu.label]), list(items)]));
  }

  // The brand block: the name, the flagship's own sentence and one button to it. On the flagship itself the button
  // leads to the list of every product instead.
  const first = byName[FIRST];
  const sameHost = (u) => { try { return new URL(u).hostname === location.hostname; } catch (e) { return false; } };
  const cta = first && !sameHost(first.url)
    ? el('a', { class: 'cta', href: first.url }, [FIRST_LABEL])
    : (sameHost(SITE) ? null : el('a', { class: 'cta', href: SITE + '/' }, ['Every Flisk product']));
  const name = () => [el('span', { class: 'sq', 'aria-hidden': 'true' }, ['>_']), el('span', { translate: 'no' }, ['flisk'])];
  const brand = el('div', { class: 'brand' }, [
    el('a', { class: 'name', href: SITE + '/', 'aria-label': 'Flisk home' }, name()),
    FIRST_TITLE ? el('p', {}, [FIRST_TITLE]) : '',
    cta || '',
  ]);

  const host = el('flisk-footer', {}, []);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { display: block; }
    /* paint() sets --bg, --ink and --line from the colour of the page; the values here are the dark ones. */
    footer { --bg: #0a0a0e; --ink: #ececf1; --line: rgba(255,255,255,0.11);
      --dim: color-mix(in srgb, var(--ink) 72%, transparent);
      --band: color-mix(in srgb, var(--ink) 4%, var(--bg));
      position: relative; overflow: hidden; margin-top: 3rem; padding: 8.5rem clamp(0.75rem, 5.5vw, 5rem) 3rem;
      background: var(--band); color: var(--dim); border-top: 1px solid var(--line);
      font: 400 14px/20px "Flisk Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: -0.005em; text-align: left; }
    /* The name once more, very large and very faint, half hidden behind the card. Decoration only. */
    .ghost { position: absolute; top: 2rem; left: 0; right: 0; margin: 0; text-align: center; white-space: nowrap; pointer-events: none; user-select: none;
      font: 450 clamp(5.5rem, 15vw, 11rem)/1 "Flisk Sans", ui-sans-serif, system-ui, sans-serif; letter-spacing: -0.016em;
      color: color-mix(in srgb, var(--ink) 7%, transparent);
      -webkit-mask-image: linear-gradient(#000 10%, transparent 75%); mask-image: linear-gradient(#000 10%, transparent 75%); }
    .card { position: relative; max-width: 1280px; margin: 0 auto; padding: 3rem; box-sizing: border-box;
      background: var(--bg); border: 1px solid var(--line); border-radius: 20px; }
    .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.1fr); gap: 3rem; align-items: start; }
    .brand p { margin: 0.6rem 0 0; max-width: 18rem; }
    .name { display: inline-flex; align-items: center; gap: 0.55rem; color: var(--ink); font-size: 18px; font-weight: 450; line-height: 28px; letter-spacing: -0.016em; }
    .sq { display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 0.4rem; background: var(--ink); color: var(--bg);
      font: 700 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0; }
    .cta { display: inline-flex; align-items: center; min-height: 42px; margin-top: 1.25rem; padding: 0 1.25rem; box-sizing: border-box; border-radius: 8px;
      background: var(--ink); color: var(--bg); font-size: 15px; font-weight: 500; transition: opacity .15s ease, transform .1s ease; }
    .cta:hover { opacity: 0.86; }
    .cta:active { transform: translateY(1px); }
    .cats { column-count: 4; column-gap: 2rem; }
    .col { break-inside: avoid; margin: 0 0 1.75rem; }
    h2 { margin: 0 0 0.25rem; color: var(--ink); font: inherit; font-weight: 600; letter-spacing: 0; text-transform: none; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { margin: 0; padding: 0; }
    a { border-radius: 4px; color: var(--dim); text-decoration: none; }
    li a, .legal a { display: inline-block; padding: 5px 0; }
    li a:hover, .legal a:hover { color: var(--ink); }
    .name:hover { color: var(--ink); }
    a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
    .end { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem 2rem; margin-top: 1.25rem; padding-top: 1.5rem;
      border-top: 1px solid var(--line); font-size: 13px; }
    .end p { margin: 0; padding: 5px 0; }
    .legal { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
    @media (max-width: 960px) { .top { grid-template-columns: 1fr; gap: 2.25rem; } .brand p { max-width: 26rem; } }
    @media (max-width: 700px) { footer { padding-top: 5.75rem; padding-bottom: 0.75rem; } .ghost { top: 1.5rem; } .card { padding: 1.5rem; border-radius: 16px; } .cats { column-count: 2; column-gap: 1.25rem; } }
    @media (pointer: coarse) { li a, .legal a { padding: 0.6rem 0; } .cta { min-height: 44px; } }
    @media (prefers-reduced-motion: reduce) { .cta { transition: none; } }
  </style>`;
  const footer = el('footer', {}, []);
  const card = el('div', { class: 'card' }, [el('div', { class: 'top' }, [brand, nav])]);
  card.append(el('div', { class: 'end' }, [
    el('p', {}, ['Flisk is open source. Most of what is listed here is MIT licensed and runs on your own machine.']),
    el('div', { class: 'legal' }, [
      el('a', { href: 'https://discord.gg/qMu5Xn8Kaq', target: '_blank', rel: 'noopener' }, ['Talk to a human engineer']),
      el('a', { href: 'mailto:' + CONTACT }, [CONTACT]),
      el('a', { href: 'https://updates.flisk.si/' }, ['Product updates']),
      el('a', { href: SITE + '/privacy/' }, ['Privacy']),
      el('a', { href: SITE + '/terms/' }, ['Terms']),
      el('a', { href: SITE + '/report/' }, ['Report content']),
    ]),
  ]));
  footer.append(el('p', { class: 'ghost', 'aria-hidden': 'true' }, ['flisk']), card);
  root.append(footer);

  // The page's own colour, light or dark: the body's background over the root's, over the browser's white. A page that paints
  // no colour but writes in light text counts as dark. The same rule as in bar.js.
  const rgb = (c) => {
    if (/^rgba?\(/.test(c)) { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; }
    const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    if (!x) return [0, 0, 0, 0];
    x.fillStyle = c; x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (f, b) => f.slice(0, 3).map((v, i) => Math.round(v * f[3] + b[i] * (1 - f[3])));
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const paint = () => {
    const layers = [document.documentElement, document.body].map((n) => rgb(getComputedStyle(n).backgroundColor)).filter((c) => c[3] > 0);
    // With no colour of its own, the page shows the browser's canvas: white, or near-black for a dark color-scheme.
    let under = [255, 255, 255];
    if (!layers.length && lum(rgb(getComputedStyle(document.body).color)) > 0.4) under = /dark/.test(getComputedStyle(document.documentElement).colorScheme) ? [18, 18, 18] : [10, 10, 14];
    const bg = layers.reduce((u, c) => over(c, u), under);
    const dark = 1.05 / (lum(bg) + 0.05) > (lum(bg) + 0.05) / 0.05; // white text reads better here than black
    footer.style.setProperty('--bg', `rgb(${bg.join(', ')})`);
    footer.style.setProperty('--ink', dark ? '#ececf1' : '#16161a');
    footer.style.setProperty('--line', dark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.1)');
  };
  // Pages change colour after the footer arrives (a late stylesheet, a theme switch, the system going dark), so paint again then.
  const follow = () => {
    let queued = false;
    const soon = () => {
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; paint(); }, 60);
      setTimeout(paint, 500);
    };
    if (window.MutationObserver) {
      const seen = new MutationObserver(soon);
      for (const n of [document.documentElement, document.body]) seen.observe(n, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'] });
    }
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    if (scheme.addEventListener) scheme.addEventListener('change', soon);
    window.addEventListener('load', soon);
  };

  const mount = () => { document.body.appendChild(host); paint(); follow(); };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
