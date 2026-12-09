import { describe, expect, it } from 'vitest';

import { activityKcal, activityType, paceText, type Activity } from '@/data/activities';
import { loadState } from '@/data/migrate';
import { DEFAULT_DAYS, getExercise, muscleOf } from '@/data/plan';
import { planTodayInfo } from '@/data/today';
import { EMPTY_STATE, type Workout } from '@/data/types';
import { musclesFor } from '@/logic/muscles';
import { bestsByExercise, monthSummary, recordEvents } from '@/logic/records';
import { estimateSec, fitToTime, restAdjustForRir, restFor } from '@/logic/time';

const dayA = DEFAULT_DAYS[0].exercises;
const squat = dayA.find((e) => e.id === 'esquat')!;
const plan = (list = dayA) => list.map((ex) => ({ ex, sets: ex.sets, warmups: 0 }));

function wk(id: string, date: string, weight: number, reps: number): Workout {
  return {
    id,
    dayKey: 'A',
    week: 1,
    startedAt: `${date}T18:00:00`,
    finishedAt: `${date}T19:00:00`,
    quick: false,
    deload: false,
    exercises: [{ exerciseId: 'esquat', sets: [{ weight, reps }, { weight, reps }] }],
  };
}

describe('temps i descansos', () => {
  it('el descans depén de l’exercici i de l’ajust', () => {
    expect(restFor(squat, undefined)).toBe(120);
    expect(restFor(squat, 'warmup')).toBe(60);
    expect(restFor(squat, undefined, 'curt')).toBe(90);
    expect(restFor(squat, 'failure')).toBe(150);
  });

  it('descans intel·ligent segons el RIR', () => {
    expect(restAdjustForRir(squat, 0)).toBe(30);
    expect(restAdjustForRir(squat, 2)).toBe(0);
    expect(restAdjustForRir({ ...squat, accessory: true }, 4)).toBe(-15);
  });

  it('retalla primer els accessoris i manté els principals', () => {
    const full = estimateSec(plan());
    expect(full / 60).toBeGreaterThan(30);
    const fit = fitToTime(plan(), 30);
    expect(estimateSec(fit.items)).toBeLessThanOrEqual(30 * 60);
    expect(fit.items[0].sets).toBeGreaterThanOrEqual(2);
    expect(fit.changes.length).toBeGreaterThan(0);
    // Amb temps de sobra no es toca res
    expect(fitToTime(plan(), 240).changes).toEqual([]);
  });

  it('el pla de hui marca com a saltats els que no caben', () => {
    const info = planTodayInfo(dayA, { quick: false, deload: false, minutes: 20 }, EMPTY_STATE);
    expect(info.items.some((i) => i.dropped)).toBe(true);
    expect(info.items[0].dropped).toBeFalsy();
  });
});

describe('rècords i resum del mes', () => {
  const ws = [wk('a', '2026-11-03', 60, 8), wk('b', '2026-11-10', 62.5, 8), wk('c', '2026-12-01', 62.5, 10)];

  it('detecta rècords de pes i de 1RM (la primera sessió no compta)', () => {
    const ev = recordEvents(ws, getExercise);
    expect(ev.map((e) => e.kind)).toEqual(['pes', '1rm']);
    const best = bestsByExercise(ws, ev)[0];
    expect(best.heaviest).toMatchObject({ weight: 62.5, reps: 10 });
    expect(best.sessions).toBe(3);
  });

  it('resum de novembre', () => {
    const ev = recordEvents(ws, getExercise);
    const body = [
      { date: '2026-11-02', weight: 80, waist: 90 },
      { date: '2026-11-28', weight: 78.5, waist: 88 },
    ];
    const acts: Activity[] = [{ id: 'x', date: '2026-11-05', typeId: 'correr', minutes: 30, km: 5 }];
    const m = monthSummary({ workouts: ws, body, activities: acts }, 2026, 10, ev);
    expect(m.sessions).toBe(2);
    expect(m.records).toHaveLength(1);
    expect(m.weight).toEqual({ start: 80, end: 78.5 });
    expect(m.activities).toEqual({ count: 1, minutes: 30, km: 5 });
    expect(m.volumeKg).toBe(60 * 8 * 2 + 62.5 * 8 * 2);
  });
});

