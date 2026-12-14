import { describe, expect, it } from 'vitest';

import { DEFAULT_PLACES } from '@/data/equipment';
import { getDays, muscleOf, setActivePlan, setKneeCare } from '@/data/plan';
import type { Workout } from '@/data/types';
import { kneeEase, lastKnee, loadsKnee } from '@/logic/knee';
import { belowMin } from '@/logic/progression';

const w = (id: string, finishedAt: string, knee?: 0 | 1 | 2) =>
  ({ id, dayKey: 'A', week: 1, startedAt: finishedAt, finishedAt, quick: false, deload: false, exercises: [], knee }) as Workout;

describe('mode genoll delicat', () => {
  it('canvia les gambades per pujades al banc, sense repetir exercicis', () => {
    for (const place of [DEFAULT_PLACES.find((p) => p.id === 'casa')!, DEFAULT_PLACES.find((p) => p.id === 'gym')!, null]) {
      setKneeCare(true);
      setActivePlan(null, [], place, []);
      for (const d of getDays()) {
        const ids = d.exercises.map((e) => e.id);
        expect(ids).not.toContain('gambades');
        expect(new Set(ids).size).toBe(ids.length);
      }
      expect(getDays().flatMap((d) => d.exercises).some((e) => e.id === 'lib-pujades-calaix')).toBe(true);
      setKneeCare(false);
      setActivePlan(null, [], place, []);
    }
    expect(getDays().flatMap((d) => d.exercises).some((e) => e.id === 'gambades')).toBe(true);
    setActivePlan(null);
  });

  it('recorda l’última valoració i baixa un 10 %', () => {
    expect(lastKnee([w('a', '2026-12-01')])).toBeNull();
    expect(lastKnee([w('a', '2026-12-01', 2), w('b', '2026-12-05', 0), w('c', '2026-12-07')])).toEqual({ v: 0, date: '2026-12-05' });
    expect(kneeEase(14, 2)).toBe(12);
    expect(kneeEase(40, 2.5)).toBe(35);
    expect(kneeEase(60, 2.5)).toBe(52.5);
  });

  it('només els exercicis de quàdriceps compten com a càrrega de genoll', () => {
    setActivePlan(null);
    const all = getDays().flatMap((d) => d.exercises);
    expect(loadsKnee(all.find((e) => e.id === 'gambades'), muscleOf)).toBe(true);
    expect(loadsKnee(all.find((e) => e.id === 'press-banca'), muscleOf)).toBe(false);
  });
});

describe('entrenament més ràpid', () => {
  it('per davall del mínim del rang compta com a esforç màxim', () => {
    setActivePlan(null);
    const press = getDays().flatMap((d) => d.exercises).find((e) => e.id === 'press-banca')!;
    expect(belowMin(press, undefined, String(press.repMin - 1))).toBe(true);
    expect(belowMin(press, undefined, String(press.repMin))).toBe(false);
    expect(belowMin(press, 'warmup', '3')).toBe(false);
    expect(belowMin(press, undefined, '')).toBe(false);
  });
});

describe('sessió llarga (75 min)', () => {
  it('afig una sèrie de pit, no toca la resta i dura més', async () => {
    const { planTodayInfo } = await import('@/data/today');
    const { EMPTY_STATE } = await import('@/data/types');
    setActivePlan(null);
    const b = getDays()[1].exercises;
    const normal = planTodayInfo(b, { quick: false, deload: false, minutes: null }, EMPTY_STATE);
    const long = planTodayInfo(b, { quick: false, deload: false, minutes: null, long: true }, EMPTY_STATE);
    for (let i = 0; i < b.length; i++)
      expect(long.items[i].sets - normal.items[i].sets, b[i].id).toBe(muscleOf(b[i].id) === 'Pit' ? 1 : 0);
    expect(long.estimateSec).toBeGreaterThan(normal.estimateSec);
    expect(long.estimateSec / 60).toBeLessThanOrEqual(85);
    const deload = planTodayInfo(b, { quick: false, deload: true, minutes: null, long: true }, EMPTY_STATE);
    const deloadN = planTodayInfo(b, { quick: false, deload: true, minutes: null }, EMPTY_STATE);
    expect(deload.items.map((x) => x.sets)).toEqual(deloadN.items.map((x) => x.sets));
  });
});
