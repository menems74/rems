// Alzare la versione a ogni modifica dell'app
const CACHE = "pasticcerie-v3";
const FILE = ["./", "./manifest.webmanifest", "./rete.js", "./disegni.js", "./font/unbounded.woff2", "./font/outfit.woff2", "./icone/icona-192.png", "./icone/icona-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("pasticcerie-") && n !== CACHE).map(n => caches.delete(n)))));   // solo le proprie, le altre app non si toccano
  self.clients.claim();
});
// Prima la rete, se manca la copia salvata: in pasticceria spesso non c'è campo
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (r.url.startsWith("https://www.gstatic.com/firebasejs/")) {      // la libreria del database ha la versione nell'indirizzo: basta scaricarla una volta
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(x => { const copia = x.clone(); caches.open(CACHE).then(c => c.put(r, copia)); return x; })));
    return;
  }
  if (new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(x => { if (x.ok) { const copia = x.clone(); caches.open(CACHE).then(c => c.put(r, copia)); } return x; })
    .catch(() => caches.match(r).then(m => m || (r.mode === "navigate" ? caches.match("./") : Response.error()))));
});