describe('activitats', () => {
  it('ritme, velocitat i calories', () => {
    const run = activityType([], 'correr');
    expect(paceText({ id: '1', date: '', typeId: 'correr', minutes: 30, km: 6 }, run)).toBe('5:00 min/km');
    expect(paceText({ id: '1', date: '', typeId: 'bici', minutes: 60, km: 25 }, activityType([], 'bici'))).toBe('25,0 km/h');
    expect(activityKcal({ id: '1', date: '', typeId: 'correr', minutes: 60 }, run, 80)).toBe(720);
    expect(activityKcal({ id: '1', date: '', typeId: 'correr', minutes: 60 }, run, null)).toBeNull();
  });

  it('les dades antigues reben llistes buides', () => {
    const res = loadState({ ...EMPTY_STATE, activities: undefined, activityTypes: undefined, activeActivity: undefined });
    expect('state' in res && res.state.activities).toEqual([]);
    expect('state' in res && res.state.settings.restScale).toBe('normal');
  });
});

describe('músculs', () => {
  it('principal i secundaris des de la tècnica', () => {
    const m = musclesFor('press-banca');
    expect(m.primary).toBe('Pit');
    expect(m.secondary).toContain('Tríceps');
    expect(m.secondary).toContain('Espatles');
  });
});

describe('tornar després de dies sense entrenar', () => {
  it('baixa el pes segons els dies que han passat', async () => {
    const { suggestFor } = await import('@/logic/progression');
    const w = wk('a', '2026-11-01', 60, 8);
    const hist = [{ log: w.exercises[0], workout: w }];
    const day = 86_400_000;
    const t = new Date('2026-11-01T19:00:00').getTime();
    expect(suggestFor(squat, hist, t + 5 * day).weight).toBe(62.5);
    expect(suggestFor(squat, hist, t + 20 * day).weight).toBe(55);
    expect(suggestFor(squat, hist, t + 40 * day).weight).toBe(47.5);
  });
});

describe('redisseny de la setmana', () => {
  it('3 dies → 2: reparteix els principals de A, B i C en 2 sessions', async () => {
    const { planRestOfWeek } = await import('@/logic/week');
    const { muscleOf } = await import('@/data/plan');
    const wp = planRestOfWeek(DEFAULT_DAYS, [], 2, muscleOf);
    expect(wp.sessions).toHaveLength(2);
    const ids = wp.sessions.flatMap((s) => s.exercises.map((e) => e.id));
    for (const main of ['esquat', 'press-banca', 'romanes-barra', 'jalo-pit', 'press-militar']) expect(ids).toContain(main);
    for (const s of wp.sessions) expect(s.exercises.reduce((n, e) => n + e.sets, 0)).toBeLessThanOrEqual(24);
  });

  it('té en compte el que ja has fet esta setmana', async () => {
    const { planRestOfWeek } = await import('@/logic/week');
    const { muscleOf } = await import('@/data/plan');
    const doneA: Workout = {
      ...wk('x', '2026-12-07', 60, 8),
      exercises: DEFAULT_DAYS[0].exercises.map((e) => ({ exerciseId: e.id, sets: Array.from({ length: e.sets }, () => ({ weight: 20, reps: 8 })) })),
    };
    const wp = planRestOfWeek(DEFAULT_DAYS, [doneA], 2, muscleOf);
    expect(wp.sessions).toHaveLength(1);
    const ids = wp.sessions[0].exercises.map((e) => e.id);
    expect(ids).not.toContain('esquat');
    expect(ids).not.toContain('press-banca');
    expect(ids).toContain('romanes-barra');
  });

  it('3 dies → 4: cap sessió queda buida', async () => {
    const { planRestOfWeek } = await import('@/logic/week');
    const { muscleOf } = await import('@/data/plan');
    const wp = planRestOfWeek(DEFAULT_DAYS, [], 4, muscleOf);
    expect(wp.sessions).toHaveLength(4);
    for (const s of wp.sessions) expect(s.exercises.length).toBeGreaterThanOrEqual(3);
  });

  it('plans de 4 i 5 dies amb volum raonable', async () => {
    const { splitDays, weeklySets } = await import('@/data/splits');
    for (const id of [4, 5] as const) {
      const v = weeklySets(splitDays(id));
      for (const m of ['Pit', 'Esquena', 'Quàdriceps', 'Isquiotibials i glutis'] as const) {
        const sets = v.find((x) => x.muscle === m)!.sets;
        expect(sets).toBeGreaterThanOrEqual(8);
        expect(sets).toBeLessThanOrEqual(20);
      }
      expect(splitDays(id)).toHaveLength(id);
    }
  });
});

