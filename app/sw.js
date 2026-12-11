// Service worker for the phone app. Filled in at build time (see vite.web.config.ts).
const VERSION = '0.2.2-mxiqol4g'
const SHELL = 'concrete-shell-' + VERSION
const PRECACHE = ["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","assets/index-D-CZT9Ba.js","assets/App-C1wT3dWF.js","assets/api-2mbgf2ZR.js","assets/esm-Cjt7aG1D.js","assets/esm-CpeQ4ZHO.js","assets/esm-DRCbLx3G.js","assets/rrule-uTaMfFUu.js","assets/sync-GFwn1Z1C.js","assets/types-Cc9OykKX.js","assets/updates-BU6GAjfu.js","assets/web-Cz17Ul3Y.js","assets/web-DaYuGgny.js","assets/web-LKzUtwNO.js","assets/index-lihU--nZ.css","assets/logo-AbkVrrah.png"]

// Download the whole new version, but only switch to it when the Update button is tapped.
self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE))))

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('concrete-shell-') && k !== SHELL) await caches.delete(k)
      await self.clients.claim()
    })()
  )
)

self.addEventListener('message', (e) => {
  if (e.data?.type === 'skip-waiting') self.skipWaiting()
  if (e.data?.type === 'version') e.ports[0]?.postMessage(VERSION)
})

// Images, drawings and recordings saved by the app (Cache Storage, written by src/web/notes.ts).
async function media(req) {
  const cache = await caches.open('concrete-media')
  for (let i = 0; i < 12; i++) {
    const hit = await cache.match(req.url)
    if (hit) return hit
    await new Promise((r) => setTimeout(r, 150)) // a just-saved picture may still be being written
  }
  return new Response('Not found', { status: 404 })
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const scope = new URL(self.registration.scope).pathname
  if (url.pathname.startsWith(scope + 'media/')) return e.respondWith(media(e.request))
  if (url.pathname.endsWith('/oauth.html') || url.pathname.endsWith('/sw.js')) return
  e.respondWith(
    (async () => {
      const cache = await caches.open(SHELL)
      // The app itself always comes from this version's cache, so it works offline and only changes on Update.
      if (e.request.mode === 'navigate') return (await cache.match('index.html')) || fetch(e.request)
      return (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request)
    })()
  )
})

// Tapping a to-do reminder opens the app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (all[0]) return all[0].focus()
      return self.clients.openWindow(self.registration.scope)
    })()
  )
})
