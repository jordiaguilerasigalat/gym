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
    { name: 'Altra activitat (córrer, bici…)', short_name: 'Activitat', url: `${base}activitats`, icons: [{ src: `${base}icon-192.png`, sizes: '192x192' }] },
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

// Els fitxers sense hash (la pàgina, el manifest, les icones) es demanen sempre frescos: si no,
// el navegador o GitHub poden tornar la còpia vella (fins a 10 min) i la versió nova quedaria amb la pàgina antiga.
const fresh = (u) =>
  fetch(u + (u.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(VERSION), { cache: 'no-store' }).then((res) => {
    if (!res.ok) throw new Error(u + ' ' + res.status);
    return res;
  });

// La pàgina és imprescindible i ha de ser d'esta mateixa versió: si no ho és, la instal·lació falla
// i el navegador ho torna a provar més tard (mentrestant continua la versió que tens, que funciona).
async function putPage(cache) {
  const res = await fresh(BASE);
  const text = await res.clone().text();
  if (!text.includes(JSON.stringify(VERSION))) throw new Error('pàgina d’una altra versió');
  await cache.put(BASE, res);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE).then((c) =>
        Promise.all([
          putPage(c),
          Promise.allSettled(REST.filter((u) => u !== BASE).map((u) => fresh(u).then((res) => c.put(u, res)))),
        ]),
      ),
      caches.open(STATIC).then(async (c) => {
        const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
        await fill(c, IMMUTABLE.filter((u) => !have.has(u)));
      }),
    ]),
  );
  // No s'activa sola: la pàgina l'activa en obrir l'app o quan toques «Actualitzar».
  // Així mai es barregen fitxers de dues versions.
});

