import React from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App.jsx';
import { S } from './lib/core.js';

createRoot(document.getElementById('root')).render(<App />);

/* 오프라인용 서비스 워커. 새 버전이 올라오면 운동 중이 아닐 때만 알려 줍니다. */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const update = registerSW({
    onNeedRefresh() {
      const ask = () => toast('새 버전이 있어요', {duration:Infinity, action:{label:'업데이트', onClick:() => update(true)}});
      if (!S.cur) return ask();
      const iv = setInterval(() => { if (!S.cur) { clearInterval(iv); ask(); } }, 5000);
    },
    onOfflineReady() { toast('이제 인터넷 없이도 열 수 있어요'); },
    onRegisteredSW(url, reg) {
      if (!reg) return;
      // 앱을 다시 볼 때마다(최대 10분에 한 번) 새 버전이 있는지 확인
      let last = 0;
      const check = () => { if (Date.now() - last > 6e5 && navigator.onLine) { last = Date.now(); reg.update().catch(() => {}); } };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 6e4);
    }
  });
}
