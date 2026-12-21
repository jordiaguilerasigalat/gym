import { describe, expect, it } from 'vitest';

import { EMPTY_STATE, type AppState, type BodyEntry } from '@/data/types';
import { checkinText, weeklyCheckin } from '@/logic/checkin';
import { remindersIcs } from '@/logic/reminders';

// 2026-12-13 és diumenge
const st = (body: BodyEntry[], measureDay?: number | null): AppState => ({
  ...EMPTY_STATE,
  startDate: '2026-12-01',
  body,
  settings: { ...EMPTY_STATE.settings, ...(measureDay !== undefined ? { measureDay } : {}) },
});

describe('mesures de la setmana', () => {
  it('el diumenge demana pes, cintura, pit i foto', () => {
    expect(weeklyCheckin(st([]), '2026-12-13', null)).toEqual({ weight: true, waist: true, chest: true, photo: true });
    expect(weeklyCheckin(st([]), '2026-12-13', '2026-12-06')?.photo).toBe(true);
    expect(checkinText({ weight: true, waist: true, chest: true, photo: true })).toContain('pes, cintura, pit i foto');
  });

  it('compta el que has apuntat des de dissabte, i no molesta si ja està tot', () => {
    const body = [{ date: '2026-12-12', weight: 86 }, { date: '2026-12-13', waist: 92, chest: 101 }];
    expect(weeklyCheckin(st(body), '2026-12-13', '2026-12-12')).toBeNull();
    expect(weeklyCheckin(st(body), '2026-12-13', undefined)).toBeNull();
  });

  it('l’endemà ho torna a dir; la resta de dies, no', () => {
    expect(weeklyCheckin(st([]), '2026-12-14', null)).not.toBeNull();
    expect(weeklyCheckin(st([]), '2026-12-15', null)).toBeNull();
    expect(weeklyCheckin(st([], 3), '2026-12-16', null)).not.toBeNull();
    expect(weeklyCheckin(st([], null), '2026-12-13', null)).toBeNull();
    expect(weeklyCheckin({ ...st([]), startDate: null }, '2026-12-13', null)).toBeNull();
  });

  it('el calendari porta un avís setmanal de mesures', () => {
    const s = st([]);
    s.settings = { ...s.settings, reminders: { ...s.settings.reminders, waist: true } };
    const ics = remindersIcs(s, 'A, B, C');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=SU');
    expect(ics).not.toContain('dia 15');
  });

  it('el pit passa d’«Altres mesures» al registre del dia', async () => {
    const { loadState } = await import('@/data/migrate');
    const res = loadState({
      version: 7, startDate: null, workouts: [],
      body: [{ date: '2026-12-01', weight: 86 }],
      measures: [{ date: '2026-12-01', chest: 100, arm: 34 }, { date: '2026-12-08', chest: 100.5 }],
      settings: {}, customDays: null,
    });
    if (!('state' in res)) throw new Error('migració');
    expect(res.state.body).toEqual([{ date: '2026-12-01', weight: 86, chest: 100 }, { date: '2026-12-08', chest: 100.5 }]);
    expect(res.state.measures).toEqual([{ date: '2026-12-01', arm: 34 }]);
  });
});

import { fmtWalkTime, walkWeek } from '@/logic/walks';

describe('caminades de la setmana', () => {
  it('compta les de dilluns a hui, amb km i temps', () => {
    const acts = [
      { id: '1', date: '2026-12-13', typeId: 'caminar', minutes: 60, km: 5 },
      { id: '2', date: '2026-12-14', typeId: 'caminar', minutes: 80, km: 6.5 },
      { id: '3', date: '2026-12-15', typeId: 'caminar', minutes: 75, km: 6.2 },
      { id: '4', date: '2026-12-15', typeId: 'bici', minutes: 30, km: 10 },
    ];
    expect(walkWeek(acts, '2026-12-14', '2026-12-15')).toEqual({ count: 2, km: 12.7, minutes: 155 });
    expect(fmtWalkTime(155)).toBe('2h35');
    expect(fmtWalkTime(240)).toBe('4h');
    expect(fmtWalkTime(45)).toBe('45 min');
  });
});

import { catchUpInfo } from '@/logic/schedule';

describe('dia saltat', () => {
  const mwf = [1, 3, 5];
  const w = (iso: string, extra = false) => ({ id: iso, dayKey: 'A', startedAt: iso, finishedAt: iso, week: 1, exercises: [], ...(extra ? { extra: 'x' } : {}) }) as never;
  it('dijous, després de saltar-se el dimecres: dimecres saltat i divendres pendent', () => {
    const c = catchUpInfo(mwf, [w('2026-12-14T18:00:00')], new Date('2026-12-17T10:00:00'))!;
    expect(c.missed.getDay()).toBe(3);
    expect(c.later?.getDay()).toBe(5);
    expect(c.doneWeek).toBe(1);
  });
  it('divendres (dia d’entrenament) després de saltar-se el dimecres: el pròxim és hui', () => {
    const c = catchUpInfo(mwf, [w('2026-12-14T18:00:00')], new Date('2026-12-18T10:00:00'))!;
    expect(c.later?.getDay()).toBe(5);
  });
  it('si ja has fet totes les d’abans, o ja has entrenat hui, no pregunta', () => {
    expect(catchUpInfo(mwf, [w('2026-12-14T18:00:00'), w('2026-12-16T18:00:00')], new Date('2026-12-17T10:00:00'))).toBeNull();
    expect(catchUpInfo(mwf, [w('2026-12-14T18:00:00'), w('2026-12-17T08:00:00')], new Date('2026-12-17T10:00:00'))).toBeNull();
  });
  it('les sessions extra no compten com a fetes', () => {
    expect(catchUpInfo(mwf, [w('2026-12-14T18:00:00'), w('2026-12-16T18:00:00', true)], new Date('2026-12-17T10:00:00'))).not.toBeNull();
  });
});
