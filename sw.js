// Kill switch (Majid 2026-12-17): the Mushaf page cache is removed.
// Caching cross-origin (opaque) page images in Cache Storage stalled
// page loads for minutes on Majid's phone: every opaque entry counts
// as several MB of quota, so the rolling cache choked storage and
// later page fetches queued behind it. Pages now load straight from
// the network again, with the browser's own HTTP cache and the app's
// neighbour preload doing the speeding up. This worker only cleans
// up after the old one: it takes over at once, deletes the page
// caches, unregisters itself, and never intercepts a request.
self.addEventListener('install', event => { self.skipWaiting(); });
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names
        .filter(n => n.indexOf('qs-mushaf-pages-') === 0)
        .map(n => caches.delete(n)));
    } catch (e) {}
    try { await self.clients.claim(); } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
  })());
});
