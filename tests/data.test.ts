import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { canDo, DEFAULT_PLACES } from '@/data/equipment';
import { catalog, getDays, setActivePlan } from '@/data/plan';
import { splitCustomDays } from '@/data/splits';
import { techniqueOf } from '@/data/technique';

const IMAGES = readFileSync('src/data/images.ts', 'utf8');

describe('dades dels exercicis', () => {
  it('tots tenen tècnica i els de pes corporal no parlen de triar pes', () => {
    for (const e of catalog()) {
      expect(techniqueOf(e.id), e.id).toBeTruthy();
      if (e.load === 'corporal') expect(e.start, e.id).not.toMatch(/tanteja amb un pes/i);
    }
  });

  it('tots tenen foto', () => {
    const without = catalog().filter((e) => !IMAGES.includes(`'${e.id}':`)).map((e) => e.id);
    expect(without).toEqual([]);
  });

  it('a Casa (manuelles, banc i el·líptica) tots els exercicis dels plans de 3, 4 i 5 dies es poden fer', () => {
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    for (const split of [3, 4, 5] as const) {
      setActivePlan(splitCustomDays(split), [], casa, []);
      for (const d of getDays()) {
        const ids = d.exercises.map((e) => e.id);
        expect(new Set(ids).size, `${split} ${d.key} repetits`).toBe(ids.length);
        for (const e of d.exercises) {
          expect(canDo(e.id, casa), `${split} ${d.key} ${e.id}`).toBe(true);
          expect(`${e.name} ${e.start} ${e.warmup.join(' ')}`, `${split} ${d.key} ${e.id}`).not.toMatch(/barra|màquina|politja|multipower/i);
        }
      }
    }
    setActivePlan(null);
  });
});

describe('recomposició amb manuelles lleugeres a casa', () => {
  it('pla de 3 dies a Casa: esquat goblet el dia A, 10–15 reps als principals de manuelles i braços el dia A', () => {
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    setActivePlan(null, [], casa, []);
    const [a, b] = getDays();
    expect(a.exercises[0].id).toBe('lib-esquat-goblet');
    expect(b.exercises.some((e) => e.id === 'lib-bulgar')).toBe(true);
    for (const e of getDays().flatMap((d) => d.exercises))
      if (!e.accessory && e.load === 'manuelles' && !['Espatles'].includes(e.muscle ?? (e.id === 'press-militar' ? 'Espatles' : '')))
        expect([e.repMin, e.repMax], e.id).toEqual([Math.max(10, e.repMin), Math.max(15, e.repMax)]);
    expect(a.exercises.map((e) => e.id)).toEqual(expect.arrayContaining(['lib-curl-martell', 'lib-triceps-cap']));
    // Al gimnàs no es toca
    setActivePlan(null, [], DEFAULT_PLACES.find((p) => p.id === 'gym')!, []);
    expect(getDays()[0].exercises[0]).toMatchObject({ id: 'esquat', repMin: 6, repMax: 8 });
  });

  it('la migració afig braços al dia A personalitzat del pla de 3 dies, una sola vegada', async () => {
    const { loadState } = await import('@/data/migrate');
    const { DEFAULT_DAYS } = await import('@/data/plan');
    const A = DEFAULT_DAYS[0].exercises.filter((e) => !e.id.startsWith('lib-curl') && !e.id.startsWith('lib-triceps'));
    const res = loadState({ version: 4, startDate: null, workouts: [], body: [], settings: {}, customDays: { A } });
    if (!('state' in res)) throw new Error('migració');
    const ids = res.state.customDays!.A!.map((e) => e.id);
    expect(ids.slice(-2)).toEqual(['lib-curl-martell', 'lib-triceps-cap']);
    const again = loadState({ ...res.state, version: 4 });
    if (!('state' in again)) throw new Error('migració');
    expect(again.state.customDays!.A!.length).toBe(ids.length);
  });

  it('més pit: 13 sèries setmanals en el pla de 3 dies i la migració puja les sèries de fàbrica', async () => {
    const { loadState } = await import('@/data/migrate');
    const { weeklySets } = await import('@/data/splits');
    setActivePlan(null, [], null, []);
    expect(weeklySets(getDays()).find((x) => x.muscle === 'Pit')!.sets).toBe(13);
    // El pit va primer el dia B
    expect(getDays()[1].exercises[0].id).toBe('press-inclinat');
    const A = [{ ...getDays()[0].exercises.find((e) => e.id === 'press-banca')!, sets: 3 }];
    const C = [{ ...getDays()[2].exercises.find((e) => e.id === 'lib-creuats-politja')!, sets: 2 }];
    const res = loadState({ version: 5, startDate: null, workouts: [], body: [], settings: {}, customDays: { A, C } });
    if (!('state' in res)) throw new Error('migració');
    expect(res.state.customDays!.A![0].sets).toBe(4);
    expect(res.state.customDays!.C![0].sets).toBe(3);
    // v7: press inclinat 3 → 4 i obertures al dia B personalitzat
    const B = [{ ...getDays()[1].exercises.find((e) => e.id === 'press-inclinat')!, sets: 3 }];
    const r7 = loadState({ version: 6, startDate: null, workouts: [], body: [], settings: {}, customDays: { B } });
    if (!('state' in r7)) throw new Error('migració');
    expect(r7.state.customDays!.B!.map((e) => `${e.id}:${e.sets}`)).toEqual(['press-inclinat:4', 'lib-obertures:2']);
  });

  it('dies amb pit i el temps de cada sessió (amb escalfament i estiraments) no passa de 80 min', async () => {
    const { planTodayInfo } = await import('@/data/today');
    const { EMPTY_STATE } = await import('@/data/types');
    for (const place of [null, DEFAULT_PLACES.find((p) => p.id === 'casa')!]) {
      setActivePlan(null, [], place, []);
      for (const d of getDays()) {
        const sec = planTodayInfo(d.exercises, { quick: false, deload: false, minutes: null }, EMPTY_STATE).estimateSec;
        expect(sec / 60, `${place?.id ?? 'gym'} ${d.key}`).toBeLessThanOrEqual(80);
      }
    }
    setActivePlan(null);
  });
});

