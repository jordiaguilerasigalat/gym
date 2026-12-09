import { describe, expect, it } from 'vitest';

import { activityKcal, activityType, paceText, type Activity } from '@/data/activities';
import { loadState } from '@/data/migrate';
import { DEFAULT_DAYS, getExercise } from '@/data/plan';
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
