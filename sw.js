// Quranic Skills LMS service worker (2026-12-21).
// Purpose: make the LMS installable as a real app (not a shortcut).
// Safety rule: NETWORK FIRST for everything same-origin, so a new
// deploy is never hidden behind a stale cache. The cache is only an
// offline fallback for the app shell. Cross-origin requests (Mushaf
// pages, fonts, Firebase, audio) are never intercepted or cached:
// caching opaque cross-origin images stalled loads on the phone in
// December 2026, so that stays removed.
const CACHE = 'qs-pwa-v17-20261223-notification-open';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-maskable.svg',
  './assets/logo.png'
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

  const versioned = url.searchParams.has('v') && /\.(js|css)$/.test(url.pathname);
  event.respondWith((async () => {
    // Versioned files (app.js?v=..., styles.css?v=...) never change under
    // the same URL, so serve the cached copy at once: repeat opens are
    // instant and a slow network cannot show an error page.
    if (versioned) {
      const hit = await caches.match(req);
      if (hit) return hit;
    }
    try {
      let fresh;
      if (req.mode === 'navigate') {
        // Slow network: show the saved shell after 3.5s instead of the
        // browser error page; the fresh copy still updates the cache.
        fresh = await Promise.race([
          fetch(req),
          new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 3500))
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

// Phone notification cards: a server push (when a sender is added)
// shows the same card the app shows for a new bell item, and sets
// the installed app icon badge. Tapping a card opens the app.
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { try { data = { body: event.data.text() }; } catch (e2) {} }
  const title = data.title || 'Quranic Skills';
  const options = {
    body: data.body || '',
    icon: 'assets/logo-icon.png',
    badge: 'assets/logo-icon.png',
    tag: data.tag || 'qs-notification',
    renotify: true,
    vibrate: [80],
    data: { url: data.url || './', openTarget: data.openTarget || null }
  };
  event.waitUntil((async () => {
    try {
      const n = Number(data.badgeCount);
      if (!isNaN(n) && n > 0 && self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
      else if (n === 0 && self.navigator && self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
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
