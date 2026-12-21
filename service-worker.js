'use strict';
const CACHE_NAME = 'ollies-learning-shell-v60';
const FILES = ['./pet-egg-owl.svg', './pet-owl-2.svg', './pet-owl-3.svg', './pet-owl-5.svg', './pet-owl-6.svg', './pet-egg-dragon.svg', './pet-dragon-2.svg', './pet-dragon-3.svg', './pet-dragon-5.svg', './pet-dragon-6.svg', './pet-cat-2.svg', './pet-cat-3.svg', './pet-cat-5.svg', './pet-cat-6.svg', './', './index.html', './styles.css?v=60', './humor-library.js?v=36', './humor.js?v=59', './dash.js?v=51', './gems.js?v=50', './island-projects.js?v=50', './arcade.js?v=52', './developer.js?v=57', './studio.js?v=54', './activities.js?v=56', './guide.js?v=57', './firebase-config.js?v=58', './cloud.js?v=57', './app.js?v=60', './rewards.js?v=57', './backup.js?v=57', './subjects/interactive.js?v=54', './subjects/math-lab.js?v=54', './subjects/math.js?v=57', './subjects/english.js?v=39',
  './subjects/science.js?v=39', './subjects/coding-lab.js?v=54', './subjects/coding.js?v=55', './subjects/puzzles.js?v=55', './pet.js?v=57', './money.js?v=39', './pet-owl.svg', './pet-cat.svg', './pet-dragon.svg', './pet-egg.svg', './pet-kitten.svg',
  './home-math.svg', './smart-stars.js?v=45', './coach.js?v=56', './activity-adventure.svg', './manifest.webmanifest', './icon-180.png?v=60', './icon-192.png?v=60', './icon-512.png?v=60'];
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