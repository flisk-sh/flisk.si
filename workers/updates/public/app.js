// The list and the one button. The browser's question appears only after a press (docs/adr/0008).
const $ = (id) => document.getElementById(id);
const say = (words) => { $('said').textContent = words; };

const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  .then((r) => { if (!r.ok) throw new Error(`${r.status}`); });

async function list() {
  try {
    const updates = await (await fetch('https://flisk.si/updates.json')).json();
    for (const u of updates.slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date))) {
      const item = document.createElement('li');
      const link = Object.assign(document.createElement('a'), { href: u.url, textContent: u.title });
      const text = Object.assign(document.createElement('p'), { textContent: u.text });
      const day = Object.assign(document.createElement('time'), { dateTime: u.date, textContent: new Date(u.date).toLocaleDateString('en', { dateStyle: 'medium' }) });
      item.append(link, text, day);
      $('list').append(item);
    }
    if (!updates.length) $('list').append(Object.assign(document.createElement('li'), { textContent: 'No updates yet.' }));
  } catch { $('list').append(Object.assign(document.createElement('li'), { textContent: 'The list could not load. Reload the page to try again.' })); }
}

async function button() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent);
    say(isApple ? 'On iPhone and iPad: press Share, then "Add to Home Screen", and open this page from there.' : 'This browser cannot show notifications. The list below has every update.');
    return;
  }
  const worker = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  // Fetched ahead: Safari asks for permission only straight after a press.
  const { publicKey } = await (await fetch('/api/key')).json();
  let subscription = await worker.pushManager.getSubscription();
  // A browser that subscribed before is sent again, in case our side lost it.
  if (subscription) await post('/api/subscribe', subscription.toJSON());

  const b = $('toggle');
  const show = () => {
    b.textContent = subscription ? 'Turn off' : 'Notify me';
    b.toggleAttribute('data-on', !!subscription);
    b.hidden = false;
  };
  show();
  if (subscription) say('Notifications are on in this browser.');

  b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      if (subscription) {
        await post('/api/unsubscribe', { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
        subscription = null;
        say('Notifications are off.');
      } else {
        const made = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
        try { await post('/api/subscribe', made.toJSON()); } catch (e) { await made.unsubscribe(); throw e; }
        subscription = made;
        say('Notifications are on in this browser.');
      }
    } catch {
      say(Notification.permission === 'denied' ? 'Your browser blocks notifications from this page. Change it next to the address bar.' : 'That did not work. Please try again.');
    }
    b.disabled = false;
    show();
  });
}

list();
button().catch(() => say('Notifications could not start. Reload the page to try again.'));
