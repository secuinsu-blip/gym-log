import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages 주소(https://secuinsu-blip.github.io/gym-log/)의 하위 경로에서도 돌도록 상대 경로(base './')로 빌드합니다.
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',            // 운동 중 갑자기 새로고침되지 않도록, 업데이트는 사용자가 누를 때만
      injectRegister: false,
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'img/*.jpg', 'sw-notify.js'],
      manifest: {
        name: '인수의 운동 기록', short_name: '운동 기록', lang: 'ko',
        description: '머신 위주 4주 전신 루틴 운동 기록',
        start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
        background_color: '#f2f4f6', theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        importScripts: ['sw-notify.js']
      }
    })
  ]
});
