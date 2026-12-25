// Quranic Skills LMS service worker (2026-12-21).
// Purpose: make the LMS installable as a real app (not a shortcut).
// Safety rule: NETWORK FIRST for everything same-origin, so a new
// deploy is never hidden behind a stale cache. The cache is only an
// offline fallback for the app shell. Cross-origin requests (Mushaf
// pages, fonts, Firebase, audio) are never intercepted or cached:
// caching opaque cross-origin images stalled loads on the phone in
// December 2026, so that stays removed.
const CACHE = 'qs-pwa-v85-20261225-taleem-stories-hadith-look';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-maskable.svg',
  './assets/logo.png',
  './app.js?v=20261225-taleem-stories-hadith-look',
  './styles.css?v=20261225-taleem-stories-hadith-look',
  './tailwind-static.css?v=20261225-taleem-stories-hadith-look',
  './firebase-app-compat.js',
  './firebase-auth-compat.js',
  './firebase-firestore-compat.js'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names
        .filter(n => n !== CACHE && (n.indexOf('qs-pwa-') === 0 || n.indexOf('qs-mushaf-pages-') === 0))
        .map(n => caches.delete(n)));
    } catch (e) {}
    try { await self.clients.claim(); } catch (e) {}
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  // Large data files always come straight from the network and are
  // never stored: Quran/Mushaf/emoji JSON and the PDF parts.
  if (/\.(json)$/.test(url.pathname) || /\.b64\.part\d+$/.test(url.pathname)) return;

  const isStatic = /\.(js|css)$/.test(url.pathname);
  event.respondWith((async () => {
    // Static code files are served from cache at once and refreshed in
    // the background (2026-12-23 speed fix). Versioned files
    // (app.js?v=...) never change under the same URL; the unversioned
    // Firebase scripts used to wait for the network on every open even
    // though a cached copy existed, which delayed the whole boot on a
    // slow connection. The background fetch keeps the cache current.
    if (isStatic) {
      const hit = await caches.match(req);
      if (hit) {
        fetch(req).then(fresh => {
          if (fresh && fresh.ok) {
            caches.open(CACHE).then(cache => cache.put(req, fresh)).catch(() => {});
          }
        }).catch(() => {});
        return hit;
      }
    }
    try {
      let fresh;
      if (req.mode === 'navigate') {
        // Slow network: show the saved shell after 2s instead of the
        // browser error page; the fresh copy still updates the cache.
        fresh = await Promise.race([
          fetch(req),
          new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 2000))
        ]);
      } else {
        fresh = await fetch(req);
      }
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return fresh;
    } catch (e) {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      throw e;
    }
  })());
});

// Phone notification cards: the server push sender
// (push-worker.js, Majid 2026-12-23) delivers these even when the
// app is fully closed;
// shows the same card the app shows for a new bell item, and sets
// the installed app icon badge. Tapping a card opens the app.
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { try { data = { body: event.data.text() }; } catch (e2) {} }
  const title = data.title || 'Quranic Skills';
  const options = {
    body: data.body || '',
    icon: 'assets/icon.svg',
    badge: 'assets/icon.svg',
    tag: data.tag || 'qs-notification',
    renotify: true,
    vibrate: [80],
    data: { url: data.url || './', openTarget: data.openTarget || null }
  };
  event.waitUntil((async () => {
    try {
      // Only touch the icon badge when the sender supplied a count;
      // a push without one must not clear the unread badge.
      if (data.badgeCount != null) {
        const n = Number(data.badgeCount);
        if (!isNaN(n) && n > 0 && self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
        else if (n === 0 && self.navigator && self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
      }
    } catch (e) {}
    await self.registration.showNotification(title, options);
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  const target = data.url || './';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of all) {
      if ('focus' in client) {
        try {
          await client.focus();
          // Already-open app: go straight to that notification's
          // place without reloading.
          client.postMessage({ type: 'qs-notification-open', openTarget: data.openTarget || null });
          return;
        } catch (e) {}
      }
    }
    // App was closed: open it with the destination in the address.
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
