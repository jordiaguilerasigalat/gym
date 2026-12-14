import { DEFAULT_PLACES, type Place } from './equipment';
import type { ActiveActivity, Activity, ActivityType } from './activities';
import { CHANGELOG } from './changelog';
import type { CustomDays, DayKey, Exercise } from './plan';

/** Sèrie guardada. En exercicis per temps, `reps` són segons. */
export type SetKind = 'warmup' | 'drop' | 'failure';

/** Durada dels descansos respecte a la del pla */
export type RestScale = 'curt' | 'normal' | 'llarg' | 'propi';

export type SetLog = {
  weight: number;
  reps: number;
  /** Repeticions en recambra (0–4) que has notat al final de la sèrie */
  rir?: number;
  /** Sense valor = sèrie normal */
  kind?: SetKind;
  /** Exercicis d'una cama o braç: reps de cada costat (reps = el mínim) */
  left?: number;
  right?: number;
};

export type ExerciseLog = {
  exerciseId: string;
  sets: SetLog[];
  pain?: boolean;
  skipped?: boolean;
  group?: string;
  /** Temps des de la primera sèrie fins a l'última (segons) */
  durationSec?: number;
};

export type Workout = {
  id: string;
  /** Sessió llarga (75 min) */
  long?: boolean;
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
  /** Sessió redissenyada per a una setmana amb menys o més dies */
  adapted?: string;
  /** Sessió extra (un dia que no tocava): no compta en la rotació A → B → C */
  extra?: string;
  /** Com ha anat el genoll (mode genoll delicat): 0 bé, 1 una mica, 2 ha molestat */
  knee?: 0 | 1 | 2;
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
  rir?: number | null;
  kind?: SetKind;
  /** Reps de l'altre costat quan es porten per separat */
  right?: string;
};

export type DraftExercise = {
  exerciseId: string;
  sets: DraftSet[];
  pain: boolean;
  skipped?: boolean;
  /** Superserie: exercicis amb la mateixa lletra van seguits i el descans va al final */
  group?: string | null;
  /** Portar cada costat per separat (esquerra / dreta) */
  splitSides?: boolean;
};

export type RestTimerState = { endsAt: number; total: number; label: string; next?: string };

export type ActiveWorkout = {
  id: string;
  /** Sessió llarga (75 min): pit extra, descansos més llargs i cardio al final */
  long?: boolean;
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
  /** Sèrie acabada de fer a la qual falta preguntar l'esforç */
  rirAsk?: { ex: number; set: number } | null;
  /** Exercici triat per a fer ara (fora de l'ordre del pla); null = seguir l'ordre */
  focus?: number | null;
  /** Rècord batut en la sèrie acabada de fer */
  pr?: { text: string } | null;
  /** Exercici que s'acaba d'acabar (per a oferir una sèrie més o pujar pes abans de passar al següent) */
  exDone?: { ex: number } | null;
  /** Minuts disponibles triats en començar (mode «tinc poc temps») */
  minutes?: number | null;
  /** Sessió redissenyada per a esta setmana (p. ex. «Setmana de 2 dies · sessió 1 de 2») */
  adapted?: string | null;
  /** Sessió extra fora de la rotació (p. ex. «Extra: espatles, bíceps i abdomen») */
  extra?: string | null;
};

/** Registre diari del cos i hàbits (tot opcional). */
export type BodyEntry = {
  date: string; // AAAA-MM-DD
  weight?: number; // kg, en dejú
  waist?: number; // cm, a l'altura del melic
  chest?: number; // cm, a l'altura dels mugrons
  steps?: number;
  sleep?: number; // hores
  protein?: number; // g
};

export const STATE_VERSION = 8;

export type AppState = {
  version: number;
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
  /** Notes que es recorden per a cada exercici (seient, agarre...) */
  exerciseNotes: Record<string, string>;
  /** Última vegada que es va fer una còpia de seguretat (ISO) */
  lastBackupAt: string | null;
  /** Còpia automàtica al Drive: última que ha arribat bé, quants entrenaments hi havia i l'últim error */
  autoBackup?: { at: string | null; workouts: number; error?: string | null };
  /** Número del bloc actual (1 = primer mes) */
  block: number;
  /** Mesures corporals extra i fotos */
  measures: MeasureEntry[];
  /** Última entrada de novetats que s'ha vist (null = usuari nou) */
  seenRelease?: string | null;
  /** Dies que vas esta setmana, si són diferents dels habituals (es redissenya la setmana) */
  weekOverride?: { week: string; days: number } | null;
  /** Sessions que volies fer cada setmana que les vas canviar (dilluns AAAA-MM-DD → dies), per a la ratxa i el compliment */
  weekGoals?: Record<string, number>;
  /** Canvis d'exercici «només hui» repetits («lloc|original>nou» → vegades; -1 = no tornar a proposar-ho) */
  swapLog?: Record<string, number>;
  /** Pla triat segons els dies per setmana (3 = cos sencer, 4 = tors/cames, 5) */
  split?: 3 | 4 | 5;
  /** Altres activitats: córrer, bici, el·líptica... */
  activities: Activity[];
  /** Tipus d'activitat creats per l'usuari */
  activityTypes: ActivityType[];
  /** Objectius personals (marca en un exercici, pes, cintura, km caminats per setmana) */
  goals: Goal[];
  /** Llocs on entrenes (gimnàs, casa...) amb el seu material */
  places: Place[];
  /** Lloc on entrenes ara */
  placeId: string;
  /** Activitat amb el cronòmetre en marxa */
  activeActivity: ActiveActivity | null;
};

