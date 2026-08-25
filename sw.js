var CACHE='matchtagger-v4.5.4';
var ASSETS=['./','index.html','style-v454.css','app-v454.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',function(event){event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(ASSETS)}));self.skipWaiting()});
self.addEventListener('activate',function(event){event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}));self.clients.claim()});
self.addEventListener('fetch',function(event){
  if(event.request.method!=='GET')return;
  var url=event.request.url||'';
  var isCore=/index\.html|style-v454\.css|app-v454\.js|manifest\.webmanifest/.test(url)||event.request.mode==='navigate';
  if(isCore){
    event.respondWith(fetch(event.request).then(function(resp){var copy=resp.clone();caches.open(CACHE).then(function(cache){cache.put(event.request,copy)});return resp}).catch(function(){return caches.match(event.request).then(function(hit){return hit||caches.match('index.html')})}));
    return;
  }
  event.respondWith(caches.match(event.request).then(function(hit){return hit||fetch(event.request).then(function(resp){var copy=resp.clone();caches.open(CACHE).then(function(cache){cache.put(event.request,copy)});return resp})}));
});
