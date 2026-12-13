import { beforeAll, describe, expect, it, vi } from 'vitest';

import { draftToLog } from '@/data/draft';
import { loadState } from '@/data/migrate';
import { DEFAULT_DAYS, type Exercise } from '@/data/plan';
import { DEFAULT_PLATES, EMPTY_STATE, STATE_VERSION, type ActiveWorkout, type SetLog, type Workout } from '@/data/types';
import { platesFor, warmupRamp } from '@/logic/plates';
import { avgRir, capStep, findRecords, stallAdvice, suggestFor, workSets, type LastEntry } from '@/logic/progression';
import { findCurrent } from '@/components/workout/session';
import { strengthVsWeight, weekSummary } from '@/logic/summary';

import { adjustForBlock, blockKind, deloadAdvice, isDeloadWeek, nextBlockDays, weekInfo } from '@/logic/blocks';

const squat = DEFAULT_DAYS[0].exercises.find((e) => e.id === 'esquat')!;

// Les proves usen dates de desembre de 2026: es fixa el «hui» perquè no depenguen del dia en què s'executen
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-09T12:00:00'));
});

function entry(sets: SetLog[], id = 'w1', date = '2026-12-01'): LastEntry {
  const workout: Workout = {
    id,
    dayKey: 'A',
    week: 1,
    startedAt: `${date}T18:00:00Z`,
    finishedAt: `${date}T19:00:00Z`,
    quick: false,
    deload: false,
    exercises: [{ exerciseId: squat.id, sets }],
  };
  return { log: workout.exercises[0], workout };
}

describe('doble progressió', () => {
  it('en pes corporal no proposa pujar kg sinó una variant més difícil', async () => {
    const { LIBRARY } = await import('@/data/library');
    const push = LIBRARY.find((e) => e.id === 'lib-flexions')!;
    const top = suggestFor(push, [entry([{ weight: 0, reps: 15 }, { weight: 0, reps: 15 }])]);
    expect(top.weight).toBeNull();
    expect(top.text).toContain('declinades');
    expect(top.text).not.toContain('afig pes');
    const low = suggestFor(push, [entry([{ weight: 0, reps: 5 }, { weight: 0, reps: 9 }])]);
    expect(low.text).not.toContain('càrrega');
    const mid = suggestFor(push, [entry([{ weight: 0, reps: 10 }, { weight: 0, reps: 11 }])]);
    expect(mid.text).not.toMatch(/càrrega|kg/);
  });
  it('proposa pujar quan totes les sèries arriben al sostre', () => {
    const s = suggestFor(squat, [entry([{ weight: 40, reps: squat.repMax }, { weight: 40, reps: squat.repMax }])]);
    expect(s.tone).toBe('up');
    expect(s.weight).toBe(40 + squat.increment);
  });

  it('puja el doble si sobraven moltes repeticions (RIR ≥ 3)', () => {
    const s = suggestFor(squat, [entry([{ weight: 40, reps: squat.repMax, rir: 3 }, { weight: 40, reps: squat.repMax, rir: 4 }])]);
    expect(s.weight).toBe(40 + squat.increment * 2);
  });

  it('ignora les sèries d’escalfament i descendents', () => {
    const sets: SetLog[] = [
      { weight: 20, reps: 3, kind: 'warmup' },
      { weight: 40, reps: squat.repMax },
      { weight: 30, reps: 4, kind: 'drop' },
    ];
    expect(workSets(sets)).toHaveLength(1);
    expect(suggestFor(squat, [entry(sets)]).tone).toBe('up');
  });

  it('baixa un 10 % després de dos dies per davall del mínim', () => {
    const low = [{ weight: 50, reps: squat.repMin - 2 }];
    const s = suggestFor(squat, [entry(low, 'b'), entry(low, 'a')]);
    expect(s.tone).toBe('warn');
    expect(s.weight).toBe(45);
  });

  it('calcula la mitjana de RIR només de les sèries de treball', () => {
    expect(avgRir([{ weight: 20, reps: 8, rir: 4, kind: 'warmup' }, { weight: 40, reps: 8, rir: 1 }, { weight: 40, reps: 8, rir: 2 }])).toBe(1.5);
    expect(avgRir([{ weight: 40, reps: 8 }])).toBeNull();
  });

  it('detecta rècords sense comptar l’escalfament', () => {
    const old = entry([{ weight: 40, reps: 8 }], 'old').workout;
    const now = entry([{ weight: 100, reps: 5, kind: 'warmup' }, { weight: 42.5, reps: 8 }], 'new').workout;
    const r = findRecords(now, [old]);
    expect(r).toHaveLength(1);
    expect(r[0].value).toBeCloseTo(42.5 * (1 + 8 / 30));
  });
});

