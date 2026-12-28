/* The Flisk side menu for sites that are not made from the portal template: one script, the same look as the menu of a portal.
   It is for a site's signed-in cabinet only. A page with bar.js asks for it there, and only there:
   window.fliskMenu = { rows: [{ label, href, picture, signal }], folded: false }; dispatchEvent(new Event('flisk:menu'))
   and takes it away on sign-out with window.fliskMenu = null and the same event. A page that never asks does not load this.
   `folded` is for a cabinet with a column of its own: the menu starts as the narrow strip.
   A cabinet with its own controls at the bottom of a phone lifts the phone button: :root { --flisk-side-bottom: 84px }
   It takes the left edge of the page by widening the body's left padding. A site's own fixed or 100vw parts are not moved by that:
   they can use var(--flisk-side). So look at a cabinet before it asks. Folded, it is a narrow strip of pictures. */
(function () {
  if (window.top !== window.self || document.querySelector('flisk-side')) return;
  const icon = (name) => `https://flisk.si/assets/icons/${encodeURIComponent(name)}.svg`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const webLink = (href) => { try { return ['https:', 'http:'].includes(new URL(href, location.href).protocol); } catch (e) { return false; } };
  const found = (rows, query) => rows.filter((r) => `${r.label} ${r.about || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const hostOf = (href) => new URL(href, location.href).hostname.replace(/^www\./, '');
  const KEY = 'flisk_side_folded';
  let folded = null;
  try { folded = localStorage.getItem(KEY); } catch (e) { /* storage blocked: it starts open */ }
  const isOn = () => !!window.fliskMenu && typeof window.fliskMenu === 'object';
  // A cabinet that starts folded has a column, and often a Ctrl K, of its own: the key stays with it.
  const takesKey = () => isOn() && !window.fliskMenu.folded;
  // The person's own choice wins over the cabinet's wish to start folded.
  let isFolded = folded === null ? !!(isOn() && window.fliskMenu.folded) : folded === '1';
  let isDrawer = false;
  let query = '';

  const host = document.createElement('flisk-side');
  const root = host.attachShadow({ mode: 'open' });
  document.body.appendChild(host);
  const narrow = matchMedia('(max-width: 900px)');
  // The menu follows the colour of the page it is on: its body, else its root. Any CSS colour is read by painting one dot of it.
  const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (colour) => { ink.clearRect(0, 0, 1, 1); ink.fillStyle = 'rgba(0,0,0,0)'; ink.fillStyle = colour; ink.fillRect(0, 0, 1, 1); return ink.getImageData(0, 0, 1, 1).data; };
  const darkPage = () => {
    const rgb = [document.body, document.documentElement].map((el) => paint(getComputedStyle(el).backgroundColor)).find((c) => c[3] > 0);
    return rgb ? rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114 < 128000 : matchMedia('(prefers-color-scheme: dark)').matches && getComputedStyle(document.documentElement).colorScheme.includes('dark');
  };
  let isDark = darkPage();
  // The page keeps its own left padding, and gets the menu's width on top of it.
  const ownPadding = document.body.style.paddingLeft;
  const sitePadding = parseFloat(getComputedStyle(document.body).paddingLeft) || 0;

  const style = () => `
    :host { --bg: ${isDark ? '#1c1c1c' : '#f1f1f1'}; --ink: ${isDark ? '#f4f4f4' : '#111'}; --dim: ${isDark ? '#a0a0a0' : '#5c5c5c'}; --wash: ${isDark ? '#2e2e2e' : '#e3e3e3'}; --line: ${isDark ? '#3a3a3a' : '#d9d9d9'};
      font: 14px/1.4 'Flisk Sans', system-ui, sans-serif; color: var(--ink); }
    nav { position: fixed; left: 0; bottom: 0; z-index: 2147482000; width: 272px; box-sizing: border-box; padding: 8px; background: var(--bg); overflow: auto; display: flex; flex-direction: column; gap: 4px; }
    nav.folded { width: 56px; align-items: center; }
    a, button { display: flex; align-items: center; gap: 10px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 0; border-radius: 10px; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; flex: none; }
    a:hover, button:hover, a[aria-current] { background: var(--wash); }
    a[aria-current] { font-weight: 600; }
    img { width: 20px; height: 20px; flex: none; }
    .name { font-size: 17px; font-weight: 700; }
    .rows { display: flex; flex-direction: column; gap: 4px; }
    nav.folded .rows { align-items: center; }
    input { min-height: 36px; box-sizing: border-box; width: 100%; padding: 0 12px; border: 0; border-radius: 10px; background: var(--wash); color: inherit; font: inherit; }
    h2 { margin: 12px 10px 2px; font-size: 12px; color: var(--dim); }
    .signal { margin-left: auto; font-size: 12px; color: var(--dim); }
    .foot { margin-top: auto; }
    .open { position: fixed; left: 12px; bottom: var(--flisk-side-bottom, 12px); z-index: 2147482000; width: 44px; height: 44px; justify-content: center; border-radius: 50%; background: var(--bg); box-shadow: 0 2px 10px rgb(0 0 0 / 0.3); }
    @media (max-width: 900px) { a, button, input { min-height: 44px; } }
    :focus-visible { outline: 2px solid #3b82f6; outline-offset: 1px; }`;

  const row = (r, small) => {
    const picture = r.picture ? `<img src="${icon(r.picture)}" alt="">` : small ? `<b aria-hidden="true">${esc(String(r.label).slice(0, 1))}</b>` : '';
    const words = small ? '' : `<span>${esc(r.label)}</span>${r.signal ? `<span class="signal">${esc(r.signal)}</span>` : ''}`;
    return `<a href="${esc(r.href)}"${r.current ? ' aria-current="page"' : ''} title="${esc(r.label)}" aria-label="${esc(r.label)}">${picture}${words}</a>`;
  };

  const lists = () => {
    const family = window.fliskFamily || { portals: [], more: [] };
    const all = [...family.portals, ...family.more];
    const here = all.filter((s) => hostOf(s.href) === hostOf(location.href) && location.pathname.startsWith(new URL(s.href).pathname))
      .sort((a, b) => new URL(b.href).pathname.length - new URL(a.href).pathname.length)[0];
    const own = ((window.fliskMenu || {}).rows || []).filter((r) => r && r.label && webLink(r.href)).map((r) => ({ ...r, current: new URL(r.href, location.href).href === location.href }));
    const asRow = (s) => ({ label: s.name, href: s.href, picture: s.picture, about: s.about, current: s === here });
    return { family, all, here, own, asRow };
  };

  // Only the rows are drawn again while the menu is used, so the search field keeps its focus, its caret and an input method's word.
  function fill() {
    const list = root.querySelector('.rows');
    if (!list) return;
    const { family, all, own, asRow } = lists();
    const isSmall = isFolded && !narrow.matches;
    if (query) { list.innerHTML = found([...own, ...all.map(asRow)], query).map((r) => row(r)).join('') || '<h2>Nothing found</h2>'; return; }
    const part = (title, sites) => `${isSmall ? '' : `<h2>${title}</h2>`}${sites.map((s) => row(asRow(s), isSmall)).join('')}`;
    list.innerHTML = own.map((r) => row(r, isSmall)).join('') + part('Flisk', family.portals) + part('More from Flisk', family.more);
  }

  function draw() {
    if (!isOn()) { root.innerHTML = ''; isDrawer = false; place(); return; }
    if (folded === null && !root.querySelector('nav')) isFolded = !!window.fliskMenu.folded;
    const { here: listed } = lists();
    // A site that is in no list is named as its own bar names it, never by the title of the page that is open.
    const here = listed || window.fliskHere;
    const isSmall = isFolded && !narrow.matches;
    const name = here ? here.name : document.title.split(/\s+[|—–-]\s+|\s*[:·|]\s*/)[0].trim();
    const title = isSmall ? '' : `<a class="name" href="/">${here && here.picture ? `<img src="${icon(here.picture)}" alt="">` : ''}${esc(name)}</a><input type="search" placeholder="Search${takesKey() ? '  (Ctrl K)' : ''}" aria-label="Search Flisk" value="${esc(query)}">`;
    const word = narrow.matches ? '✕' : isSmall ? '›' : '‹ Fold';
    const label = narrow.matches ? 'Close menu' : isSmall ? 'Open menu' : 'Fold menu';
    const panel = `<nav class="${isSmall ? 'folded' : ''}" aria-label="Flisk menu">${title}<div class="rows"></div><button class="foot" type="button" aria-label="${label}">${word}</button></nav>`;
    const isShown = !narrow.matches || isDrawer;
    root.innerHTML = `<style>${style()}</style>${isShown ? panel : `<button class="open" type="button" aria-label="Open Flisk menu"><img src="${icon('flisk-cli')}" alt=""></button>`}`;
    fill();
    place();
  }

  // Below the bar while the bar is on screen, from the top of the window once it has scrolled away.
  function place() {
    const nav = root.querySelector('nav');
    const bar = document.querySelector('flisk-bar');
    if (nav) nav.style.top = `${Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0)}px`;
    const width = !isOn() || narrow.matches ? 0 : isFolded ? 56 : 272;
    // A page whose body is a column in the middle of the window already leaves room beside it: only what is missing is added.
    document.body.style.paddingLeft = ownPadding;
    const room = width ? Math.max(0, width - document.body.getBoundingClientRect().left) : 0;
    if (room) document.body.style.paddingLeft = `${room + sitePadding}px`;
    // For a site's own fixed or full-width parts, which padding does not move.
    document.documentElement.style.setProperty('--flisk-side', `${width}px`);
    // The bar stays across the whole top, as on a portal: the menu starts under it.
    if (bar) bar.style.marginLeft = room ? `-${room + sitePadding}px` : '';
  }

  const toggle = () => {
    if (narrow.matches) isDrawer = !isDrawer;
    else { isFolded = !isFolded; folded = isFolded ? '1' : '0'; try { localStorage.setItem(KEY, folded); } catch (err) { /* not kept */ } }
    query = '';
    draw();
    root.querySelector('button.foot, button.open').focus();
  };
  root.addEventListener('click', (e) => { if (e.target.closest('button')) toggle(); });
  root.addEventListener('input', (e) => { query = e.target.value; fill(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && narrow.matches && isDrawer) toggle(); });
  addEventListener('keydown', (e) => {
    if (!takesKey() || e.defaultPrevented || e.altKey || e.shiftKey || e.key?.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    if (narrow.matches) isDrawer = true; else isFolded = false;
    draw();
    root.querySelector('input').focus();
  });
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  narrow.addEventListener('change', draw);
  addEventListener('flisk:family', draw);
  // Rows that change are drawn in place; a menu that appears or goes is drawn whole.
  addEventListener('flisk:menu', () => (isOn() && root.querySelector('.rows') ? fill() : draw()));
  draw();
  // A page's own styles may land after this script, and its theme may be switched while it is open: only the colours change.
  const recolour = () => {
    if (darkPage() === isDark) return;
    isDark = !isDark;
    const sheet = root.querySelector('style');
    if (sheet) sheet.textContent = style();
  };
  addEventListener('load', recolour);
  [500, 2500].forEach((ms) => setTimeout(recolour, ms));
  const themed = new MutationObserver(() => requestAnimationFrame(recolour));
  [document.documentElement, document.body].forEach((el) => themed.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-mode', 'data-flisk-theme', 'data-astryx-theme'] }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(recolour));
  // The bar may arrive after this script, and grows with its own fonts and pictures.
  const bar = document.querySelector('flisk-bar');
  if (bar) new ResizeObserver(place).observe(bar);
  else addEventListener('load', () => { const late = document.querySelector('flisk-bar'); if (late) new ResizeObserver(place).observe(late); place(); });
})();
