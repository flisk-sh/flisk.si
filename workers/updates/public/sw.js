// Shows an update when it arrives, also when no Flisk page is open.
self.addEventListener('push', (event) => {
  let u = {};
  try { u = event.data.json(); } catch { /* a push must always show something */ }
  event.waitUntil(self.registration.showNotification(u.title || 'Flisk', {
    body: u.body || 'There is a new product update.',
    icon: '/icon-192.png',
    tag: u.tag,
    data: { url: u.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
