/* 念念 · PWA Service Worker
   只缓存本机应用外壳；数据在浏览器 localStorage，不经过网络，也不缓存任何云端请求。 */
var CACHE_NAME = 'cundhi-personal-shell-v10';
var SHELL = [
  './',
  './index.html',
  './vendor/fflate.js',
  './sutra-texts.js',
  './personal-data.js',
  './pureland-scene.svg',
  './west-triad.jpg',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE_NAME).then(function(cache){
    return cache.addAll(SHELL);
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){
      return k.indexOf('cundhi-') === 0 && k !== CACHE_NAME;
    }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;

  // 页面导航与静态资源：联网优先取最新，失败时回退缓存（离线仍可用）
  // 这样改了 index.html / sutra-texts.js 后，在线用户下一次刷新就能拿到新版本
  e.respondWith(fetch(req).then(function(res){
    if(res && res.ok && res.type === 'basic'){
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function(c){ c.put(req, copy); });
    }
    return res;
  }).catch(function(){
    return caches.match(req, { ignoreSearch: true }).then(function(hit){
      if(hit) return hit;
      if(req.mode === 'navigate') return caches.match('./index.html').then(function(h){ return h || caches.match('./'); });
    });
  }));
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(l){
    for(var i = 0; i < l.length; i++){ if('focus' in l[i]) return l[i].focus(); }
    if(self.clients.openWindow) return self.clients.openWindow('./');
  }));
});