// Avís de «descans acabat» encara que el mòbil estiga bloquejat o estigues en una altra app:
// la pàgina avisa quan comença el descans i el service worker espera (fins a 5 min) i mostra la notificació.
let restToken = 0;
self.addEventListener('message', (event) => {
  if (event.data === 'activar') self.skipWaiting();
  const d = event.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'rest-cancel') restToken++;
  if (d.type === 'rest') {
    const token = ++restToken;
    const wait = Math.max(0, Math.min(5 * 60 * 1000, d.endsAt - Date.now()));
    event.waitUntil(
      new Promise((r) => setTimeout(r, wait))
        .then(() => (token === restToken ? self.clients.matchAll({ type: 'window', includeUncontrolled: true }) : null))
        .then((list) => {
          // Si l'app està oberta i visible, ja avisa ella (so i vibració)
          if (!list || list.some((c) => c.visibilityState === 'visible')) return;
          return self.registration.showNotification(d.title || 'Descans acabat', {
            body: d.body || 'A per la següent sèrie!',
            tag: 'gym-descans',
            renotify: true,
            icon: BASE + 'icon-192.png',
            vibrate: [400, 200, 400],
          });
        }),
    );
  }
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

  // Pàgines: la de la versió instal·lada (coincideix amb el seu codi). Les versions noves arriben
  // amb un service worker nou, que es descarrega sencer abans d'activar-se.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE)
        .then((c) => c.match(BASE))
        .then((hit) => hit || fetch(req)),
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
    <style>
      .gym-bar{position:fixed;left:12px;right:12px;z-index:9999;display:flex;gap:10px;align-items:center;
        font:15px/1.35 system-ui,-apple-system,Roboto,sans-serif;background:#2F5D50;color:#fff;
        border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.25)}
      .gym-bar button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 14px;cursor:pointer}
      .gym-bar .p{background:#fff;color:#2F5D50}.gym-bar .s{background:transparent;color:#fff;opacity:.85}
    </style>
    <script>
      window.__gymBuilt = ${Date.now()};
      window.__gymVersion = ${JSON.stringify(version)};
      (function () {
        var sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
        // Arregla l'app sense tocar les dades: esborra els fitxers guardats i la torna a descarregar
        window.__gymRepair = function () {
          var jobs = [];
          if (sw) jobs.push(sw.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
          if (window.caches) jobs.push(caches.keys().then(function (ks) {
            return Promise.all(ks.filter(function (k) { return k.indexOf('gym-') === 0; }).map(function (k) { return caches.delete(k); }));
          }));
          Promise.all(jobs).catch(function () {}).then(function () { location.replace('${base}?r=' + Date.now()); });
        };
        function bar(id, html, pos) {
          if (document.getElementById(id)) return null;
          var d = document.createElement('div');
          d.id = id; d.className = 'gym-bar'; d.setAttribute('role', 'alert');
          d.style[pos] = 'calc(12px + env(safe-area-inset-' + pos + '))';
          d.innerHTML = html; document.body.appendChild(d); return d;
        }
        // Si l'app no arranca en 10 s, s'ofereix reparar-la
        setTimeout(function () {
          if (window.__gymReady) return;
          var d = bar('gym-repair', '<div style="flex:1">L’app està tardant a carregar.</div>' +
            '<button class="s">Esperar</button><button class="p">Reparar</button>', 'top');
          if (!d) return;
          var bs = d.getElementsByTagName('button');
          bs[0].onclick = function () { d.remove(); };
          bs[1].onclick = function () { bs[1].textContent = 'Reparant…'; window.__gymRepair(); };
          var t = setInterval(function () { if (window.__gymReady) { clearInterval(t); d.remove(); } }, 500);
        }, 10000);
        if (!sw) return;
        var hadController = !!sw.controller, reloading = false;
        sw.addEventListener('controllerchange', function () {
          // La primera instal·lació no recarrega; una actualització sí (les dades estan guardades)
          if (!hadController || reloading) return; reloading = true; location.reload();
        });
        function offer(worker) {
          var d = bar('gym-update', '<div style="flex:1">Hi ha una versió nova de l’app.</div>' +
            '<button class="s">Després</button><button class="p">Actualitzar</button>', 'bottom');
          if (!d) return;
          var bs = d.getElementsByTagName('button');
          bs[0].onclick = function () { d.remove(); };
          bs[1].onclick = function () { bs[1].textContent = 'Actualitzant…'; worker.postMessage('activar'); };
        }
        function watch(reg, opening) {
          // En obrir l'app, si la versió nova ja està baixada, s'activa directament
          if (reg.waiting && sw.controller) { if (opening) reg.waiting.postMessage('activar'); else offer(reg.waiting); }
          reg.addEventListener('updatefound', function () {
            var w = reg.installing; if (!w) return;
            w.addEventListener('statechange', function () {
              // Només quan s'ha baixat sencera; si l'app encara no ha arrancat, s'aplica ja
              if (w.state === 'installed' && sw.controller) {
                if (!window.__gymReady) w.postMessage('activar'); else offer(w);
              }
            });
          });
        }
        window.addEventListener('load', function () {
          sw.register('${base}sw.js', { updateViaCache: 'none' }).then(function (reg) {
            if (!reg) return;
            watch(reg, true);
            document.addEventListener('visibilitychange', function () {
              if (document.visibilityState !== 'visible') return;
              reg.update().catch(function () {});
              if (reg.waiting && sw.controller) offer(reg.waiting);
            });
          }).catch(function () {});
        });
      })();
    </script>
  </head>`;
let html = readFileSync(join(DIST, 'index.html'), 'utf8');
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
// Arrencada més ràpida: les peces de la pantalla d'inici es descarreguen alhora que el motor de l'app
// (sense esperar que aquest les demane), i una pantalla de càrrega es veu al moment.
const JS_DIR = join(DIST, '_expo/static/js/web');
const preloads = readdirSync(JS_DIR)
  .filter((f) => /^_layout-[0-9a-f]+\.js$/.test(f) || (/^index-[0-9a-f]+\.js$/.test(f) && readFileSync(join(JS_DIR, f), 'utf8').includes('Hui toca entrenar')))
  .map((f) => `<link rel="preload" as="script" href="${base}_expo/static/js/web/${f}" />`)
  .join('\n    ');
html = html.replace('</head>', `    ${preloads}\n` + head);
html = html.replace(
  '<div id="root">',
  `<div id="gym-splash" style="position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:600 17px system-ui,-apple-system,Roboto,sans-serif;background:#F4F5F7;color:#2F5D50;z-index:1">
      <div style="font-size:44px">🏋️</div><div>Gym</div><div style="font-weight:400;font-size:14px;opacity:.7">Carregant…</div>
    </div>
    <style>@media (prefers-color-scheme: dark){#gym-splash{background:#111418!important;color:#9fd3c0!important}}</style>
    <div id="root">`,
);
writeFileSync(join(DIST, 'index.html'), html);
copyFileSync(join(DIST, 'index.html'), join(DIST, '404.html'));
writeFileSync(join(DIST, '.nojekyll'), '');

console.log(`PWA preparada (${precache.length} fitxers, versió ${version}, base ${base})`);
