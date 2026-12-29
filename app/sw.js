// Service worker for the phone app. Filled in at build time (see vite.web.config.ts).
const VERSION = '0.2.7-my8g19zq'
const SHELL = 'concrete-shell-' + VERSION
const PRECACHE = ["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","assets/index-BwPLceFX.js","assets/App-c9ZBGmCI.js","assets/LiveNoteView-DSHFJvY0.js","assets/NoteEditor-CLbUmWvQ.js","assets/SharedNoteView-DAPnyOvh.js","assets/api-CYLCNebP.js","assets/esm-BaK1PdUL.js","assets/esm-DBIZkv-n.js","assets/esm-kQK6YDpF.js","assets/hooks-Cappm8Tp.js","assets/live-B3f2RP9X.js","assets/notes-C7rVxCag.js","assets/rrule-D0MSZPku.js","assets/share-Ca0y18yJ.js","assets/sync-DQw2NhiV.js","assets/types-Cc9OykKX.js","assets/updates-BMT9_pr3.js","assets/web-BqSSBBzD.js","assets/web-CG0M-pG0.js","assets/web-G9HftEQt.js","assets/index-DdrL1k37.css","assets/logo-AbkVrrah.png"]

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
  if (url.pathname.endsWith('/oauth.html') || url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/version.json')) return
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
