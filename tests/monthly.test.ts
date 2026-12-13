import { describe, expect, it } from 'vitest';

import { DEFAULT_DAYS, type Exercise } from '@/data/plan';
import { EMPTY_STATE, type AppState, type BodyEntry, type Workout } from '@/data/types';
import { addDays } from '@/logic/body';
import { monthlyDue, monthlyKey, monthlyReview } from '@/logic/monthly';

const today = '2026-12-31';
const press = DEFAULT_DAYS[0].exercises.find((e) => e.id === 'press-banca') as Exercise;
const wk = (date: string, weight: number): Workout =>
  ({ id: date, dayKey: 'A', startedAt: `${date}T10:00:00`, finishedAt: `${date}T11:00:00`, exercises: [{ exerciseId: 'press-banca', sets: [{ weight, reps: 8 }] }] }) as unknown as Workout;

/** 12 sessions per període (3/setmana): les d'abans amb `before` kg i les d'ara amb `now` kg. */
function state(opts: { before: number; now: number; body: BodyEntry[]; sessions?: number }): AppState {
  const ws: Workout[] = [];
  for (let i = 0; i < 12; i++) ws.push(wk(addDays(today, -(28 + 2 * i + 1)), opts.before));
  for (let i = 0; i < (opts.sessions ?? 12); i++) ws.push(wk(addDays(today, -(2 * i)), opts.now));
  return { ...EMPTY_STATE, startDate: '2026-10-01', workouts: ws, body: opts.body };
}
const body = (w0: number, w1: number, waist0: number | null, waist1: number | null): BodyEntry[] => [
  { date: addDays(today, -30), weight: w0, ...(waist0 != null && { waist: waist0 }) },
  { date: addDays(today, -26), weight: w0 },
  { date: addDays(today, -3), weight: w1 },
  { date: addDays(today, -1), weight: w1, ...(waist1 != null && { waist: waist1 }) },
];

describe('revisió mensual', () => {
  it('cintura avall i força amunt: molt bé', () => {
    const r = monthlyReview(state({ before: 40, now: 45, body: body(86, 85.6, 98, 96.5) }), today, [press], 3);
    expect(r.verdict).toBe('molt-be');
    expect(r.strengthAvg).toBeGreaterThan(5);
  });
  it('força amunt però cintura quieta: menjar una mica menys', () => {
    expect(monthlyReview(state({ before: 40, now: 45, body: body(86, 86.2, 98, 98) }), today, [press], 3).verdict).toBe('menja-menys');
  });
  it('baixa molt de pes perdent força: massa ràpid', () => {
    expect(monthlyReview(state({ before: 45, now: 40, body: body(86, 83, 98, 96) }), today, [press], 3).verdict).toBe('massa-rapid');
  });
  it('poques sessions: primer la constància', () => {
    expect(monthlyReview(state({ before: 40, now: 45, body: body(86, 85, 98, 96), sessions: 5 }), today, [press], 3).verdict).toBe('constancia');
  });
  it('sense pes ni cintura: falten dades', () => {
    expect(monthlyReview(state({ before: 40, now: 45, body: [] }), today, [press], 3).verdict).toBe('falten-dades');
  });
  it('toca cada 4 setmanes des de l’última', () => {
    const s = state({ before: 40, now: 45, body: [] });
    expect(monthlyDue(s, today)).toBe(true);
    expect(monthlyDue({ ...s, reviewsDone: [monthlyKey(addDays(today, -10))] }, today)).toBe(false);
    expect(monthlyDue({ ...s, reviewsDone: [monthlyKey(addDays(today, -28))] }, today)).toBe(true);
  });
});