describe('descans a la meua manera', () => {
  it('fa servir els segons triats per a principals i accessoris', async () => {
    const { restFor, setCustomRest } = await import('@/logic/time');
    setActivePlan(null, [], null, []);
    const all = getDays().flatMap((d) => d.exercises);
    const main = all.find((e) => !e.accessory)!;
    const acc = all.find((e) => e.accessory)!;
    setCustomRest(150, 45);
    expect(restFor(main, undefined, 'propi')).toBe(150);
    expect(restFor(acc, undefined, 'propi')).toBe(45);
    expect(restFor(main, undefined, 'normal')).toBe(main.restSec);
    setCustomRest(undefined, undefined);
    expect(restFor(main, undefined, 'propi')).toBe(120);
  });
});

describe('flexions al final a casa', () => {
  it('a casa, A i B acaben amb flexions; al gimnàs no', () => {
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    setActivePlan(null, [], casa, []);
    const ends = getDays().map((d) => [d.key, d.exercises.at(-1)!.id]);
    expect(ends).toEqual([['A', 'lib-flexions'], ['B', 'lib-flexions'], ['C', expect.not.stringMatching(/flexions/)]]);
    setActivePlan(null, [], DEFAULT_PLACES.find((p) => p.id === 'gym')!, []);
    expect(getDays().every((d) => !d.exercises.some((e) => e.id.includes('flexions')))).toBe(true);
    setActivePlan(null);
  });
  it('quan la primera sèrie passa de 20, toquen les declinades', () => {
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    const w = (reps: number) => ({ finishedAt: '2026-12-20T10:00:00', exercises: [{ exerciseId: 'lib-flexions', sets: [{ reps, weight: 0 }, { reps: 15, weight: 0 }] }] });
    setActivePlan(null, [], casa, [w(20)]);
    expect(getDays()[0].exercises.at(-1)!.id).toBe('lib-flexions');
    setActivePlan(null, [], casa, [w(22)]);
    expect(getDays()[0].exercises.at(-1)!.id).toBe('lib-flexions-declinades');
    setActivePlan(null);
  });
});

describe('pes orientatiu de la primera vegada', () => {
  it('cada exercici amb pes del pla porta un pes inicial, i el corporal no', async () => {
    const { suggestFor } = await import('@/logic/progression');
    setActivePlan(null);
    for (const d of getDays())
      for (const e of d.exercises) {
        const sg = suggestFor(e, []);
        if (e.load === 'corporal' || e.kind === 'time') expect(sg.weight, e.id).toBeNull();
        else {
          expect(sg.weight, e.id).toBeGreaterThan(0);
          expect(sg.text, e.id).toContain('orientatiu');
        }
      }
  });
  it('a casa no passa del màxim de les manuelles', async () => {
    const { planTodayInfo } = await import('@/data/today');
    const { EMPTY_STATE } = await import('@/data/types');
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    setActivePlan(null, [], casa, []);
    for (const d of getDays())
      for (const it of planTodayInfo(d.exercises, { quick: false, deload: false }, EMPTY_STATE).items)
        if (it.ex.load === 'manuelles' && it.weight) expect(Number(it.weight.replace(',', '.')), it.ex.id).toBeLessThanOrEqual(14);
    setActivePlan(null);
  });
});
