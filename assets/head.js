---
---
/* The site's own header: one row under the Flisk bar with the site's name and its own links, for a site that draws none itself.
   The bar alone lists every product, so without this row a visitor sees no header of the site they are on (docs/adr/0011).
   assets/bar.js loads it on the hosts in `bar.heads` of _data/catalog.yml, and nowhere else. It stays away, and leaves again,
   when the page has a header or a side menu of its own. It takes the text colour of the page. */
(function () {
  if (window.top !== window.self || document.querySelector('flisk-head')) return;
  const HEADS = {{ site.data.catalog.bar.heads | jsonify }};
  const here = location.hostname.replace(/^www\./, '');
  const mine = HEADS.find((h) => h.host === here);
  if (!mine) return;
  const host = document.createElement('flisk-head');
  host.style.cssText = 'display:block;position:relative';

  // A row of the page's own: two links or buttons of a header or nav, right under the bar. A side menu counts too.
  const ownHeader = () => {
    // window.fliskMenu: the page asked for the side menu, which may still be on its way (assets/side.js).
    if (window.fliskMenu || document.querySelector('flisk-side, .astryx-side-nav')) return true;
    const above = [document.querySelector('flisk-bar'), host].reduce((h, e) => h + (e && e.isConnected ? e.getBoundingClientRect().height : 0), 0);
    return [...document.querySelectorAll('header a, header button, nav a, nav button')].filter((e) => {
      const r = e.getBoundingClientRect();
      return !e.closest('footer') && r.width > 1 && r.height > 1 && r.top + window.scrollY < above + 60;
    }).length > 1;
  };

  const el = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.append(...kids);
    return n;
  };
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0 1.25rem; box-sizing: border-box; min-height: 64px;
      padding: 0 clamp(1.25rem, 3.4vw, 2.75rem); color: inherit; border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
      font: 400 14px/20px "Flisk Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: -0.005em; text-align: left; }
    a { display: inline-block; padding: 12px 0; color: inherit; text-decoration: none; white-space: nowrap; border-radius: 4px; }
    .name { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
    nav { display: flex; flex-wrap: wrap; gap: 0 1.375rem; }
    nav a:hover { box-shadow: inset 0 -2px 0 currentColor; }
    a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  </style>`;
  root.append(el('header', {}, [
    el('a', { class: 'name', href: '/', translate: 'no' }, [mine.name]),
    el('nav', { 'aria-label': mine.name }, mine.links.map((l) => el('a', { href: l.url }, [l.label]))),
  ]));

  const place = () => {
    if (ownHeader()) { host.remove(); return; }
    if (host.isConnected) return;
    const bar = document.querySelector('flisk-bar');
    if (bar) bar.after(host); else document.body.prepend(host);
  };
  const start = () => {
    place();
    // A page that draws its own header or side menu later wins.
    window.addEventListener('load', place);
    window.addEventListener('flisk:menu', place);
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
