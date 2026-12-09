import type { CustomDays, DayKey, Exercise } from './plan';

/** Sèrie guardada. En exercicis per temps, `reps` són segons. */
export type SetLog = { weight: number; reps: number };

export type ExerciseLog = {
  exerciseId: string;
  sets: SetLog[];
  pain?: boolean;
  skipped?: boolean;
  /** Temps des de la primera sèrie fins a l'última (segons) */
  durationSec?: number;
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
  /** Temps actiu de la sessió, sense pauses (segons) */
  activeSec?: number;
};

/** Sèrie en curs: es guarda com a text per poder escriure «22,5». */
export type DraftSet = {
  weight: string;
  reps: string;
  done: boolean;
  /** Quan es va prémer «Començar sèrie» (ms) */
  startedAt?: number;
  /** Quan es va marcar feta (ms) */
  doneAt?: number;
};

export type DraftExercise = {
  exerciseId: string;
  sets: DraftSet[];
  pain: boolean;
  skipped?: boolean;
};

export type RestTimerState = { endsAt: number; total: number; label: string; next?: string };

export type ActiveWorkout = {
  id: string;
  dayKey: DayKey;
  week: number;
  startedAt: string;
  quick: boolean;
  deload: boolean;
  exercises: DraftExercise[];
  notes: string;
  /** Pausa del cronòmetre total */
  pausedAt?: number | null;
  pausedMs?: number;
  rest?: RestTimerState | null;
};

/** Registre diari del cos i hàbits (tot opcional). */
export type BodyEntry = {
  date: string; // AAAA-MM-DD
  weight?: number; // kg, en dejú
  waist?: number; // cm, a l'altura del melic
  steps?: number;
  sleep?: number; // hores
};

export type AppState = {
  version: 1;
  /** Data (AAAA-MM-DD) del primer entrenament: marca l'inici del bloc. */
  startDate: string | null;
  workouts: Workout[];
  active: ActiveWorkout | null;
  body: BodyEntry[];
  /** Objectiu de calories diàries (s'ajusta amb la revisió del dia 15). */
  kcalTarget: number;
  /** Revisions ja aplicades, p. ex. «2026-12-01/15» (inici del bloc / dia). */
  reviewsDone: string[];
  settings: Settings;
  /** Exercicis de cada dia modificats en l'editor (null = pla original) */
  customDays: CustomDays | null;
  /** Exercicis creats per l'usuari (es guarden encara que es lleven del pla, per a l'historial) */
  customExercises: Exercise[];
};

export type Settings = {
  /** Noms personalitzats dels dies (p. ex. A → «Cames i pit»). */
  dayNames: Partial<Record<DayKey, string>>;
  /** Dies de la setmana que sols anar (0 = diumenge, 1 = dilluns...). */
  trainingWeekdays: number[];
  alerts: Alerts;
  reminders: Reminders;
};

export type Alerts = { sound: boolean; vibrate: boolean; notify: boolean; warn10: boolean };

export type Reminders = {
  training: boolean;
  trainingTime: string; // «18:00»
  minutesBefore: number;
  weigh: boolean;
  weighTime: string;
  weighWeekdays: number[];
  waist: boolean;
};

export const DEFAULT_ALERTS: Alerts = { sound: true, vibrate: true, notify: false, warn10: true };
export const DEFAULT_REMINDERS: Reminders = {
  training: true,
  trainingTime: '18:00',
  minutesBefore: 30,
  weigh: true,
  weighTime: '08:00',
  weighWeekdays: [1, 3, 5, 0],
  waist: true,
};

export const DEFAULT_SETTINGS: Settings = {
  dayNames: {},
  trainingWeekdays: [1, 3, 5],
  alerts: DEFAULT_ALERTS,
  reminders: DEFAULT_REMINDERS,
};

export const DEFAULT_KCAL = 2300;

export const EMPTY_STATE: AppState = {
  version: 1,
  startDate: null,
  workouts: [],
  active: null,
  body: [],
  kcalTarget: DEFAULT_KCAL,
  reviewsDone: [],
  settings: DEFAULT_SETTINGS,
  customDays: null,
  customExercises: [],
};
