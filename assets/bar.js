---
---
/* The Flisk bar: one slim strip that every Flisk site can put at the top of its page, so moving between our sites feels
   like one site. Add it with one line:  <script src="https://flisk.si/assets/bar.js" defer></script>
   It sits in the page flow (it never covers content), keeps its styles to itself, and is built from the `bar:` block of
   _data/catalog.yml. It is quiet on purpose: the site's name, one menu with every Flisk product (with search and pins),
   one link to the flagship, and the sponsor link. The page it is on is marked as current in the menu. The bar takes the
   colour of the page it sits on, light or dark.
   A site can name itself in the bar (data-icon, data-text for its title, data-accent for its mark in the menu):
   <script src="https://flisk.si/assets/bar.js" data-product="GEL" data-icon="gel" data-accent="#b49cff" data-text="One plain sentence about the site" defer></script> */
/* A page can restyle every part of the bar except the sponsor button with flisk-bar::part(tone), for example
   flisk-bar::part(tone) { filter: grayscale(1) } for a colourless look that still keeps the button pink. */
(function () {
  const OPT = (document.currentScript && document.currentScript.dataset) || {};
  if (window.top !== window.self || document.querySelector('flisk-bar')) return;
  const HOME = {{ site.url | jsonify }};
  {%- assign bar = site.data.catalog.bar %}
  const FIRST = [
    {%- for section in site.data.catalog.sections %}{% for item in section.items %}{% if item.name == bar.first %}
    {{ bar.first_label | default: item.name | jsonify }}, {{ item.url | jsonify }},
    {%- endif %}{% endfor %}{% endfor %}
  ];
  const PEEK = [{{ bar.first_title | jsonify }}, {{ bar.first_examples | jsonify }}];
  const MENUS = [
    {%- for menu in bar.menus %}
    [{{ menu.label | jsonify }}, [
      {%- for name in menu.items %}{% for section in site.data.catalog.sections %}{% for item in section.items %}{% if item.name == name %}
      {%- capture tags %}{% include item_tags.html item=item %}{% endcapture %}
      [{{ item.name | jsonify }}, {{ item.url | jsonify }}, {{ item.icon | jsonify }}, {{ item.text | jsonify }}, {{ tags | strip | jsonify }}],
      {%- endif %}{% endfor %}{% endfor %}{% endfor %}
    ], {{ menu.group | jsonify }}],
    {%- endfor %}
  ];
  const THEMES = {{ site.data.bar_themes | jsonify }};
  // The profile icon at the far right shows only on a site listed here, so it can roll out one site at a time. The bar never touches a
  // site's sign-in: signIn is the site's own sign-in link, signOut replays its own sign-out (a same-origin form POST, or a plain GET),
  // login is a CSS selector of an element the site already renders with the login name (without it the menu offers Sign in), and
  // console is where the Console item goes (default: the fleet console).
  //   'chat.flisk.si': { signIn: '/auth/start', signOut: { url: '/auth/signout', method: 'GET' }, login: '#who' },
  const ACCOUNT = {
    'fleet.flisk.si': { signIn: '/console', signOut: { url: '/auth/signout', method: 'POST' }, login: '[data-flisk-login]' },
    'host.flisk.si': { signIn: '/console', signOut: { url: '/auth/signout', method: 'POST' }, login: '[data-flisk-login]' },
    'learn.flisk.si': { signIn: '/auth/login', signOut: { url: '/auth/logout', method: 'POST' }, login: '[data-flisk-login]', console: '/practice' },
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
    nl: { 'AI chat': 'AI-chat', 'Everyday': 'Dagelijks', 'Desk': 'Werk', 'Play': 'Spelen', 'Learn': 'Leren', 'Build': 'Bouwen', 'Cloud': 'Cloud', 'Growth': 'Groei', 'Local': 'Lokaal', 'Tools': 'Tools',
          'Products': 'Producten', 'All products': 'Alle producten', 'Every Flisk product →': 'Elk Flisk-product →', 'Flisk products': 'Flisk-producten',
          'Talk to a human engineer': 'Praat met een echte engineer', 'Talk to a human engineer on Discord': 'Praat op Discord met een engineer',
          'Get a free API key': 'Haal een gratis API-sleutel', 'Help us explore more': 'Help ons verder verkennen', 'Help us explore more: sponsor Flisk on GitHub': 'Help ons verder verkennen: sponsor Flisk op GitHub', 'Sponsor Flisk on GitHub': 'Sponsor Flisk op GitHub',
          'Find a tool': 'Zoek een tool', 'Your tools': 'Jouw tools', 'Pin': 'Maak vast', 'Unpin': 'Maak los', 'No tool matches that.': 'Geen tool gevonden.', 'New': 'Nieuw', 'Production': 'Productie', 'Active': 'Actief', 'Experimental': 'Experimenteel', 'Archived': 'Gearchiveerd',
          'Star a tool to pin it. The last tools you opened show up here too.': 'Geef een tool een ster om hem vast te maken. Je laatst geopende tools staan hier ook.',
          'Account': 'Account', 'Sign in': 'Inloggen', 'Signed in as': 'Ingelogd als', 'Console': 'Console', 'Log out': 'Uitloggen' },
    de: { 'AI chat': 'KI-Chat', 'Everyday': 'Alltag', 'Desk': 'Arbeit', 'Play': 'Spielen', 'Learn': 'Lernen', 'Build': 'Bauen', 'Cloud': 'Cloud', 'Growth': 'Wachstum', 'Local': 'Lokal', 'Tools': 'Tools',
          'Products': 'Produkte', 'All products': 'Alle Produkte', 'Every Flisk product →': 'Jedes Flisk-Produkt →', 'Flisk products': 'Flisk-Produkte',
          'Talk to a human engineer': 'Sprich mit einem echten Engineer', 'Talk to a human engineer on Discord': 'Sprich auf Discord mit einem Engineer',
          'Get a free API key': 'Hol dir einen kostenlosen API-Key', 'Help us explore more': 'Hilf uns, mehr zu entdecken', 'Help us explore more: sponsor Flisk on GitHub': 'Hilf uns, mehr zu entdecken: Flisk auf GitHub sponsern', 'Sponsor Flisk on GitHub': 'Flisk auf GitHub sponsern',
          'Find a tool': 'Tool suchen', 'Your tools': 'Deine Tools', 'Pin': 'Anpinnen', 'Unpin': 'Lösen', 'No tool matches that.': 'Kein Tool gefunden.', 'New': 'Neu', 'Production': 'Produktion', 'Active': 'Aktiv', 'Experimental': 'Experimentell', 'Archived': 'Archiviert',
          'Star a tool to pin it. The last tools you opened show up here too.': 'Markiere ein Tool mit dem Stern, um es anzupinnen. Zuletzt geöffnete Tools erscheinen hier auch.',
          'Account': 'Konto', 'Sign in': 'Anmelden', 'Signed in as': 'Angemeldet als', 'Console': 'Console', 'Log out': 'Abmelden' },
    hi: { 'AI chat': 'AI चैट', 'Everyday': 'रोज़मर्रा', 'Desk': 'काम', 'Play': 'खेल', 'Learn': 'सीखें', 'Build': 'बनाएँ', 'Cloud': 'क्लाउड', 'Growth': 'विकास', 'Local': 'लोकल', 'Tools': 'टूल्स',
          'Products': 'प्रोडक्ट', 'All products': 'सभी प्रोडक्ट', 'Every Flisk product →': 'हर Flisk प्रोडक्ट →', 'Flisk products': 'Flisk प्रोडक्ट',
          'Talk to a human engineer': 'किसी इंजीनियर से बात करें', 'Talk to a human engineer on Discord': 'Discord पर किसी इंजीनियर से बात करें',
          'Get a free API key': 'मुफ़्त API कुंजी पाएँ', 'Help us explore more': 'और खोजने में हमारी मदद करें', 'Help us explore more: sponsor Flisk on GitHub': 'और खोजने में हमारी मदद करें: GitHub पर Flisk को स्पॉन्सर करें', 'Sponsor Flisk on GitHub': 'GitHub पर Flisk को स्पॉन्सर करें',
          'Find a tool': 'टूल खोजें', 'Your tools': 'आपके टूल', 'Pin': 'पिन करें', 'Unpin': 'पिन हटाएँ', 'No tool matches that.': 'कोई टूल नहीं मिला।', 'New': 'नया', 'Production': 'प्रोडक्शन', 'Active': 'सक्रिय', 'Experimental': 'प्रयोगात्मक', 'Archived': 'संग्रहीत',
          'Star a tool to pin it. The last tools you opened show up here too.': 'किसी टूल को पिन करने के लिए स्टार लगाएँ। आपके हाल में खोले गए टूल भी यहाँ दिखते हैं।',
          'Account': 'खाता', 'Sign in': 'साइन इन', 'Signed in as': 'इस रूप में साइन इन', 'Console': 'कंसोल', 'Log out': 'लॉग आउट' },
  };
  const words = WORDS[(document.documentElement.lang || '').slice(0, 2).toLowerCase()] || {};
  const t = (text) => words[text] || text;
  const here = window.location.hostname.replace(/^www\./, '');
  const isHere = (url) => new URL(url).hostname.replace(/^www\./, '') === here;
  // Count visits on every site that shows the bar, unless the page already has Flisk Analytics. data-domain is the site's own host.
  if (!document.querySelector('script[src*="flisk.sh/a.js"]')) {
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
  // The flagship link says which Flisk site sent the visitor, so analytics.flisk.si can show which site brings Chat its users.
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
  /* Inter ExtraLight, the same face as the Ranker headline. Web fonts load from the page, not the shadow root. */
  if (!document.querySelector('link[data-flisk-bar-font]')) {
    const f = document.createElement('link');
    f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600&family=Space+Grotesk:wght@700&display=swap'; f.setAttribute('data-flisk-bar-font', '');
    document.head.appendChild(f);
  }
  const root = host.attachShadow({ mode: 'open' });
  // Product mode: the bar names the site it is on (data-product, data-icon, data-text); data-accent marks it in the menu.
  const PRODUCT = OPT.product || '';
  const iconSrc = (i) => /^(https?:|\/|data:)/.test(i) ? i : `${HOME}/assets/icons/${i}.svg`;
  const chevron = '<svg class="chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>';

  // Labels next to a name: "New" for a recently added tool, and its GEL phase.
  const TAG = { new: 'New', production: 'Production', active: 'Active', experimental: 'Experimental', archived: 'Archived' };
  const tagsOf = (tags) => String(tags || '').split(' ').filter((k) => TAG[k]).map((k) => `<i class="tag ${k}">${esc(t(TAG[k]))}</i>`).join('');
  // One product in the menu. The pin button sits next to the link (a sibling, never nested inside it).
  const entry = ([name, url, icon, text, tags]) => `<div class="it" data-icon="${esc(icon)}"><a class="item" href="${esc(carry(url))}"${isHere(url) ? ' aria-current="page"' : ''}>
       <img src="${HOME}/assets/icons/${esc(icon)}.svg" alt="" width="20" height="20">
       <span><b>${esc(name)}${tagsOf(tags)}</b><small>${esc(text)}</small></span></a><button class="pin" type="button" aria-pressed="false" data-name="${esc(name)}" aria-label="${esc(t('Pin'))} ${esc(name)}">☆</button></div>`;
  const column = ([label, items, group]) => `<div class="grp"${group ? ' data-sub' : ''}><p>${esc(t(label))}</p>${items.map(entry).join('')}</div>`;
  // Menus with no group are the first row. Menus that share a group (Build) follow under one heading with that name.
  let lastGroup = '';
  const columns = MENUS.map((menu) => {
    const [, , group] = menu;
    const head = group && group !== lastGroup ? `<h2 class="gh">${esc(t(group))}</h2>` : '';
    lastGroup = group || '';
    return head + column(menu);
  }).join('');
  // The top of the menu: a search box, the visitor's pinned and recent tools, and the empty-search message.
  const finder = `<div class="find"><input type="search" placeholder="${esc(t('Find a tool'))}" aria-label="${esc(t('Find a tool'))}" autocomplete="off"><span class="cnt" aria-live="polite"></span></div>
      <div class="mine"><p>${esc(t('Your tools'))}</p><span class="hint">${esc(t('Star a tool to pin it. The last tools you opened show up here too.'))}</span><div class="mineList"></div></div>
      <p class="none" hidden>${esc(t('No tool matches that.'))}</p>`;
  // On the compact bar the key link is hidden and the same entry sits at the top of the menu (it is hidden on the full bar).
  const keyIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="11" r="2.75"/><path d="M7 9l6.5-6.5M11 4.5l1.75 1.75M9.5 6l1.5 1.5"/></svg>';
  const keyItem = !keyUrl ? '' : `<a class="item keyitem" href="${esc(keyUrl)}" target="_blank" rel="noopener">${keyIcon}<span><b>${esc(t('Get a free API key'))}</b></span></a>`;
  const chatIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg>';
  // The foot of the menu: the sentence of the tool under the pointer, then the two ways out.
  const foot = `<div class="foot"><span class="desc" aria-hidden="true"></span>
        <a class="help" href="https://discord.gg/qMu5Xn8Kaq" target="_blank" rel="noopener" aria-label="${esc(t('Talk to a human engineer on Discord'))}">${chatIcon}<span>${esc(t('Talk to a human engineer'))}</span></a>
        ${here === 'flisk.si' ? '' : `<a class="every" href="${esc(carry(HOME + '/'))}">${esc(t('Every Flisk product →'))}</a>`}</div>`;
  // One way to the other products: one button, one menu. Its id stays msw on a product site and mall elsewhere.
  const menuId = PRODUCT ? 'msw' : 'mall';
  const all = `<div class="menu all-menu">
      <button part="tone" class="allb" type="button" aria-expanded="false" aria-controls="${menuId}" aria-label="${esc(t('All products'))}"><svg class="gr" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h3.5v3.5H2zM6.25 2h3.5v3.5h-3.5zM10.5 2H14v3.5h-3.5zM2 6.25h3.5v3.5H2zM6.25 6.25h3.5v3.5h-3.5zM10.5 6.25H14v3.5h-3.5zM2 10.5h3.5V14H2zM6.25 10.5h3.5V14h-3.5zM10.5 10.5H14V14h-3.5z"/></svg><span class="long">${esc(t('All products'))}</span><span class="short">${esc(t('Products'))}</span>${chevron}</button>
      <div class="panel wide" part="tone" id="${menuId}" tabindex="-1" hidden>${keyItem}${finder}<div class="cols">${columns}</div>${foot}</div></div>`;
  const brand = PRODUCT
    ? `<a class="brand" part="tone" href="${esc(location.origin + '/')}"${OPT.text ? ` title="${esc(OPT.text)}"` : ''}><img class="pi" src="${esc(iconSrc(OPT.icon || 'flisk-cli'))}" alt="" width="28" height="28"><span class="pn">${esc(PRODUCT)}</span></a>`
    : ownsBrand ? '' : `<a class="brand home" part="tone" href="${esc(carry(HOME + '/'))}"><span class="mark" aria-hidden="true">&gt;_</span><span class="pn" translate="no">flisk</span></a>`;
  const [firstName, firstUrl] = FIRST;
  // Each line of the AI chat peek card opens the flagship with that question typed: chat.flisk.si reads ?q= on arrival,
  // puts it in the composer and never sends it (the visitor presses Enter). Built with the URL API so spaces and & in the
  // sentence are encoded, and applied before tracked()/carry(), which append their own parameters. Only Chat reads ?q=,
  // so the lines stay plain text if the flagship ever changes; on Chat itself the card is left out (see the nav markup).
  const readsQ = (() => { try { return /(^|\.)chat\.flisk\.si$/.test(new URL(firstUrl).hostname); } catch (e) { return false; } })();
  const peekAsk = (text) => { try { const u = new URL(firstUrl); u.searchParams.set('q', text); return u.toString(); } catch (e) { return firstUrl; } };
  // On Chat itself the product name is already the way to Chat, so the bar does not say it twice.
  const chatIsBrand = PRODUCT && firstUrl && isHere(firstUrl);
  const chat = !firstUrl || chatIsBrand ? '' : `<span class="firstw"><a class="first" part="tone" href="${esc(carry(tracked(firstUrl)))}"${isHere(firstUrl) ? ' aria-current="page"' : ''}>${esc(t(firstName))}</a>${PEEK[1] && PEEK[1].length && !isHere(firstUrl) ? `<div class="peek" part="tone"><b>${esc(t(PEEK[0]))}</b><ul>${PEEK[1].map((x) => { const q = t(x); return readsQ ? `<li><a href="${esc(carry(tracked(peekAsk(q))))}">${esc(q)}<span class="exa" aria-hidden="true">→</span></a></li>` : `<li>${esc(q)}</li>`; }).join('')}</ul><a href="${esc(carry(tracked(firstUrl)))}">${esc(t('Try it free'))} →</a></div>` : ''}</span>`;
  const acct = ACCOUNT[here];

  root.innerHTML = `
    <style>
      :host { all: initial; }
      /* Every colour comes from these tokens. They default to the dark Flisk look; paint() overrides them from the shared
         Flisk theme, or from the colour of the page the bar sits on. --pa is the site's own accent (data-accent). */
      nav { --bg: #0a0a0e; --panel: #141419; --ink: #ececf1; --line: rgba(255,255,255,0.1); --acc: #22c55e; --hi: #6ee7a0; --on: #0a0a0e; --warn: #fbbf24; --give: #f472b6; --pa: var(--acc);
            --dim: color-mix(in srgb, var(--ink) 72%, transparent); --wash: color-mix(in srgb, var(--ink) 7%, transparent);
            position: relative; display: flex; align-items: center; gap: 0.25rem; padding: 0 1rem; height: 2.5rem;
            background: var(--bg); border-bottom: 1px solid var(--line); color: var(--dim);
            font: 400 14px/1 Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: -0.005em; white-space: nowrap; -webkit-font-smoothing: antialiased; }
      nav.prod { height: 4rem; }
      a { color: inherit; text-decoration: none; }
      nav > * { flex-shrink: 0; }
      button { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; border-radius: 0.5rem; }
      a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 1px; }
      svg { flex: none; }
      /* The name of the site, then the one way to the others. */
      .brand { display: inline-flex; align-items: center; gap: 0.6rem; min-height: 2.25rem; padding: 0 0.25rem; border-radius: 0.5rem; color: var(--ink); font-weight: 600; font-size: 15px; }
      .pi { width: 1.75rem; height: 1.75rem; border-radius: 0.45rem; }
      .pn { overflow: hidden; text-overflow: ellipsis; }
      .mark { display: grid; place-items: center; width: 1.35rem; height: 1.35rem; border-radius: 0.35rem; background: var(--acc); color: var(--on); font: 700 9px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0; }
      .brand + .all-menu { margin-left: 0.5rem; padding-left: 0.75rem; border-left: 1px solid var(--line); }
      .allb, .first, .key, .give { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.25rem; padding: 0 0.65rem; border-radius: 0.5rem; }
      .allb:hover, .allb[aria-expanded="true"], .first:hover, .key:hover, .give:hover { color: var(--ink); background: var(--wash); }
      .allb .gr { display: none; width: 16px; height: 16px; fill: currentColor; }
      .allb .short { display: none; }
      .chev { width: 8px; height: 6px; fill: none; stroke: currentColor; stroke-width: 1.6; transition: transform .15s; }
      button[aria-expanded="true"] .chev { transform: rotate(180deg); }
      .end { margin-left: auto; }
      .firstw { position: relative; display: inline-flex; }
      .first { color: var(--ink); font-weight: 500; }
      .first[aria-current] { background: var(--wash); }
      .key svg, .keyitem svg, .help svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
      /* The sponsor link: quiet words with a pink heart, so it is easy to find and never louder than the page's own button. */
      .give svg { width: 13px; height: 13px; fill: var(--give); }
      /* The card under the chat link. It hangs from the link's right edge, so a hidden card never makes the page wider. */
      .peek { position: absolute; top: calc(100% + 0.5rem); right: 0; z-index: 6; width: 18rem; box-sizing: border-box; padding: 0.9rem; border-radius: 0.75rem; background: var(--panel); border: 1px solid var(--line);
              box-shadow: 0 16px 40px rgba(0,0,0,0.18); color: var(--ink); white-space: normal; font-size: 13px; line-height: 1.4;
              opacity: 0; visibility: hidden; transform: translate(0, 4px); transition: opacity .14s .12s, transform .14s .12s, visibility 0s .26s; }
      .peek::before { content: ''; position: absolute; left: 0; right: 0; top: -0.6rem; height: 0.6rem; }
      .firstw:hover .peek, .firstw:focus-within .peek { opacity: 1; visibility: visible; transform: translate(0, 0); transition-delay: .3s, .3s, 0s; }
      .peek b { display: block; margin: 0 0.5rem 0.4rem; font-weight: 600; }
      .peek ul { margin: 0 0 0.5rem; padding: 0; list-style: none; }
      .peek li { padding: 0; }
      /* The whole line is the link, so the row is the click and focus target, not just its text. */
      .peek li a { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.45rem 0.5rem; border-radius: 0.5rem; color: var(--dim); }
      .peek li a:hover, .peek li a:focus-visible { background: var(--wash); color: var(--ink); }
      .peek .exa { opacity: 0; }
      .peek li a:hover .exa, .peek li a:focus-visible .exa { opacity: 1; }
      .peek > a { display: inline-block; margin-left: 0.5rem; color: var(--hi); font-weight: 500; }
      @media (hover: none) { .peek { display: none; } }
      /* The menu. It hangs from the bar, so its place never depends on where the button is. */
      .menu { position: relative; }
      .all-menu { position: static; }
      .panel { position: absolute; top: calc(100% + 0.5rem); box-sizing: border-box; padding: 0.4rem; background: var(--panel); border: 1px solid var(--line); border-radius: 0.75rem;
               box-shadow: 0 16px 48px rgba(0,0,0,0.18); color: var(--dim); white-space: normal; text-align: left; line-height: 1.4; }
      .panel[hidden] { display: none; }
      /* An invisible bridge over the gap between the bar and the panel, so the pointer never leaves the menu on the way down. */
      .panel::before { content: ''; position: absolute; left: 0; right: 0; top: -1rem; height: 1rem; }
      .panel.wide:focus { outline: none; }
      .panel.wide { left: 0.5rem; width: min(64rem, calc(100vw - 1rem)); padding: 0.75rem 0.75rem 0; overflow-y: auto; overscroll-behavior: contain; }
      .cols { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem 0.5rem; align-items: start; }
      .gh { grid-column: 1 / -1; margin: 0; padding: 0.9rem 0.5rem 0; border-top: 1px solid var(--line); color: var(--ink); font-size: 13px; font-weight: 600; }
      .panel p { margin: 0 0 0.25rem; padding: 0 0.5rem; color: var(--dim); font-size: 12px; font-weight: 600; }
      .it { position: relative; }
      .item { display: flex; align-items: center; gap: 0.6rem; min-height: 2.1rem; box-sizing: border-box; padding: 0.3rem 0.5rem; border-radius: 0.5rem; color: var(--ink); }
      .it .item { padding-right: 2rem; }
      .item img { flex: none; width: 20px; height: 20px; border-radius: 5px; }
      .item span { min-width: 0; }
      .item b { display: block; font-weight: 500; font-size: 13.5px; }
      /* The sentence under a name is read out and searched on every screen; it shows while searching and where there is no pointer. */
      .item small { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .searching .item { align-items: flex-start; }
      .searching .item img { margin-top: 1px; }
      .searching .item small { position: static; display: block; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; color: var(--dim); font-size: 12px; }
      .item:hover, .item:focus-visible { background: var(--wash); }
      .item[aria-current] { background: color-mix(in srgb, var(--pa) 14%, transparent); }
      .item .tag { display: inline-block; margin-left: 0.4rem; color: var(--dim); font-style: normal; font-weight: 400; font-size: 11px; }
      .item .tag.new { color: var(--hi); font-weight: 600; }
      .item .tag.experimental { color: var(--warn); }
      .pin { position: absolute; top: 0.05rem; right: 0.1rem; width: 2rem; height: 2rem; color: var(--dim); font-size: 14px; }
      .pin[aria-pressed="true"] { color: var(--hi); }
      @media (hover: hover) { .pin[aria-pressed="false"] { opacity: 0; } .it:hover .pin, .pin:focus-visible { opacity: 1; } }
      .grp[hidden], .gh[hidden], .it[hidden], .mine[hidden], .none[hidden], .mine .hint[hidden] { display: none; }
      .find { display: flex; align-items: center; gap: 0.5rem; margin: 0 0 0.75rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: 0.5rem; }
      .find:focus-within { border-color: var(--ink); }
      .find input { flex: 1; min-width: 0; min-height: 2.5rem; padding: 0; border: 0; background: transparent; color: var(--ink); font: inherit; font-size: 14px; outline: none; }
      .find input::placeholder { color: var(--dim); }
      .cnt { font-size: 12px; }
      .mine { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.5rem; margin: 0 0 0.9rem; }
      .mine p { margin: 0; }
      .mine .hint { font-size: 12px; }
      .none { margin: 0.5rem 0 1rem; font-size: 13px; }
      .mineList { display: flex; flex-wrap: wrap; gap: 0.35rem; }
      .mineList a { display: flex; align-items: center; gap: 0.45rem; min-height: 2rem; padding: 0 0.7rem 0 0.45rem; border: 1px solid var(--line); border-radius: 0.5rem; color: var(--ink); font-size: 13px; }
      .mineList a:hover { background: var(--wash); }
      .mineList img { width: 18px; height: 18px; border-radius: 4px; }
      .foot { position: sticky; bottom: 0; display: flex; align-items: center; gap: 1rem; margin: 0.75rem -0.75rem 0; padding: 0.6rem 1.25rem; min-height: 3.25rem; box-sizing: border-box; background: var(--panel); border-top: 1px solid var(--line); font-size: 13px; }
      .desc { flex: 1; min-width: 0; font-size: 12.5px; }
      .foot a { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 1.75rem; border-radius: 0.3rem; color: var(--ink); white-space: nowrap; }
      .foot a:hover { text-decoration: underline; text-underline-offset: 3px; }
      .item.keyitem { display: none; margin-bottom: 0.5rem; border: 1px solid var(--line); }
      .keyitem svg { width: 20px; height: 16px; }
      /* The profile icon: signed out it is a person outline; signed in it is the GitHub avatar over the login's initials
         (the initials stay when the image cannot load). Its panel hangs from the right edge. */
      .me { position: relative; width: 2.25rem; height: 2.25rem; border-radius: 50%; color: var(--dim); font-weight: 600; font-size: 11px; line-height: 1; text-transform: uppercase; }
      .me:hover, .me[aria-expanded="true"] { color: var(--ink); background: var(--wash); }
      .me svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linejoin: round; stroke-linecap: round; }
      .me .av { position: absolute; inset: 4px; width: calc(100% - 8px); height: calc(100% - 8px); border-radius: 50%; object-fit: cover; }
      .me[data-in] { color: var(--ink); background: var(--wash); }
      .acct .panel { right: 0; width: 15rem; }
      .acct .item { width: 100%; }
      .acct .panel p.who { margin: 0.4rem 0 0.3rem; font-weight: 400; overflow-wrap: anywhere; }
      .acct .who b { color: var(--ink); font-weight: 600; }
      /* The compact bar: a short "Products" button and a heart for the sponsor link. Phones get it from the media query; wider
         windows get it from the .tight class the script sets when the full bar does not fit, so the bar never makes the page
         wider than the window. */
      @media (max-width: 760px) {
        nav { padding: 0 0.6rem; }
        .key { display: none; }
        .item.keyitem { display: flex; }
        .allb .long { display: none; }
        .allb .short { display: inline; }
        .give span, .peek { display: none; }
        .give { justify-content: center; min-width: 2.25rem; padding: 0; }
        .panel.wide { right: 0.5rem; width: auto; }
        .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .item { align-items: flex-start; min-height: 2.75rem; padding-top: 0.5rem; }
        .item img { margin-top: 1px; }
        .desc { display: none; }
        .foot { justify-content: space-between; flex-wrap: wrap; row-gap: 0; }
        .pin { top: 0.2rem; right: -0.25rem; }
      }
      /* A phone keeps two columns of names, so every product is a short scroll away; the sentences show while searching. */
      @media (max-width: 560px) {
        .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem 0.25rem; }
        .searching .cols { grid-template-columns: minmax(0, 1fr); }
        .item { gap: 0.45rem; padding-left: 0.25rem; }
        .it .item { padding-right: 2rem; }
        .item .tag { display: block; margin-left: 0; }
        .panel p, .gh { padding-left: 0.25rem; padding-right: 0.25rem; }
        .pin { opacity: 0.55; } .pin[aria-pressed="true"] { opacity: 1; }
        .mine .hint { flex-basis: 100%; padding: 0 0.25rem; }
        .foot { padding: 0.5rem 0.9rem; gap: 0.75rem; }
      }
      @media (max-width: 420px) {
        nav { gap: 0.1rem; padding: 0 0.4rem; }
        .brand { gap: 0.45rem; }
        .brand + .all-menu { margin-left: 0.15rem; padding-left: 0.3rem; }
        .allb, .first { padding: 0 0.4rem; }
      }
      /* Touch screens: every control gets a hit area of at least 40px. A mouse sees the same bar as before. */
      @media (pointer: coarse) {
        .brand, .allb, .first, .key, .give { min-height: 2.5rem; }
        .give { min-width: 2.5rem; }
        .me, .pin { width: 2.5rem; height: 2.5rem; }
        .item, .mineList a, .foot a { min-height: 2.75rem; }
      }
      nav.tight .key { display: none; }
      nav.tight .item.keyitem { display: flex; }
      nav.tight .allb .long, nav.tight .give span, nav.tight .peek { display: none; }
      nav.tight .allb .short { display: inline; }
      nav.tight .give { justify-content: center; min-width: 2.25rem; padding: 0; }
      /* A product bar with a long name on a narrow phone: the Products button becomes a grid icon, and on the narrowest the chat
         link goes too (Chat stays in the menu) and the name is shortened. */
      nav.tighter { gap: 0; }
      nav.tighter .allb .short, nav.tighter .allb .chev { display: none; }
      nav.tighter .allb .gr { display: block; }
      nav.tighter .brand + .all-menu, nav.tighter .help, nav.tighter .give, nav.tighter .menu.acct { margin-left: 0; margin-right: 0; }
      nav.tighter .allb, nav.tighter .first { padding: 0 0.35rem; }
      nav.tightest .first { display: none; }
      nav.tightest > .brand { min-width: 0; flex-shrink: 1; }
      @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
    </style>
    <nav aria-label="${esc(t('Flisk products'))}"${PRODUCT ? ' class="prod"' : ''}>
      ${brand}
      ${all}
      <span class="end"></span>
      ${chat}
      ${keyUrl ? `<a class="key" part="tone" href="${esc(keyUrl)}" target="_blank" rel="noopener">${keyIcon}<span>${esc(t('Get a free API key'))}</span></a>` : ''}
      <a class="give" href="https://github.com/sponsors/flisk-sh" target="_blank" rel="noopener" aria-label="${esc(t('Help us explore more: sponsor Flisk on GitHub'))}" title="${esc(t('Sponsor Flisk on GitHub'))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.25s-5.75-3.4-5.75-7.6A3.15 3.15 0 0 1 8 4.7a3.15 3.15 0 0 1 5.75 1.95c0 4.2-5.75 7.6-5.75 7.6z"/></svg><span>${esc(t('Help us explore more'))}</span></a>
      ${acct ? `<div class="menu acct"><button class="me" part="tone" type="button" aria-expanded="false" aria-controls="macct" aria-label="${esc(t('Account'))}"></button><div class="panel" part="tone" id="macct" hidden></div></div>` : ''}
    </nav>`;

  // A site whose CSP blocks images from flisk.si still gets a working menu, just without the icons.
  root.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  const nav = root.querySelector('nav');
  const buttons = [...root.querySelectorAll('.menu > button')];
  const panelOf = (b) => root.getElementById(b.getAttribute('aria-controls'));
  const close = (except) => buttons.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    panelOf(b).hidden = true;
  });
  const timers = new Map();
  const stopTimers = () => { timers.forEach((id) => clearTimeout(id)); timers.clear(); };
  // The menu fits the window it is in: never taller than the space under the bar, so a long list scrolls inside it, and
  // kept between the window's edges (it starts under the button's side of the bar).
  const fitPanel = (p) => {
    p.style.maxHeight = ''; p.style.left = '';
    p.style.maxHeight = `${Math.max(240, window.innerHeight - p.getBoundingClientRect().top - 8)}px`;
    if (nav.classList.contains('tight') || window.innerWidth <= 760 || !p.offsetParent) return;
    const gap = 8, box = p.offsetParent.getBoundingClientRect(), width = p.getBoundingClientRect().width;
    const at = p.parentElement.querySelector('button').getBoundingClientRect().left;
    const x = Math.max(gap, Math.min(at, document.documentElement.clientWidth - width - gap));
    p.style.left = `${x - box.left}px`;
  };
  const setOpen = (b, open) => {
    clearTimeout(timers.get(b));
    // Opening one menu closes the others; closing a menu leaves the others alone, so a late close
    // timer from the menu the pointer just left cannot shut the menu it moved onto.
    if (open) close(b);
    b.setAttribute('aria-expanded', String(open));
    const p = panelOf(b);
    p.hidden = !open;
    if (!open) { const q = p.querySelector('.find input'); if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); } }
    if (open && p.classList.contains('wide')) fitPanel(p);
    if (open && b.classList.contains('me')) paintAccount();
  };
  const isOpen = (b) => b.getAttribute('aria-expanded') === 'true';
  const canHover = window.matchMedia('(hover: hover)').matches;
  let hoverOpened = null;
  buttons.forEach((b) => b.addEventListener('click', (e) => {
    // A click on a menu the pointer already opened keeps it open instead of toggling it shut.
    // Keyboard clicks (detail 0) and touch still toggle.
    stopTimers();
    if (e.detail > 0 && hoverOpened === b) { hoverOpened = null; setOpen(b, true); return; }
    setOpen(b, !isOpen(b));
  }));
  // With a mouse, a menu also opens when the pointer rests on its button and closes shortly after the pointer leaves. It
  // stays open while the keyboard is inside it. Touch keeps tap to open.
  if (canHover) {
    root.querySelectorAll('.menu').forEach((m) => {
      const b = m.querySelector('button'), p = panelOf(b);
      const enter = (e) => {
        if (e.pointerType === 'touch') return;
        stopTimers();
        if (!isOpen(b)) timers.set(b, setTimeout(() => { hoverOpened = b; setOpen(b, true); }, 120));
      };
      const leave = (e) => {
        if (e.pointerType === 'touch') return;
        stopTimers();
        const held = root.activeElement;
        if (held && p.contains(held) && held.matches(':focus-visible')) return; // typing or tabbing inside it
        timers.set(b, setTimeout(() => { if (hoverOpened === b) hoverOpened = null; setOpen(b, false); }, 300));
      };
      [b, p].forEach((el) => { el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave); });
    });
  }
  // Keyboard: Down on a menu button opens it and moves in; Up and Down walk the links; Escape closes and returns to the
  // button; tabbing out of a menu closes it.
  const stops = (p) => [...p.querySelectorAll('a[href], input, button.out')].filter((el) => el.offsetParent || el.getClientRects().length);
  root.querySelectorAll('.menu').forEach((m) => {
    const b = m.querySelector('button'), p = panelOf(b);
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (e.target === b) {
        e.preventDefault();
        if (!isOpen(b)) setOpen(b, true);
        const list = stops(p);
        const to = e.key === 'ArrowDown' ? list[0] : list[list.length - 1];
        if (to) to.focus();
        return;
      }
      const list = stops(p), at = list.indexOf(e.target);
      if (at < 0) return;
      e.preventDefault();
      const next = list[at + (e.key === 'ArrowDown' ? 1 : -1)];
      (next || (e.key === 'ArrowUp' ? b : list[0])).focus();
    });
    m.addEventListener('focusout', (e) => { if (e.relatedTarget && !m.contains(e.relatedTarget)) setOpen(b, false); });
  });
  // Search, pins and recent tools in the menu. Pins and recents are two small cookies, shared by every *.flisk.si site
  // like the look; they are written only when the visitor pins a tool or opens one. Without cookies the search still works.
  const cookie = (k) => ((document.cookie.match(new RegExp('(?:^|;\\s*)' + k + '=([a-z0-9,-]*)')) || [])[1] || '').split(',').filter(Boolean);
  const keep = (k, list) => { try { document.cookie = `${k}=${list.join(',')}; Path=/; Max-Age=31536000; SameSite=Lax${onFlisk ? '; Domain=.flisk.si' : ''}${location.protocol === 'https:' ? '; Secure' : ''}`; } catch (e) { /* cookies blocked: nothing is remembered */ } };
  const wide = [...root.querySelectorAll('.panel.wide')];
  const paintTools = () => {
    const pins = cookie('flisk_pins'), rec = cookie('flisk_recent').filter((i) => !pins.includes(i)).slice(0, 4);
    wide.forEach((p) => {
      const linkOf = (i) => p.querySelector(`.it[data-icon="${CSS.escape(i)}"] .item`);
      const list = [...pins, ...rec].filter(linkOf), box = p.querySelector('.mineList');
      box.replaceChildren(...list.map((i) => {
        const src = linkOf(i), a = document.createElement('a'), im = document.createElement('img'), s = document.createElement('span');
        a.href = src.href; a.dataset.icon = i; im.src = `${HOME}/assets/icons/${i}.svg`; im.alt = ''; im.width = 18; im.height = 18; s.textContent = src.closest('.it').querySelector('.pin').dataset.name;
        a.append(im, s); return a;
      }));
      p.querySelector('.mine .hint').hidden = list.length > 0;
      p.querySelectorAll('.pin').forEach((b) => {
        const on = pins.includes(b.closest('.it').dataset.icon);
        b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '★' : '☆'; b.setAttribute('aria-label', `${t(on ? 'Unpin' : 'Pin')} ${b.dataset.name}`);
      });
    });
  };
  wide.forEach((p) => {
    const input = p.querySelector('.find input'), cnt = p.querySelector('.cnt'), none = p.querySelector('.none'), desc = p.querySelector('.desc'), its = [...p.querySelectorAll('.it')];
    const run = () => {
      const v = input.value.trim().toLowerCase();
      let n = 0;
      its.forEach((el) => { const hit = !v || el.textContent.toLowerCase().includes(v); el.hidden = !hit; if (hit) n += 1; });
      p.querySelectorAll('.grp').forEach((g) => { g.hidden = ![...g.querySelectorAll('.it')].some((el) => !el.hidden); });
      p.querySelectorAll('.gh').forEach((h) => { h.hidden = ![...p.querySelectorAll('.grp[data-sub]')].some((g) => !g.hidden); });
      p.querySelector('.mine').hidden = !!v;
      p.classList.toggle('searching', !!v);
      cnt.textContent = v ? `${n} / ${its.length}` : '';
      none.hidden = n > 0;
    };
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && input.value) { input.value = ''; run(); e.stopPropagation(); }
      if (e.key === 'Enter') { const a = p.querySelector('.it:not([hidden]) .item'); if (a) a.click(); }
    });
    // The sentence of the tool under the pointer or the keyboard shows at the foot of the menu.
    const say = (e) => { const it = e.target.closest && e.target.closest('.it'); if (it && desc) desc.textContent = it.querySelector('small').textContent; };
    p.addEventListener('pointerover', say);
    p.addEventListener('focusin', say);
  });
  root.addEventListener('click', (e) => {
    const el = e.composedPath()[0];
    const pin = el.closest && el.closest('.pin');
    if (pin) {
      const icon = pin.closest('.it').dataset.icon, pins = cookie('flisk_pins');
      keep('flisk_pins', pins.includes(icon) ? pins.filter((i) => i !== icon) : [...pins, icon]);
      paintTools();
      return;
    }
    const link = el.closest && el.closest('.it .item, .mineList a');
    if (link) { const icon = link.dataset.icon || link.closest('.it').dataset.icon; keep('flisk_recent', [icon, ...cookie('flisk_recent').filter((i) => i !== icon)].slice(0, 8)); }
  });
  paintTools();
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
  window.addEventListener('resize', () => wide.forEach((p) => { if (!p.hidden) fitPanel(p); }));
  document.addEventListener('click', (e) => { if (!e.composedPath().includes(host)) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const held = buttons.find((b) => isOpen(b) && panelOf(b).contains(root.activeElement));
    stopTimers();
    close();
    if (held) held.focus();
  });
  // Behind a flag while we test it: the Products menu shows the product map. ?flisk_map=1 turns it on and remembers it, ?flisk_map=0 turns it off.
  // Off by default; the map script loads only when the flag is on and the window is wide enough for it.
  const MAPKEY = 'flisk_map';
  let mapFlag = new URLSearchParams(location.search).get(MAPKEY);
  if (mapFlag === '1' || mapFlag === '0') {
    try { document.cookie = `${MAPKEY}=${mapFlag}; Path=/; Max-Age=${mapFlag === '1' ? 31536000 : 0}; SameSite=Lax${onFlisk ? '; Domain=.flisk.si' : ''}${location.protocol === 'https:' ? '; Secure' : ''}`; } catch (e) { /* cookies blocked: the link parameter still works for this page */ }
  } else mapFlag = (document.cookie.match(/(?:^|;\s*)flisk_map=(1)/) || [])[1] || '';
  if (mapFlag === '1' && window.innerWidth >= 760) {
    const ms = document.createElement('script');
    ms.src = `${HOME}/assets/bar-map.js?v={{ site.time | date: '%s' }}`; // a new build gets a new URL, so the CDN cache never serves an old map
    ms.onload = () => { if (window.fliskBarMap) window.fliskBarMap(root.getElementById('mall') || root.getElementById('msw'), { home: HOME, carry }); };
    document.head.appendChild(ms);
  }
  // Switch to the compact bar when the full one would run past the right edge. Measures the bar's own items
  // (the menu panel is absolute, so it does not count), and again on resize and once the fonts load.
  const fit = () => {
    nav.classList.remove('tight', 'tighter', 'tightest');
    const edge = nav.getBoundingClientRect().right;
    const over = () => [...nav.children].some((c) => c.getBoundingClientRect().right > edge + 0.5);
    // Still too wide after the compact bar (a long product name, the free key and the profile icon): shrink the controls next.
    for (const step of ['tight', 'tighter', 'tightest']) { if (!over()) break; nav.classList.add(step); }
  };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(host); else window.addEventListener('resize', fit);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fit); // a font that arrives later widens the words
  }
  window.addEventListener('load', fit);
  const set = (k, v) => nav.style.setProperty(`--${k}`, v);
  // Colour helpers for paint(): parse #hex, rgb()/rgba() or any other CSS colour, lay a colour over a background, and
  // measure WCAG contrast.
  const rgb = (c) => {
    if (c[0] === '#') { let h = c.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1); }
    if (/^rgba?\(/.test(c)) { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; }
    // oklch(), lab(), color() and friends: let a one-pixel canvas turn it into sRGB.
    const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    if (!x) return [0, 0, 0, 0];
    x.fillStyle = c; x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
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
  // The colour the visitor sees behind the page: the body's background over the root's, over the browser's own white. A page
  // that paints no colour at all but writes in light text (a gradient or an image behind it) counts as dark.
  const pageColour = () => {
    const layers = [document.documentElement, document.body].map((el) => el && rgb(getComputedStyle(el).backgroundColor)).filter((c) => c && c[3] > 0);
    // With no colour of its own, the page shows the browser's canvas: white, or near-black for a dark color-scheme.
    let under = [255, 255, 255];
    if (!layers.length && document.body && lum(rgb(getComputedStyle(document.body).color).slice(0, 3)) > 0.4) {
      under = /dark/.test(getComputedStyle(document.documentElement).colorScheme) ? [18, 18, 18] : [10, 10, 14];
    }
    return layers.reduce((u, c) => over(c, u), under);
  };
  const paint = () => {
    if (OPT.accent) nav.style.setProperty('--pa', OPT.accent);
    const t = THEMES[theme];
    if (t) {
      // A chosen look: its own tokens, made safe to read. A see-through surface (geist-glass) is laid over the bar colour so
      // the menu panel is solid, and the accent text is kept at 4.5:1 or better.
      const bg = rgb(t.bg), ink = rgb(t.ink), acc = rgb(t.accent);
      const panel = over(rgb(t.surface), bg);
      const first = t.mode === 'dark' ? [t.accentInk, t.accent] : [t.accent, t.accentInk];
      const dark = lum(bg.slice(0, 3)) < 0.18;
      set('bg', t.bg); set('panel', css(panel)); set('ink', t.ink); set('line', t.line); set('acc', t.accent);
      set('hi', css(readable(first.map((c) => over(rgb(c), bg)), [bg, panel], ink)));
      set('on', css([rgb(t.onAccent), [255, 255, 255, 1], [0, 0, 0, 1]].map((c) => c.slice(0, 3))
        .reduce((a, c) => (ratio(a, acc) >= 4.5 || ratio(a, acc) >= ratio(c, acc) ? a : c))));
      set('warn', dark ? '#fbbf24' : '#92400e'); set('give', dark ? '#f472b6' : '#db2777');
      return;
    }
    // No look chosen: the bar takes the colour of the page it sits on, with light or dark text, whichever reads better.
    const bg = pageColour();
    const dark = ratio([255, 255, 255], bg) > ratio([0, 0, 0], bg);
    set('bg', css(bg));
    set('panel', dark ? css(over([255, 255, 255, 0.05], bg)) : '#ffffff');
    set('ink', dark ? '#ececf1' : '#16161a');
    set('line', dark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.1)');
    set('acc', dark ? '#22c55e' : '#15803d'); set('hi', dark ? '#6ee7a0' : '#166534'); set('on', dark ? '#0a0a0e' : '#ffffff');
    set('warn', dark ? '#fbbf24' : '#92400e'); set('give', dark ? '#f472b6' : '#db2777');
  };
  // Pages change colour after the bar arrives (a late stylesheet, a theme switch, the system going dark), so paint again then.
  const follow = () => {
    let queued = false;
    const soon = () => {
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; paint(); }, 60);
      setTimeout(paint, 500); // after a colour transition on the page has finished
    };
    if (window.MutationObserver) {
      const seen = new MutationObserver(soon);
      for (const el of [document.documentElement, document.body]) seen.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'] });
    }
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    if (scheme.addEventListener) scheme.addEventListener('change', soon);
    window.addEventListener('load', soon);
  };
  const mount = () => { document.body.insertBefore(host, document.body.firstChild); paint(); fit(); follow(); };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
