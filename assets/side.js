/* The Flisk side menu for sites that are not made from the portal template: one script, the same look as the menu of a portal
   (flisk-sh/portal-template, kit/Menu.tsx and its ADR 0010). Docs: docs/adr/0008-the-side-menu-shows-the-cabinet.md.
   It is for a site's signed-in cabinet only. A page with bar.js asks for it there, and only there:
   window.fliskMenu = {
     rows: [{ label, href, picture, signal, tone, current }],     the site's own screens; `picture` is a file of assets/icons
     foot: [{ label, href, picture }],                            quieter rows above "More from Flisk"
     scope: { label, name, about, items: [{ name, href, about, tone }], create: { label, href }, all: { label, href } },
     alert: { title, about, action, href },                       the one thing that waits for the person
     account: { name, switchTo, signOut },                        two addresses. A site the bar signs out (ACCOUNT in bar.js) leaves it out
     folded: false, key: true                                     key: false leaves Ctrl K to the site
   }; dispatchEvent(new Event('flisk:menu'))
   The menu adds the Usage row (platform.flisk.si/usage) itself, unless a row is already called Usage.
   Everything is optional, and only what is true is given: `tone` is good, warn or bad. The same event again shows new answers.
   window.fliskMenu = null and the event take the menu away on sign-out. A page that never asks does not load this.
   While the menu stands beside the page, <html data-flisk-side="column">: a cabinet hides a column of its own with that, so the
   column is still there on a phone and when this script does not load.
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
  const USAGE = { label: 'Usage', href: 'https://platform.flisk.si/usage', picture: 'usage' };
  const KEY = 'flisk_side_folded';
  let folded = null;
  try { folded = localStorage.getItem(KEY); } catch (e) { /* storage blocked: it starts open */ }
  const isOn = () => !!window.fliskMenu && typeof window.fliskMenu === 'object';
  // A cabinet that starts folded has a column, and often a Ctrl K, of its own: the key stays with it.
  const takesKey = () => isOn() && !window.fliskMenu.folded && window.fliskMenu.key !== false;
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

  const WIDTH = 272, RAIL = 64, ROW = 6;
  const day = (light, dark) => (isDark ? dark : light);
  const style = () => `
    :host { --bg: ${day('#fafaf8', '#0d0e10')}; --card: ${day('#fff', '#141518')}; --lit: ${day('#e9e9e6', '#1c1e22')}; --line: ${day('#0000001a', '#ffffff17')}; --ink: ${day('#111', '#f4f4f4')}; --dim: ${day('#5c5c5c', '#a0a0a0')};
      --accent: ${day('#2d5a96', '#97b2d8')}; --press: ${day('#2d5a96', '#4e7bbc')}; --good: ${day('#137a45', '#2fbf75')}; --warn: ${day('#8a5000', '#f5a623')}; --bad: ${day('#c22b31', '#ff6369')};
      font: 14px/1.4 'Flisk Sans', system-ui, sans-serif; color: var(--ink); color-scheme: ${day('light', 'dark')}; }
    nav { position: fixed; left: 0; bottom: 0; z-index: 2147482000; width: ${WIDTH}px; box-sizing: border-box; padding: 12px; background: var(--bg); border-right: 1px solid var(--line); overflow: auto; display: flex; flex-direction: column; gap: 8px; }
    nav.folded { width: ${RAIL}px; padding: 12px 10px; align-items: center; }
    a, button { display: flex; align-items: center; gap: 12px; min-height: 40px; min-width: 0; box-sizing: border-box; padding: 0 10px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; text-align: left; text-decoration: none; cursor: pointer; flex: none; }
    a:hover, button:hover, a[aria-current] { background: var(--lit); }
    .rows a[aria-current] { font-weight: 600; box-shadow: inset 3px 0 0 var(--accent); }
    img { width: 22px; height: 22px; flex: none; }
    svg { flex: none; color: var(--dim); }
    .words { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .head { display: flex; align-items: center; gap: 4px; }
    .name { font-size: 15px; font-weight: 700; }
    .head .name { margin-right: auto; }
    .square { width: 40px; padding: 0; justify-content: center; position: relative; }
    .body, .rows, .quiet { display: flex; flex-direction: column; gap: 2px; }
    .body { flex: 1 0 auto; gap: 8px; }
    nav.folded .body, nav.folded .rows, nav.folded .quiet { align-items: center; }
    .search { position: relative; display: flex; align-items: center; }
    .search svg { position: absolute; left: 12px; }
    .search kbd { position: absolute; right: 12px; font: 12px/1 inherit; font-family: inherit; color: var(--dim); }
    input { min-height: 40px; box-sizing: border-box; width: 100%; padding: 0 58px 0 38px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); color: inherit; font: inherit; }
    input:not(:placeholder-shown) + kbd { display: none; }
    input::placeholder { color: var(--dim); opacity: 1; }
    input::-webkit-search-cancel-button { display: none; }
    .scope { width: 100%; min-height: 56px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); }
    .me { width: 100%; }
    .scope > svg, .me > svg { margin-left: auto; }
    .two { display: grid; min-width: 0; }
    .two b { font-weight: 650; }
    .two small { font-size: 12px; color: var(--dim); }
    .tile, .face { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 9px; color: #14181f; font-weight: 800; }
    .face { width: 28px; height: 28px; border-radius: 50%; background: var(--press); color: #fff; font-size: 12px; font-weight: 700; }
    .signal { margin-left: auto; padding-left: 8px; font-size: 12px; font-weight: 500; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--dim); }
    .signal[data-tone='good'] { color: var(--good); } .signal[data-tone='warn'] { color: var(--warn); } .signal[data-tone='bad'] { color: var(--bad); font-weight: 700; }
    .dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--dim); }
    .dot[data-tone='good'] { background: var(--good); } .dot[data-tone='warn'] { background: var(--warn); } .dot[data-tone='bad'] { background: var(--bad); }
    .square .dot { position: absolute; top: 6px; right: 6px; }
    .alert { display: grid; gap: 8px; margin: 4px 0; padding: 12px; border-radius: 12px; background: var(--card); box-shadow: inset 3px 0 0 var(--bad), 0 0 0 1px var(--line); overflow-wrap: anywhere; }
    .alert p { margin: 0; font-size: 12px; color: var(--dim); }
    .alert a { justify-self: start; min-height: 34px; padding: 0 14px; background: var(--press); color: #fff; font-weight: 600; }
    .end { margin-top: auto; padding-top: 8px; border-top: 1px solid var(--line); display: grid; gap: 4px; }
    nav.folded .end { justify-items: center; }
    .quiet a { min-height: 36px; color: var(--dim); }
    h2 { margin: 6px 10px 0; font-size: 12px; font-weight: 500; color: var(--dim); }
    .more { display: flex; justify-content: space-between; }
    .more a { width: 38px; padding: 0; justify-content: center; }
    .more img { width: 26px; height: 26px; }
    [popover] { position: fixed; inset: auto; margin: 0; width: 290px; max-width: calc(100vw - 24px); max-height: 60vh; overflow: auto; box-sizing: border-box; padding: 6px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--ink); box-shadow: 0 12px 40px rgb(0 0 0 / 0.35); }
    [popover] a, [popover] button { width: 100%; padding-block: 6px; }
    [popover] hr { border: 0; border-top: 1px solid var(--line); margin: 6px 0; }
    .open { position: fixed; left: 12px; bottom: var(--flisk-side-bottom, 12px); z-index: 2147482000; width: 44px; height: 44px; justify-content: center; border-radius: 50%; background: var(--bg); box-shadow: 0 2px 10px rgb(0 0 0 / 0.3); }
    @media (max-width: 900px) { a, button, input, .quiet a, .alert a { min-height: 44px; } }
    :focus-visible { outline: 2px solid #3b82f6; outline-offset: 1px; }`;

  const LINES = { search: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>', fold: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M6 3v10"/>', pick: '<path d="m5.5 6 2.5-2.5L10.5 6M5.5 10 8 12.5 10.5 10"/>', close: '<path d="m4 4 8 8M12 4l-8 8"/>' };
  const line = (name) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINES[name]}</svg>`;
  const toneOf = (t) => (['good', 'warn', 'bad'].includes(t) ? t : '');
  const dot = (tone) => `<i class="dot" data-tone="${toneOf(tone)}"></i>`;
  // The same name always has the same colour, here and in a portal (kit/Show.tsx, colorOf).
  const COLOURS = ['#8fc4ff', '#7fdceb', '#93db9c', '#ffa983', '#ffa6c9', '#c9b1ff', '#7fdcc4', '#ffd766'];
  const tile = (name) => `<span class="tile" style="background:${COLOURS[[...name].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 0) % COLOURS.length]}" aria-hidden="true">${esc([...name.split('/').pop()][0].toUpperCase())}</span>`;
  const row = (r, small) => {
    const picture = r.picture ? `<img src="${icon(r.picture)}" alt="">` : small ? `<b aria-hidden="true">${esc(String(r.label).slice(0, 1))}</b>` : '';
    const signal = r.signal === undefined || r.signal === null || r.signal === '' ? '' : String(r.signal);
    const words = small ? (r.tone === 'bad' ? dot('bad') : '') : `<span class="words">${esc(r.label)}</span>${signal ? `<span class="signal" data-tone="${toneOf(r.tone)}">${esc(signal)}</span>` : ''}`;
    const said = signal ? `${r.label}: ${signal}` : r.label;
    return `<a${small ? ' class="square"' : ''} href="${esc(r.href)}"${r.current ? ' aria-current="page"' : ''} title="${esc(small ? said : r.label)}" aria-label="${esc(said)}">${picture}${words}</a>`;
  };

  const lists = () => {
    const family = window.fliskFamily || { portals: [], more: [] };
    const all = [...family.portals, ...family.more];
    const here = all.filter((s) => hostOf(s.href) === hostOf(location.href) && location.pathname.startsWith(new URL(s.href).pathname))
      .sort((a, b) => new URL(b.href).pathname.length - new URL(a.href).pathname.length)[0];
    const menu = window.fliskMenu || {};
    const rowsOf = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => r && r.label && webLink(r.href)).map((r) => ({ ...r, current: r.current ?? new URL(r.href, location.href).href === location.href }));
    const asRow = (s) => ({ label: s.name, href: s.href, picture: s.picture, about: s.about, current: s === here });
    // Usage counts the whole account, so every cabinet has the row and no site writes it. A site with a Usage page of its own keeps that one.
    const own = rowsOf(menu.rows), foot = rowsOf(menu.foot);
    if (![...own, ...foot].some((r) => r.label === USAGE.label)) foot.unshift(...rowsOf([USAGE]));
    return { family, all, here, menu, own, foot, asRow };
  };

  const scopeOf = (scope) => (scope && scope.name ? { ...scope, items: (Array.isArray(scope.items) ? scope.items : []).filter((i) => i && i.name && webLink(i.href)) } : null);
  const accountOf = () => { const a = window.fliskMenu.account || window.fliskAccount; return a && a.name ? { ...a, name: String(a.name) } : null; };
  const links = (list) => list.filter((l) => l && l.label && l.href && webLink(l.href)).map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('');
  // The menus that open over the page: the sites of Flisk, the list of projects, the account. The browser closes them itself.
  const layer = (id, label, html) => `<div popover id="${id}" role="group" aria-label="${esc(label)}">${html}</div>`;
  const scopePart = (scope, small) => {
    const about = scope.about ? `<small class="words">${esc(scope.about)}</small>` : '';
    const items = scope.items.map((i) => `<a href="${esc(i.href)}"${i.name === scope.name ? ' aria-current="true"' : ''}>${dot(i.tone)}<span class="two"><b class="words">${esc(i.name)}</b>${i.about ? `<small class="words">${esc(i.about)}</small>` : ''}</span></a>`).join('');
    const ends = links([scope.create, scope.all]);
    return `<button type="button" class="${small ? 'square' : 'scope'}" popovertarget="scope" aria-label="${esc(`${scope.label || 'Project'}: ${scope.name}`)}" title="${esc(scope.name)}">${tile(scope.name)}${small ? '' : `<span class="two"><b class="words">${esc(scope.name)}</b>${about}</span>${line('pick')}`}</button>${layer('scope', scope.label || 'Project', `${items}${items && ends ? '<hr>' : ''}${ends}`)}`;
  };
  const alertPart = (alert) => `<div class="alert" role="status"><b>${esc(alert.title)}</b>${alert.about ? `<p>${esc(alert.about)}</p>` : ''}${alert.href && webLink(alert.href) ? `<a href="${esc(alert.href)}">${esc(alert.action || 'See it')}</a>` : ''}</div>`;
  const accountPart = (account, small) => {
    const ways = links([{ label: 'Your Flisk Account', href: 'https://account.flisk.si/' }, { label: 'Switch account', href: account.switchTo }]);
    const out = typeof account.signOut === 'function' ? '<button type="button" class="out">Sign out</button>' : links([{ label: 'Sign out', href: account.signOut }]);
    return `<button type="button" class="${small ? 'square' : 'me'}" popovertarget="account" aria-label="${esc(`Account: ${account.name}`)}"><span class="face" aria-hidden="true">${esc([...account.name].slice(0, 2).join('').toUpperCase())}</span>${small ? '' : `<span class="words">${esc(account.name)}</span>${line('pick')}`}</button>${layer('account', 'Account', `${ways}${out ? `<hr>${out}` : ''}`)}`;
  };

  // Only the part under the search field is drawn again while the menu is used, so the field keeps its focus, its caret and an input
  // method's word. The same answers twice change nothing, so a list that is open stays open.
  let drawn = '';
  function fill() {
    const body = root.querySelector('.body');
    if (!body) return;
    const { family, all, here, menu, own, foot, asRow } = lists();
    const isSmall = isFolded && !narrow.matches;
    const others = family.more.filter((s) => s !== here);
    const more = others.length > ROW ? [...others.slice(0, ROW - 1), ...others.slice(-1)] : others;
    const scope = scopeOf(menu.scope);
    const account = accountOf();
    const html = query
      ? `<div class="rows">${found([...own, ...foot, ...all.map((s) => ({ ...asRow(s), current: false }))], query).map((r) => row(r)).join('') || '<h2>Nothing found</h2>'}</div>`
      : `${scope ? `<div>${scopePart({ ...scope, name: String(scope.name) }, isSmall)}</div>` : ''}<div class="rows">${own.map((r) => row(r, isSmall)).join('')}</div>${menu.alert && menu.alert.title && !isSmall ? alertPart(menu.alert) : ''}
        <div class="end"><div class="quiet">${foot.map((r) => row(r, isSmall)).join('')}</div>${isSmall || !more.length ? '' : `<h2>More from Flisk</h2><div class="more">${more.map((s) => row(asRow(s), true)).join('')}</div>`}${account ? `<div>${accountPart(account, isSmall)}</div>` : ''}</div>`;
    if (html === drawn && body.firstChild) return;
    drawn = html;
    body.innerHTML = html;
  }

  function draw() {
    if (!isOn()) { root.innerHTML = ''; isDrawer = false; place(); return; }
    if (folded === null && !root.querySelector('nav')) isFolded = !!window.fliskMenu.folded;
    const { here: listed, family } = lists();
    // A site that is in no list is named as its own bar names it, never by the title of the page that is open.
    const here = listed || window.fliskHere;
    const isSmall = isFolded && !narrow.matches;
    const name = here ? here.name : document.title.split(/\s+[|—–-]\s+|\s*[:·|]\s*/)[0].trim();
    const label = narrow.matches ? 'Close menu' : isSmall ? 'Open menu' : 'Fold menu';
    const fold = `<button class="fold square" type="button" aria-label="${label}" title="${label}">${line(narrow.matches ? 'close' : 'fold')}</button>`;
    const portals = family.portals.map((s) => `<a href="${esc(s.href)}">${s.picture ? `<img src="${icon(s.picture)}" alt="">` : ''}<span class="two"><b class="words">${esc(s.name)}</b><small class="words">${esc(s.about || '')}</small></span></a>`).join('');
    const title = isSmall ? '' : `<button type="button" class="name" popovertarget="sites" aria-label="${esc(name)}: other parts of Flisk">${here && here.picture ? `<img src="${icon(here.picture)}" alt="">` : ''}<span class="words">${esc(name)}</span>${line('pick')}</button>${layer('sites', 'Flisk', `<a href="/">Home of ${esc(name)}</a><hr>${portals}`)}`;
    const key = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
    const search = isSmall ? `<button class="seek square" type="button" aria-label="Search" title="Search">${line('search')}</button>`
      : `<div class="search">${line('search')}<input type="search" placeholder="Search or jump to" aria-label="Search or jump to" value="${esc(query)}">${takesKey() && !narrow.matches ? `<kbd aria-hidden="true">${key}</kbd>` : ''}</div>`;
    const panel = `<nav class="${isSmall ? 'folded' : ''}" aria-label="Flisk menu"><div class="head">${title}${fold}</div>${search}<div class="body"></div></nav>`;
    const isShown = !narrow.matches || isDrawer;
    root.innerHTML = `<style>${style()}</style>${isShown ? panel : `<button class="open" type="button" aria-label="Open Flisk menu"><img src="${icon((here && here.picture) || 'flisk-cli')}" alt=""></button>`}`;
    fill();
    place();
  }

  // Below the bar while the bar is on screen, from the top of the window once it has scrolled away.
  function place() {
    const nav = root.querySelector('nav');
    const bar = document.querySelector('flisk-bar');
    const width = !isOn() || narrow.matches ? 0 : isFolded ? RAIL : WIDTH;
    // A page whose body is a column in the middle of the window already leaves room beside it: only what is missing is added.
    document.body.style.paddingLeft = ownPadding;
    const room = width ? Math.max(0, width - document.body.getBoundingClientRect().left) : 0;
    if (room) document.body.style.paddingLeft = `${room + sitePadding}px`;
    if (width) document.documentElement.setAttribute('data-flisk-side', 'column'); else document.documentElement.removeAttribute('data-flisk-side');
    // For a site's own fixed or full-width parts, which padding does not move.
    document.documentElement.style.setProperty('--flisk-side', `${width}px`);
    // The bar stays across the whole top, as on a portal: the menu starts under it.
    if (bar) bar.style.marginLeft = room ? `-${room + sitePadding}px` : '';
    // On a page that is a narrow column, the bar is no wider than it: then there is nothing over the menu.
    const over = bar && bar.getBoundingClientRect();
    if (nav) nav.style.top = `${over && over.left < (width || innerWidth) ? Math.max(0, over.bottom) : 0}px`;
  }

  const toggle = () => {
    if (narrow.matches) isDrawer = !isDrawer;
    else { isFolded = !isFolded; folded = isFolded ? '1' : '0'; try { localStorage.setItem(KEY, folded); } catch (err) { /* not kept */ } }
    query = '';
    draw();
    root.querySelector('button.fold, button.open').focus();
  };
  const seek = () => {
    if (narrow.matches) isDrawer = true; else isFolded = false;
    draw();
    root.querySelector('input').focus();
  };
  root.addEventListener('click', (e) => {
    if (e.target.closest('.fold, .open')) toggle(); else if (e.target.closest('.seek')) seek(); else if (e.target.closest('.out')) accountOf()?.signOut();
    // A row may lead to a place on this same page: then the drawer of a phone gets out of its way.
    else if (narrow.matches && isDrawer && e.target.closest('a')) toggle();
  });
  // A menu opens under the button it belongs to, or over it where there is more room.
  root.addEventListener('toggle', (e) => {
    if (e.newState !== 'open') return;
    const button = root.querySelector(`[popovertarget="${e.target.id}"]`).getBoundingClientRect();
    const isLow = button.top > innerHeight / 2;
    e.target.style.left = `${button.left}px`;
    e.target.style.top = isLow ? 'auto' : `${button.bottom + 4}px`;
    e.target.style.bottom = isLow ? `${innerHeight - button.top + 4}px` : 'auto';
  }, true);
  root.addEventListener('input', (e) => { query = e.target.value; fill(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && narrow.matches && isDrawer) toggle(); });
  addEventListener('keydown', (e) => {
    if (!takesKey() || e.defaultPrevented || e.altKey || e.shiftKey || e.key?.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    seek();
  });
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  narrow.addEventListener('change', draw);
  addEventListener('flisk:family', draw);
  // Rows that change are drawn in place; a menu that appears or goes is drawn whole.
  addEventListener('flisk:menu', () => (isOn() && root.querySelector('.body') ? fill() : draw()));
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
