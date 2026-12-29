// Keeps a copy of the page's own files so the tool opens without a connection. The network always comes first, so a new
// version is never hidden by an old copy. Only this site's files pass here: what the person loads never does.
const CACHE = "upgrade-case-tool", SITE = new URL("../", self.registration.scope);
const FILES = ["./", "index.html", "app.css", "app.js", "engine.js", "history.js", "case.js", "words.js", "text.js", "charts.js", "report.js",
  "ws/data.js", "ws/revenue.js", "ws/bet.js", "ws/test.js", "ws/result.js", "ws/documents.js", "tool.json", "example_vimeo.csv", "example_app.csv", "template.csv",
  "../model/model.js", "../design/strumenti.css", "../design/i18n.js", "../design/table.js", "../design/values.js", "../design/docx.js", "../design/workfile.js", "../design/xlsx.js",
  "fonts/cabin-latin-wght-normal.woff2", "fonts/cabin-latin-ext-wght-normal.woff2", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((f) => c.add(f)))));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== SITE.origin || !url.pathname.startsWith(SITE.pathname)) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(url.origin + url.pathname, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
