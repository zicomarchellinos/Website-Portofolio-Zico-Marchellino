/* Chainly Super App service worker v2.0.0
   Network-first halaman (update cepat), cache-first aset statis se-origin,
   API kurs tidak di-cache. Data demo tetap di localStorage, bukan di cache. */
var CACHE = "chainly-superapp-v2.0.0";
var SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL.concat(["./refresh-2027.css", "./appearance-2027.js", "./modern-shell.css"])); }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* API kurs dan lintas origin: network saja, jangan cache */
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (r) {
          return r || new Response("Chainly Super App offline. Buka lagi saat ada internet.",
            { headers: { "Content-Type": "text/plain; charset=utf-8" } });
        });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