describe('setmanes del bloc', () => {
  it('les setmanes sense entrenar no fan avançar el bloc', async () => {
    const { effectiveBlockWeek } = await import('@/logic/dates');
    const s = '2026-11-02';
    const done = ['2026-11-03T18:00:00', '2026-11-05T18:00:00', '2026-11-17T18:00:00', '2026-11-19T18:00:00'];
    // 3 setmanes passades: la 2a sense sessions → setmana efectiva 3, 1 perduda
    expect(effectiveBlockWeek(s, '2026-11-23', done, 3)).toEqual({ week: 3, lost: 1 });
  });
});

describe('el teu camí', () => {
  it('previsions prudents per a 86 kg i 181 cm', async () => {
    const { milestones, roadmap } = await import('@/logic/roadmap');
    const m = milestones(86, 181, 1);
    expect(m[0].weight!.max).toBeLessThan(86);
    expect(m[2].weight!.min).toBeGreaterThan(76);
    // Amb la meitat de sessions, menys canvi
    expect(milestones(86, 181, 0.4)[0].strength).toBeLessThan(m[0].strength);
    // Si perds setmanes, el bloc s'allarga en el calendari
    const full = roadmap(1, 1, new Date('2026-12-09'), 1);
    const half = roadmap(1, 1, new Date('2026-12-09'), 0.5);
    expect(half[0].end.getTime()).toBeGreaterThan(full[0].end.getTime());
  });
});

describe('revisió del pla', async () => {
  const { rirFor } = await import('@/logic/blocks');
  const { loadState } = await import('@/data/migrate');
  const { weeklySets } = await import('@/data/splits');

  it('RIR per exercici', () => {
    expect(rirFor({}, { rir: '1' })).toBe('1–2');
    expect(rirFor({ accessory: true }, { rir: '2–3' })).toBe('1–2');
    expect(rirFor({ accessory: true }, { rir: '1' })).toBe('0–1');
    expect(rirFor({ accessory: true }, { rir: '3–4', deload: true })).toBe('3–4');
    expect(rirFor({}, { rir: '2' })).toBe('2');
  });

  it('migra la proteïna i les calories només si eren els de fàbrica', () => {
    const r = loadState({ version: 2, workouts: [], kcalTarget: 2300, settings: { proteinTarget: 140, reminders: { trainingTime: '18:00' } } });
    expect('state' in r && r.state.settings.proteinTarget).toBe(165);
    expect('state' in r && r.state.kcalTarget).toBe(2400);
    expect('state' in r && r.state.settings.reminders.trainingTime).toBe('18:00');
    const k = loadState({ version: 2, workouts: [], kcalTarget: 2150, settings: { proteinTarget: 180, reminders: { trainingTime: '19:00' } } });
    expect('state' in k && k.state.settings.proteinTarget).toBe(180);
    expect('state' in k && k.state.kcalTarget).toBe(2150);
    expect('state' in k && k.state.settings.reminders.trainingTime).toBe('19:00');
  });

  it('el pla de 3 dies té més pit i espatla i el romanés antic es pot trobar', () => {
    const w = Object.fromEntries(weeklySets(DEFAULT_DAYS).map((x) => [x.muscle, x.sets]));
    expect(w['Pit']).toBeGreaterThanOrEqual(8);
    expect(w['Espatles']).toBeGreaterThanOrEqual(10);
    expect(getExercise('romanes-manuelles')?.name).toContain('romanés');
  });
});

