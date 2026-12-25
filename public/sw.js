/* Service worker: mở được trang ghi sổ khi mất mạng, và nhận thông báo đẩy. */
const TINH = "tinh-v1", TRANG = "trang-v2", MAT_MANG = "/mat-mang.html";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(TINH).then((c) => c.add(MAT_MANG)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== TINH && k !== TRANG).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
/* Chỉ cất trang ghi sổ của nông hộ. Trang của khách, tiền bạc không bao giờ cất. */
const catDuoc = (p) => p === "/nong-ho/mua-vu" || p.startsWith("/nong-ho/lua/");
self.addEventListener("message", (e) => { if (e.data && e.data.keep && catDuoc(e.data.keep)) e.waitUntil(caches.open(TRANG).then((c) => fetch(e.data.keep).then((r) => (r.ok && !r.redirected ? c.put(e.data.keep, r) : undefined))).catch(() => undefined)); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/")) { e.respondWith(caches.open(TINH).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; }
  if (e.request.mode !== "navigate") return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (u.pathname === "/dang-nhap") await caches.delete(TRANG); // đã thoát: xóa trang cất của người trước
      else if (r.ok && !r.redirected && catDuoc(u.pathname)) (await caches.open(TRANG)).put(u.pathname, r.clone());
      return r;
    } catch { return (await caches.match(u.pathname)) || (await caches.match(MAT_MANG)); }
  })());
});
self.addEventListener("push", (e) => { let d = {}; try { d = e.data.json(); } catch { /* gói rỗng */ } e.waitUntil(self.registration.showNotification(d.title || "Chợ Luống", { body: d.body || "", icon: "/icon-192.png", badge: "/icon-192.png", tag: d.tag, data: { link: d.link || "/thong-bao" } })); });
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const to = new URL(e.notification.data.link, location.origin);
  if (to.origin !== location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => { const c = cs.find((x) => new URL(x.url).origin === location.origin); return c ? c.focus().then(() => c.navigate(to.href)) : self.clients.openWindow(to.href); }));
});
