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
    :root { --bg: #fbfdfc; --ink: #101412; --dim: #56605a; --line: #dfe7e2; --acc: #137a3c; --on: #fff; }
    @media (prefers-color-scheme: dark) { :root { --bg: #0a0a0e; --ink: #ececf1; --dim: #a0a0ab; --line: #26262e; --acc: #22c55e; --on: #0a0a0e; } }
    body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 'Flisk Sans', ui-sans-serif, system-ui, sans-serif; }
    main { max-width: 36rem; margin: 0 auto; padding: 2.5rem 1.25rem 3rem; }
    h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 0.5rem; }
    p { margin: 0 0 1rem; }
    a { color: var(--acc); }
    button { font: inherit; font-weight: 600; min-height: 2.75rem; padding: 0 1.25rem; border-radius: 999px; border: 1px solid var(--acc); background: var(--acc); color: var(--on); cursor: pointer; }
    button.off { background: transparent; color: var(--acc); }
    button:disabled { opacity: 0.5; cursor: default; }
    :focus-visible { outline: 2px solid #4dd0ff; outline-offset: 2px; }
    #status { color: var(--dim); min-height: 1.5rem; margin-top: 0.75rem; }
    ol { list-style: none; padding: 0; margin: 2rem 0 0; }
    li { border-top: 1px solid var(--line); padding: 1.25rem 0; }
    li h2 { font-size: 1.1rem; margin: 0 0 0.25rem; }
    li p, time, .small { color: var(--dim); }
    time, .small { font-size: 0.875rem; }
    li p { margin: 0.25rem 0 0; }
  </style>
</head>
<body>
  <main id="main">
    <h1>Product updates</h1>
    <p>${esc(ABOUT)}</p>
    <button id="toggle" type="button" hidden>Notify me</button>
    <p id="status" role="status" aria-live="polite"></p>
    <noscript><p>Notifications need JavaScript. The updates are listed below.</p></noscript>
    <p class="small">No account and no email. We keep only the address your browser gives us for notifications. <a href="https://flisk.si/privacy/#product-updates-updatesfliskisi">Privacy</a></p>
    ${updates.length ? `<ol>${updates.map((u) => `<li><time datetime="${esc(u.date)}">${esc(day(u.date))}</time><h2><a href="${esc(u.link)}">${esc(u.title)}</a></h2><p>${esc(u.text)}</p></li>`).join('')}</ol>` : '<ol><li><p>No updates yet. The first one will be listed here.</p></li></ol>'}
  </main>
  <script src="https://flisk.si/assets/footer.js" defer></script>
  <noscript><p class="small"><a href="https://flisk.si/privacy/">Privacy</a> · <a href="https://flisk.si/terms/">Terms</a></p></noscript>
  <script src="https://flisk.si/assets/bar.js" data-product="Product updates" data-icon="skills" data-accent="#22c55e" data-text="What is new on Flisk, as browser notifications." defer></script>
  <script src="/app.js" defer></script>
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
    say(apple ? 'On iPhone and iPad: press Share, then "Add to Home Screen", and open the page from there.' : 'This browser cannot show notifications from websites. The updates are listed below.');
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
