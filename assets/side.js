/* The Flisk side menu for sites that are not made from the portal template: one script, the same look as the menu of a portal.
   <script src="https://flisk.si/assets/bar.js" defer></script><script src="https://flisk.si/assets/side.js" defer></script>
   The list of Flisk sites is the bar's (window.fliskFamily), so this needs bar.js. A site may set its own rows before or after:
   window.fliskMenu = { rows: [{ label, href, picture, signal }] }  then  dispatchEvent(new Event('flisk:menu'))
   It takes the left edge of the page (it moves the page over, it does not cover it). Folded, it is a narrow strip of pictures. */
(function () {
  if (window.top !== window.self || document.querySelector('flisk-side')) return;
  const icon = (name) => `https://flisk.si/assets/icons/${encodeURIComponent(name)}.svg`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const webLink = (href) => { try { return ['https:', 'http:'].includes(new URL(href, location.href).protocol); } catch (e) { return false; } };
  const found = (rows, query) => rows.filter((r) => `${r.label} ${r.about || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const hostOf = (href) => new URL(href, location.href).hostname;
  const KEY = 'flisk_side_folded';
  let folded = null;
  try { folded = localStorage.getItem(KEY); } catch (e) { /* storage blocked: it starts open */ }
  let isFolded = folded === '1';
  let isDrawer = false;
  let query = '';

  const host = document.createElement('flisk-side');
  const root = host.attachShadow({ mode: 'open' });
  document.body.appendChild(host);
  const narrow = matchMedia('(max-width: 900px)');
  // The menu follows the colour of the page it is on.
  const rgb = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [255, 255, 255, 0]).map(Number);
  const isDark = rgb[3] === 0 ? matchMedia('(prefers-color-scheme: dark)').matches && getComputedStyle(document.documentElement).colorScheme.includes('dark') : rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114 < 128000;

  const style = `
    :host { --bg: ${isDark ? '#1c1c1c' : '#f1f1f1'}; --ink: ${isDark ? '#f4f4f4' : '#111'}; --dim: ${isDark ? '#a0a0a0' : '#5c5c5c'}; --wash: ${isDark ? '#2e2e2e' : '#e3e3e3'}; --line: ${isDark ? '#3a3a3a' : '#d9d9d9'};
      font: 14px/1.4 'Flisk Sans', system-ui, sans-serif; color: var(--ink); }
    nav { position: fixed; left: 0; bottom: 0; z-index: 2147482000; width: 272px; box-sizing: border-box; padding: 8px; background: var(--bg); overflow: auto; display: flex; flex-direction: column; gap: 4px; }
    nav.folded { width: 56px; align-items: center; }
    a, button { display: flex; align-items: center; gap: 10px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 0; border-radius: 10px; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; flex: none; }
    a:hover, button:hover, a[aria-current] { background: var(--wash); }
    a[aria-current] { font-weight: 600; }
    img { width: 20px; height: 20px; flex: none; }
    .name { font-size: 17px; font-weight: 700; }
    input { min-height: 36px; box-sizing: border-box; width: 100%; padding: 0 12px; border: 0; border-radius: 10px; background: var(--wash); color: inherit; font: inherit; }
    h2 { margin: 12px 10px 2px; font-size: 12px; color: var(--dim); }
    .signal { margin-left: auto; font-size: 12px; color: var(--dim); }
    .foot { margin-top: auto; }
    .open { position: fixed; left: 12px; bottom: 12px; z-index: 2147482000; width: 44px; height: 44px; justify-content: center; border-radius: 50%; background: var(--bg); box-shadow: 0 2px 10px rgb(0 0 0 / 0.3); }
    :focus-visible { outline: 2px solid #3b82f6; outline-offset: 1px; }`;

  const row = (r, small) => `<a href="${esc(webLink(r.href) ? r.href : '#')}"${r.current ? ' aria-current="page"' : ''} title="${esc(r.label)}">${r.picture ? `<img src="${icon(r.picture)}" alt="">` : ''}${small ? '' : `<span>${esc(r.label)}</span>${r.signal ? `<span class="signal">${esc(r.signal)}</span>` : ''}`}</a>`;

  function draw() {
    const family = window.fliskFamily || { portals: [], more: [] };
    const all = [...family.portals, ...family.more];
    const here = all.find((s) => hostOf(s.href) === location.hostname);
    const own = ((window.fliskMenu || {}).rows || []).map((r) => ({ ...r, current: new URL(r.href, location.href).href === location.href }));
    const asRow = (s) => ({ label: s.name, href: s.href, picture: s.picture, about: s.about, current: s === here });
    const isSmall = isFolded && !narrow.matches;
    const shown = query ? found([...own, ...all.map(asRow)], query) : null;
    const name = here ? here.name : document.title.split(/[:·|—-]/)[0].trim();
    const body = shown ? shown.map((r) => row(r)).join('') || '<h2>Nothing found</h2>'
      : `${own.map((r) => row(r, isSmall)).join('')}${isSmall ? '' : '<h2>Flisk</h2>'}${family.portals.map((s) => row(asRow(s), isSmall)).join('')}${isSmall ? '' : '<h2>More from Flisk</h2>'}${family.more.map((s) => row(asRow(s), isSmall)).join('')}`;
    const panel = `<nav class="${isSmall ? 'folded' : ''}" aria-label="Flisk menu">
      ${isSmall ? '' : `<a class="name" href="/">${here ? `<img src="${icon(here.picture)}" alt="">` : ''}${esc(name)}</a><input type="search" placeholder="Search  (Ctrl K)" aria-label="Search Flisk" value="${esc(query)}">`}
      ${body}
      <button class="foot" type="button" aria-label="${narrow.matches ? 'Close menu' : isSmall ? 'Open menu' : 'Fold menu'}">${narrow.matches ? '✕' : isSmall ? '›' : '‹ Fold'}</button></nav>`;
    const isShown = !narrow.matches || isDrawer;
    root.innerHTML = `<style>${style}</style>${isShown ? panel : '<button class="open" type="button" aria-label="Open menu">☰</button>'}`;
    place();
  }

  // Below the bar while the bar is on screen, from the top of the window once it has scrolled away.
  function place() {
    const nav = root.querySelector('nav');
    const bar = document.querySelector('flisk-bar');
    if (nav) nav.style.top = `${Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0)}px`;
    const width = narrow.matches ? 0 : isFolded ? 56 : 272;
    document.body.style.paddingLeft = width ? `${width}px` : '';
    // The bar stays across the whole top, as on a portal: the menu starts under it.
    if (bar) bar.style.marginLeft = width ? `-${width}px` : '';
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (narrow.matches) isDrawer = !isDrawer;
    else { isFolded = !isFolded; try { localStorage.setItem(KEY, isFolded ? '1' : '0'); } catch (err) { /* not kept */ } }
    query = '';
    draw();
  });
  root.addEventListener('input', (e) => {
    query = e.target.value;
    draw();
    const input = root.querySelector('input');
    input.focus();
    input.setSelectionRange(query.length, query.length);
  });
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    if (narrow.matches) isDrawer = true; else isFolded = false;
    draw();
    root.querySelector('input').focus();
  });
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  narrow.addEventListener('change', draw);
  addEventListener('flisk:family', draw);
  addEventListener('flisk:menu', draw);
  draw();
})();
