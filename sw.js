// Mushaf page cache (Majid 2026-12-17): only Mushaf page images are
// cached, and only a small rolling set, so a phone with little free
// space is never filled up. Everything else passes straight through.
const MUSHAF_CACHE = 'qs-mushaf-pages-v1';
// Each page has two images (small w512 + sharp w720), so 60 entries
// is about 30 pages, a few MB. Oldest pages are evicted first.
const MUSHAF_MAX_ENTRIES = 60;
let mushafOrder = null;

function isMushafPageImage(url) {
  return (url.hostname === 'ia600401.us.archive.org' &&
      url.pathname.indexOf('BookReaderImages.php') !== -1 &&
      /[?&]page=n\d+_w(512|720)\.jpg/.test(url.search)) ||
    (url.hostname === 'archive.org' &&
      /\/page\/n\d+_w(512|720)\.jpg$/.test(url.pathname));
}

async function mushafKeys(cache) {
  if (!mushafOrder) {
    const keys = await cache.keys();
    mushafOrder = keys.map(k => k.url);
  }
  return mushafOrder;
}

async function mushafTrim(cache) {
  const order = await mushafKeys(cache);
  while (order.length > MUSHAF_MAX_ENTRIES) {
    const oldest = order.shift();
    try { await cache.delete(oldest); } catch (e) {}
  }
}

self.addEventListener('install', event => { self.skipWaiting(); });
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(n => n.indexOf('qs-mushaf-pages-') === 0 && n !== MUSHAF_CACHE)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  let url;
  try { url = new URL(event.request.url); } catch (e) { return; }
  if (event.request.method !== 'GET' || !isMushafPageImage(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(MUSHAF_CACHE);
    const hit = await cache.match(event.request, { ignoreVary: true });
    if (hit) {
      // Mark as recently read so eviction drops truly old pages.
      const order = await mushafKeys(cache);
      const i = order.indexOf(event.request.url);
      if (i !== -1) { order.splice(i, 1); order.push(event.request.url); }
      return hit;
    }
    // Never make the page wait on the cache write (Majid 2026-12-17:
    // pages sat loading for minutes). Return the image at once and
    // store the copy in the background. A hung direct server times
    // out to the archive.org URL instead of spinning forever.
    let response;
    try {
      response = await Promise.race([
        fetch(event.request),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 12000))
      ]);
    } catch (e) {
      const m = url.search.match(/page=(n\d+_w(?:512|720)\.jpg)/);
      if (url.hostname === 'ia600401.us.archive.org' && m) {
        response = await fetch('https://archive.org/download/16-line-quran-with-large-font-size/page/' + m[1], { mode: 'no-cors' });
      } else throw e;
    }
    if (response && (response.ok || response.type === 'opaque')) {
      const copy = response.clone();
      event.waitUntil((async () => {
        try {
          await cache.put(event.request, copy);
          const order = await mushafKeys(cache);
          if (order.indexOf(event.request.url) === -1) order.push(event.request.url);
          await mushafTrim(cache);
        } catch (e) {}
      })());
    }
    return response;
  })());
});
