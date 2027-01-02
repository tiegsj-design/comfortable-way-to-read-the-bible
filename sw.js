// Lets the page open without internet. It asks the network first, so changes show up, and falls back to the saved copy.
// When the site changes, raise the number here and after ?v= in index.html.
const NAME = "comfortable-way-18";
const FILES = ["./", "story.html", "style.css", "mountain.js", "app.js", "fonts/young-serif.woff2", "fonts/instrument-sans.woff2", "schedules.js", "verses.js", "manifest.json", "icons/icon-192.png", "images/longs-peak-sunrise.webp", "images/longs-peak-before-dawn.webp", "images/longs-peak-north.webp", "images/handwritten-plan.jpg", "images/contents-page.jpg", "images/sterling-summit.jpg", "images/sterling-and-nita-mae.jpg"];
addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("comfortable-way-") && k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("./") : Response.error()))));
});
