// Simulació de 3 setmanes entrenant a casa (manuelles fins a 14 kg). Falla si hi ha errors o textos «undefined»/«NaN».
const { chromium } = require('playwright');
const D = require('path').join(process.env.E2E_OUT || require('os').tmpdir(), 'gym-e2e', 'casa') + '/'; const B = process.env.E2E_URL || 'http://localhost:8099/gym/';
require('fs').mkdirSync(D, { recursive: true });
const log = (...a) => console.log(...a);

const seen = new Map(); const problems = new Set();
function inspect(ex, t) {
  const card = t.slice(t.search(/ARA · EXERCICI/i), t.search(/Veure vídeo de com es fa/) > 0 ? t.search(/Veure vídeo de com es fa/) : undefined);
  const key = ex + ' :: ' + card.replace(/\d+:\d+(:\d+)?/g, '').replace(/\s+/g, ' ').slice(0, 900);
  if (!seen.has(ex)) seen.set(ex, new Set());
  seen.get(ex).add(card.replace(/\s+/g, ' ').slice(0, 700));
  const lower = card.toLowerCase();
  const bw = /flexions|fons|pont de glutis|crunch|planxa|dominades|dead bug/i.test(ex);
  if (bw && /(puja|baixa|afig|mantín) [^.]*\d+([,.]\d+)? ?kg|més pes|ajusta el pes|tanteja amb un pes/i.test(card)) problems.add(`[${cur}] PES en corporal: ${ex}: ${card.match(/[^.\n]*(kg|pes)[^.\n]*/i)?.[0]}`);
  if (/barra|màquina|politja|multipower/i.test(card) && casaMode) problems.add(`[${cur}] material de gimnàs a casa: ${ex}: ${card.match(/[^.\n]*(barra|màquina|politja|multipower)[^.\n]*/i)?.[0]}`);
  for (const m of card.matchAll(/(\d+(?:[,.]\d+)?) ?kg/g)) { const k = +m[1].replace(',', '.'); if (casaMode && k > 14 && !/manuelles de 14/.test(card)) problems.add(`[${cur}] >14 kg a casa: ${ex}: ${card.match(new RegExp('[^.\\n]*' + m[1] + ' ?kg[^.\\n]*'))?.[0]}`); }
  if (/undefined|NaN|null/.test(card)) problems.add(`[${cur}] undefined/NaN: ${ex}: ${card.match(/[^\n]*(undefined|NaN|null)[^\n]*/)?.[0]}`);
}
let casaMode = false;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(`[${cur}] ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/cdp\.expo|favicon/.test(m.text())) errs.push(`[${cur}] ${m.text()}`); });
  p.on('dialog', (d) => d.accept());
  let cur = 'init';
  const txt = async () => p.locator('body').innerText();
  const btn = (name) => p.getByRole('button', { name });
  const has = async (re) => re.test(await txt());
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('gym/state/v1') || 'null'));
  let dayIso = '';
  const day = async (iso, label) => {
    cur = label; dayIso = iso;
    await p.clock.setFixedTime(new Date(iso));
    await p.goto(B); await p.waitForTimeout(1300);
    // tanca novetats si n'hi ha
    for (const n of ['Entesos', 'D’acord', 'Tancar']) if (await btn(n).count()) await btn(n).first().click().catch(() => {});
    const t = await txt();
    log(`\n=== ${label} (${iso.slice(0, 10)}) ===`);
    log('  títol:', t.split('\n').slice(1, 4).join(' | '));
    return t;
  };
  let clock = 0;
  const tick = async (min) => { clock += min * 60000; await p.clock.setFixedTime(new Date(base + clock)); };
  let base = 0;

  // Fa tota la sessió: pes inventat segons l'exercici, repeticions al màxim o al mínim
  const doWorkout = async ({ reps = 'max', extraOn = null, swapAt = null, swapForever = false, skipAt = null, stopAfter = null, weights = {} } = {}) => {
    base = new Date(dayIso).getTime(); clock = 0;
    let done = 0, extraDone = false, swapped = false, skipped = false;
    for (let i = 0; i < 120; i++) {
      await p.waitForTimeout(120);
      let t = await txt();
      if (/Genial!/.test(t)) { await btn('Genial!').click(); continue; }
      if (/Esforç de la sèrie/.test(t)) { await p.getByRole('radio', { name: '2' }).first().click(); continue; }
      if (/✅ Acabat:/.test(t)) {
        const name = t.match(/✅ Acabat: ([^\n]*)/)[1];
        if (extraOn && name.includes(extraOn) && !extraDone) {
          extraDone = true;
          const up = btn(/Una més amb/);
          log('  ＋ sèrie extra a', name, (await up.count()) ? '(pujant pes)' : '(mateix pes)');
          await ((await up.count()) ? up : btn('＋ Una sèrie més')).first().click();
        } else await btn(/Passar al següent|D’acord ›/).first().click();
        continue;
      }
      if (/Tot fet!/.test(t)) break;
      if (stopAfter != null && done >= stopAfter) break;
      const head = t.match(/ARA · EXERCICI (\d+) DE (\d+)[^\n]*\n[^\n]*\n([^\n]*)/i);
      const exName = head ? head[3] : '?';
      const exNum = head ? +head[1] : 0;
      if (swapAt && exNum === swapAt && !swapped && /⇄ Canviar exercici/.test(t)) {
        swapped = true;
        await btn('⇄ Canviar exercici').click(); await p.waitForTimeout(200);
        if (swapForever) await p.getByText(/^Sempre/).first().click();
        const alts = await p.getByRole('button', { name: /^Canviar per / }).allInnerTexts();
        log(`  ⇄ canvi ${swapForever ? 'SEMPRE' : 'només hui'}: ${exName} → ${alts[0]?.split('\n')[0]} (opcions: ${alts.map((a) => a.split('\n')[0]).join(', ')})`);
        await p.getByRole('button', { name: /^Canviar per / }).first().click(); await p.waitForTimeout(300);
        continue;
      }
      if (skipAt && exNum === skipAt && !skipped) {
        skipped = true; log('  ⏭ saltat:', exName);
        await p.getByText(/Més opcions/).first().click(); await p.waitForTimeout(200); await btn('⏭ Saltar exercici').click(); continue;
      }
      inspect(exName, t);
      const w = p.getByLabel(/^Pes (extra )?\(kg\)$/).first();
      if (await w.count()) {
        const v = await w.inputValue();
        const isBw = /Pes extra/.test(await p.getByText(/^Pes (extra )?\(kg\)$/).first().innerText().catch(() => ''));
        if (!v && !isBw) await w.fill(String(weights[exName] ?? 12));
      }
      const obj = t.match(/objectiu (\d+)–(\d+) (reps|s)/);
      const r = p.getByLabel(/^(Reps|Segons)$/).first();
      if (obj && (await r.count()) && !/Escalfament/.test(t.match(/(Escalfament|Sèrie)[^\n]*/)?.[0] ?? '')) await r.fill(reps === 'max' ? obj[2] : obj[1]);
      const ok = btn(/✓ (Ja feta|Sèrie feta)/).first();
      if (!(await ok.count())) { log('  ?? no hi ha botó de fer sèrie'); break; }
      await ok.click(); done++;
      await tick(2);
    }
    log(`  sèries marcades: ${done}`);
  };
  const save = async (yes = true) => {
    await btn('Acabar entrenament').last().click(); await p.waitForTimeout(300);
    if (yes) { await btn('💾 Sí, guardar-lo').click(); await btn('Sí, guardar').click(); }
    else { await btn('🧪 No, era una prova').click(); await btn('Sí, no guardar').click(); }
    await p.waitForTimeout(1200);
    const t = await txt();
    log('  guardat →', p.url().replace(B, '/'), '|', (t.match(/Comparat amb abans[^]*?(?=\n[A-ZÀ-Ú]{4,}|$)/)?.[0] ?? '').replace(/\n/g, ' ').slice(0, 220));
    await p.screenshot({ path: `${D}${cur.replace(/\W+/g, '_')}-resum.png` });
  };
  const homeInfo = async () => {
    const t = await txt();
    log('  inici:', (t.match(/Pròxim entrenament[^]*?Toca un exercici/i)?.[0] ?? t.match(/T’APETIX[^\n]*/)?.[0] ?? '').replace(/\n/g, ' ').slice(0, 160));
    const list = t.match(/Toca un exercici per a veure com es fa\.\n([^]*?)\n(?:⇄ Canviar algun|QUANT DE TEMPS)/i)?.[1];
    if (list) log('  llista:', list.split('\n').filter((l) => /×/.test(l) || /^[⇄A-ZÀ-Ú]/.test(l)).join(' / ').slice(0, 600));
    log('  ', t.match(/Aquesta setmana:[^\n]*\n?[^\n]*/)?.[0]?.replace(/\n/g, ' ') ?? '', '|', t.match(/Durada estimada[^\n]*/)?.[0] ?? '');
    return t;
  };


  await p.clock.setFixedTime(new Date('2026-12-14T11:30:00'));
  await p.goto(B); await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.clear());
  await day('2026-12-14T11:30:00', 'Dl1 casa A');
  await p.locator('[role=radio],[role=switch]').filter({ hasText: /Casa/ }).first().click(); await p.waitForTimeout(400); casaMode = true;
  const dates = ['2026-12-14T11:30:00','2026-12-16T11:30:00','2026-12-18T11:30:00','2026-12-21T11:30:00','2026-12-23T11:30:00','2026-12-25T11:30:00','2026-12-28T11:30:00','2026-12-30T11:30:00','2027-01-01T11:30:00'];
  for (let i = 0; i < dates.length; i++) {
    if (i) await day(dates[i], `S${i} casa`);
    await homeInfo();
    await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1200);
    await doWorkout({ reps: i % 3 === 2 ? 'min' : 'max', extraOn: i === 1 ? 'Flexions' : null, swapAt: i === 4 ? 2 : null });
    await save();
  }
  await day('2027-01-02T11:30:00', 'extra casa');
  await btn('🏋️ Gimnàs').click().catch(() => {}); await p.waitForTimeout(300);
  log('  ', (await txt()).match(/✨ Sessió extra[^\n]*\n[^\n]*/)?.[0]?.replace('\n', ' '));
  await btn('Començar la sessió extra').click().catch((e) => log('  no extra', e.message.slice(0, 80))); await p.waitForTimeout(1200);
  if (/ARA · EXERCICI/i.test(await txt())) { await doWorkout({ reps: 'max' }); await save(); }
  await day('2027-01-03T11:30:00', 'exprés casa');
  await btn('🏋️ Gimnàs').click().catch(() => {}); await p.waitForTimeout(300);
  await btn('⚡ Començar l’exprés').click().catch((e) => log('  no exprés', e.message.slice(0, 80))); await p.waitForTimeout(1200);
  if (/ARA · EXERCICI/i.test(await txt())) { await doWorkout({ reps: 'max' }); await save(); }
  for (const path of ['', 'historial', 'progres', 'records', 'cos', 'pla', 'cami', 'objectius', 'exercicis', 'llocs', 'activitats', 'ajustos', 'mobilitat', 'editar-pla']) {
    cur = '/' + path; await p.goto(B + path); await p.waitForTimeout(900);
    const t = await txt();
    if (/undefined|NaN/.test(t)) problems.add(`[${cur}] undefined/NaN: ${t.match(/[^\n]*(undefined|NaN)[^\n]*/)?.[0]}`);
    if (/barra|màquina|politja/i.test(t) && ['', 'pla'].includes(path)) problems.add(`[${cur}] material gimnàs: ${t.match(/[^\n]*(barra|màquina|politja)[^\n]*/i)?.[0]}`);
    await p.screenshot({ path: `${D}p-${path || 'inici'}.png` });
  }
  require('fs').writeFileSync(D + 'cards.txt', [...seen].map(([k, v]) => '### ' + k + '\n' + [...v].join('\n---\n')).join('\n\n'));
  log('\nPROBLEMES:\n' + [...problems].join('\n'));
  log('\nERRS', errs.length ? errs.join('\n') : 'cap');
  if (errs.length || [...problems].some((x) => /undefined|NaN/.test(x))) process.exitCode = 1;
  await b.close();
})();