describe('discos i escalfament', () => {
  it('reparteix els discos per costat', () => {
    expect(platesFor(60, DEFAULT_PLATES)).toEqual({ perSide: [20], missing: 0 });
    expect(platesFor(42.5, DEFAULT_PLATES)).toEqual({ perSide: [10, 1.25], missing: 0 });
    expect(platesFor(20, DEFAULT_PLATES)).toBeNull();
  });

  it('avisa del pes que no es pot fer', () => {
    expect(platesFor(41, { bar: 20, plates: [10, 5] })).toEqual({ perSide: [10], missing: 1 });
  });

  it('fa una rampa d’escalfament per davall del pes de treball', () => {
    const ramp = warmupRamp(squat, 60, DEFAULT_PLATES);
    expect(ramp.map((s) => s.weight)).toEqual([30, 42.5, 50]);
    expect(ramp.every((s) => s.kind === 'warmup' && s.weight < 60)).toBe(true);
    expect(warmupRamp(squat, 20, DEFAULT_PLATES)).toEqual([]);
    expect(warmupRamp({ ...squat, accessory: true } as Exercise, 60, DEFAULT_PLATES)).toEqual([]);
  });
});

describe('dades guardades', () => {
  it('migra la versió 1 i completa els camps nous', () => {
    const res = loadState({ version: 1, startDate: null, workouts: [], body: [], settings: { trainingWeekdays: [2, 4] } });
    expect('state' in res).toBe(true);
    if (!('state' in res)) return;
    expect(res.state.version).toBe(STATE_VERSION);
    expect(res.state.settings.trainingWeekdays).toEqual([2, 4]);
    expect(res.state.settings.plates).toEqual(DEFAULT_PLATES);
    expect(res.state.exerciseNotes).toEqual({});
    expect(res.state.lastBackupAt).toBeNull();
  });

  it('rebutja dades d’una versió més nova o mal formades', () => {
    expect(loadState({ ...EMPTY_STATE, version: STATE_VERSION + 1 })).toEqual({ error: 'newer' });
    expect(loadState({ version: 1, workouts: 'x' })).toEqual({ error: 'invalid' });
    expect(loadState(null)).toEqual({ error: 'invalid' });
  });

  it('guarda cada costat i el mínim com a repeticions', () => {
    expect(draftToLog({ weight: '10', reps: '10', right: '8', done: true }, true)).toEqual({ weight: 10, reps: 8, left: 10, right: 8 });
    expect(draftToLog({ weight: '22,5', reps: '8', done: true, rir: 2, kind: 'failure' }, false)).toEqual({
      weight: 22.5,
      reps: 8,
      rir: 2,
      kind: 'failure',
    });
  });
});

describe('superseries', () => {
  const set = (done: boolean) => ({ weight: '', reps: '', done });
  const active = (groups: (string | null)[], done: number[][]): ActiveWorkout => ({
    id: 'x',
    dayKey: 'A',
    week: 1,
    startedAt: new Date().toISOString(),
    quick: false,
    deload: false,
    notes: '',
    exercises: groups.map((g, i) => ({ exerciseId: `e${i}`, pain: false, group: g, sets: done[i].map((d) => set(!!d)) })),
  });

  it('alterna els exercicis del mateix grup', () => {
    expect(findCurrent(active([null, 'A', 'A'], [[1, 1], [0, 0], [0, 0]]))).toEqual({ ex: 1, set: 0 });
    expect(findCurrent(active([null, 'A', 'A'], [[1, 1], [1, 0], [0, 0]]))).toEqual({ ex: 2, set: 0 });
    expect(findCurrent(active([null, 'A', 'A'], [[1, 1], [1, 0], [1, 0]]))).toEqual({ ex: 1, set: 1 });
  });

  it('l’exercici triat a mà va primer mentre li queden sèries', () => {
    const a = active([null, null, null], [[0, 0], [0, 0], [0, 0]]);
    expect(findCurrent({ ...a, focus: 2 })).toEqual({ ex: 2, set: 0 });
    const done = active([null, null, null], [[0, 0], [0, 0], [1, 1]]);
    expect(findCurrent({ ...done, focus: 2 })).toEqual({ ex: 0, set: 0 });
  });

  it('sense grups va en ordre', () => {
    expect(findCurrent(active([null, null], [[1, 0], [0, 0]]))).toEqual({ ex: 0, set: 1 });
    expect(findCurrent(active([null, null], [[1, 1], [1, 1]]))).toBeNull();
  });
});

