import { DEFAULT_DAYS as DAYS, type DayKey } from '@/data/plan';
import type { Workout } from '@/data/types';
import { daysBetween, localDateKey } from './dates';

/** Següent dia de la rotació A → B → C → A, perquè no se’n salte cap encara que canvies el dia. */
export function nextDayKey(workouts: Workout[]): DayKey {
  if (workouts.length === 0) return 'A';
  const last = [...workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const i = DAYS.findIndex((d) => d.key === last.dayKey);
  return DAYS[(i + 1) % DAYS.length].key;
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
