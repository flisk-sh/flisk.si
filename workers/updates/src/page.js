// The page, its script and the service worker. The words are English.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const ABOUT = 'New products, major features and fixes from Flisk. Turn on browser notifications and hear about them, at most once a week.';

export const page = (updates) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Product updates · Flisk</title>
  <meta name="description" content="${esc(ABOUT)}">
  <link rel="canonical" href="https://updates.flisk.si/">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Flisk product updates">
  <meta property="og:description" content="${esc(ABOUT)}">
  <meta property="og:url" content="https://updates.flisk.si/">
  <meta property="og:image" content="https://flisk.si/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="https://flisk.si/assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="https://flisk.si/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">
  <script defer data-domain="updates.flisk.si" src="https://flisk.sh/a.js"></script>
  <style>
@font-face{font-family:Handjet;src:url(https://raw.githubusercontent.com/flisk-sh/gel/ad4ab189d0234542ebc16a4559298b046ad6f2b5/site/public/assets/handjet.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--paper:light-dark(#fcfbf8,#10110f);--alt:light-dark(#f4f3ee,#161815);--card:light-dark(#fff,#1c1f1b);--ink:light-dark(#12130f,#f2f2ea);--dim:light-dark(#5b5e54,#a9aca0);--line:light-dark(#e3e1d8,#2b2e29);--edge:light-dark(#8d8f84,#6d7167);--dot:light-dark(#d9d6cb,#2c302a);--acc:light-dark(#166534,#6ee7a0);--warn:light-dark(#854d0e,#facc6b);--mono:"JetBrains Mono",ui-monospace,Menlo,monospace;--pad:clamp(20px,5.6vw,72px)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-padding-top:80px}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.5 "Flisk Sans",system-ui,sans-serif;letter-spacing:normal;-webkit-font-smoothing:antialiased}
a{color:inherit;text-underline-offset:3px}:focus-visible{outline:2px solid var(--acc);outline-offset:3px}main:focus{outline:0}
.skip{position:absolute;left:-9999px;top:8px;z-index:99;padding:8px 14px;background:var(--ink);color:var(--paper);font-weight:600}.skip:focus{left:8px}
.hd{border-bottom:1px solid var(--line)}
.top{display:flex;align-items:center;justify-content:space-between;gap:4px 20px;flex-wrap:wrap;min-height:64px;max-width:1280px;margin:0 auto;padding:0 var(--pad);font-size:14px}
.brand{padding:12px 0;font-size:17px;font-weight:600;letter-spacing:-.02em;text-decoration:none}.top nav{display:flex;gap:22px}.top nav a{padding:12px 0;text-decoration:none;white-space:nowrap}.top nav a:hover{box-shadow:inset 0 -2px 0 var(--acc)}
h1{margin:0 0 20px;font-size:clamp(34px,4.2vw,46px);line-height:1.05;font-weight:400;letter-spacing:-.045em;text-wrap:balance}
.px{display:block;font-family:Handjet,sans-serif;font-weight:520;font-size:1.13em;line-height:.9;letter-spacing:-.02em;color:var(--acc);font-variation-settings:"ELSH" 2,"ELGR" 1}
h2{margin:0 0 12px;font-size:22px;line-height:1.2;font-weight:500;letter-spacing:-.025em}h3{margin:0;font-size:18px;line-height:1.3;font-weight:500;letter-spacing:-.02em}
p{margin:0 0 16px}small,.dim{color:var(--dim)}small{font-size:14px}b{font-weight:600}
button,.btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 18px;border:1px solid var(--edge);border-radius:11px;background:var(--card);color:var(--ink);font:inherit;font-weight:500;text-decoration:none;cursor:pointer}
button:hover,.btn:hover{border-color:var(--ink)}.main{background:var(--ink);border-color:var(--ink);color:var(--paper)}
main{background:radial-gradient(circle,var(--dot) 1.05px,transparent 1.35px) 6px 6px/21.6px 21.6px}
.wrap{display:grid;gap:40px 56px;max-width:1232px;margin:0 auto;padding:48px calc(var(--pad) - 24px) 72px;border-inline:1px solid var(--line)}.wrap>*{min-width:0}
.lede{margin:20px 0 24px;max-width:36ch;font-size:18px;color:var(--dim)}.big h1{margin:0;font-size:clamp(42px,4.2vw,52px);line-height:1;letter-spacing:-.05em}
@media(min-width:900px){.wrap{grid-template-columns:minmax(0,21rem) minmax(0,1fr)}}
@media(max-width:639px){.wrap{border-inline:0;padding-inline:20px}.top nav{gap:18px}}
h2 a{text-decoration:none}h2 a:hover{text-decoration:underline}#toggle{min-height:52px;padding:10px 22px;background:var(--ink);border-color:var(--ink);color:var(--paper)}#toggle.off{background:var(--card);border-color:var(--edge);color:var(--ink)}button:disabled{opacity:.6;cursor:default}[hidden]{display:none!important}
#status{min-height:24px;margin:12px 0 20px}.small,time{font-size:14px;color:var(--dim)}
ol{margin:0;padding:0;list-style:none}ol li{display:flex;gap:16px;margin:0 0 16px;padding:20px 22px;background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:0 18px 30px -26px #0009}ol img{flex:none;border-radius:11px}ol div{flex:1;min-width:0}ol h2{margin:2px 0 4px;font-size:18px}ol p{margin:0;color:var(--dim)}
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="hd"><div class="top"><a class="brand" href="/">Product updates</a><nav aria-label="Product updates"><a href="/v1/updates">JSON</a><a href="https://github.com/flisk-sh/flisk.si/tree/main/updates">GitHub</a></nav></div></header>
  <main id="main" tabindex="-1" class="wrap">
    <div class="big">
    <h1>What is new <span class="px">on Flisk.</span></h1>
    <p class="lede">${esc(ABOUT)}</p>
    <button id="toggle" type="button" hidden>Notify me</button>
    <p id="status" class="dim" role="status" aria-live="polite"></p>
    <noscript><p>Notifications need JavaScript. The updates are listed on this page.</p></noscript>
    <p class="small">No account and no email. We keep only the address your browser gives us for notifications. <a href="https://flisk.si/privacy/#product-updates-updatesfliskisi">Privacy</a></p>
    </div>
    <div>
    ${updates.length ? `<ol>${updates.map((u) => `<li><img src="https://flisk.si/icon-192.png" width="44" height="44" alt=""><div><time datetime="${esc(u.date)}">${esc(day(u.date))}</time><h2><a href="${esc(u.link)}">${esc(u.title)}</a></h2><p>${esc(u.text)}</p></div></li>`).join('')}</ol>` : '<ol><li><p>No updates yet. The first one will be listed here.</p></li></ol>'}
    </div>
  </main>
  <script src="https://flisk.si/assets/footer.js" defer></script>
  <noscript><p class="small"><a href="https://flisk.si/privacy/">Privacy</a> · <a href="https://flisk.si/terms/">Terms</a></p></noscript>
  <script src="https://flisk.si/assets/bar.js" data-product="Product updates" data-icon="skills" data-accent="#22c55e" data-text="What is new on Flisk, as browser notifications." defer></script>
  <script src="/app.js" defer></script>
</body>
</html>
`;

export const notFound = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <meta name="color-scheme" content="light dark">
  <title>Page not found · Flisk</title>
  <link rel="icon" href="https://flisk.si/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">
  <style>body{margin:0;font:400 16px/1.5 "Flisk Sans",system-ui,sans-serif}main{max-width:36rem;margin:0 auto;padding:64px 20px}h1{font-weight:400}a{color:inherit;text-underline-offset:3px}</style>
</head>
<body>
  <main>
    <h1>Page not found</h1>
    <p>There is nothing at this address. <a href="/">See the product updates</a>.</p>
  </main>
  <script src="https://flisk.si/assets/bar.js" data-product="Product updates" data-icon="skills" data-accent="#22c55e" data-text="What is new on Flisk, as browser notifications." defer></script>
</body>
</html>
`;

export const clientScript = `// Turns notifications on and off. The browser's question appears only after a press.
(async () => {
  const button = document.getElementById('toggle');
  const status = document.getElementById('status');
  const say = (text) => { status.textContent = text; };
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    say(apple ? 'On iPhone and iPad: press Share, then "Add to Home Screen", and open the page from there.' : 'This browser cannot show notifications from websites. The updates are listed on this page.');
    return;
  }
  const raw = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const call = async (method, body) => {
    const res = await fetch('/v1/subscriptions', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  };
  const show = (on) => {
    button.textContent = on ? 'Turn off' : 'Notify me';
    button.classList.toggle('off', on);
    button.hidden = false;
    button.disabled = false;
  };
  let registration, publicKey;
  try {
    registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    publicKey = (await (await fetch('/v1/key')).json()).publicKey;
  } catch (error) {
    say('Notifications are not available right now. Try again later.');
    return;
  }
  let current = await registration.pushManager.getSubscription();
  // The browser still has a subscription: make sure we have it too (we drop addresses that stopped answering).
  let failed = '';
  if (current && Notification.permission === 'granted') await call('POST', current.toJSON()).catch(async (error) => {
    failed = error.message;
    await current.unsubscribe();
    current = null;
  });
  show(Boolean(current));
  if (failed) say('Notifications are off: ' + failed);
  else if (current) say('Notifications are on in this browser.');
  else if (Notification.permission === 'denied') say('Notifications are blocked for this site. Allow them next to the address bar, then press Notify me.');

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      if (current) {
        const { endpoint } = current;
        await call('DELETE', { endpoint });
        await current.unsubscribe();
        current = null;
        say('Notifications are off. We deleted the address.');
      } else {
        if (await Notification.requestPermission() !== 'granted') {
          say('Not turned on: the browser did not allow notifications.');
          show(false);
          return;
        }
        const made = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(publicKey) });
        try {
          await call('POST', made.toJSON());
        } catch (error) {
          await made.unsubscribe();
          throw error;
        }
        current = made;
        say('Notifications are on. A first one confirms it.');
      }
    } catch (error) {
      say('That did not work: ' + error.message);
    }
    show(Boolean(current));
  });
})();
`;

export const serviceWorker = `// Shows what we push and opens the link when it is pressed. It caches nothing.
self.addEventListener('push', (event) => {
  let message = {};
  try { message = event.data.json(); } catch (e) { /* a push without our text still has to show something */ }
  event.waitUntil(self.registration.showNotification(message.title || 'Flisk product update', {
    body: message.body || '',
    icon: 'https://flisk.si/icon-192.png',
    tag: message.tag,
    data: { url: message.url || 'https://updates.flisk.si/' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
`;

export const manifest = JSON.stringify({
  name: 'Flisk product updates',
  short_name: 'Flisk updates',
  start_url: '/',
  display: 'standalone',
  background_color: '#0a0a0e',
  theme_color: '#0a0a0e',
  icons: [{ src: 'https://flisk.si/icon-192.png', sizes: '192x192', type: 'image/png' }],
});

export const openapi = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'Flisk product updates', version: '1.0.0', description: 'The published updates. Turning on browser notifications needs a press in a browser, so it has no call for a program.' },
  servers: [{ url: 'https://updates.flisk.si' }],
  paths: {
    '/v1/updates': { get: { operationId: 'updatesList', summary: 'Published updates, newest first', responses: { 200: { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { updates: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, date: { type: 'string', format: 'date' }, title: { type: 'string' }, text: { type: 'string' }, link: { type: 'string', format: 'uri' } } } } } } } } } } } },
  },
});

export const llms = (updates) => `# Flisk product updates

> ${ABOUT}

- [Updates as JSON](https://updates.flisk.si/v1/updates)
- [OpenAPI](https://updates.flisk.si/openapi.json)
${updates.map((u) => `- [${u.title}](${u.link}): ${u.date}. ${u.text}`).join('\n')}
`;