describe('blocs', () => {
  const press = DEFAULT_DAYS[0].exercises.find((e) => e.id === 'press-banca')!;
  const lateral = DEFAULT_DAYS[0].exercises.find((e) => e.accessory && e.kind === 'reps')!;

  it('alterna volum i força després del bloc 1', () => {
    expect([1, 2, 3, 4].map(blockKind)).toEqual(['inici', 'volum', 'forca', 'volum']);
    expect(isDeloadWeek(7, 1)).toBe(true);
    expect(isDeloadWeek(5, 2)).toBe(true);
    expect(weekInfo(6, 2).goal).toBe('Bloc acabat');
  });

  it('ajusta els exercicis sempre des dels valors base', () => {
    const vol = adjustForBlock(press, 'volum');
    expect(vol.sets).toBe(Math.min(4, press.sets + 1));
    const str = adjustForBlock(vol, 'forca');
    expect(str.sets).toBe(press.sets);
    expect(str.repMin).toBe(Math.max(3, press.repMin - 2));
    expect(str.restSec).toBe(press.restSec + 30);
    const back = adjustForBlock(str, 'volum');
    expect(back.repMin).toBe(press.repMin);
    expect(adjustForBlock(lateral, 'volum').repMax).toBe(lateral.repMax + 2);
  });

  it('genera el pla del bloc següent per a tots els dies', () => {
    const next = nextBlockDays(DEFAULT_DAYS, 2);
    expect(Object.keys(next)).toEqual(['A', 'B', 'C']);
  });

  it('proposa descàrrega quan els principals s’estanquen al límit', () => {
    const mk = (i: number, w: number, rir: number): Workout => ({
      id: `w${i}`,
      dayKey: 'A',
      week: 3,
      startedAt: `2026-12-0${i}T18:00:00Z`,
      finishedAt: `2026-12-0${i}T19:00:00Z`,
      quick: false,
      deload: false,
      exercises: ['esquat', 'press-banca'].map((id) => ({ exerciseId: id, sets: [{ weight: w, reps: 6, rir }] })),
    });
    const today = new Date('2026-12-08T12:00:00Z');
    expect(deloadAdvice([mk(1, 50, 2), mk(3, 50, 1), mk(5, 50, 0)], DEFAULT_DAYS, today).suggest).toBe(true);
    expect(deloadAdvice([mk(1, 45, 2), mk(3, 50, 1), mk(5, 55, 1)], DEFAULT_DAYS, today).suggest).toBe(false);
  });
});

describe('resum i gràfica combinada', () => {
  const at = (iso: string, w: number): Workout => ({
    id: iso,
    dayKey: 'A',
    week: 1,
    startedAt: iso,
    finishedAt: iso,
    quick: false,
    deload: false,
    exercises: [{ exerciseId: 'esquat', sets: [{ weight: 20, reps: 5, kind: 'warmup' }, { weight: w, reps: 10 }] }],
  });
  const today = new Date('2026-12-09T12:00:00'); // dimecres

  it('compta la setmana des de dilluns i el volum sense escalfament', () => {
    const s = weekSummary([at('2026-12-07T18:00:00', 50), at('2026-12-02T18:00:00', 40)], [], today);
    expect(s.sessions).toBe(1);
    expect(s.prevSessions).toBe(1);
    expect(s.volume).toBe(500);
    expect(s.prevVolume).toBe(400);
    expect(s.records).toBe(1);
  });

  it('calcula l’índex de força respecte al primer dia', () => {
    const pts = strengthVsWeight([at('2026-12-02T18:00:00', 40), at('2026-12-07T18:00:00', 50)], [], DEFAULT_DAYS[0].exercises, 4, today);
    expect(pts.at(-2)?.b).toBeCloseTo(100);
    expect(pts.at(-1)?.b).toBeCloseTo(125);
  });
});

describe('novetats', () => {
  it('les dades antigues veuen les novetats i una instal·lació nova no', () => {
    const res = loadState({ version: 1, workouts: [], body: [] });
    expect('state' in res && res.state.seenRelease).toBeNull();
    expect(EMPTY_STATE.seenRelease).toBeTruthy();
  });
});

