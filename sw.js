const CACHE = 'vencimento-v29';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'VencimentoModels.js', 'SupplementCalculator.js', 'PayslipMonthlyEstimate.js', 'PersonalFinanceModels.js', 'SupportModels.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

FILES.push('ShiftAnalytics.js', 'IRSJovem.js', 'SettingsView.js', 'SiadapRules.js', 'PreventionSettings.js');
FILES.push('MainActivity.js');
FILES.push('AppUpdates.js');
FILES.push('InvoicePhoto.js');
FILES.push('Cashback.js');
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())
));

self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys
    .filter(key => (key.startsWith('vencimento-') || key === 'shiftly-v1') && key !== CACHE)
    .map(key => caches.delete(key)))
  ).then(() => self.clients.claim())
));

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'vencimento-update') return;
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const client = list.find(item => 'focus' in item);
    return client ? client.focus() : clients.openWindow('./');
  }));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(event.request, {cache: 'no-cache'}).then(async response => {
      if (response.ok) {
        const copy = response.clone();
        await caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => caches.match(event.request).then(response => response ||
      (event.request.mode === 'navigate' ? caches.match('index.html') : Response.error())
    ))
  );
});
