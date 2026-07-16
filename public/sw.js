// Offline cache for Hotaru.
// - Page navigations (HTML) are NETWORK-FIRST: a fresh deploy shows immediately
//   when online, and the cache is only the offline fallback. This is what makes
//   updates land without waiting a visit — no manual version bump per deploy.
// - Everything else (hashed JS/CSS, audio, images) is CACHE-FIRST: those URLs are
//   immutable (filename carries the build hash), so serving from cache is safe.
// Bumping CACHE purges every old cache for already-installed clients on update.
const CACHE = 'hotaru-v4'
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  if (new URL(req.url).origin !== self.location.origin) return

  // Network-first for the HTML entry: newest deploy wins when online, cache is
  // the offline fallback.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./index.html'))),
    )
    return
  }

  // Cache-first with background refresh for hashed assets and media.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        })
        .catch(() => cached)
      return cached || network
    }),
  )
})