describe('caminades, objectius i comparar', async () => {
  const { legsLoaded, walkDefaults, walkTrend } = await import('@/logic/walks');
  const { goalProgress } = await import('@/logic/goals');
  const { compareTargets } = await import('@/logic/compare');
  const { backupJson, splitBackup } = await import('@/logic/backup-format');
  const { EMPTY_STATE } = await import('@/data/types');
  const walk = (date: string, km = 6.5) => ({ id: date, date, typeId: 'caminar', minutes: 80, km });

  it('recorda la distància i detecta setmanes fluixes', () => {
    expect(walkDefaults([]).km).toBe(6.5);
    expect(walkDefaults([walk('2026-12-01', 7)]).km).toBe(7);
    const days = Array.from({ length: 35 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 10, 4 + i));
      return d.toISOString().slice(0, 10);
    });
    const habit = days.filter((d) => d < '2026-12-03').map((d) => walk(d));
    const t = walkTrend([...habit, walk('2026-12-05')], '2026-12-09');
    expect(t.avg).toBeGreaterThanOrEqual(5);
    expect(t.low).toBe(true);
    expect(walkTrend([], '2026-12-09').low).toBe(false);
  });

  it('avisa si ahir vas fer cames', () => {
    const w = { id: 'x', dayKey: 'A', week: 1, startedAt: '2026-12-08T11:30:00', finishedAt: '2026-12-08T12:30:00', quick: false, deload: false,
      exercises: [{ exerciseId: 'esquat', sets: [{ weight: 60, reps: 8 }] }, { exerciseId: 'lib-hip-thrust', sets: [{ weight: 60, reps: 10 }] }] };
    expect(legsLoaded([w as never], getExercise, muscleOf, '2026-12-09')).toBe('ahir');
    expect(legsLoaded([w as never], getExercise, muscleOf, '2026-12-11')).toBe(null);
  });

  it('progrés dels objectius (pujar i baixar)', () => {
    const base = { id: 'g', createdAt: '2026-12-01' };
    expect(goalProgress({ ...base, kind: 'lift', target: 100, start: 60 }, 80)).toBeCloseTo(0.5);
    expect(goalProgress({ ...base, kind: 'bodyweight', target: 80, start: 86 }, 83)).toBeCloseTo(0.5);
    expect(goalProgress({ ...base, kind: 'waist', target: 90, start: 98 }, 89)).toBe(1);
    expect(goalProgress({ ...base, kind: 'lift', target: 100, start: null }, null)).toBe(0);
  });

  it('troba la sessió anterior i la de fa ~4 setmanes', () => {
    const mk = (id: string, date: string) => ({ id, dayKey: 'A', week: 1, startedAt: date, finishedAt: date, quick: false, deload: false, exercises: [] });
    const all = [mk('a', '2026-11-09T12:00:00'), mk('b', '2026-11-30T12:00:00'), mk('c', '2026-12-07T12:00:00')];
    const r = compareTargets(all[2] as never, all as never);
    expect(r.prev?.id).toBe('b');
    expect(r.month?.id).toBe('a');
  });

  it('la còpia porta les fotos i es poden separar', () => {
    const photos = [{ id: 'p1', date: '2026-12-01', pose: 'front' as const, data: 'data:image/jpeg;base64,AAAA' }];
    const raw = JSON.parse(backupJson(EMPTY_STATE, photos));
    const { data, photos: back } = splitBackup(raw);
    expect(back).toHaveLength(1);
    expect('photos' in (data as object)).toBe(false);
    expect(splitBackup(JSON.parse(backupJson(EMPTY_STATE))).photos).toHaveLength(0);
  });
});

