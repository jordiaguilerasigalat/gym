// Converteix l'exportació web d'Expo (dist/) en una PWA per a GitHub Pages:
// manifest, icones, service worker (funciona sense connexió i s'actualitza sola),
// 404.html per als enllaços directes i .nojekyll perquè GitHub servisca la carpeta _expo.
import { execSync } from 'node:child_process';
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
const base = `${(app.experiments?.baseUrl ?? '').replace(/\/$/, '')}/`; // p. ex. "/gym/"

let version = String(Date.now());
try {
  version = execSync('git rev-parse --short HEAD').toString().trim() + '-' + Date.now().toString(36);
} catch {}

// Icones
for (const f of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) copyFileSync(join('pwa', f), join(DIST, f));

// Manifest
const manifest = {
  name: 'Gym',
  short_name: 'Gym',
  description: 'Registre d’entrenaments i progrés al gimnàs',
  lang: 'ca',
  start_url: base,
  scope: base,
  display: 'standalone',
  // Dreceres en mantindre premuda la icona de l'app (Android)
  shortcuts: [
    { name: 'Començar l’entrenament', short_name: 'Entrenar', url: `${base}?accio=entrenar`, icons: [{ src: `${base}icon-192.png`, sizes: '192x192' }] },
    { name: 'Apuntar el pes', short_name: 'Pes', url: `${base}cos`, icons: [{ src: `${base}icon-192.png`, sizes: '192x192' }] },
    { name: 'Veure el progrés', short_name: 'Progrés', url: `${base}progres`, icons: [{ src: `${base}icon-192.png`, sizes: '192x192' }] },
  ],
  orientation: 'portrait',
  background_color: '#F4F5F7',
  theme_color: '#2F5D50',
  icons: [
    { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
};
writeFileSync(join(DIST, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

// Llista de fitxers per a tindre-ho tot disponible sense connexió
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(DIST)
  .map((p) => relative(DIST, p).split('\\').join('/'))
  .filter((p) => !['metadata.json', '404.html', 'sw.js'].includes(p) && !p.endsWith('.map'));
const precache = files.map((f) => (f === 'index.html' ? base : base + f));

// Els fitxers amb hash en el nom (codi i imatges) no canvien mai: es guarden en una memòria
// que es conserva entre versions, i en actualitzar només es descarreguen els nous.
const isImmutable = (f) => f.startsWith('_expo/static/') || f.startsWith('assets/');
const immutable = precache.filter((u) => isImmutable(u.slice(base.length)));
const rest = precache.filter((u) => !isImmutable(u.slice(base.length)));

const sw = `// Generat per scripts/pwa.mjs — no l'edites a mà
const VERSION = ${JSON.stringify(version)};
const CACHE = 'gym-' + VERSION;
const STATIC = 'gym-static';
const BASE = ${JSON.stringify(base)};
const IMMUTABLE = ${JSON.stringify(immutable)};
const REST = ${JSON.stringify(rest)};
const isImmutable = (path) => path.startsWith(BASE + '_expo/static/') || path.startsWith(BASE + 'assets/');

// Guarda cada fitxer per separat: si un falla (mala cobertura), no para la instal·lació;
// es descarregarà la primera vegada que es demane.
const fill = (cache, urls) => Promise.allSettled(urls.map((u) => cache.add(u)));

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE).then((c) => fill(c, REST)),
      caches.open(STATIC).then(async (c) => {
        const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
        await fill(c, IMMUTABLE.filter((u) => !have.has(u)));
      }),
    ]).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gym-') && k !== CACHE && k !== STATIC).map((k) => caches.delete(k))))
      // Es lleven de la memòria els fitxers que ja no usa cap versió
      .then(() => caches.open(STATIC))
      .then(async (c) => {
        const keep = new Set(IMMUTABLE);
        await Promise.all((await c.keys()).filter((r) => !keep.has(new URL(r.url).pathname)).map((r) => c.delete(r)));
      })
      .then(() => self.clients.claim()),
  );
});

// En tocar una notificació (p. ex. «Descans acabat»), torna a l'app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.includes(BASE));
      return open ? open.focus() : self.clients.openWindow(BASE);
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Pàgines: primer la xarxa (per a tindre sempre l'última versió), si no hi ha connexió, la còpia
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE)),
    );
    return;
  }

  // Fitxers (tenen el hash en el nom): primer la còpia
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(isImmutable(new URL(req.url).pathname) ? STATIC : CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);

// index.html: enllaços del manifest i registre del service worker
const head = `
    <link rel="manifest" href="${base}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Gym" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <script>
      if ('serviceWorker' in navigator) {
        var hadController = !!navigator.serviceWorker.controller;
        var reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          // Hi ha una versió nova: es recarrega una vegada (les dades estan guardades)
          if (hadController && !reloaded) { reloaded = true; location.reload(); }
        });
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${base}sw.js').then(function (reg) {
            document.addEventListener('visibilitychange', function () {
              if (document.visibilityState === 'visible') reg.update();
            });
          });
        });
      }
    </script>
  </head>`;
let html = readFileSync(join(DIST, 'index.html'), 'utf8');
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
html = html.replace('</head>', head);
writeFileSync(join(DIST, 'index.html'), html);
copyFileSync(join(DIST, 'index.html'), join(DIST, '404.html'));
writeFileSync(join(DIST, '.nojekyll'), '');

console.log(`PWA preparada (${precache.length} fitxers, versió ${version}, base ${base})`);