describe('escala al pes màxim (manuelles de casa)', () => {
  const ex = { id: 'lib-esquat-goblet', name: 'Esquat goblet', kind: 'reps', load: 'manuelles', sets: 3, repMin: 10, repMax: 15, restSec: 90, increment: 2, start: '', warmup: [] } as unknown as Exercise;
  const w = (i: number, weight: number, reps: number, n = 3): Workout =>
    ({ id: `w${i}`, dayKey: 'A', startedAt: `2026-11-${10 + i}T10:00:00Z`, finishedAt: `2026-11-${10 + i}T11:00:00Z`, exercises: [{ exerciseId: ex.id, sets: Array.from({ length: n }, () => ({ weight, reps })) }] }) as unknown as Workout;

  it('puja un pas cada vegada que arriba al sostre amb el pes màxim', () => {
    expect(capStep(ex, [w(1, 12, 15)], 14)).toBeNull();
    expect(capStep(ex, [w(1, 12, 15), w(2, 14, 12)], 14)!.step).toBe(1);
    expect(capStep(ex, [w(2, 14, 12), w(3, 14, 15)], 14)!.step).toBe(2);
    expect(capStep(ex, [w(3, 14, 15), w(4, 14, 13), w(5, 14, 15)], 14)!.step).toBe(3);
    const s4 = capStep(ex, [w(3, 14, 15), w(5, 14, 15), w(6, 14, 15)], 14)!;
    expect(s4).toMatchObject({ step: 4, extraSet: true });
    const s5 = capStep(ex, [w(3, 14, 15), w(5, 14, 15), w(6, 14, 15), w(7, 14, 15, 4)], 14)!;
    expect(s5.step).toBe(5);
    expect(s5.text).toContain('esquat búlgar');
  });

  it('si baixa del màxim, torna a començar', () => {
    expect(capStep(ex, [w(3, 14, 15), w(4, 14, 15), w(5, 12, 15)], 14)).toBeNull();
    expect(capStep(ex, [w(3, 14, 15), w(4, 12, 15), w(5, 14, 15)], 14)!.step).toBe(2);
  });
});

describe('estancament per exercici', () => {
  const ex = { id: 'press-banca', name: 'Press', kind: 'reps', load: 'barra', sets: 3, repMin: 6, repMax: 8, restSec: 120, increment: 2.5, start: '', warmup: [] } as unknown as Exercise;
  const w = (i: number, weight: number, reps: number, rir?: number, n = 3): Workout =>
    ({ id: `w${i}`, dayKey: 'A', startedAt: `2026-11-${10 + i}T10:00:00Z`, finishedAt: `2026-11-${10 + i}T11:00:00Z`, exercises: [{ exerciseId: ex.id, sets: Array.from({ length: n }, () => ({ weight, reps, rir })) }] }) as unknown as Workout;

  it('no avisa si puja repeticions, si fa menys de 3 sessions o si canvia el pes', () => {
    expect(stallAdvice(ex, [w(1, 40, 6, 2), w(2, 40, 7, 2), w(3, 40, 8, 2)])).toBeNull();
    expect(stallAdvice(ex, [w(1, 40, 6, 2), w(2, 40, 6, 2)])).toBeNull();
    expect(stallAdvice(ex, [w(1, 37.5, 7, 2), w(2, 40, 7, 2), w(3, 40, 7, 2)])).toBeNull();
    expect(stallAdvice(ex, [w(1, 40, 7, 2), w(2, 40, 7, 2), w(3, 40, 7, 2)], { cap: 40 })).toBeNull();
  });

  it('tria la solució segons el cas', () => {
    expect(stallAdvice(ex, [w(1, 40, 7, 3), w(2, 40, 7, 3), w(3, 40, 7, 4)])!.kind).toBe('apura');
    const reset = stallAdvice(ex, [w(1, 40, 7, 1), w(2, 40, 7, 0), w(3, 40, 7, 1)])!;
    expect(reset).toMatchObject({ kind: 'reinici', weight: 35 });
    expect(stallAdvice(ex, [w(1, 40, 7, 2), w(2, 40, 7, 2), w(3, 40, 7, 2)])).toMatchObject({ kind: 'serie', extraSet: true });
    const long = [1, 2, 3, 4, 5].map((i) => w(i, 40, 7, 2));
    expect(stallAdvice(ex, long, { variant: 'press amb manuelles' })).toMatchObject({ kind: 'variant' });
    expect(stallAdvice(ex, long, { variant: 'press amb manuelles' })!.text).toContain('press amb manuelles');
  });
});
