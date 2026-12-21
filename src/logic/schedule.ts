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

export type CatchUp = {
  /** Últim dia d'entrenament de la setmana que no es va fer */
  missed: Date;
  /** El pròxim dia d'entrenament d'esta setmana (hui, si toca); null si ja no en queda cap */
  later: Date | null;
  /** Sessions del pla ja fetes esta setmana */
  doneWeek: number;
};

/**
 * Si esta setmana t'has saltat un dia d'entrenament i hui encara no has entrenat:
 * quin dia et vas saltar i quin és el pròxim (per a triar quina sessió fer, o combinar-les).
 */
export function catchUpInfo(trainingWeekdays: number[], workouts: Workout[], date = new Date()): CatchUp | null {
  if (!trainingWeekdays.length) return null;
  const today = localDateKey(date);
  const offset = (date.getDay() + 6) % 7; // 0 = dilluns
  const dayAt = (i: number) => {
    const d = new Date(date);
    d.setDate(date.getDate() - offset + i);
    return d;
  };
  const monday = localDateKey(dayAt(0));
  const plan = workouts.filter((w) => !w.extra);
  if (plan.some((w) => localDateKey(new Date(w.finishedAt)) === today)) return null;
  const doneBefore = plan.filter((w) => {
    const k = localDateKey(new Date(w.finishedAt));
    return k >= monday && k < today;
  }).length;
  const before = Array.from({ length: offset }, (_, i) => dayAt(i)).filter((d) => trainingWeekdays.includes(d.getDay()));
  if (before.length <= doneBefore) return null;
  const rest = Array.from({ length: 7 - offset }, (_, i) => dayAt(offset + i)).filter((d) => trainingWeekdays.includes(d.getDay()));
  return { missed: before[before.length - 1], later: rest[0] ?? null, doneWeek: doneBefore };
}
