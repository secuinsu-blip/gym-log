/* 휴식 알림을 누르면 열려 있는 앱으로 돌아가요 (서비스 워커에 포함됨) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow(self.registration.scope);
  })());
});