/** Mesures del cos en cm (opcionals) */
export type MeasureEntry = {
  date: string;
  chest?: number;
  arm?: number;
  hip?: number;
  thigh?: number;
};

export type Settings = {
  /** Noms personalitzats dels dies (p. ex. A → «Cames i pit»). */
  dayNames: Partial<Record<DayKey, string>>;
  /** Dies de la setmana que sols anar (0 = diumenge, 1 = dilluns...). */
  trainingWeekdays: number[];
  alerts: Alerts;
  reminders: Reminders;
  plates: PlateSettings;
  /** Preguntar l'esforç (RIR) en cada sèrie */
  askRir: boolean;
  /** Preguntar l'esforç només a l'última sèrie de cada exercici (per defecte, sí). */
  rirLast?: boolean;
  /** Sèries d'escalfament calculades als exercicis bàsics */
  warmupSets: boolean;
  /** Aparença: automàtica, clara o fosca */
  theme: 'auto' | 'light' | 'dark';
  /** Lletra més gran en l'entrenament */
  bigText: boolean;
  /** Inici simplificat: només el que toca hui; la resta, plegada (per defecte, sí) */
  simpleHome?: boolean;
  /** Objectiu diari de proteïna (g) */
  proteinTarget: number;
  /** Descansos més curts o més llargs que els del pla */
  restScale: RestScale;
  /** Descans triat per tu (amb restScale 'propi'), en segons: exercicis principals i accessoris */
  restMain?: number;
  restAcc?: number;
  /** Allargar el descans si la sèrie ha costat molt (RIR 0–1) */
  smartRest: boolean;
  /** Altura (cm), per a les previsions del camí */
  heightCm: number | null;
  /** Genoll delicat (p. ex. operat de menisc): exercicis més amables i seguiment després dels dies de cames */
  kneeCare?: boolean;
  /** Proposar cardio suau opcional (escalfament, després dels dies de tors i dies de descans). */
  cardio?: boolean;
  /** Dia de les mesures setmanals (pes, cintura, pit i foto). 0 = diumenge (per defecte); null = cap. */
  measureDay?: number | null;
  /** Còpia automàtica a Google Drive: adreça del script i el seu codi secret */
  driveBackup?: { url: string; secret: string } | null;
  /** Ja s'ha preguntat si vol l'avís del descans amb el mòbil bloquejat */
  notifyAsked?: boolean;
};

export type PlateSettings = {
  /** Pes de la barra olímpica (kg) */
  bar: number;
  /** Discos disponibles (kg); se'n suposa un parell de cada */
  plates: number[];
};

export const DEFAULT_PLATES: PlateSettings = { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] };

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
  plates: DEFAULT_PLATES,
  askRir: true,
  warmupSets: true,
  theme: 'auto',
  bigText: false,
  proteinTarget: 165,
  restScale: 'normal',
  smartRest: true,
  heightCm: null,
};

export const DEFAULT_KCAL = 2400;

export const EMPTY_STATE: AppState = {
  version: STATE_VERSION,
  startDate: null,
  workouts: [],
  active: null,
  body: [],
  kcalTarget: DEFAULT_KCAL,
  reviewsDone: [],
  settings: DEFAULT_SETTINGS,
  customDays: null,
  customExercises: [],
  exerciseNotes: {},
  lastBackupAt: null,
  block: 1,
  measures: [],
  activities: [],
  activityTypes: [],
  goals: [],
  places: DEFAULT_PLACES,
  placeId: 'gym',
  activeActivity: null,
  // Una instal·lació nova no ha de veure novetats antigues
  seenRelease: CHANGELOG[0]?.id ?? null,
};

export type GoalKind = 'lift' | 'bodyweight' | 'waist' | 'walkKm';
export type Goal = {
  id: string;
  kind: GoalKind;
  /** Només per a 'lift' */
  exerciseId?: string;
  target: number;
  /** Valor quan es va crear (per a calcular el percentatge) */
  start: number | null;
  createdAt: string;
  /** Data en què es va aconseguir */
  doneAt?: string;
};
