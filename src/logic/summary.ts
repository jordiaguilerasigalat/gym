import type { Exercise } from '@/data/plan';
import type { BodyEntry, Workout } from '@/data/types';
import { addDays, avgBetween } from './body';
import { localDateKey } from './dates';
import { bestE1rm, effectiveSets, findRecords, volume, workSets } from './progression';
import { mondayKey } from './stats';

export type WeekSummary = {
  sessions: number;
  prevSessions: number;
  volume: number;
  prevVolume: number;
  records: number;
  weightAvg: number | null;
  prevWeightAvg: number | null;
};

const inWeek = (w: Workout, monday: string) => {
  const k = localDateKey(new Date(w.finishedAt));
  return k >= monday && k <= addDays(monday, 6);
};
const vol = (ws: Workout[]) => ws.reduce((n, w) => n + w.exercises.reduce((m, e) => m + volume(effectiveSets(e.sets)), 0), 0);

/** Resum d'esta setmana (des de dilluns) comparat amb l'anterior. */
export function weekSummary(workouts: Workout[], body: BodyEntry[], today = new Date()): WeekSummary {
  const mon = mondayKey(today);
  const prevMon = addDays(mon, -7);
  const cur = workouts.filter((w) => inWeek(w, mon));
  const prev = workouts.filter((w) => inWeek(w, prevMon));
  const before = (w: Workout) => workouts.filter((o) => o.finishedAt < w.finishedAt);
  return {
    sessions: cur.length,
    prevSessions: prev.length,
    volume: vol(cur),
    prevVolume: vol(prev),
    records: cur.reduce((n, w) => n + findRecords(w, before(w)).length, 0),
    weightAvg: avgBetween(body, 'weight', mon, addDays(mon, 6)).value,
    prevWeightAvg: avgBetween(body, 'weight', prevMon, addDays(prevMon, 6)).value,
  };
}

export type DualPoint = { label: string; a: number | null; b: number | null };

/**
 * Per setmanes: pes corporal mitjà (a) i índex de força (b) = mitjana, entre els exercicis principals,
 * del millor 1RM estimat de la setmana respecte al primer registrat (100 = punt de partida).
 */
export function strengthVsWeight(workouts: Workout[], body: BodyEntry[], main: Exercise[], weeks = 12, today = new Date()): DualPoint[] {
  const first = new Map<string, number>();
  for (const w of [...workouts].sort((x, y) => x.finishedAt.localeCompare(y.finishedAt))) {
    for (const e of w.exercises) {
      const v = bestE1rm(workSets(e.sets));
      if (v > 0 && !first.has(e.exerciseId)) first.set(e.exerciseId, v);
    }
  }
  const ids = main.filter((e) => e.kind === 'reps' && !e.accessory).map((e) => e.id);
  const out: DualPoint[] = [];
  const thisMon = mondayKey(today);
  for (let i = weeks - 1; i >= 0; i--) {
    const mon = addDays(thisMon, -7 * i);
    const ws = workouts.filter((w) => inWeek(w, mon));
    const ratios: number[] = [];
    for (const id of ids) {
      const base = first.get(id);
      if (!base) continue;
      const best = Math.max(0, ...ws.map((w) => bestE1rm(workSets(w.exercises.find((e) => e.exerciseId === id)?.sets ?? []))));
      if (best > 0) ratios.push((best / base) * 100);
    }
    const a = avgBetween(body, 'weight', mon, addDays(mon, 6)).value;
    const b = ratios.length ? ratios.reduce((s, x) => s + x, 0) / ratios.length : null;
    out.push({ label: `${Number(mon.slice(8, 10))}/${Number(mon.slice(5, 7))}`, a, b });
  }
  // Es lleven les setmanes inicials sense cap dada
  while (out.length && out[0].a == null && out[0].b == null) out.shift();
  return out;
}
