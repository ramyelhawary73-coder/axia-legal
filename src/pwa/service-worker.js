/* Only a public error shell and brand icons enter Cache Storage. */
const NAVIGATION_TIMEOUT_MS = 15000;
const CACHE_PREFIX = "axia-pwa-public-";
const CACHE_NAME = CACHE_PREFIX + "__AXIA_RELEASE__";
const PUBLIC_ASSETS = ["/offline.html", "/pwa/axia-floating-mark.png", "/pwa/icon-192.png", "/pwa/icon-512.png", "/pwa/maskable-512.png", "/pwa/apple-touch-icon.png", "/pwa/notification-badge-96.png"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const path of PUBLIC_ASSETS) {
      // Preserve same-origin deployment protection; only these public responses enter the cache.
      const request = new Request(new URL(path, self.location.origin), { cache: "reload", credentials: "same-origin", redirect: "error" });
      const response = await fetch(request);
      const expected = path.endsWith(".html") ? "text/html" : "image/png";
      if (!response.ok || response.redirected || !response.headers.get("content-type")?.startsWith(expected)) throw new Error("Public shell unavailable");
      await cache.put(request.url, response);
    }
  })());
  // An update waits for the user's explicit choice; no automatic skipWaiting.
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  if (!event.source?.url || new URL(event.source.url).origin !== self.location.origin) return;
  if (event.data?.type === "AXIA_ACTIVATE_UPDATE") void self.skipWaiting();
  if (event.data?.type === "AXIA_PUSH_DIAGNOSTICS_V1" && event.ports?.[0]) {
    event.waitUntil((async () => {
      const last = await pushDiagnosticStorage();
      event.ports[0].postMessage({ version: 1, last });
    })());
  }
});
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Never intercept APIs, callbacks or framework requests. Failed writes are never replayed.
  if (url.pathname === "/auth-captcha.js" || ["/api", "/auth", "/_next"].some(path => url.pathname === path || url.pathname.startsWith(path + "/"))) return;
  if (!url.search && PUBLIC_ASSETS.includes(url.pathname)) {
    event.respondWith((async () => (await (await caches.open(CACHE_NAME)).match(url.href)) || fetch(request))());
  } else if (request.mode === "navigate") {
    event.respondWith((async () => {
      try { return await fetch(request, { cache: "no-store", signal: AbortSignal.timeout(NAVIGATION_TIMEOUT_MS) }); }
      catch { return (await (await caches.open(CACHE_NAME)).match(new URL("/offline.html", self.location.origin).href)) || Response.error(); }
    })());
  }
});

// Device-local diagnostic only: one generic receipt, no payload, identity or business data.
function pushDiagnosticStorage(value) {
  if (typeof indexedDB === "undefined") return Promise.resolve({ status: "unavailable" });
  return new Promise(resolve => {
    let db, done = false;
    const finish = result => {
      if (done) return;
      done = true; clearTimeout(timer); db?.close(); resolve(result);
    };
    const timer = setTimeout(() => finish({ status: "unavailable" }), 1500);
    try {
      const open = indexedDB.open("axia-push-diagnostic-v1", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("receipt");
      open.onerror = () => finish({ status: "unavailable" });
      open.onsuccess = () => {
        db = open.result;
        if (done) { db.close(); return; }
        try {
          const tx = db.transaction("receipt", value ? "readwrite" : "readonly");
          const store = tx.objectStore("receipt");
          const request = value ? store.put(value, "last") : store.get("last");
          tx.oncomplete = () => {
            const record = value || request.result;
            finish(record && ["received", "displayed", "display-failed"].includes(record.status) &&
              Number.isFinite(record.at) && Date.now() - record.at < 86400000 ? record : { status: "none" });
          };
          tx.onerror = tx.onabort = () => finish({ status: "unavailable" });
        } catch { finish({ status: "unavailable" }); }
      };
    } catch { finish({ status: "unavailable" }); }
  });
}
// Ignore every payload. Generic notification always stays separate from private workspace records.
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    const at = Date.now(), initial = pushDiagnosticStorage({ status: "received", at });
    let status = "displayed";
    try {
      await self.registration.showNotification("AXIA Legal · تحديث من مساحة العمل", {
        body: "لديك تحديث جديد. افتح مساحة العمل للاطلاع عليه.",
        icon: "/pwa/icon-192.png", badge: "/pwa/notification-badge-96.png", tag: "axia-workspace-reminder",
        renotify: true, dir: "rtl", lang: "ar", data: { path: "/?workspace=1" },
      });
    } catch { status = "display-failed"; }
    await initial;
    await pushDiagnosticStorage({ status, at });
  })());
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("/?workspace=1", self.location.origin).href;
    for (const client of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) {
      try {
        if (new URL(client.url).origin === self.location.origin) { await client.focus(); return; }
      } catch { /* Try another window; never navigate an unsaved editor. */ }
    }
    await self.clients.openWindow(target);
  })());
});
