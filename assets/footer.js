---
---
/* The Flisk footer: the same category nav as the home page footer, for every Flisk site. Add it with one line:
     <script src="https://flisk.si/assets/footer.js" defer></script>
   It is built from the `bar:` menus and `sections` of _data/catalog.yml, so the footer and the bar never drift, and a
   change to the catalog here updates every site that loads it on its next load. It adds itself at the end of the page
   unless the page already has a footer.foot or a flisk-footer. It takes the colour of the page it sits on, light or
   dark, like the bar. Its styles stay in its own shadow root. */
(function () {
  if (window.top !== window.self || document.querySelector('flisk-footer, footer.foot')) return;

  const MENUS = {{ site.data.catalog.bar.menus | jsonify }};
  const SECTIONS = {{ site.data.catalog.sections | jsonify }};
  const SITE = {{ site.url | jsonify }};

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

  // Plain menus are the first row of columns; menus that share a `group` follow under one heading, as in the bar.
  const nav = el('nav', { class: 'cats', 'aria-label': 'Explore Flisk' }, []);
  let lastGroup = '';
  for (const menu of MENUS) {
    const items = (menu.items || []).map((n) => byName[n]);
    if (menu.group && menu.group !== lastGroup) nav.append(el('h2', { class: 'gh' }, [menu.group]));
    nav.append(el('div', { class: 'col' }, [el(menu.group ? 'h3' : 'h2', {}, [menu.label]), list(items)]));
    lastGroup = menu.group || '';
  }

  const host = el('flisk-footer', {}, []);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { display: block; }
    /* paint() sets these from the colour of the page; the values here are the dark ones. */
    footer { --bg: #0a0a0e; --ink: #ececf1; --line: rgba(255,255,255,0.11);
      --dim: color-mix(in srgb, var(--ink) 72%, transparent);
      margin-top: 3rem; padding: 3rem 1.25rem 2.5rem; background: var(--bg); color: var(--dim); border-top: 1px solid var(--line);
      font: 400 14px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: -0.005em; text-align: left; }
    .wrap { max-width: 1100px; margin: 0 auto; }
    .cats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.75rem 1.5rem; align-items: start; }
    h2, h3 { margin: 0 0 .5rem; font: inherit; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; }
    h2 { color: var(--ink); }
    h3 { color: var(--dim); }
    .gh { grid-column: 1 / -1; margin: .25rem 0 -.25rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
    ul { margin: 0; padding: 0; list-style: none; }
    li { margin: 0; padding: 0; }
    a { display: inline-block; padding: .2rem 0; border-radius: 3px; color: var(--dim); text-decoration: none; }
    a:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
    a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
    .end { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem 2rem; margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--line); font-size: 13px; }
    .end p { margin: 0; padding: .2rem 0; max-width: 34rem; }
    .legal { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
    @media (max-width: 700px) { .cats { grid-template-columns: repeat(2, minmax(0, 1fr)); } footer { padding-top: 2rem; } }
    @media (pointer: coarse) { a { padding: .6rem 0; } }
  </style>`;
  const footer = el('footer', {}, []);
  const wrap = el('div', { class: 'wrap' }, [nav]);
  wrap.append(el('div', { class: 'end' }, [
    el('p', {}, ['Flisk is open source. Most of what is listed here is MIT licensed and runs on your own machine.']),
    el('div', { class: 'legal' }, [
      el('a', { href: 'https://discord.gg/qMu5Xn8Kaq', target: '_blank', rel: 'noopener' }, ['Talk to a human engineer']),
      el('a', { href: 'mailto:hello@flisk.sh' }, ['hello@flisk.sh']),
      el('a', { href: SITE + '/privacy/' }, ['Privacy']),
      el('a', { href: SITE + '/terms/' }, ['Terms']),
    ]),
  ]));
  footer.append(wrap);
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
