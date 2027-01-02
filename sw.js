// Быстрый запуск: приложение открывается из кэша, новая версия скачивается целиком в фоне
const C = 'vigram-v33';
const FILES = ['./', 'index.html', 'style.css', 'config.js', 'gifts3d.js', 'groups.js', 'profile.js', 'calls.js', 'bots.js', 'app.js', 'ui.js', 'extra.js', 'new.js', 'look.js', 'pack12.js', 'chatui.js', 'stories.js', 'owner.js', 'vime.js', 'more.js', 'catalog.js', 'icons.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.includes('.well-known')) return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true, cacheName: C}).then(hit => hit || fetch(e.request)));
});

/* уведомления, когда приложение закрыто */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.clients.matchAll({type: 'window'}).then(list => list.some(c => c.visibilityState === 'visible') ? null
    : self.registration.showNotification(d.title || 'Vigram', {body: d.body || 'Новое сообщение', tag: d.tag, renotify: !!d.tag, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [100, 50, 100]})));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => list.length ? list[0].focus() : self.clients.openWindow('./')));
});
