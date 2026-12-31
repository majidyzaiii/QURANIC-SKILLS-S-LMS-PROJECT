// Quranic Skills LMS service worker (2026-12-21).
// Purpose: make the LMS installable as a real app (not a shortcut).
// Safety rule: NETWORK FIRST for everything same-origin, so a new
// deploy is never hidden behind a stale cache. The cache is only an
// offline fallback for the app shell. Cross-origin requests (Mushaf
// pages, fonts, Firebase, audio) are never intercepted or cached:
// caching opaque cross-origin images stalled loads on the phone in
// December 2026, so that stays removed.
const CACHE = 'qs-pwa-v142';
// Static code/assets live in a cache that survives deploys
// (2026-12-31 speed fix). Before this, every deploy bumped CACHE
// and activate deleted the old cache, so the first open after
// EVERY update re-downloaded app.js + Firebase + CSS from scratch
// (measured 3.4s to boot on slow 4G) even though only one file had
// changed. Versioned URLs (app.js?v=hash) can never go stale, and
// the unversioned vendor scripts only change when STATIC_CACHE is
// bumped together with them.
const STATIC_CACHE = 'qs-static-v1';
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
      // One-time migration: copy static files out of old shell
      // caches into the persistent static cache before deleting
      // them, so this deploy itself does not force a cold open.
      const statik = await caches.open(STATIC_CACHE);
      for (const n of names) {
        if (n === CACHE || n === STATIC_CACHE || n.indexOf('qs-pwa-') !== 0) continue;
        try {
          const oldCache = await caches.open(n);
          for (const req of await oldCache.keys()) {
            if (/\.(js|css|png|svg|jpg|jpeg|webp)$/.test(new URL(req.url).pathname) && !(await statik.match(req))) {
              const res = await oldCache.match(req);
              if (res) await statik.put(req, res);
            }
          }
        } catch (e) {}
      }
      // Prune superseded versioned files (app.js?v=oldhash) so the
      // persistent cache does not grow by ~1MB per deploy: keep the
      // two newest entries per pathname, delete the rest.
      try {
        const byPath = {};
        for (const req of await statik.keys()) {
          const path = new URL(req.url).pathname;
          (byPath[path] = byPath[path] || []).push(req);
        }
        for (const path of Object.keys(byPath)) {
          const list = byPath[path];
          for (const req of list.slice(0, Math.max(0, list.length - 2))) await statik.delete(req);
        }
      } catch (e) {}
      await Promise.all(names
        .filter(n => n !== CACHE && n !== STATIC_CACHE && (n.indexOf('qs-pwa-') === 0 || n.indexOf('qs-mushaf-pages-') === 0))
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

  const isStatic = /\.(js|css|png|svg|jpg|jpeg|webp)$/.test(url.pathname);
  event.respondWith((async () => {
    // Static files: cache-first from the persistent static cache,
    // with NO background re-download. The old stale-while-revalidate
    // re-downloaded app.js + Firebase + CSS (~470KB compressed) in
    // the background on EVERY warm open, competing with Auth and
    // Firestore for a slow connection. Versioned URLs never change
    // under the same name, so revalidating them buys nothing.
    if (isStatic) {
      const hit = await caches.match(req);
      if (hit) return hit;
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(STATIC_CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return fresh;
    }
    // Navigation: network-first, but on a slow connection do not
    // leave the user staring at a blank loading screen while the
    // shell downloads. If the network has not answered in 1.8s and
    // a saved shell exists, serve it at once; the network fetch
    // still completes in the background and updates the saved
    // shell, so the next open is current. (The old 800ms race
    // never updated the cache, which is how a PC stayed on old
    // code; this one always does. No forced reload: that looped.)
    const network = (async () => {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return fresh;
    })();
    if (req.mode === 'navigate') {
      const cachedShell = await caches.match('./index.html');
      if (cachedShell) {
        const winner = await Promise.race([
          network.then(r => ({ fresh: r })).catch(() => ({ failed: true })),
          new Promise(r => setTimeout(() => r({ slow: true }), 1800))
        ]);
        if (winner.fresh) return winner.fresh;
        if (winner.slow) event.waitUntil(network.catch(() => {}));
        return cachedShell;
      }
    }
    try {
      return await network;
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
