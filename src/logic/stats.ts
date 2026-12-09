import { muscleOf, MUSCLES, type Exercise, type Muscle } from '@/data/plan';
import type { SetLog, Workout } from '@/data/types';
import { daysBetween, localDateKey } from './dates';
import { bestE1rm, e1rm, effectiveSets, maxWeight, volume, workSets } from './progression';

export type Point = {
  workoutId: string;
  date: string; // ISO
  maxWeight: number;
  e1rm: number;
  volume: number;
  /** Repeticions (o segons) de la millor sèrie */
  bestReps: number;
  sets: SetLog[];
};

const byDateAsc = (a: Workout, b: Workout) => a.finishedAt.localeCompare(b.finishedAt);

/** Evolució d'un exercici, de la sessió més antiga a la més recent. */
export function exerciseSeries(workouts: Workout[], exerciseId: string): Point[] {
  const out: Point[] = [];
  for (const w of [...workouts].sort(byDateAsc)) {
    const log = w.exercises.find((e) => e.exerciseId === exerciseId);
    const sets = log ? workSets(log.sets) : [];
    if (!log || sets.length === 0) continue;
    out.push({
      workoutId: w.id,
      date: w.finishedAt,
      maxWeight: maxWeight(sets),
      e1rm: bestE1rm(sets),
      volume: volume(effectiveSets(log.sets)),
      bestReps: sets.reduce((m, s) => Math.max(m, s.reps), 0),
      sets,
    });
  }
  return out;
}

export type PRs = {
  heaviest?: { weight: number; reps: number; date: string };
  bestE1rm?: { value: number; weight: number; reps: number; date: string };
  bestVolume?: { value: number; date: string };
  /** En exercicis per temps o sense pes: més repeticions/segons en una sèrie */
  mostReps?: { reps: number; weight: number; date: string };
};

export function personalRecords(series: Point[]): PRs {
  const pr: PRs = {};
  for (const p of series) {
    for (const s of p.sets) {
      if (s.weight > 0 && (!pr.heaviest || s.weight > pr.heaviest.weight || (s.weight === pr.heaviest.weight && s.reps > pr.heaviest.reps))) {
        pr.heaviest = { weight: s.weight, reps: s.reps, date: p.date };
      }
      const e = e1rm(s);
      if (e > 0 && (!pr.bestE1rm || e > pr.bestE1rm.value)) pr.bestE1rm = { value: e, weight: s.weight, reps: s.reps, date: p.date };
      if (!pr.mostReps || s.reps > pr.mostReps.reps) pr.mostReps = { reps: s.reps, weight: s.weight, date: p.date };
    }
    if (p.volume > 0 && (!pr.bestVolume || p.volume > pr.bestVolume.value)) pr.bestVolume = { value: p.volume, date: p.date };
  }
  return pr;
}

/** Canvi en % entre la primera i l'última sessió (null si no hi ha prou dades). */
export function trend(series: Point[], metric: (p: Point) => number): number | null {
  if (series.length < 2) return null;
  const first = metric(series[0]);
  const last = metric(series[series.length - 1]);
  if (first <= 0) return null;
  return ((last - first) / first) * 100;
}

export function metricFor(ex: Exercise): (p: Point) => number {
  if (ex.kind === 'time') return (p) => p.bestReps;
  return (p) => (p.e1rm > 0 ? p.e1rm : p.bestReps);
}

// ---------- Calendari i constància ----------

export function mondayKey(d: Date): string {
  const m = new Date(d);
  m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDateKey(m);
}

/** Dies (AAAA-MM-DD) amb entrenament → dia del pla fet. */
export function trainedDays(workouts: Workout[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of workouts) map.set(localDateKey(new Date(w.finishedAt)), w.dayKey);
  return map;
}

function sessionsByWeek(workouts: Workout[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const w of workouts) {
    const k = mondayKey(new Date(w.finishedAt));
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

function prevWeek(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d - 7));
}

/**
 * Ratxa: setmanes seguides complint l'objectiu de sessions.
 * La setmana en curs compta si ja s'ha complit; si no, encara no trenca la ratxa.
 */
export function weekStreak(workouts: Workout[], goal: number, today = new Date(), goals: Record<string, number> = {}): { current: number; best: number } {
  const weeks = sessionsByWeek(workouts);
  // Les setmanes que vas triar fer menys (o més) dies es mesuren amb eixe objectiu
  const goalOf = (k: string) => goals[k] ?? goal;
  let key = mondayKey(today);
  let current = 0;
  if ((weeks.get(key) ?? 0) >= goalOf(key)) current++;
  key = prevWeek(key);
  while ((weeks.get(key) ?? 0) >= goalOf(key)) {
    current++;
    key = prevWeek(key);
  }

  let best = 0;
  const sorted = [...weeks.keys()].sort();
  let run = 0;
  let prev: string | null = null;
  for (const k of sorted) {
    const ok = (weeks.get(k) ?? 0) >= goalOf(k);
    if (!ok) {
      run = 0;
    } else {
      run = prev && daysBetween(prev, k) === 7 && run > 0 ? run + 1 : 1;
      best = Math.max(best, run);
    }
    prev = k;
  }
  return { current, best: Math.max(best, current) };
}

/** Sèries fetes per grup muscular des d'una data (inclosa). */
export function setsPerMuscle(workouts: Workout[], sinceKey: string): { muscle: Muscle; sets: number }[] {
  const counts = new Map<Muscle, number>(MUSCLES.map((m) => [m, 0]));
  for (const w of workouts) {
    if (daysBetween(sinceKey, localDateKey(new Date(w.finishedAt))) < 0) continue;
    for (const e of w.exercises) {
      const m = muscleOf(e.exerciseId);
      if (m) counts.set(m, (counts.get(m) ?? 0) + workSets(e.sets).length);
    }
  }
  return MUSCLES.map((muscle) => ({ muscle, sets: counts.get(muscle) ?? 0 }));
}

export function totalVolume(workouts: Workout[]): number {
  return workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + volume(effectiveSets(e.sets)), 0), 0);
}
