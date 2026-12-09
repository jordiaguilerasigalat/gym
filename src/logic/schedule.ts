import { getDays, type DayKey } from '@/data/plan';
import type { Workout } from '@/data/types';
import { daysBetween, localDateKey } from './dates';

/** Dia que toca després d'este en la rotació. */
export function dayAfter(key: DayKey): DayKey {
  const days = getDays();
  const i = days.findIndex((d) => d.key === key);
  return days[(i + 1) % days.length]?.key ?? 'A';
}

/** Següent dia de la rotació (A → B → C → A, o fins a D/E si s'han afigit), perquè no se’n salte cap. */
export function nextDayKey(workouts: Workout[]): DayKey {
  const days = getDays();
  // Les sessions extra no compten: després d'una, continua el que tocava
  const plan = workouts.filter((w) => !w.extra);
  if (plan.length === 0) return 'A';
  const last = [...plan].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const i = days.findIndex((d) => d.key === last.dayKey);
  // Si l'últim dia ja no existeix (s'ha llevat el D), es torna a començar per A
  return i < 0 ? 'A' : days[(i + 1) % days.length].key;
}

/** Si hui és un dels dies de la setmana que sols entrenar. */
export function isTrainingDay(trainingWeekdays: number[], date = new Date()): boolean {
  return trainingWeekdays.includes(date.getDay());
}

/** Entrenaments fets en la setmana actual (de dilluns a diumenge). */
export function workoutsThisWeek(workouts: Workout[], date = new Date()): number {
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const mondayKey = localDateKey(monday);
  return workouts.filter((w) => {
    const diff = daysBetween(mondayKey, localDateKey(new Date(w.finishedAt)));
    return diff >= 0 && diff < 7;
  }).length;
}
