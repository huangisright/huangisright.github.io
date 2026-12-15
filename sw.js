/* IsRight 入口的 service worker：讓入口可以「安裝」，網路斷了也打得開。
   策略是「網路優先」：有網路時永遠拿最新版（行為跟沒有它一樣），順手存一份；
   沒網路時才拿存起來的那份。所以更新內容後不用做任何事。
   範圍是整個 huangisright.github.io，所以 GiftedMath、explore-island 等頁面
   只要在這台機器上開過一次，斷網時也能再開。登入、雲端紀錄這類跨網域的請求一律不碰。 */
const CACHE = "isright-v1";
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png",
  "/fonts/isright-hand.css",
  "/c/math.html", "/c/math-units.html", "/c/geo.html", "/c/alg.html", "/c/contest.html", "/c/kinmen.html", "/c/escape.html", "/c/affect.html", "/c/misc.html",
  "/c/tools.html", "/c/admin.html", "/c/life.html", "/c/music.html", "/c/repos.html", "/c/draft.html"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const MAX_ENTRIES = 400;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("isright-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function trim(cache) {
  const ks = await cache.keys();
  for (let i = 0; i < ks.length - MAX_ENTRIES; i++) await cache.delete(ks[i]);
}

const OFFLINE = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>沒有網路</title><body style="margin:0;background:#fdfcf8;color:#1b1b1b;font:20px/1.7 'LXGW WenKai TC','Kaiti TC',serif">
<div style="max-width:560px;margin:15vh auto;padding:0 20px"><h1 style="font-family:'IsRight Hand',serif">現在沒有網路</h1>
<p>這一頁在這台機器上還沒打開過，所以沒有存下來。</p><p>網路恢復後再試一次；或先回<a href="/">入口</a>，開過的頁面都還在。</p></div></body></html>`;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = FONT_HOSTS.includes(url.hostname);
  if (!same && !font) return; // 登入、資料庫、其他網站：完全不碰

  if (font) { // 字型幾乎不會變：有存就用存的，同時背景更新
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(req);
      if (r.ok && r.type === "basic") { c.put(req, r.clone()).then(() => trim(c)); }
      return r;
    } catch (err) {
      const hit = await c.match(req, { ignoreSearch: req.mode === "navigate" });
      if (hit) return hit;
      if (req.mode === "navigate") return new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      throw err;
    }
  })());
});
