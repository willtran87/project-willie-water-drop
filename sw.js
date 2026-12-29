// Keeps a copy of the whole game, so that it opens without a connection. plugin.ts fills in the two lists below.
const VERSION = '45ba2efc9c72'
const FILES = ["apple-touch-icon.png","assets/GamePage-D7qHooNK.js","assets/film-BUeFhR9D.js","assets/film-OC-E_SQQ.js","assets/index-22BE4sZb.js","assets/index-D5F5hGDp.css","assets/lettering-DqvR7xwo.woff","assets/orchestra-D4xNMTaD.js","assets/phaser-Czz4FBZH.js","assets/worker-CuawRerZ.js","favicon.svg","icon-192.png","icon-512.png","index.html","manifest.webmanifest"]

// Other projects on the same address keep caches too, so only touch the ones that start like this
const PREFIX = 'willie-water-drop-'
const CACHE = PREFIX + VERSION
const PAGE = new URL('index.html', self.registration.scope).href
// On a connection slower than this, open the saved copy
const PATIENCE_MS = 3000

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(
    new URL(file, self.registration.scope),
    // The names of files in assets/ change with what is in them, so the browser's own copy will do
    { cache: file.startsWith('assets/') ? 'default' : 'reload' },
  )))))
})

// A new version takes over once every page of the old one is closed, so a game in progress never loses its files
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)),
  )))
})

const saved = request => caches.match(request, { cacheName: CACHE, ignoreVary: true })

/** The latest page if there is a connection. Every address in the game is the same page, so one copy does for them all. */
async function openPage(request) {
  let timer
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => { timer = setTimeout(reject, PATIENCE_MS, new Error('Too slow')) }),
    ])
    if (response.status < 500) return response
  } catch {
    // Offline, or as good as
  } finally {
    clearTimeout(timer)
  }
  return (await saved(PAGE)) ?? fetch(request)
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(request.mode === 'navigate' ? openPage(request) : saved(request).then(copy => copy ?? fetch(request)))
})
