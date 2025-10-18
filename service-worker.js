// service-worker.js
const CACHE_NAME = 'sentiment-v1';
const urlsToCache = [
  '/', 
  'index.html',
  'style.css',
  'script.js',
  'manifest.json',
  // アイコンファイル（別途用意が必要です）
  'ai-icon-192.png',
  'ai-icon-512.png',
  // 外部CDNで読み込んでいるTensorFlow.jsライブラリもキャッシュ
  'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.13.0/dist/tf.min.js',
  'https://cdn.jsdelivr.net/npm/@tensorflow-models/universal-sentence-encoder@1.3.0/dist/universal-sentence-encoder.min.js'
];

// インストール: アプリのファイルをキャッシュする
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting())
  );
});

// アクティベート: 古いキャッシュを削除する
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// フェッチ: キャッシュからリソースを提供し、オフライン動作を可能にする
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      })
  );
});