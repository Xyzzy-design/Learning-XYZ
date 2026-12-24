'use strict';
const CACHE_NAME = 'ollies-learning-shell-v61';
const FILES = [
  './',
  './assets/icons/favicon-32.png?v=2',
  './assets/icons/icon-180.png?v=2',
  './assets/icons/icon-192.png?v=2',
  './assets/icons/icon-512.png?v=2',
  './assets/icons/icon-maskable-512.png?v=2',
  './assets/images/activities/activity-adventure.svg',
  './assets/images/home/home-coding.svg',
  './assets/images/home/home-math.svg',
  './assets/images/home/home-money.svg',
  './assets/images/pets/pet-cat-2.svg',
  './assets/images/pets/pet-cat-3.svg',
  './assets/images/pets/pet-cat-5.svg',
  './assets/images/pets/pet-cat-6.svg',
  './assets/images/pets/pet-cat.svg',
  './assets/images/pets/pet-dragon-2.svg',
  './assets/images/pets/pet-dragon-3.svg',
  './assets/images/pets/pet-dragon-5.svg',
  './assets/images/pets/pet-dragon-6.svg',
  './assets/images/pets/pet-dragon.svg',
  './assets/images/pets/pet-egg-dragon.svg',
  './assets/images/pets/pet-egg-owl.svg',
  './assets/images/pets/pet-egg.svg',
  './assets/images/pets/pet-kitten.svg',
  './assets/images/pets/pet-owl-2.svg',
  './assets/images/pets/pet-owl-3.svg',
  './assets/images/pets/pet-owl-5.svg',
  './assets/images/pets/pet-owl-6.svg',
  './assets/images/pets/pet-owl.svg',
  './config/firebase-config.js?v=58',
  './css/styles.css?v=57',
  './index.html',
  './js/app.js?v=59',
  './js/core/backup.js?v=61',
  './js/core/cloud.js?v=61',
  './js/core/developer.js?v=57',
  './js/features/activities.js?v=56',
  './js/features/coach.js?v=56',
  './js/features/gems.js?v=50',
  './js/features/guide.js?v=61',
  './js/features/humor-library.js?v=36',
  './js/features/humor.js?v=59',
  './js/features/pet.js?v=57',
  './js/features/rewards.js?v=57',
  './js/features/smart-stars.js?v=45',
  './js/features/studio.js?v=54',
  './js/games/arcade.js?v=52',
  './js/games/dash.js?v=51',
  './js/games/island-projects.js?v=50',
  './js/subjects/coding-lab.js?v=54',
  './js/subjects/coding.js?v=55',
  './js/subjects/english.js?v=39',
  './js/subjects/interactive.js?v=54',
  './js/subjects/math-lab.js?v=54',
  './js/subjects/math.js?v=57',
  './js/subjects/money.js?v=39',
  './js/subjects/puzzles.js?v=55',
  './js/subjects/science.js?v=39',
  './manifest.webmanifest',
];
const urls = new Set(FILES.map(path => new URL(path,self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ollies-learning-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const navigation = request.mode === 'navigate';
  if (!navigation && !urls.has(url.href)) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(navigation ? new URL('./index.html',self.registration.scope).href : request,copy)));
    }
    return response;
  }).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(navigation ? new URL('./index.html',self.registration.scope).href : request)) || Response.error();
  }));
});