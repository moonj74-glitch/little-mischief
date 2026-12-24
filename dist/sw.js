/* Little Mischief: offline play. After one visit the game opens without a connection.
   - The newest page is always asked for first. With no connection, no answer within 3 seconds, or a busy website, the copy kept
     from the last visit is used.
   - A new page only replaces the kept one after every file it needs has been kept too, so old and new files are never mixed.
   - Only the game's own files are kept. Saves live in the page's own storage and are never read or changed here.
   - Other games on the same website share this browser's list of copies, so only this game's own is ever touched.
   Nothing in this file has to change when the game does. */
const CACHE = 'little-mischief-offline-1', HOME = new URL('./', self.location).href;
const ok = (res) => res && res.ok && !res.redirected;
/* every file a page or script names: src/href in a page; "import ... from './x.js'" (beside the script) and './assets/...' (beside the page) in scripts */
function named(text, base, isPage) {
  const out = new Set(), add = (name, from) => { const u = new URL(name, from); if (u.href.startsWith(HOME) && u.pathname !== self.location.pathname) out.add(u.href); };
  if (/\.css(\?|$)/.test(base)) { for (const m of text.matchAll(/url\(["']?([^"')#:]+)["']?\)/g)) add(m[1], base); return out; }   // pictures a style sheet uses
  if (isPage) for (const m of text.matchAll(/(?:src|href)="([^":#]+\.(?:js|css|png|jpg|svg|webmanifest)(?:\?[^"]*)?)"/g)) add(m[1], HOME);
  else {
    for (const m of text.matchAll(/(?:\bfrom|\bimport|\bimport\()\s*["'](\.{1,2}\/[^"'\s]+\.js(?:\?[^"']*)?)["']/g)) add(m[1], base);
    for (const m of text.matchAll(/["'`](\.\/assets\/[^"'`\s]+\.(?:png|jpg|svg|mp3|json)(?:\?[^"'`]*)?)["'`]/g)) add(m[1], HOME);
  }
  return out;
}
/* keeps a page and all it needs. The files carry no version in their names, so all are fetched again and put away together, only
   once every one of them has arrived; until then the copy kept before stays as it is. */
async function keep(page) {
  const html = await page.clone().text(), got = new Map(), todo = [...named(html, HOME, true)];
  while (todo.length) {
    const url = todo.pop(); if (got.has(url)) continue;
    const res = await fetch(url, { cache: 'no-cache' }); if (!ok(res)) throw new Error('not kept: ' + url); got.set(url, res);
    if (/\.(js|css)(\?|$)/.test(url)) for (const u of named(await res.clone().text(), url, false)) todo.push(u);
  }
  const cache = await caches.open(CACHE);
  for (const [url, res] of got) await cache.put(url, res);
  await cache.put(HOME, page);
  for (const r of await cache.keys()) if (r.url !== HOME && !got.has(r.url)) await cache.delete(r);
}
self.addEventListener('install', (e) => {
  e.waitUntil(fetch(HOME, { cache: 'no-cache' }).then((page) => { if (!ok(page)) throw new Error('page not ready'); return keep(page); }).then(() => self.skipWaiting()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || !url.href.startsWith(HOME)) return;
  const cached = (key) => caches.open(CACHE).then((c) => c.match(key));
  if (req.mode !== 'navigate') {
    /* a file: asked for first, like the page; the kept copy after 3 seconds, or at once without a connection */
    const net = fetch(req);
    e.respondWith(new Promise((resolve, reject) => {
      const slow = setTimeout(() => cached(url.href).then((c) => { if (c) resolve(c); }, () => {}), 3000);
      net.then((res) => { clearTimeout(slow); if (res.status >= 500) return cached(url.href).then((c) => resolve(c || res)); resolve(res); })
        .catch((err) => { clearTimeout(slow); cached(url.href).then((c) => (c ? resolve(c) : reject(err)), () => reject(err)); });
    }));
    return;
  }
  if (url.pathname !== new URL(HOME).pathname && url.pathname !== new URL(HOME).pathname + 'index.html') return;
  const net = fetch(req);
  e.waitUntil(net.then((res) => (ok(res) ? keep(res.clone()) : null)).catch(() => {}));
  e.respondWith(new Promise((resolve, reject) => {
    const slow = setTimeout(() => cached(HOME).then((c) => { if (c) resolve(c); }, () => {}), 3000);
    net.then((res) => { clearTimeout(slow); if (res.status >= 500) return cached(HOME).then((c) => resolve(c || res)); resolve(res); })
      .catch((err) => { clearTimeout(slow); cached(HOME).then((c) => (c ? resolve(c) : reject(err)), () => reject(err)); });
  }));
});
