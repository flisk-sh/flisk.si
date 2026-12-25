---
---
/* The Flisk bar: one slim strip that every Flisk site can put at the top of its page, so moving between our sites feels
   like one site. Add it with one line:  <script src="https://flisk.si/assets/bar.js" defer></script>
   It sits in the page flow (it never covers content), keeps its styles to itself, and is built from the `bar:` block of
   _data/catalog.yml: the site's own card, "All services" with six jobs, and "Open in Platform" (docs/adr/0004). The full list is on
   flisk.si and in the footer.
   Every Flisk site shows its own logo card in the bar, with a "from Flisk" line and tooltips. The name, icon and
   sentence come from the catalog by the page's address (docs/adr/0003). A site can set its own instead:
   <script src="https://flisk.si/assets/bar.js" data-product="GEL" data-icon="gel" data-accent="#b49cff" data-text="One plain sentence about the site" defer></script> */
/* A page can restyle every part of the bar except the sponsor button with flisk-bar::part(tone), for example
   flisk-bar::part(tone) { filter: grayscale(1) } for a colourless look that still keeps the button pink. */
(function () {
  const OPT = { ...(document.currentScript && document.currentScript.dataset) };
  if (window.top !== window.self || document.querySelector('flisk-bar')) return;
  const HOME = {{ site.url | jsonify }};
  {%- assign bar = site.data.catalog.bar %}
  // The six jobs, as [job, address, icon, sentence, the product's own site]. A product with a screen in Platform (`platform:` in the catalog) opens that screen,
  // where the person chooses the app; the others open their own site until they have one.
  const JOBS = [
    {%- for job in bar.jobs %}{% for section in site.data.catalog.sections %}{% for item in section.items %}{% if item.name == job.item %}
    [{{ job.label | jsonify }}, {% if item.platform %}{{ item.platform | prepend: 'https://platform.flisk.si/' | jsonify }}{% else %}{{ item.url | jsonify }}{% endif %}, {{ item.icon | jsonify }}, {{ item.text | jsonify }}, {{ item.url | jsonify }}],
    {%- endif %}{% endfor %}{% endfor %}{% endfor %}
  ];
  const THEMES = {{ site.data.bar_themes | jsonify }};
  // Every Flisk site, as [name, address, icon, sentence]: the catalog items on our own hosts, then the sites that are in no list (bar.sites).
  const SITES = [
    {%- for section in site.data.catalog.sections %}{% for item in section.items %}{% if item.url contains '.flisk.si' or item.url contains '//flisk.sh' or item.url contains '//flisk-sh.github.io' %}
    [{{ item.name | jsonify }}, {{ item.url | jsonify }}, {{ item.icon | jsonify }}, {{ item.text | jsonify }}],
    {%- endif %}{% endfor %}{% endfor %}
    {%- for item in bar.sites %}
    [{{ item.name | jsonify }}, {{ item.url | jsonify }}, {{ item.icon | jsonify }}, {{ item.text | jsonify }}],
    {%- endfor %}
  ];
  // The site a page belongs to: same host, and the longest address the page's path starts with (flisk-sh.github.io holds several sites).
  const siteAt = (sites, host, path) => sites.map((s) => [s, new URL(s[1])])
    .filter(([, u]) => u.hostname === host && `${path}/`.startsWith(u.pathname.replace(/\/*$/, '/')))
    .sort((a, b) => b[1].pathname.length - a[1].pathname.length).map(([s]) => s)[0];
  // The profile icon at the far right shows only on a site listed here, so it can roll out one site at a time. The bar never touches a
  // site's sign-in: signIn is the site's own sign-in link, signOut replays its own sign-out (a same-origin form POST, or a plain GET),
  // login is a CSS selector of an element the site already renders with the login name (without it the menu offers Sign in), and
  // console is where the Console item goes (default: the fleet console).
  //   'chat.flisk.si': { signIn: '/auth/start', signOut: { url: '/auth/signout', method: 'GET' }, login: '#who' },
  const ACCOUNT = {
    'fleet.flisk.si': { signIn: '/console', signOut: { url: '/auth/signout', method: 'POST' }, login: '[data-flisk-login]' },
    'host.flisk.si': { signIn: '/console', signOut: { url: '/auth/signout', method: 'POST' }, login: '[data-flisk-login]' },
    'learn.flisk.si': { signIn: '/auth/login', signOut: { url: '/auth/logout', method: 'POST' }, login: '[data-flisk-login]', console: '/labs' },
    'analytics.flisk.si': { signIn: '/auth/login', signOut: { url: '/logout', method: 'POST' }, login: '[data-flisk-login]', console: '/' },
    'chat.flisk.si': { signIn: '/auth/start', signOut: { url: '/auth/signout', method: 'GET' }, login: '[data-flisk-login]', console: '/reviews' },
    'inference.flisk.si': { signIn: '/auth/github', signOut: { url: '/auth/logout', method: 'GET' }, login: '[data-flisk-login]', console: '/?section=keys' },
    'grow.flisk.si': { signIn: '/auth/start', signOut: { url: '/auth/out', method: 'GET' }, login: '[data-flisk-login]', console: '/me' },
    'traces.flisk.si': { signIn: '/auth/start', signOut: { url: '/auth/signout', method: 'GET' }, login: '[data-flisk-login]', console: '/' },
    'roadmap.flisk.si': { signIn: 'https://publish.flisk.si/auth/github?return=https%3A%2F%2Froadmap.flisk.si%2F', signOut: { event: 'flisk:signout' }, login: '[data-flisk-login]', console: '/portfolio/' },
    'ranker.flisk.si': { signIn: '/login', signOut: { url: '/logout', method: 'GET' }, login: '[data-flisk-login]', console: '/submit' },
    'voto.flisk.si': { signIn: '/sign-in', signOut: { url: '/sign-out', method: 'POST' }, login: '[data-flisk-login]', console: '/me/launches' },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // The bar's own words follow the language of the page it sits on (<html lang>). Product names and the sentences under them stay English.
  const WORDS = {
    nl: { 'All services': 'Alle diensten', 'Open in Platform': 'Openen in Platform', 'Chat': 'Chat', 'Deploy': 'Online zetten', 'AI and keys': 'AI en sleutels', 'Visitors': 'Bezoekers',
          'Checks': 'Controles', 'Computers': 'Computers', 'Every Flisk product →': 'Elk Flisk-product →', 'All Flisk products': 'Alle Flisk-producten', 'Flisk products': 'Flisk-producten', 'Talk to a human engineer': 'Praat met een echte engineer',
          'Talk to a human engineer on Discord': 'Praat op Discord met een engineer', 'Get a free API key': 'Haal een gratis API-sleutel', 'Help us explore more': 'Help ons verder verkennen', 'Help us explore more: sponsor Flisk on GitHub': 'Help ons verder verkennen: sponsor Flisk op GitHub', 'Sponsor Flisk on GitHub': 'Sponsor Flisk op GitHub', 'Account': 'Account',
          'Sign in': 'Inloggen', 'Signed in as': 'Ingelogd als', 'Console': 'Console', 'Log out': 'Uitloggen' },
    de: { 'All services': 'Alle Dienste', 'Open in Platform': 'In Platform öffnen', 'Chat': 'Chat', 'Deploy': 'Online stellen', 'AI and keys': 'KI und Schlüssel', 'Visitors': 'Besucher',
          'Checks': 'Prüfungen', 'Computers': 'Computer', 'Every Flisk product →': 'Jedes Flisk-Produkt →', 'All Flisk products': 'Alle Flisk-Produkte', 'Flisk products': 'Flisk-Produkte', 'Talk to a human engineer': 'Sprich mit einem echten Engineer',
          'Talk to a human engineer on Discord': 'Sprich auf Discord mit einem Engineer', 'Get a free API key': 'Hol dir einen kostenlosen API-Key', 'Help us explore more': 'Hilf uns, mehr zu entdecken', 'Help us explore more: sponsor Flisk on GitHub': 'Hilf uns, mehr zu entdecken: Flisk auf GitHub sponsern', 'Sponsor Flisk on GitHub': 'Flisk auf GitHub sponsern', 'Account': 'Konto',
          'Sign in': 'Anmelden', 'Signed in as': 'Angemeldet als', 'Console': 'Console', 'Log out': 'Abmelden' },
    hi: { 'All services': 'सभी सेवाएँ', 'Open in Platform': 'Platform में खोलें', 'Chat': 'चैट', 'Deploy': 'डिप्लॉय', 'AI and keys': 'AI और कुंजियाँ', 'Visitors': 'विज़िटर',
          'Checks': 'जाँच', 'Computers': 'कंप्यूटर', 'Every Flisk product →': 'हर Flisk प्रोडक्ट →', 'All Flisk products': 'सभी Flisk प्रोडक्ट', 'Flisk products': 'Flisk प्रोडक्ट', 'Talk to a human engineer': 'किसी इंजीनियर से बात करें',
          'Talk to a human engineer on Discord': 'Discord पर किसी इंजीनियर से बात करें', 'Get a free API key': 'मुफ़्त API कुंजी पाएँ', 'Help us explore more': 'और खोजने में हमारी मदद करें', 'Help us explore more: sponsor Flisk on GitHub': 'और खोजने में हमारी मदद करें: GitHub पर Flisk को स्पॉन्सर करें', 'Sponsor Flisk on GitHub': 'GitHub पर Flisk को स्पॉन्सर करें', 'Account': 'खाता',
          'Sign in': 'साइन इन', 'Signed in as': 'इस रूप में साइन इन', 'Console': 'कंसोल', 'Log out': 'लॉग आउट' },
    uk: { 'All services': 'Усі сервіси', 'Open in Platform': 'Відкрити в Platform', 'Chat': 'Чат', 'Deploy': 'Деплой', 'AI and keys': 'ШІ та ключі', 'Visitors': 'Відвідувачі',
          'Checks': 'Перевірки', 'Computers': 'Комп’ютери', 'Every Flisk product →': 'Усі продукти Flisk →', 'All Flisk products': 'Усі продукти Flisk', 'Flisk products': 'Продукти Flisk', 'Talk to a human engineer': 'Поговори з живим інженером',
          'Talk to a human engineer on Discord': 'Поговори з живим інженером у Discord', 'Get a free API key': 'Отримати безкоштовний ключ API', 'Help us explore more': 'Допоможи нам шукати далі', 'Help us explore more: sponsor Flisk on GitHub': 'Допоможи нам шукати далі: підтримай Flisk на GitHub', 'Sponsor Flisk on GitHub': 'Підтримай Flisk на GitHub', 'Account': 'Акаунт',
          'Sign in': 'Увійти', 'Signed in as': 'Вхід виконано:', 'Console': 'Консоль', 'Log out': 'Вийти' },
  };
  const words = WORDS[(document.documentElement.lang || '').slice(0, 2).toLowerCase()] || {};
  const t = (text) => words[text] || text;
  const here = window.location.hostname.replace(/^www\./, '');
  const isHere = (url) => new URL(url).hostname.replace(/^www\./, '') === here;
  // Count visits on every site that shows the bar, unless the page already has Flisk Analytics. data-domain is the site's own host.
  // Any Flisk tracker tag counts as "already has it", whatever host serves it (analytics.flisk.si, flisk.sh, a site's own proxy):
  // a.js has no run-once guard, so a second copy would count every visit twice.
  if (!document.querySelector('script[data-domain][src$="/a.js"]')) {
    const stat = document.createElement('script');
    stat.defer = true;
    stat.dataset.domain = here;
    stat.src = 'https://flisk.sh/a.js';
    document.head.appendChild(stat);
  }
  // One Flisk look across every site. The chosen look travels in the ?flisk_theme= link parameter (so it crosses to flisk.sh)
  // and in a cookie on .flisk.si (so every *.flisk.si site sees it). The bar themes itself from it and marks <html data-flisk-theme>,
  // so a site can adopt the same tokens from flisk-themes. With no look chosen, the bar follows the colour of the page it is on.
  const KEY = 'flisk_theme';
  const onFlisk = /(^|\.)flisk\.si$/.test(here);
  const readCookie = () => (document.cookie.match(/(?:^|;\s*)flisk_theme=([a-z-]{2,24})/) || [])[1];
  let theme = (new URLSearchParams(location.search).get(KEY) || '').toLowerCase();
  if (!THEMES[theme]) theme = readCookie() || '';
  if (!THEMES[theme]) theme = '';
  if (theme) {
    try { document.cookie = `${KEY}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${onFlisk ? '; Domain=.flisk.si' : ''}${location.protocol === 'https:' ? '; Secure' : ''}`; } catch (e) { /* cookies blocked: the link parameter still carries the look */ }
    document.documentElement.dataset.fliskTheme = theme;
  }
  const carry = (url) => !theme ? url : `${url}${url.includes('?') ? '&' : '?'}${KEY}=${theme}`;
  // A link of the bar says which Flisk site sent the visitor, so Analytics can show it.
  const tracked = (url) => isHere(url) ? url : `${url}${url.includes('?') ? '&' : '?'}utm_source=${encodeURIComponent(here)}&utm_medium=bar&utm_campaign=flisk-bar`;
  // The free inference key: one entry for sites with no key of their own, except on inference.flisk.si itself. The link says which
  // Flisk site sent the visitor (utm_source is this page's host), so analytics shows Source=<site>, Channel=bar, Campaign=free-key.
  // Opt-in: only sites that use keys (script tag has data-free-key) show the button; every other site gets none.
  // A site that hands out its own keys sets data-key-url to a path on its own origin (for example /console?section=keys), so the button
  // stays on that site. Anything that is not a same-origin path is ignored and the inference link is used.
  const ownKey = (() => {
    const raw = OPT.keyUrl || '';
    if (!raw) return '';
    try { const u = new URL(raw, location.origin); return u.origin === location.origin ? u.href : ''; } catch (e) { return ''; }
  })();
  const keyUrl = !('freeKey' in OPT) || here === 'inference.flisk.si' ? '' : ownKey || carry(`https://inference.flisk.si/?section=keys&utm_source=${encodeURIComponent(here)}&utm_medium=bar&utm_campaign=free-key`);
  // flisk.si and flisk.sh already show the flisk brand in their own header, so the bar leaves its brand out there.
  const ownsBrand = here === 'flisk.si' || here === 'flisk.sh';
  const host = document.createElement('flisk-bar');
  host.style.cssText = 'display:block;position:relative;z-index:2147483000';
  /* Flisk Sans, the one typeface of every Flisk site. Web fonts load from the page, not the shadow root, so the bar adds a link to
     the shared stylesheet unless the page already has one. The stylesheet (woff2 from raw.githubusercontent.com) is the only place
     the faces are registered: no font is registered here and no copy is kept. A page whose CSP does not allow style-src
     https://flisk.si or font-src https://raw.githubusercontent.com keeps the bar's system-font fallback. */
  if (!document.querySelector('link[href*="flisk-sans.css"]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://flisk.si/assets/fonts/flisk-sans.css?v=2';
    document.head.appendChild(css);
  }
  const root = host.attachShadow({ mode: 'open' });
  // Product mode: the site's own logo card, and tooltips on the small controls.
  // A page that names no product gets its card from the catalog, so a site cannot end up with a bar that does not say where you are.
  const site = OPT.product ? null : siteAt(SITES, here, location.pathname);
  if (site) [OPT.product, , OPT.icon, OPT.text] = site;
  const PRODUCT = OPT.product || '';
  const productHome = site ? site[1] : location.origin + '/';
  const iconSrc = (i) => /^(https?:|\/|data:)/.test(i) ? i : `${HOME}/assets/icons/${i}.svg`;
  const tip = (title, text) => ` data-tip="${esc(text ? title + '\n' + text : title)}"`;
  const card = !PRODUCT ? '' : `<div class="card" part="tone">
      <a class="pil" href="${esc(productHome)}" tabindex="-1" aria-hidden="true"><img class="pi" src="${esc(iconSrc(OPT.icon || 'flisk-cli'))}" alt="" width="40" height="40"></a>
      <a class="pn"${tip(PRODUCT, OPT.text)} href="${esc(productHome)}">${esc(PRODUCT)}</a>
      <a class="fl"${tip(t('All Flisk products'))} href="${esc(carry(HOME + '/'))}">from <img src="${HOME}/assets/icons/flisk-cli.svg" alt="" width="14" height="14"><strong translate="no">Flisk</strong></a></div>`;

  // On the compact bar the two pills are hidden and the same entries sit in the "All services" menu (hidden there on the full bar).
  const keyIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="11" r="2.75"/><path d="M7 9l6.5-6.5M11 4.5l1.75 1.75M9.5 6l1.5 1.5"/></svg>';
  const keyItem = !keyUrl ? '' : `<a class="item keyitem" href="${esc(keyUrl)}" target="_blank" rel="noopener">${keyIcon}<span><b>${esc(t('Get a free API key'))}</b></span></a>`;
  // Platform itself has its own menu and shows no bar. A page of it that still does gets no link to itself.
  const PLATFORM = here === 'platform.flisk.si' ? '' : carry(tracked('https://platform.flisk.si/'));
  const job = ([name, url, icon, text, own]) => `<a class="item" href="${esc(carry(tracked(url)))}"${isHere(own) ? ' aria-current="page"' : ''}>
       <img src="${HOME}/assets/icons/${esc(icon)}.svg" alt="" width="28" height="28">
       <span><b>${esc(t(name))}</b><small>${esc(text)}</small></span></a>`;
  const platItem = !PLATFORM ? '' : `<a class="item platitem" href="${esc(PLATFORM)}"><img src="${HOME}/assets/icons/platform.svg" alt="" width="28" height="28"><span><b>${esc(t('Open in Platform'))}</b></span></a>`;
  const services = `<div class="menu all-menu">
      <button part="tone" type="button" aria-expanded="false" aria-controls="mall" aria-label="${esc(t('All services'))}"><svg class="gr" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z"/></svg><span>${esc(t('All services'))}</span><svg class="ch" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
      <div class="panel" part="tone" id="mall" hidden>${keyItem}${platItem}${JOBS.map(job).join('')}<a class="every" href="${esc(carry(HOME + '/everything/'))}">${esc(t('Every Flisk product →'))}</a></div></div>`;
  const acct = ACCOUNT[here];

  root.innerHTML = `
    <style>
      :host { all: initial; }
      /* Every colour comes from these tokens. They default to the dark Flisk look; the script below overrides them from the shared Flisk theme, or from the page's own colour. */
      nav { --bg: #0a0a0e; --panel: #111116; --ink: #ececf1; --line: rgba(255,255,255,0.1); --acc: #22c55e; --hi: #6ee7a0; --on: #0a0a0e;
            --dim: color-mix(in srgb, var(--ink) 66%, transparent); --faint: color-mix(in srgb, var(--ink) 45%, transparent); --wash: color-mix(in srgb, var(--ink) 7%, transparent);
            /* Menus are frosted glass, a web approximation of the macOS look: the panel colour, a little see-through, over a blur of the page. */
            --glass: color-mix(in srgb, var(--panel) 86%, transparent); --blur: blur(28px) saturate(170%);
            --lift: inset 0 1px 0 color-mix(in srgb, var(--ink) 9%, transparent), 0 28px 64px -16px rgba(0,0,0,0.5), 0 3px 10px rgba(0,0,0,0.14);
            display: flex; align-items: center; gap: 0.35rem; padding: 0 1rem; height: 2.5rem;
            background: var(--bg); border-bottom: 1px solid var(--line); color: var(--dim);
            font: 400 14px/1 'Flisk Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: -0.02em; white-space: nowrap; }
      /* Corners: panels 14px, rows and fields 10px, bar buttons 8px, pills fully round. */
      a { color: inherit; text-decoration: none; }
      a:focus-visible, button:focus-visible { outline: 2px solid #4dd0ff; outline-offset: 2px; }
      .home { display: inline-flex; align-items: center; gap: 0.45rem; margin-right: 0.6rem; color: var(--ink); font: 600 12px/1 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0; }
      .mark { display: grid; place-items: center; width: 1.25rem; height: 1.25rem; border-radius: 0.25rem; background: var(--acc); color: var(--on); font-size: 9px; font-weight: 700; }
      button { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.4rem 0.5rem; border-radius: 0.5rem; }
      button svg { width: 8px; height: 6px; fill: none; stroke: currentColor; stroke-width: 1.6; transition: transform .15s; }
      button:hover, button[aria-expanded="true"] { color: var(--ink); background: var(--wash); }
      button[aria-expanded="true"] svg { transform: rotate(180deg); }
      .menu { position: relative; }
      nav { position: relative; }
      .all-menu > button { color: var(--ink); }
      .all-menu .gr { display: none; width: 16px; height: 16px; fill: currentColor; stroke: none; transform: none; }
      /* The way into Platform: a green pill. The compact bar hides it and shows .platitem in the menu. */
      .plat { padding: 0.4rem 0.7rem; margin-left: 0.3rem; border-radius: 999px; background: color-mix(in srgb, var(--acc) 16%, transparent); color: var(--hi); font-weight: 500; }
      .plat:hover { background: var(--acc); color: var(--on); }
      /* The sponsor link: GitHub Sponsors pink on every look, so it reads as the one ask on the bar. */
      .give { display: inline-flex; align-items: center; gap: 0.35rem; margin-left: 0.5rem; padding: 0.4rem 0.7rem; border-radius: 999px;
              border: 1px solid color-mix(in srgb, #ea4aaa 55%, transparent); color: #ea4aaa; font-weight: 600; }
      .give svg { width: 12px; height: 12px; fill: currentColor; }
      .give:hover { background: #ea4aaa; color: #fff; }
      /* Get a free API key: a green pill that sits left of the chat icon. The compact bar hides it and shows .keyitem in the menu. */
      .key { display: inline-flex; align-items: center; gap: 0.35rem; margin-left: 0.5rem; padding: 0.4rem 0.7rem; border-radius: 999px;
             border: 1px solid color-mix(in srgb, var(--acc) 55%, transparent); color: var(--hi); font-weight: 400; }
      .key svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
      .key:hover { background: var(--acc); color: var(--on); }
      .key { margin-left: auto; }
      .item.keyitem, .item.platitem { display: none; align-items: center; }
      .keyitem svg { flex: none; width: 28px; height: 20px; fill: none; stroke: var(--hi); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
      .keyitem b { color: var(--hi); }
      /* Talk to a human: a small chat icon that names itself on hover or focus, and opens the Flisk Discord. */
      .help { position: relative; display: inline-grid; place-items: center; width: 1.9rem; height: 1.9rem; margin-left: auto; border-radius: 50%; color: var(--dim); }
      .key ~ .help { margin-left: 0.4rem; }
      .help svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; }
      .help:hover, .help:focus-visible { color: var(--ink); background: var(--wash); }
      .help::after { content: attr(data-tip); content: attr(data-tip) / ""; position: absolute; top: calc(100% + 0.45rem); right: 0; padding: 0.45rem 0.7rem; border-radius: 0.4rem;
                     background: var(--panel); border: 1px solid var(--line); color: var(--ink); font: 400 12px/1.2 'Flisk Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
                     letter-spacing: 0; box-shadow: 0 10px 24px rgba(0,0,0,0.25); opacity: 0; pointer-events: none; transition: opacity .12s; }
      .help:hover::after, .help:focus-visible::after { opacity: 1; }
      /* Product mode (data-product): the site's logo card with "from Flisk" and one tooltip style for the small controls. */
      nav.prod { --pa: var(--acc); height: 4rem; gap: 0.2rem; background: radial-gradient(22rem 8rem at 0 0, color-mix(in srgb, var(--pa) 18%, transparent), transparent), var(--bg); }
      .card { display: grid; grid-template-columns: auto 1fr; column-gap: 0.65rem; align-items: center; padding: 0.3rem 0.9rem 0.3rem 0.3rem; margin-right: 0.2rem; border-radius: 1rem;
              background: var(--panel); box-shadow: 0 0 0 1px color-mix(in srgb, var(--pa) 55%, transparent), 0 8px 22px -10px var(--pa); }
      .card .pil { grid-row: span 2; display: block; line-height: 0; }
      .card .pi { width: 2.5rem; height: 2.5rem; border-radius: 0.7rem; transition: transform .25s; }
      .card:hover .pi { transform: rotate(-6deg) scale(1.06); }
      .pn { color: var(--ink); font: 450 1.35rem/1 'Flisk Sans', ui-sans-serif, system-ui, sans-serif; letter-spacing: -0.016em; align-self: end; }
      .fl { display: inline-flex; align-items: center; gap: 0.3rem; align-self: start; margin-top: 0.3rem; color: var(--faint); font: 500 0.78rem/1 'Flisk Sans', ui-sans-serif, system-ui, sans-serif; letter-spacing: 0; }
      .fl img { width: 14px; height: 14px; border-radius: 4px; }
      .fl strong { font-weight: 600; background: linear-gradient(100deg, var(--faint) 20%, var(--pa) 42%, var(--ink) 50%, var(--pa) 58%, var(--faint) 80%) 0 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shimmer 4s linear infinite; }
      @keyframes shimmer { to { background-position: -300% 0; } }
      @media (prefers-reduced-motion: reduce) { .fl strong { animation: none; } }
      /* Tooltips: a name, then one plain sentence. They appear on hover and keyboard focus, and never take the pointer. */
      [data-tip] { position: relative; }
      /* A tooltip is for the eye: the empty alt text after the slash keeps screen readers from reading it into the link name. */
      [data-tip]::after { content: attr(data-tip); content: attr(data-tip) / ""; position: absolute; top: calc(100% + 0.5rem); left: 50%; transform: translate(-50%, 4px); z-index: 5; width: max-content; max-width: 16rem; padding: 0.5rem 0.75rem;
                          border-radius: 0.5rem; background: var(--panel); border: 1px solid var(--line); color: var(--dim); white-space: pre-line; text-align: left;
                          font: 400 12px/1.4 'Flisk Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: 0; box-shadow: 0 12px 28px rgba(0,0,0,0.35);
                          opacity: 0; pointer-events: none; transition: opacity .14s .15s, transform .14s .15s; }
      [data-tip]:hover::after, [data-tip]:focus-visible::after { opacity: 1; transform: translate(-50%, 0); }
      .pn[data-tip]::after, .fl[data-tip]::after { left: 0; transform: translate(0, 4px); }
      .pn[data-tip]:hover::after, .fl[data-tip]:hover::after, .pn[data-tip]:focus-visible::after, .fl[data-tip]:focus-visible::after { transform: translate(0, 0); }
      .help[data-tip]::after { left: auto; right: 0; transform: none; }
      .give[data-tip]::after { left: auto; right: 0; transform: translate(0, 4px); } .give[data-tip]:hover::after { transform: translate(0, 0); }
      @media (hover: none) { [data-tip]::after { display: none; } }
      .panel { position: absolute; top: calc(100% + 0.45rem); left: 0; width: 24rem; max-width: calc(100vw - 1rem); padding: 0.5rem; box-sizing: border-box;
               background: var(--glass); -webkit-backdrop-filter: var(--blur); backdrop-filter: var(--blur); border: 1px solid var(--line); border-radius: 0.875rem;
               box-shadow: var(--lift); white-space: normal; }
      .panel[hidden] { display: none; }
      /* No blur, or the visitor asked for less transparency: the panels are solid. */
      @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .panel { background: var(--panel); } }
      @media (prefers-reduced-transparency: reduce) { .panel { background: var(--panel); -webkit-backdrop-filter: none; backdrop-filter: none; } }
      /* A menu eases in when it opens, so the eye sees where it came from. */
      @media (prefers-reduced-motion: no-preference) { .panel:not([hidden]) { animation: pop .16s cubic-bezier(.2, .8, .2, 1); } }
      @keyframes pop { from { opacity: 0; transform: translateY(-4px); } }
      /* An invisible bridge over the gap between the button and its panel, so the pointer never leaves the menu on the way down. */
      .panel::before { content: ''; position: absolute; left: 0; right: 0; top: -0.6rem; height: 0.6rem; }
      .item { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.6rem 0.65rem; border-radius: 0.625rem; }
      .item img { flex: none; width: 32px; height: 32px; border-radius: 8px; box-shadow: 0 0 0 1px var(--line); }
      .item span { display: grid; gap: 0.3rem; }
      .item b { color: var(--ink); font-weight: 500; }
      .item small { color: var(--dim); font: 400 12.5px/1.45 'Flisk Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: 0; }
      .item:hover { background: var(--wash); }
      .item[aria-current] b { color: var(--hi); }
      /* The profile icon: a round button like .help, always the last item of the bar. Signed out it is a person outline; signed in it is
         the GitHub avatar over the login's initials (the initials stay when the image cannot load). Its panel hangs from the right edge. */
      .menu.acct { margin-left: 0.4rem; }
      .me { position: relative; width: 1.9rem; height: 1.9rem; padding: 0; justify-content: center; border-radius: 50%; color: var(--dim); font: 600 11px/1 'Flisk Sans', ui-sans-serif, system-ui, sans-serif; letter-spacing: 0; text-transform: uppercase; }
      .me svg, .me[aria-expanded="true"] svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; transform: none; }
      .me .av { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
      .me[data-in] { box-shadow: 0 0 0 1px var(--line); color: var(--ink); background: var(--wash); }
      .acct .panel { left: auto; right: 0; width: 15rem; }
      .acct .item { width: 100%; box-sizing: border-box; align-items: center; }
      .acct .item b { font-weight: 400; }
      .acct .panel p.who { margin: 0.4rem 0.6rem 0.3rem; text-transform: none; letter-spacing: 0; font: 400 12px/1.4 'Flisk Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; overflow-wrap: anywhere; }
      .acct .who b { color: var(--ink); font-weight: 600; }
      .every { display: block; margin-top: 0.3rem; padding: 0.7rem 0.6rem; border-top: 1px solid var(--line); color: var(--ink); }
      /* The compact bar: the menu holds the two pills, and the sponsor button is a heart only. Phones get it from the media query;
         wider windows get it from the .tight class the script sets when the full bar does not fit, so the bar never makes the page
         wider than the window. */
      @media (max-width: 760px) {
        .plat, .key { display: none; }
        .item.keyitem, .item.platitem { display: flex; }
        .key ~ .help { margin-left: auto; }
        .give span { display: none; }
        .give { padding: 0.4rem 0.5rem; }
      }
      /* Phones up to 420px (320px, and 375-414px iPhones with a product chip and an extra icon): tighter spacing so the sponsor heart is not cut off the right edge. */
      @media (max-width: 420px) {
        nav { padding: 0 0.5rem; gap: 0.1rem; }
        .home { margin-right: 0.2rem; }
        button { padding: 0.4rem 0.35rem; }
        .give { margin-left: 0.2rem; }
      }
      /* Touch screens: every control gets a hit area of at least 40px (the two stacked product-name links at least 24px, the
         WCAG 2.2 minimum), so a thumb does not miss. Only coarse pointers: a mouse sees the same bar as before. */
      @media (pointer: coarse) {
        .help { min-width: 1.5rem; height: 2.5rem; border-radius: 0.8rem; }
        .me { width: 2.5rem; height: 2.5rem; }
        .all-menu > button, .give, .plat { min-height: 2.5rem; }
        .pn, .fl { display: inline-flex; align-items: center; min-height: 1.5rem; margin-top: 0; }
        .card { padding-right: 0.5rem; margin-right: 0; }
      }
      nav.tight .plat, nav.tight .key { display: none; }
      nav.tight .item.keyitem, nav.tight .item.platitem { display: flex; }
      nav.tight .key ~ .help { margin-left: auto; }
      nav.tight .give span { display: none; }
      nav.tight .give { padding: 0.4rem 0.5rem; }
      /* A signed-in product bar on a 375px phone can still run a few px past the edge: the margins between the controls go next. */
      nav.tighter .help, nav.tighter .give, nav.tighter .menu.acct { margin-left: 0; margin-right: 0; }
      nav.tighter .help { margin-left: auto; }
      /* Narrower still: "All services" becomes a grid icon, and the Discord icon goes. It is in the footer too. */
      nav.tightest .all-menu .gr { display: block; } nav.tightest .all-menu > button > span, nav.tightest .all-menu .ch { display: none; }
      nav.tightest .help { display: none; } nav.tightest .give { margin-left: auto; }
      nav.tightest .card { min-width: 0; grid-template-columns: auto minmax(0, 1fr); } nav.tightest .pn { display: block; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }
    </style>
    <nav aria-label="${esc(t('Flisk products'))}"${PRODUCT ? ' class="prod"' : ''}>
      ${card}
      ${ownsBrand || PRODUCT ? '' : `<a class="home" part="tone" href="${esc(carry(HOME + '/'))}"><span class="mark" aria-hidden="true">&gt;_</span>flisk</a>`}
      ${services}
      ${PLATFORM ? `<a class="plat" part="tone" href="${esc(PLATFORM)}">${esc(t('Open in Platform'))}</a>` : ''}
      ${keyUrl ? `<a class="key" part="tone" href="${esc(keyUrl)}" target="_blank" rel="noopener">${keyIcon}<span>${esc(t('Get a free API key'))}</span></a>` : ''}
      <a class="help" part="tone" href="https://discord.gg/qMu5Xn8Kaq" target="_blank" rel="noopener" data-tip="${esc(t('Talk to a human engineer'))}" aria-label="${esc(t('Talk to a human engineer on Discord'))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg></a>
      <a class="give" href="https://github.com/sponsors/flisk-sh" target="_blank" rel="noopener" aria-label="${esc(t('Help us explore more: sponsor Flisk on GitHub'))}"${PRODUCT ? tip(t('Help us explore more'), t('Sponsor Flisk on GitHub')) : ` title="${esc(t('Sponsor Flisk on GitHub'))}"`}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.25s-5.75-3.4-5.75-7.6A3.15 3.15 0 0 1 8 4.7a3.15 3.15 0 0 1 5.75 1.95c0 4.2-5.75 7.6-5.75 7.6z"/></svg><span>${esc(t('Help us explore more'))}</span></a>
      ${acct ? `<div class="menu acct"><button class="me" part="tone" type="button" aria-expanded="false" aria-controls="macct" aria-label="${esc(t('Account'))}"></button><div class="panel" part="tone" id="macct" hidden></div></div>` : ''}
    </nav>`;

  // A site whose CSP blocks images from flisk.si still gets a working menu, just without the icons.
  root.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  const buttons = [...root.querySelectorAll('.menu > button')];
  const close = (except) => buttons.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    root.getElementById(b.getAttribute('aria-controls')).hidden = true;
  });
  const timers = new Map();
  const setOpen = (b, open) => {
    clearTimeout(timers.get(b));
    // Opening one menu closes the others; closing a menu leaves the others alone, so a late close
    // timer from the menu the pointer just left cannot shut the menu it moved onto.
    if (open) close(b);
    b.setAttribute('aria-expanded', String(open));
    const p = root.getElementById(b.getAttribute('aria-controls'));
    p.hidden = !open;
    if (open && b.classList.contains('me')) paintAccount();
    if (open && !b.classList.contains('me')) {
      // Keep the menu inside the window when its button sits near the right edge.
      p.style.left = '0';
      const over = p.getBoundingClientRect().right - (document.documentElement.clientWidth - 8); // not innerWidth: on a phone it grows with the panel that sticks out
      if (over > 0) p.style.left = `${-over}px`;
      // In a short window the panel scrolls inside itself, so its last rows stay in reach. Only then: a panel that fits keeps its hover bridge.
      p.style.maxHeight = ''; p.style.overflowY = '';
      const room = Math.max(240, window.innerHeight - p.getBoundingClientRect().top - 8);
      if (p.scrollHeight > room) { p.style.maxHeight = `${room}px`; p.style.overflowY = 'auto'; }
    }
  };
  const canHover = window.matchMedia('(hover: hover)').matches;
  let hoverOpened = null;
  buttons.forEach((b) => b.addEventListener('click', (e) => {
    // A click on a menu the pointer already opened keeps it open instead of toggling it shut.
    // Keyboard clicks (detail 0) and touch still toggle.
    if (e.detail > 0 && hoverOpened === b) { setOpen(b, true); return; }
    setOpen(b, b.getAttribute('aria-expanded') !== 'true');
  }));
  // With a mouse, a menu also opens when the pointer rests on it and closes shortly after the pointer leaves. Touch keeps tap to open.
  if (canHover) {
    root.querySelectorAll('.menu').forEach((m) => {
      const b = m.querySelector('button');
      m.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
        hoverOpened = b;
        setOpen(b, true);
      });
      m.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        if (hoverOpened === b) hoverOpened = null;
        timers.set(b, setTimeout(() => setOpen(b, false), 300));
      });
    });
  }
  // The profile menu. The login is read only from the element the site already renders (ACCOUNT[host].login) and only if it looks like a
  // GitHub login; on any doubt the menu shows the signed-out view. Log out replays the site's own sign-out, it never reads or clears a cookie.
  const me = root.querySelector('.me'), mePanel = root.getElementById('macct');
  const person = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="2.75"/><path d="M2.5 14c0-3 2.5-4.5 5.5-4.5s5.5 1.5 5.5 4.5"/></svg>';
  const readLogin = () => {
    try {
      const v = ((acct.login && document.querySelector(acct.login)) || {}).textContent;
      const m = String(v || '').trim().replace(/^@/, '').match(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/);
      return m ? m[0] : '';
    } catch (e) { return ''; }
  };
  const logOut = () => {
    try {
      const so = acct.signOut;
      // A site that keeps its session in the page (no sign-out URL) listens for this event and clears it itself.
      if (so.event) { document.dispatchEvent(new CustomEvent(so.event)); return; }
      const url = new URL(so.url, location.origin);
      if (so.method !== 'POST') { location.assign(url.href); return; }
      if (url.origin !== location.origin) return;
      const f = document.createElement('form');
      f.method = 'POST'; f.action = url.href; f.hidden = true;
      document.body.appendChild(f); f.submit();
    } catch (e) { /* no sign-out to replay: the menu stays as it is */ }
  };
  let shown;
  const paintAccount = () => {
    if (!me) return;
    const login = readLogin();
    if (login === shown) return;
    shown = login;
    const a = (href, text) => `<a class="item" href="${esc(href)}"><b>${esc(t(text))}</b></a>`;
    try {
      if (!login) {
        me.removeAttribute('data-in'); me.innerHTML = person;
        mePanel.innerHTML = a(new URL(acct.signIn, location.origin).href, 'Sign in');
        return;
      }
      me.dataset.in = ''; me.innerHTML = `${esc(login.slice(0, 2))}<img class="av" src="https://github.com/${esc(login)}.png?size=60" alt="" width="30" height="30" referrerpolicy="no-referrer">`;
      mePanel.innerHTML = `<p class="who">${esc(t('Signed in as'))} <b>${esc(login)}</b></p>${a(acct.console || 'https://fleet.flisk.si/console', 'Console')}<button class="item out" type="button"><b>${esc(t('Log out'))}</b></button>`;
      mePanel.querySelector('.out').addEventListener('click', logOut);
    } catch (e) { shown = undefined; }
  };
  paintAccount();
  window.addEventListener('load', paintAccount);
  // Single-page sites draw the login element after their own /api/me call, usually after `load`. Repaint when the DOM changes, at most every 50 ms.
  if (acct && acct.login && window.MutationObserver) {
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; paintAccount(); }, 50);
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  document.addEventListener('click', (e) => { if (!e.composedPath().includes(host)) close(); });
  // Escape closes the open menu. If focus was in it, focus goes back to its button, so a keyboard user keeps their place.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = buttons.find((b) => b.getAttribute('aria-expanded') === 'true');
    const inside = open && root.activeElement && open.parentElement.contains(root.activeElement);
    close();
    if (inside) open.focus();
  });
  const nav = root.querySelector('nav');
  // Switch to the compact bar when the full one would run past the right edge. Measures the bar's own items
  // (open menu panels are absolute, so they do not count), and again on resize and once the fonts load.
  const fit = () => {
    nav.classList.remove('tight', 'tighter', 'tightest');
    const edge = nav.getBoundingClientRect().right;
    // The bar's own links and buttons count too: a squeezed menu box can stay inside the edge while its button runs past it.
    const over = () => [...nav.children, ...[...nav.querySelectorAll('a, button')].filter((el) => !el.closest('.panel'))].some((c) => c.getBoundingClientRect().right > edge + 0.5);
    // Still too wide after the compact bar (a card with a long name, the menu, help, heart and the profile icon): smaller steps.
    for (const step of ['tight', 'tighter', 'tightest']) { if (!over()) break; nav.classList.add(step); }
  };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(host); else window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  // Icons and the page's own styles can still change the bar's width after the first measure: measure again when they have loaded.
  root.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') fit(); }, true);
  window.addEventListener('load', fit);
  const set = (k, v) => nav.style.setProperty(`--${k}`, v);
  // Colour helpers for paint(): parse #hex or rgb()/rgba(), lay a colour over a background, and measure WCAG contrast.
  const rgb = (c) => {
    if (c[0] === '#') { let h = c.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1); }
    const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
  };
  const over = (f, b) => f.slice(0, 3).map((v, i) => Math.round(v * f[3] + b[i] * (1 - f[3])));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a.slice(0, 3)), y = lum(b.slice(0, 3)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const css = (c) => `rgb(${c.slice(0, 3).join(', ')})`;
  // The first candidate that reads at 4.5:1 on every background, else the best one pulled toward the text colour until it does.
  const readable = (cands, bgs, ink) => {
    const worst = (c) => Math.min(...bgs.map((b) => ratio(c, b)));
    const hit = cands.find((c) => worst(c) >= 4.5); if (hit) return hit;
    const best = cands.reduce((a, c) => (worst(c) > worst(a) ? c : a));
    for (let k = 1; k <= 10; k++) { const m = best.map((v, i) => Math.round(v + (ink[i] - v) * k / 10)); if (worst(m) >= 4.5) return m; }
    return ink;
  };
  const paint = () => {
    if (OPT.accent) nav.style.setProperty('--pa', OPT.accent);
    const t = THEMES[theme];
    if (t) {
      // A chosen look: its own tokens, made safe to read. A see-through surface (geist-glass) is laid over the bar colour so
      // the menu panel is solid, and the accent text and the text on the accent pill are kept at 4.5:1 or better.
      const bg = rgb(t.bg), ink = rgb(t.ink), acc = rgb(t.accent);
      const panel = over(rgb(t.surface), bg);
      const first = t.mode === 'dark' ? [t.accentInk, t.accent] : [t.accent, t.accentInk];
      set('bg', t.bg); set('panel', css(panel)); set('ink', t.ink); set('line', t.line); set('acc', t.accent);
      const tint = over([acc[0], acc[1], acc[2], 0.16], bg); // the pill behind accent text (.plat)
      set('hi', css(readable(first.map((c) => over(rgb(c), bg)), [bg, panel, tint], ink)));
      set('on', css([rgb(t.onAccent), [255, 255, 255, 1], [0, 0, 0, 1]].map((c) => c.slice(0, 3))
        .reduce((a, c) => (ratio(a, acc) >= 4.5 || ratio(a, acc) >= ratio(c, acc) ? a : c))));
      return;
    }
    // No look chosen: when the page behind the bar is light, use its colour and dark text.
    for (const el of [document.body, document.documentElement]) {
      const m = el && getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!m || (m.length > 3 && +m[3] === 0)) continue;
      const [r, g, b] = m.map(Number);
      if (0.2126 * r + 0.7152 * g + 0.0722 * b > 160) {
        set('bg', `rgb(${r}, ${g}, ${b})`); set('panel', '#fff'); set('ink', '#141418'); set('line', 'rgba(0,0,0,0.12)');
        set('acc', '#15803d'); set('hi', '#15803d'); set('on', '#fff');
      }
      return;
    }
  };
  const mount = () => { document.body.insertBefore(host, document.body.firstChild); paint(); };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
