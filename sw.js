const V = 'kairos-home-board-20261211-9';
const SHELL = [
  './', 'index.html', 'style.css', 'kairos-assistant.js?v=dashboard-noticeboard-v7', 'kairos-assistant.css?v=dashboard-noticeboard-v7', 'kairos-home.js?v=dashboard-noticeboard-v7', 'notice-board.js?v=dashboard-noticeboard-v7', 'notice-board.css?v=dashboard-noticeboard-v7', 'kairos-dashboard.css?v=home-workspaces-v10', 'kairos-finance.js?v=finance-v0.2', 'kairos-finance.css?v=finance-v0.2', 'kairos-whiteboard.css?v=whiteboard-v4', 'kairos-whiteboard.js?v=whiteboard-v4', 'app.js?v=kairos-experience-v2', 'ios.css', 'world-theme.css', 'world-theme.css?v=vocab-spacious-stone-20261110-11', 'app.js?v=vocab-ivory-tabs-fix-20261110-10', 'kairos.js?v=world-board-nav-v2', 'world-theme.css?v=black-white-gold-20261110-1', 'app.js',
  'upgrade.js', 'reading-room.js', 'reading-bridge.js', 'reading-room.css', 'kairos.js', 'aevum-spiritual.js?v=cathedral-bootstrap-20261128-8', 'scripture-library.js?v=heaven-spaces-20261128-1', 'scripture-library.css?v=heaven-spaces-20261128-1', 'aevum-spiritual.css?v=cathedral-3d-20261128-11', 'aevum-cathedral-3d.js?v=cathedral-3d-20261128-20', 'images/kairos-rosary.svg', 'images/kairos-bible.svg', 'images/kairos-home-landscape.svg', 'config.js', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const ours = u.origin === location.origin;
  if (e.request.method !== 'GET' || !ours) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return net.catch(() => hit);
  }));
});