describe('canviar exercicis', async () => {
  const { replaceKeeping } = await import('@/data/plan');
  const { LIBRARY } = await import('@/data/library');
  it('manté sèries, repeticions i superserie del lloc', () => {
    const orig = DEFAULT_DAYS[0].exercises[0];
    const alt = LIBRARY.find((e) => e.id === 'lib-hack')!;
    const r = replaceKeeping({ ...orig, superset: true }, alt);
    expect(r.id).toBe('lib-hack');
    expect([r.sets, r.repMin, r.repMax, r.restSec, r.superset]).toEqual([orig.sets, orig.repMin, orig.repMax, orig.restSec, true]);
  });
});

describe('llocs d’entrenament', async () => {
  const { adaptToPlace } = await import('@/data/plan');
  const { DEFAULT_PLACES, canDo } = await import('@/data/equipment');
  const casa = DEFAULT_PLACES[1];
  it('a casa (manuelles, barra, banc) canvia el que no es pot fer pel mateix múscul', () => {
    const a = adaptToPlace(DEFAULT_DAYS[0].exercises, casa);
    const esq = a.find((e) => e.from === 'esquat')!;
    expect(muscleOf(esq.id)).toBe('Quàdriceps');
    expect(canDo(esq.id, casa)).toBe(true);
    expect(esq.sets).toBe(DEFAULT_DAYS[0].exercises[0].sets);
    expect(a.find((e) => e.id === 'press-banca')?.from).toBeUndefined();
    expect(a.every((e) => canDo(e.id, casa))).toBe(true);
    expect(new Set(a.map((e) => e.id)).size).toBe(a.length);
  });
  it('al gimnàs no canvia res i respecta els canvis triats per al lloc', () => {
    const gym = DEFAULT_PLACES[0];
    expect(adaptToPlace(DEFAULT_DAYS[1].exercises, gym).some((e) => e.from)).toBe(false);
    const b = adaptToPlace(DEFAULT_DAYS[1].exercises, { ...gym, swaps: { premsa: 'lib-hack' } });
    expect(b.find((e) => e.from === 'premsa')?.id).toBe('lib-hack');
  });
});

describe('sessió extra', () => {
  it('no compta en la rotació', async () => {
    const { nextDayKey } = await import('@/logic/schedule');
    const a = { ...wk('a', '2026-12-07', 60, 8), dayKey: 'A' as const };
    const x = { ...wk('x', '2026-12-08', 60, 8), dayKey: 'B' as const, extra: 'Extra: bíceps' };
    expect(nextDayKey([a, x])).toBe('B');
    expect(nextDayKey([a, { ...x, extra: undefined }])).toBe('C');
  });

  it('deixa descansar el que has fet fa poc i canvia d’exercicis', async () => {
    const { extraSession } = await import('@/logic/extra');
    const { catalog } = await import('@/data/plan');
    const { DEFAULT_PLACES } = await import('@/data/equipment');
    const now = new Date('2026-12-09T11:00:00');
    const legs = { ...wk('a', '2026-12-08', 60, 8) }; // esquat ahir
    const s = extraSession({ workouts: [legs], days: DEFAULT_DAYS, all: catalog(), place: DEFAULT_PLACES[0], muscleOf, now });
    expect(s.tired).toContain('Quàdriceps');
    expect(s.muscles).not.toContain('Quàdriceps');
    expect(s.exercises.length).toBeGreaterThanOrEqual(4);
    expect(s.exercises.every((e) => e.sets <= 3)).toBe(true);
    expect(s.muscles.filter((m) => ['Pit', 'Esquena', 'Quàdriceps', 'Isquiotibials i glutis'].includes(m)).length).toBeLessThanOrEqual(2);
    const casa = extraSession({ workouts: [], days: DEFAULT_DAYS, all: catalog(), place: DEFAULT_PLACES[1], muscleOf, now });
    const { canDo } = await import('@/data/equipment');
    expect(casa.exercises.every((e) => canDo(e.id, DEFAULT_PLACES[1]))).toBe(true);
    expect(casa.label.startsWith('Extra: ')).toBe(true);
  });
});

