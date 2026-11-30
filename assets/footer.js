---
---
/* The Flisk footer: the same category nav as the home page footer, for every Flisk site. Add it with one line:
     <script src="https://flisk.si/assets/footer.js" defer></script>
   It is built from the `bar:` menus and `sections` of _data/catalog.yml, so the footer and the bar never drift, and a
   change to the catalog here updates every site that loads it on its next load. It adds itself at the end of the page
   unless the page already has a footer.foot or a flisk-footer. Its styles stay in its own shadow root. */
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

  // Plain menus are columns of their own; menus that share a `group` sit under one Build column, as in the bar.
  const nav = el('nav', { class: 'cats', 'aria-label': 'Explore Flisk' }, []);
  let build = null, buildSubs = null, lastGroup = '';
  for (const menu of MENUS) {
    const items = (menu.items || []).map((n) => byName[n]);
    if (menu.group) {
      if (menu.group !== lastGroup) {
        buildSubs = el('div', { class: 'subs' }, []);
        build = el('div', { class: 'col wide' }, [el('h2', {}, [menu.group]), buildSubs]);
        nav.append(build);
      }
      buildSubs.append(el('div', { class: 'sub' }, [el('h3', {}, [menu.label]), list(items)]));
    } else {
      nav.append(el('div', { class: 'col' }, [el('h2', {}, [menu.label]), list(items)]));
    }
    lastGroup = menu.group || '';
  }

  const host = el('flisk-footer', {}, []);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { display: block; }
    footer { margin-top: 3rem; padding: 2rem 1.25rem 3rem; background: #0a0a0e; color: #9a9aa8;
      font: 14px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; border-top: 1px solid #22222c; }
    .cats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem 2rem;
      max-width: 1100px; margin: 0 auto 2rem; }
    .col h2 { margin: 0 0 .6rem; color: #fff; font-size: .95rem; font-weight: 500; }
    .wide { grid-column: 1 / -1; }
    .subs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem 2rem; }
    @media (max-width: 700px) { .cats, .subs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .sub h3 { margin: .4rem 0; color: #9a9aa8; font-size: .7rem; font-weight: 500; letter-spacing: .08em; text-transform: uppercase; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { margin: 0 0 .35rem; }
    a { color: #9a9aa8; text-decoration: none; }
    a:hover { color: #22c55e; }
    p { max-width: 1100px; margin: 0 auto .5rem; }
    .legal a { margin-right: 1.25rem; }
  </style>`;
  const wrap = el('footer', {}, []);
  wrap.append(nav);
  wrap.append(el('p', {}, ['Flisk is open source. Most of what is listed here is MIT licensed and runs on your own machine.']));
  const legal = el('p', { class: 'legal' }, [
    el('a', { href: 'mailto:hello@flisk.sh' }, ['hello@flisk.sh']),
    el('a', { href: SITE + '/privacy/' }, ['Privacy']),
    el('a', { href: SITE + '/terms/' }, ['Terms']),
  ]);
  wrap.append(legal);
  root.append(wrap);

  const mount = () => document.body.appendChild(host);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
