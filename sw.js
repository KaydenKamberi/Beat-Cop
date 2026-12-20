// Service worker: cache-first app shell so Beat Cop works offline.
const VERSION = 'beatcop-a755a27b99';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'fonts/press-start-2p-latin-400-normal.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app.js',
  'js/art/caseroom.js',
  'js/art/icons.js',
  'js/art/palette.js',
  'js/art/pixel.js',
  'js/art/scenes.js',
  'js/art/sprites.js',
  'js/logic/dates.js',
  'js/logic/food.js',
  'js/logic/ranks.js',
  'js/logic/recipes.js',
  'js/logic/schedule.js',
  'js/logic/store.js',
  'js/logic/streak.js',
  'js/logic/workouts.js',
  'js/ui/anim.js',
  'js/ui/caseroom.js',
  'js/ui/chart.js',
  'js/ui/dom.js',
  'js/ui/food.js',
  'js/ui/onboarding.js',
  'js/ui/physical.js',
  'js/ui/progress.js',
  'js/ui/scanner.js',
  'js/ui/settings.js',
  'js/ui/sound.js',
  'js/ui/today.js',
  'js/ui/workout.js',
  'data/foods.json',
  'vendor/zxing.min.js',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Open Food Facts etc. go to network
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
