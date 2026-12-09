import type { DayKey } from './plan';

/** Sèrie guardada. En exercicis per temps, `reps` són segons. */
export type SetLog = { weight: number; reps: number };

export type ExerciseLog = {
  exerciseId: string;
  sets: SetLog[];
  pain?: boolean;
};

export type Workout = {
  id: string;
  dayKey: DayKey;
  week: number;
  startedAt: string;
  finishedAt: string;
  quick: boolean;
  deload: boolean;
  exercises: ExerciseLog[];
  notes?: string;
};

/** Sèrie en curs: es guarda com a text per poder escriure «22,5». */
export type DraftSet = { weight: string; reps: string; done: boolean };

export type DraftExercise = {
  exerciseId: string;
  sets: DraftSet[];
  pain: boolean;
};

export type ActiveWorkout = {
  id: string;
  dayKey: DayKey;
  week: number;
  startedAt: string;
  quick: boolean;
  deload: boolean;
  exercises: DraftExercise[];
  notes: string;
};

export type AppState = {
  version: 1;
  /** Data (AAAA-MM-DD) del primer entrenament: marca l'inici del bloc. */
  startDate: string | null;
  workouts: Workout[];
  active: ActiveWorkout | null;
};

export const EMPTY_STATE: AppState = { version: 1, startDate: null, workouts: [], active: null };
