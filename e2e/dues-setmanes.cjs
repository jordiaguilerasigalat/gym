// Simulació de 2 setmanes d'ús real (gimnàs i casa, canvis, saltar dies…). Falla si la pàgina dona errors.
const { chromium } = require('playwright');
const D = require('path').join(process.env.E2E_OUT || require('os').tmpdir(), 'gym-e2e', 'dues-setmanes') + '/'; const B = process.env.E2E_URL || 'http://localhost:8099/gym/';
require('fs').mkdirSync(D, { recursive: true });
const log = (...a) => console.log(...a);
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
      const w = p.getByLabel('Pes (kg)', { exact: true }).first();
      if (await w.count()) {
        const v = await w.inputValue();
        if (!v) await w.fill(String(weights[exName] ?? 20));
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

  // ---------- Inici net ----------
  await p.clock.setFixedTime(new Date('2026-12-14T11:30:00'));
  await p.goto(B); await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.clear());

  // SETMANA 1
  await day('2026-12-14T11:30:00', 'Dl 1 · Dia A gimnàs');
  await homeInfo();
  await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1200);
  await doWorkout({ reps: 'max', weights: { 'Esquat amb barra': 60, 'Press de banca amb barra o manuelles': 50, 'Rem en màquina': 45, 'Hip thrust amb barra o en màquina': 60, 'Elevacions laterals amb manuelles': 8 } });
  await save();

  await day('2026-12-15T18:30:00', 'Dt 1 · descans + caminada a mà');
  log('  targeta descans:', await has(/T’apetix moure’t hui/i));
  await btn('✎ Ja l’he feta: apuntar-la').click(); await p.waitForTimeout(200);
  await p.getByLabel('Km de la caminada').fill('6,8');
  await btn('Guardar caminada').click(); await p.waitForTimeout(300);
  log('  caminada:', (await txt()).match(/✓ Feta:[^\n]*/)?.[0]);

  await day('2026-12-16T11:30:00', 'Dc 1 · Dia B a casa (canvi només hui + sèrie extra)');
  await p.locator('[role=radio],[role=switch]').filter({ hasText: /Casa/ }).first().click(); await p.waitForTimeout(400);
  await homeInfo();
  await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1200);
  await doWorkout({ reps: 'max', swapAt: 2, extraOn: 'Curl', weights: {} });
  await save();
  await p.goto(B); await p.waitForTimeout(800);
  await p.getByText(/Veure el pròxim entrenament/).click(); await p.waitForTimeout(300);
  await p.locator('[role=radio],[role=switch]').filter({ hasText: /Gimnàs/ }).first().click(); await p.waitForTimeout(300);

  await day('2026-12-17T11:30:00', 'Dj 1 · descans → sessió extra');
  await btn('🏋️ Gimnàs').click(); await p.waitForTimeout(300);
  log('  ', (await txt()).match(/✨ Sessió extra diferent\n[^\n]*/)?.[0]?.replace('\n', ' '));
  log('  ', (await txt()).match(/Fas hui el[^\n]*/)?.[0]);
  await btn('Començar la sessió extra').click(); await p.waitForTimeout(1200);
  await doWorkout({ reps: 'min' });
  await save();

  await day('2026-12-18T11:30:00', 'Dv 1 · Dia C gimnàs (canvi SEMPRE + saltar exercici)');
  await homeInfo();
  await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1200);
  await doWorkout({ reps: 'max', swapAt: 3, swapForever: true, skipAt: 6 });
  await save();

  await day('2026-12-19T10:00:00', 'Ds 1 · el·líptica amb cronòmetre');
  await btn('🏃 Altres').click(); await p.waitForTimeout(800);
  log('  activitats:', (await txt()).split('\n').slice(0, 12).join(' | ').slice(0, 300));
  await p.screenshot({ path: `${D}activitats.png` });

  // SETMANA 2
  const t2 = await day('2026-12-21T11:30:00', 'Dl 2 · Dia A (progressió)');
  await homeInfo();
  await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1200);
  const first = await txt();
  log('  proposta 1r exercici:', first.match(/(Puja|Mantín|Repeteix|Baixa)[^\n]*/)?.[0], '| pes:', await p.getByLabel('Pes (kg)', { exact: true }).first().inputValue().catch(() => '?'));
  await doWorkout({ reps: 'min' });
  await save();

  await day('2026-12-22T19:00:00', 'Dt 2 · mode prova');
  const before = (await state()).workouts.length;
  await btn('🧪 Fer una prova sense guardar').click(); await p.waitForTimeout(300);
  await btn('🏋️ Gimnàs').click().catch(() => {}); await p.waitForTimeout(200);
  await p.locator('[role=radio],[role=switch]').filter({ hasText: /Casa/ }).first().click(); await p.waitForTimeout(300);
  await p.getByText(/Començar: /).first().click(); await p.waitForTimeout(1000);
  await doWorkout({ reps: 'max', stopAfter: 4 });
  await save(true);
  await p.locator('[aria-label="Tornar a la pàgina anterior"]:visible').last().click(); await p.waitForTimeout(800);
  log('  barra prova visible:', await has(/Prova: no es guarda/), '| url', p.url());
  log('  en prova, entrenaments visibles:', (await txt()).match(/\d+ en total/)?.[0]);
  await btn('Eixir de la prova').click(); await p.waitForTimeout(800);
  const st = await state();
  log('  després d’eixir: entrenaments', before, '→', st.workouts.length, '| lloc:', st.placeId, '| text:', (await txt()).match(/\d+ en total/)?.[0]);

  await day('2026-12-23T11:30:00', 'Dc 2 · setmana de 2 dies + no guardar');
  await p.getByText(/Veure i ajustar/).click(); await p.waitForTimeout(300);
  await p.getByRole('switch', { name: '2 dies' }).click(); await p.waitForTimeout(400);
  log('  ', (await txt()).match(/Setmana de 2 dies[^]*?La setmana que ve[^\n]*/)?.[0]?.replace(/\n/g, ' ').slice(0, 400));
  await p.getByText(/Començar la sessió d’hui|Començar: /).first().click(); await p.waitForTimeout(1000);
  await doWorkout({ reps: 'max', stopAfter: 3 });
  await save(false);
  await day('2026-12-23T12:30:00', 'Dc 2 · després de no guardar');
  await homeInfo();
  await p.getByText(/Començar la sessió d’hui|Començar: /).first().click(); await p.waitForTimeout(1000);
  await doWorkout({ reps: 'max' });
  await save();

  await day('2026-12-28T11:30:00', 'Dl 3 · tornada després de saltar-se divendres');
  await homeInfo();

  // Pantalles
  for (const path of ['historial', 'progres', 'records', 'cos', 'pla', 'cami', 'objectius', 'exercicis', 'llocs', 'activitats', 'ajustos', 'mobilitat']) {
    cur = path;
    await p.goto(B + path); await p.waitForTimeout(900);
    const t = await txt();
    log(`\n--- /${path}:`, t.split('\n').slice(0, 14).join(' | ').slice(0, 450));
    await p.screenshot({ path: `${D}p-${path}.png` });
  }
  const fin = await state();
  log('\nENTRENAMENTS:', fin.workouts.map((w) => `${w.finishedAt.slice(5, 10)} ${w.extra ?? w.dayKey} (${w.exercises.filter((e) => e.sets.length).length} ex, ${w.exercises.reduce((n, e) => n + e.sets.length, 0)} sèr)`).join(' · '));
  log('ACTIVITATS:', fin.activities?.map((a) => `${a.date} ${a.typeId} ${a.km ?? ''}`).join(' · '));
  log('LLOCS:', JSON.stringify(fin.places.map((x) => ({ id: x.id, swaps: x.swaps }))));
  log('\nERRS', errs.length ? errs.join('\n') : 'cap');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
