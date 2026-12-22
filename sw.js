/* 共修工作台 · Service Worker
   作用：支持「添加到主屏幕」建立捷径，并让页面提醒以系统通知显示。 */
self.addEventListener('install', function(e){
  self.skipWaiting();
});

self.addEventListener('activate', function(e){
  e.waitUntil(self.clients.claim());
});

// 页面侧调用：reg.showNotification(...)，点击通知回到工作台
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(l){
    for(var i = 0; i < l.length; i++){ if('focus' in l[i]) return l[i].focus(); }
    if(self.clients.openWindow) return self.clients.openWindow('./');
  }));
});

// 预留推送提醒通道
self.addEventListener('push', function(e){
  var d = { title: '共修工作台', body: '该念咒了。' };
  try { if(e.data) d = e.data.json(); } catch(x){}
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, tag: 'zhunti-daily' }));
});
