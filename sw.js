/* 共修工作台 · PWA Service Worker
   Shell cache only: never cache or replay cloud database requests. */
var CACHE_NAME = 'cundhi-workbench-shell-v1';
var SHARE = '?sharecode=Q3FMLLL4GL';
var SHELL = [
  './offline.html' + SHARE,
  './index.html' + SHARE,
  './manifest.webmanifest' + SHARE,
  './icon.svg' + SHARE,
  './icon-192.png' + SHARE,
  './icon-512.png' + SHARE,
  './icon-maskable-192.png' + SHARE,
  './icon-maskable-512.png' + SHARE,
  './apple-touch-icon.png' + SHARE
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE_NAME).then(function(cache){
    return cache.addAll(SHELL).catch(function(){ /* Keep installable even if one optional icon is unavailable. */ });
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf('cundhi-workbench-shell-') === 0 && k !== CACHE_NAME; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

// Cache same-origin static shell only. Cloud/API calls are deliberately excluded.
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(req.mode === 'navigate'){
    e.respondWith(fetch(req).then(function(res){
      if(res && res.ok){ var copy = res.clone(); caches.open(CACHE_NAME).then(function(c){ c.put(req, copy); }); }
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(hit){
        return hit || caches.match(new URL('./offline.html' + SHARE, self.registration.scope));
      });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function(hit){
    if(hit) return hit;
    return fetch(req).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var copy = res.clone(); caches.open(CACHE_NAME).then(function(c){ c.put(req, copy); });
      }
      return res;
    });
  }));
});

// Page calls reg.showNotification; clicking returns to the workbench.
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(l){
    for(var i = 0; i < l.length; i++){ if('focus' in l[i]) return l[i].focus(); }
    if(self.clients.openWindow) return self.clients.openWindow('./');
  }));
});

self.addEventListener('push', function(e){
  var d = { title: '共修工作台', body: '该念咒了。' };
  try { if(e.data) d = e.data.json(); } catch(x){}
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, tag: 'zhunti-daily' }));
});
