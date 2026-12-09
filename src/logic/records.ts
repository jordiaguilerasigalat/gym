// Rècords personals de cada exercici i resum mensual.
import type { Activity } from '@/data/activities';
import type { Exercise } from '@/data/plan';
import type { AppState, SetLog, Workout } from '@/data/types';
import { localDateKey } from './dates';
import { e1rm, effectiveSets, volume, workSets } from './progression';

export type RecordEvent = {
  exerciseId: string;
  date: string; // ISO de la sessió
  kind: 'pes' | '1rm' | 'reps';
  text: string;
};

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/**
 * Recorre les sessions de més antiga a més recent i apunta cada vegada que se supera
 * el millor pes, el millor 1RM estimat o (sense pes / per temps) les millors repeticions.
 * La primera sessió d'un exercici no compta com a rècord (no hi ha res a batre).
 */
export function recordEvents(workouts: Workout[], getEx: (id: string) => Exercise | undefined): RecordEvent[] {
  const best = new Map<string, { w: number; e: number; r: number }>();
  const out: RecordEvent[] = [];
  for (const w of [...workouts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))) {
    for (const log of w.exercises) {
      const sets = workSets(log.sets);
      if (!sets.length) continue;
      const ex = getEx(log.exerciseId);
      const timed = ex?.kind === 'time';
      const top = sets.reduce<SetLog>((m, s) => (s.weight > m.weight || (s.weight === m.weight && s.reps > m.reps) ? s : m), sets[0]);
      const bestE = sets.reduce((m, s) => Math.max(m, e1rm(s)), 0);
      const reps = sets.reduce((m, s) => Math.max(m, s.reps), 0);
      const prev = best.get(log.exerciseId);
      if (prev) {
        const unit = timed ? 's' : 'reps';
        if (!timed && top.weight > prev.w && top.weight > 0) {
          out.push({ exerciseId: log.exerciseId, date: w.finishedAt, kind: 'pes', text: `${fmt(top.weight)} kg × ${top.reps}` });
        } else if (!timed && bestE > prev.e + 0.01 && bestE > 0) {
          out.push({ exerciseId: log.exerciseId, date: w.finishedAt, kind: '1rm', text: `1RM estimat ${fmt(bestE)} kg` });
        } else if ((timed || top.weight === 0) && reps > prev.r) {
          out.push({ exerciseId: log.exerciseId, date: w.finishedAt, kind: 'reps', text: `${reps} ${unit}` });
        }
      }
      best.set(log.exerciseId, {
        w: Math.max(prev?.w ?? 0, top.weight),
        e: Math.max(prev?.e ?? 0, bestE),
        r: Math.max(prev?.r ?? 0, reps),
      });
    }
  }
  return out;
}

export type BestOf = {
  exerciseId: string;
  heaviest?: { weight: number; reps: number; date: string };
  bestE1rm?: { value: number; date: string };
  mostReps?: { reps: number; weight: number; date: string };
  sessions: number;
  /** Data de l'últim rècord batut (o de la primera sessió) */
  lastRecord: string;
};

/** Els millors registres de cada exercici fet alguna vegada. */
export function bestsByExercise(workouts: Workout[], events: RecordEvent[]): BestOf[] {
  const map = new Map<string, BestOf>();
  for (const w of [...workouts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))) {
    for (const log of w.exercises) {
      const sets = workSets(log.sets);
      if (!sets.length) continue;
      const b = map.get(log.exerciseId) ?? { exerciseId: log.exerciseId, sessions: 0, lastRecord: w.finishedAt };
      b.sessions++;
      for (const s of sets) {
        if (s.weight > 0 && (!b.heaviest || s.weight > b.heaviest.weight || (s.weight === b.heaviest.weight && s.reps > b.heaviest.reps)))
          b.heaviest = { weight: s.weight, reps: s.reps, date: w.finishedAt };
        const e = e1rm(s);
        if (e > 0 && (!b.bestE1rm || e > b.bestE1rm.value)) b.bestE1rm = { value: e, date: w.finishedAt };
        if (!b.mostReps || s.reps > b.mostReps.reps) b.mostReps = { reps: s.reps, weight: s.weight, date: w.finishedAt };
      }
      map.set(log.exerciseId, b);
    }
  }
  for (const ev of events) {
    const b = map.get(ev.exerciseId);
    if (b && ev.date > b.lastRecord) b.lastRecord = ev.date;
  }
  return [...map.values()].sort((a, b) => b.lastRecord.localeCompare(a.lastRecord));
}

export type MonthSummary = {
  sessions: number;
  sets: number;
  volumeKg: number;
  activeMinutes: number;
  records: RecordEvent[];
  weight: { start: number; end: number } | null;
  waist: { start: number; end: number } | null;
  activities: { count: number; minutes: number; km: number };
  prevSessions: number;
};

/** month: 0–11 */
export function monthSummary(
  state: Pick<AppState, 'workouts' | 'body'> & { activities?: Activity[] },
  year: number,
  month: number,
  events: RecordEvent[],
): MonthSummary {
  const key = `${year}-${String(month + 1).padStart(2, '0')}`;
  const prevDate = new Date(year, month - 1, 1);
  const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const inMonth = (iso: string, k = key) => localDateKey(new Date(iso)).startsWith(k);

  const ws = state.workouts.filter((w) => inMonth(w.finishedAt));
  const body = state.body.filter((b) => b.date.startsWith(key)).sort((a, b) => a.date.localeCompare(b.date));
  const series = (f: (b: (typeof body)[number]) => number | undefined) => {
    const v = body.map(f).filter((x): x is number => x != null);
    return v.length >= 2 ? { start: v[0], end: v[v.length - 1] } : null;
  };
  const acts = (state.activities ?? []).filter((a) => a.date.startsWith(key));

  return {
    sessions: ws.length,
    sets: ws.reduce((n, w) => n + w.exercises.reduce((m, e) => m + workSets(e.sets).length, 0), 0),
    volumeKg: Math.round(ws.reduce((n, w) => n + w.exercises.reduce((m, e) => m + volume(effectiveSets(e.sets)), 0), 0)),
    activeMinutes: Math.round(ws.reduce((n, w) => n + (w.activeSec ?? 0), 0) / 60),
    records: events.filter((e) => inMonth(e.date)),
    weight: series((b) => b.weight),
    waist: series((b) => b.waist),
    activities: acts.reduce((t, a) => ({ count: t.count + 1, minutes: t.minutes + a.minutes, km: t.km + (a.km ?? 0) }), { count: 0, minutes: 0, km: 0 }),
    prevSessions: state.workouts.filter((w) => inMonth(w.finishedAt, prevKey)).length,
  };
}
