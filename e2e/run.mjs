// Simulacions amb el navegador sobre la web ja construïda (dist/): `npm run build:web && npm run e2e`.
// Serveix dist/ en /gym (com GitHub Pages) i passa les simulacions una darrere l'altra.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = Number(process.env.E2E_PORT || 8099);
const TYPES = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf', '.svg': 'image/svg+xml',
};

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error('Falta dist/: fes primer «npm run build:web».');
  process.exit(1);
}

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]).replace(/^\/gym/, '');
  let file = join(ROOT, url);
  if (!file.startsWith(ROOT.slice(0, -1))) file = join(ROOT, 'index.html');
  if (!existsSync(file) || statSync(file).isDirectory()) file = existsSync(file + '.html') ? file + '.html' : join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(PORT);

const only = process.argv.slice(2);
const sims = ['dues-setmanes.cjs', 'casa.cjs'].filter((s) => !only.length || only.some((o) => s.startsWith(o)));
let failed = 0;
for (const sim of sims) {
  const t0 = Date.now();
  const code = await new Promise((done) => {
    const out = [];
    const child = spawn(process.execPath, [new URL(sim, import.meta.url).pathname], {
      env: { ...process.env, E2E_URL: `http://localhost:${PORT}/gym/` },
    });
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => out.push(d));
    child.on('close', (c) => {
      // Només es mostra tot el detall si falla
      const text = Buffer.concat(out).toString();
      if (c) console.log(text);
      else console.log(text.trim().split('\n').slice(-1)[0]);
      done(c);
    });
  });
  console.log(`${code ? '✗' : '✓'} ${sim} (${Math.round((Date.now() - t0) / 1000)} s)`);
  if (code) failed++;
}
server.close();
process.exit(failed ? 1 : 0);
