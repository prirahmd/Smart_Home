self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { data: { title: 'Rumah Pintar', body: event.data.text() } };
  }

  const data = payload.data || payload.notification || payload;
  const title = data.title || 'Rumah Pintar';
  const body = data.body || 'Ada pembaruan dari rumah pintar.';
  const kind = data.kind || 'info';
  const isDoorbell = kind === 'guest' || kind === 'parcel';
  const tab = data.tab || (isDoorbell ? 'kontrol' : 'beranda');
  const focusLcd = data.focusLcd === '1' || data.focusLcd === true || isDoorbell;
  const tag = data.tag || `smarthome-${kind}`;

  const options = {
    body,
    icon: '/icon.png',
    badge: '/icon.png',
    tag,
    renotify: true,
    silent: false,
    requireInteraction: true,
    vibrate: [300, 120, 300, 120, 300],
    timestamp: Date.now(),
    data: { kind, tab, focusLcd },
    ...(isDoorbell
      ? { actions: [{ action: 'reply', title: 'Balas Pesan' }] }
      : {}),
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data || {};
  const goReply =
    event.action === 'reply' || target.focusLcd || target.tab === 'kontrol';
  const targetTab = goReply ? 'kontrol' : target.tab || 'beranda';
  const targetUrl = goReply ? '/?tab=kontrol&reply=1' : '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            client.postMessage({
              type: 'OPEN_TAB',
              tab: targetTab,
              focusLcd: Boolean(goReply),
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
