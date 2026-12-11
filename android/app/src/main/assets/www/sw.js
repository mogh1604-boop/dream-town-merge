const CACHE = 'dreamtown-full-v8';
const FILES = ['./', './index.html', './app.mjs', './game.mjs', './styles.css', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/fonts/NotoKufiArabic-400.ttf', './assets/fonts/NotoKufiArabic-700.ttf', './assets/fonts/NotoKufiArabic-800.ttf', ...Array.from({length:18},(_,i)=>`./assets/npcs/${['narges','arman','rahim','raha','mahtab','bahram'][i%6]}-${['neutral','happy','surprised'][Math.floor(i/6)]}.webp`), ...['wood','farm','decor','nature'].flatMap(c=>Array.from({length:6},(_,i)=>`./assets/items/${c}_${i+1}.svg`)), './assets/items/merge-atlas-1x.webp', './assets/items/merge-atlas-2x.webp', ...['bazaar','garden','mountain','desert','coast','palace'].map(x=>`./assets/regions/${x}.svg`), './assets/regions/welcome-town.svg', './assets/audio/music/dream-town-theme.ogg', ...['gem','coin','chest','key','pass','cosmetic'].map(x=>`./assets/shop/${x}.svg`), ...Array.from({length:6},(_,i)=>Array.from({length:4},(_,j)=>`./assets/audio/music/region-${i}-${j}.ogg`)).flat(), ...['tap','merge','reward','chest','order','levelup','coin','fail','notification'].map(x=>`./assets/audio/sfx/${x}.ogg`), ...Array.from({length:6},(_,i)=>`./assets/audio/sfx/merge-${i+1}.ogg`)];
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES))));
self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok) caches.open(CACHE).then((cache) => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
