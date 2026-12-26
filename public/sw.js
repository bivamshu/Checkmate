// Keeps the whole game on the device, so it plays without a connection after the first visit.
const CACHE = 'checkmate-1'
const ALWAYS = ['manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'stockfish/stockfish-19-lite-single.js', 'stockfish/stockfish-19-lite-single.wasm']
const home = new URL('./', self.location).href
const url = (path) => new URL(path, home).href

/** Stores a page and the built files it names, and drops the files of older builds. */
async function keep(page) {
  const cache = await caches.open(CACHE)
  const html = await page.clone().text()
  const built = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g)].map((m) => url(m[1]))
  const have = new Set((await cache.keys()).map((r) => r.url))
  await cache.addAll([...built, ...ALWAYS.map(url)].filter((u) => !have.has(u)))
  await cache.put(home, page)
  for (const u of have) if (u.includes('/assets/') && !built.includes(u)) await cache.delete(u)
}

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(fetch(home, { cache: 'no-cache' }).then(keep))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('checkmate-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(home)) return
  if (request.mode === 'navigate') {
    // The newest version if there is a connection, the stored one if not.
    const fresh = fetch(request)
    e.waitUntil(fresh.then((r) => (r.ok ? keep(r.clone()) : undefined)).catch(() => {}))
    e.respondWith(fresh.catch(() => caches.match(home)))
    return
  }
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)))
})
