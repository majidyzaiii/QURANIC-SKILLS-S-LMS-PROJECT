// Quranic Skills LMS service worker (2026-12-21).
// Purpose: make the LMS installable as a real app (not a shortcut).
// Safety rule: NETWORK FIRST for everything same-origin, so a new
// deploy is never hidden behind a stale cache. The cache is only an
// offline fallback for the app shell. Cross-origin requests (Mushaf
// pages, fonts, Firebase, audio) are never intercepted or cached:
// caching opaque cross-origin images stalled loads on the phone in
// December 2026, so that stays removed.
const CACHE = 'qs-pwa-v172';
// Static code/assets live in a cache that survives deploys
// (2026-12-31 speed fix). Before this, every deploy bumped CACHE
// and activate deleted the old cache, so the first open after
// EVERY update re-downloaded app.js + Firebase + CSS from scratch
// (measured 3.4s to boot on slow 4G) even though only one file had
// changed. Versioned URLs (app.js?v=hash) can never go stale, and
// the unversioned vendor scripts only change when STATIC_CACHE is
// bumped together with them.
const STATIC_CACHE = 'qs-static-v1';
// Speed (2026-12-31): the two icon SVGs (103KB of embedded PNG) are
// NOT precached any more. Install fetched them in competition with
// app.js/Firebase on a fresh open after site-data clear, slowing the
// first portal load; the manifest and notifications fetch the icon
// when they actually need it.
const SHELL = [
  './',
  './manifest.webmanifest',
  './assets/logo.svg?v=2'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  // Cache shell entries one by one: cache.addAll is atomic, so one
  // failed asset used to leave NO shell cached at all, and then a
  // failed navigation had no fallback and the portal never opened
  // (2026-12-31 stuck-device incident).
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      let shellHtml = '';
      await Promise.all(SHELL.map(async path => {
        try {
          const res = await fetch(path, { cache: 'reload' });
          if (res && res.ok && !res.redirected) {
            if (path === './') {
              try { shellHtml = await res.clone().text(); } catch (e) {}
            }
            await cache.put(path, res);
          }
        } catch (e) {}
      }));
      // Fourth audit group 5 (offline shell complete): precache the
      // versioned code/CSS the shell actually references (app.js,
      // Firebase, styles), parsed from the shell itself so hashes
      // can never drift. Only missing entries are fetched, into the
      // persistent static cache, so a first offline open after
      // install renders the portal instead of a blank page. The
      // Library bundle stays lazy (not referenced by the shell).
      if (shellHtml) {
        const statik = await caches.open(STATIC_CACHE);
        const urls = new Set();
        const re = /(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g;
        let m;
        while ((m = re.exec(shellHtml))) {
          try {
            const u = new URL(m[1], self.location.href);
            if (u.origin === self.location.origin) urls.add(u.href);
          } catch (e) {}
        }
        await Promise.all(Array.from(urls).map(async url => {
          try {
            if (await statik.match(url)) return;
            const res = await fetch(url);
            if (res && res.ok && !res.redirected) await statik.put(url, res);
          } catch (e) {}
        }));
      }
    } catch (e) {}
  })());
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
    if (isStatic && /[?&]v=/.test(url.search)) {
      const hit = await caches.match(req);
      if (hit) return hit;
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(STATIC_CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return fresh;
    }
    // Group 4 (medium): an UNVERSIONED static file must never be
    // cache-first — its content can change under the same name and
    // the old copy would be served forever. Network first, cache
    // only as the offline fallback.
    if (isStatic) {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok && !fresh.redirected) {
          const copy = fresh.clone();
          caches.open(STATIC_CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return fresh;
      } catch (e) {
        const hit = await caches.match(req);
        if (hit) return hit;
        throw e;
      }
    }
    // Navigation: network-first, cache only as offline fallback.
    // The 1.8s slow-network race added 2026-12-31 served the saved
    // './index.html' shell, but the host redirects /index.html to /
    // so that cached response is a REDIRECTED response; returning
    // it for a navigation fails with ERR_FAILED and the portal
    // never opens on a slow connection (reproduced locally).
    // No race, and the fallback shell is './' only, never
    // './index.html'. (v143 also shipped `await network` with
    // `network` undefined, so every navigation threw and depended
    // entirely on the cached shell; fixed in v144.)
    try {
      const fresh = await fetch(req);
      if (req.mode === 'navigate' && fresh && fresh.ok && !fresh.redirected) {
        const copy = fresh.clone();
        caches.open(CACHE).then(cache => cache.put('./', copy)).catch(() => {});
      }
      return fresh;
    } catch (e) {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached && !cached.redirected) return cached;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./');
        if (shell && !shell.redirected) return shell;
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
        const n = Math.min(9999, Math.max(0, Math.floor(Number(data.badgeCount) || 0)));
        if (n > 0 && self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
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
