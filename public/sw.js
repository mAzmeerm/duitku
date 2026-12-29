// Offline support. The page comes from the network first, so an update shows on the first open;
// the saved copy takes over with no signal or after 3 seconds. Built files have a hash in their name and never change.
const CACHE = 'duitku-v2';
const FILES = ['/manifest.webmanifest', '/icon.svg', '/icon-192.png'];
const ANY = { ignoreVary: true }; // servers add Vary: Origin, which would hide the saved scripts when offline

const saveAll = async () => {
  const cache = await caches.open(CACHE), page = await fetch('/', { cache: 'no-store' });
  if (!page.ok) throw new Error('offline copy failed');
  const urls = (await page.clone().text()).match(/\/assets\/[^"']+/g) || [];
  // The font is only named inside the stylesheet
  const css = await Promise.all(urls.filter((u) => u.endsWith('.css')).map((u) => fetch(u).then((r) => r.text())));
  const fonts = css.join('').match(/\/assets\/[^)"']*-latin-wght[^)"']*\.woff2/g) || [];
  await cache.addAll([...FILES, ...urls, ...fonts]);
  await cache.put('/', page);
};

self.addEventListener('install', (e) => e.waitUntil(saveAll().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k.startsWith('duitku-') && k !== CACHE);
  await Promise.all(old.map((k) => caches.delete(k)));
  await self.clients.claim();
  // Version 1 always opened its saved copy first, so the page on screen is still the old app: reload it once
  if (old.includes('duitku-v1')) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => undefined);
})()));

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  // The app's own look for a new version asks for no-store. Saving that page here would leave it offline without its files
  if (req.method !== 'GET' || req.cache === 'no-store' || url.origin !== location.origin) return;
  const fresh = (key) => fetch(req).then((res) => {
    if (!res.ok) return res;
    const copy = res.clone();
    return caches.open(CACHE).then((c) => c.put(key, copy)).then(() => res, () => res);
  });
  if (req.mode === 'navigate') {
    const net = fresh('/');
    e.waitUntil(net.catch(() => undefined));
    const slow = new Promise((ok) => setTimeout(ok, 3000)).then(() => caches.match('/')).then((hit) => hit || net);
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match('/').then((hit) => hit || Response.error())));
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req, ANY).then((hit) => hit || fresh(req)));
  } else {
    e.respondWith(fresh(req).catch(() => caches.match(req, ANY).then((hit) => hit || Response.error())));
  }
});
