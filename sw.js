// Network-first service worker with cache fallback (works with bad gym signal).
const CACHE = 'liftlog-v4';
const ASSETS = ['./', 'index.html', 'styles.css', 'program.js', 'guides.js', 'app.js', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
// Exercise photos are cached too, so guides work offline. A failed photo never blocks install.
const PHOTO_IDS = ['bench', 'incline_db', 'pec_deck', 'db_shoulder', 'lateral', 'pushdown', 'assisted_pullup', 'machine_row', 'lat_pulldown', 'rear_delt', 'bayesian_curl', 'hammer_preacher', 'knee_raise', 'hack_squat', 'rdl', 'split_squat', 'hip_thrust', 'leg_curl', 'woodchop', 'pallof', 'incline_press', 'chest_press', 'sa_row', 'cable_fly_lh', 'face_pull', 'cable_crunch', 'warmup_band', 'warmup_cat'];
const PHOTOS = PHOTO_IDS.flatMap((id) => [`images/guides/${id}-0.jpg`, `images/guides/${id}-1.jpg`]);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).then(() => Promise.all(PHOTOS.map((p) => c.add(p).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // never cache Sheet sync calls
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
