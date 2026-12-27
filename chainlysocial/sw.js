var CACHE="chainlysocial-v2.2.0";var SHELL=["./","./index.html","./manifest.webmanifest","./icon.svg"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("chainlychat-")===0&&k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var req=e.request;if(req.method!=="GET")return;var url=new URL(req.url);if(url.origin!==self.location.origin)return;
if(req.mode==="navigate"){e.respondWith(fetch(req).then(function(res){var cp=res.clone();caches.open(CACHE).then(function(c){c.put("./index.html",cp)});return res}).catch(function(){return caches.match("./index.html")}));return}
e.respondWith(caches.match(req).then(function(cached){var net=fetch(req).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(req,cp)})}return res}).catch(function(){return cached});return cached||net}))});