describe('casa sense barra', () => {
  it('la migració lleva la barra de Casa si no s’havia tocat', () => {
    const casa = { id: 'casa', name: 'Casa', emoji: '🏠', equipment: ['manuelles', 'barra', 'banc', 'eliptica'], maxDumbbell: 14, swaps: {} };
    const r = loadState({ version: 3, workouts: [], places: [casa, { ...casa, id: 'altre', name: 'Altre' }] });
    if (!('state' in r)) throw new Error('error');
    expect(r.state.places[0].equipment).not.toContain('barra');
    expect(r.state.places[1].equipment).toContain('barra');
  });

  it('a casa tot es fa sense barra', async () => {
    const { adaptToPlace } = await import('@/data/plan');
    const { DEFAULT_PLACES } = await import('@/data/equipment');
    for (const d of DEFAULT_DAYS) expect(adaptToPlace(d.exercises, DEFAULT_PLACES[1]).some((e) => e.load === 'barra')).toBe(false);
  });
});

describe('material nou i alternar', () => {
  it('alterna la variant que fa més temps que no fas', async () => {
    const { adaptToPlace, alternatePick } = await import('@/data/plan');
    const { DEFAULT_PLACES } = await import('@/data/equipment');
    const casa = { ...DEFAULT_PLACES[1], equipment: [...DEFAULT_PLACES[1].equipment, 'barra' as const], alternate: { 'rem-maquina': ['lib-rem-barra', 'lib-rem-manuella'] } };
    expect(alternatePick(casa, 'rem-maquina', new Map())).toBe('lib-rem-barra');
    expect(alternatePick(casa, 'rem-maquina', new Map([['lib-rem-barra', '2026-12-08']]))).toBe('lib-rem-manuella');
    expect(alternatePick(casa, 'rem-maquina', new Map([['lib-rem-barra', '2026-12-08'], ['lib-rem-manuella', '2026-12-09']]))).toBe('lib-rem-barra');
    // Amb barra, el press de banca torna a ser el del pla
    expect(adaptToPlace(DEFAULT_DAYS[0].exercises, casa).find((e) => e.id === 'press-banca')).toBeTruthy();
    // Sense barra, l'alternança es queda amb l'única que es pot fer
    const sense = { ...casa, equipment: DEFAULT_PLACES[1].equipment };
    expect(alternatePick(sense, 'rem-maquina', new Map())).toBe('lib-rem-manuella');
  });
});

describe('ratxa amb setmanes canviades', () => {
  it('una setmana de 2 dies triada no trenca la ratxa', async () => {
    const { weekStreak } = await import('@/logic/stats');
    const mk = (d: string) => ({ ...wk(d, d, 50, 8) });
    const ws = [mk('2026-12-14'), mk('2026-12-16'), mk('2026-12-18'), mk('2026-12-21'), mk('2026-12-23')];
    const today = new Date('2026-12-26T12:00:00');
    expect(weekStreak(ws, 3, today).current).toBe(1);
    expect(weekStreak(ws, 3, today, { '2026-12-21': 2 }).current).toBe(2);
  });
});

describe('sessió exprés', () => {
  it('cos sencer en parelles, 2 sèries, amb el material de casa', async () => {
    const { expressSession } = await import('@/logic/extra');
    const { catalog } = await import('@/data/plan');
    const { DEFAULT_PLACES, canDo } = await import('@/data/equipment');
    const s = expressSession({ all: catalog(), place: DEFAULT_PLACES[1], muscleOf });
    expect(s.exercises.length).toBe(6);
    expect(s.exercises.every((e) => e.sets === 2 && canDo(e.id, DEFAULT_PLACES[1]))).toBe(true);
    expect(s.exercises[0].superset && s.exercises[2].superset && s.exercises[4].superset).toBe(true);
  });
});
