// Caminada diària: apuntar-la d'un toc i avisos (cames carregades, setmana amb menys caminades).
import type { Activity } from '@/data/activities';
import type { Exercise } from '@/data/plan';
import type { Workout } from '@/data/types';
import { addDays } from './body';
import { localDateKey } from './dates';

export const WALK_TYPE = 'caminar';

const isWalk = (a: Activity) => a.typeId === WALK_TYPE;

/** Distància i minuts de la caminada habitual (l'última apuntada; si no n'hi ha, 6,5 km). */
export function walkDefaults(activities: Activity[]): { km: number; minutes: number } {
  const last = activities.filter(isWalk).sort((a, b) => b.date.localeCompare(a.date))[0];
  return last ? { km: last.km ?? 6.5, minutes: last.minutes } : { km: 6.5, minutes: 80 };
}

export function walkOn(activities: Activity[], date: string): Activity | undefined {
  return activities.find((a) => isWalk(a) && a.date === date);
}

const LEGS = new Set(['Quàdriceps', 'Isquiotibials i glutis']);

/**
 * Si hui o ahir has fet un entrenament amb 2 o més exercicis principals de cames,
 * la caminada millor a ritme suau (les cames es recuperen i no resta per a la pròxima sessió).
 */
export function legsLoaded(
  workouts: Workout[],
  getExercise: (id: string) => Exercise | undefined,
  muscleOf: (id: string) => string | undefined,
  today: string,
): 'hui' | 'ahir' | null {
  const yesterday = addDays(today, -1);
  let out: 'hui' | 'ahir' | null = null;
  for (const w of workouts) {
    const d = localDateKey(new Date(w.finishedAt));
    if (d !== today && d !== yesterday) continue;
    const legMain = w.exercises.filter((e) => {
      const ex = getExercise(e.exerciseId);
      return ex && !ex.accessory && e.sets.length > 0 && LEGS.has(ex.muscle ?? muscleOf(e.exerciseId) ?? '');
    }).length;
    if (legMain >= 2) out = d === today ? 'hui' : out ?? 'ahir';
  }
  return out;
}

/**
 * Caminades dels últims 7 dies comparades amb la mitjana setmanal de les 4 setmanes anteriors.
 * `low` només s'activa quan hi ha costum (≥ 3 per setmana) i esta setmana en portes 2 o més de menys.
 */
export function walkTrend(activities: Activity[], today: string): { last7: number; km7: number; avg: number | null; low: boolean } {
  const walks = activities.filter(isWalk);
  const from7 = addDays(today, -6);
  const from35 = addDays(today, -34);
  const last = walks.filter((a) => a.date >= from7 && a.date <= today);
  const prev = walks.filter((a) => a.date >= from35 && a.date < from7);
  const hasHistory = walks.some((a) => a.date < addDays(today, -13));
  const avg = hasHistory ? prev.length / 4 : null;
  return {
    last7: last.length,
    km7: last.reduce((n, a) => n + (a.km ?? 0), 0),
    avg,
    low: avg != null && avg >= 3 && last.length <= avg - 2,
  };
}

/** Caminades d'esta setmana (de dilluns a hui): quantes, km i minuts. */
export function walkWeek(activities: Activity[], monday: string, today: string): { count: number; km: number; minutes: number } {
  const list = activities.filter((a) => isWalk(a) && a.date >= monday && a.date <= today);
  return {
    count: list.length,
    km: Math.round(list.reduce((n, a) => n + (a.km ?? 0), 0) * 10) / 10,
    minutes: list.reduce((n, a) => n + a.minutes, 0),
  };
}

/** 45 min · 3h · 3h20 */
export function fmtWalkTime(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`;
}
