// Què toca fer hui: sèries, escalfament i pes proposat, ajustat als modes i al temps disponible.
import { getExercise, getPlace, muscleOf, plannedSets, type Exercise } from './plan';
import { COOLDOWN_STEPS, routineSec, WARMUP_STEPS } from './routines';
import type { AppState } from './types';
import { warmupRamp } from '@/logic/plates';
import { kneeEase, lastKnee, loadsKnee } from '@/logic/knee';
import { capStep, lastLog, stallAdvice, suggestFor } from '@/logic/progression';
import { estimateSec, fitToTime, paceFactor, workoutEstimateSec, type PlanItem } from '@/logic/time';

/** long: sessió de 75 min (pit extra, descansos més llargs). */
export type TodayOpts = { quick: boolean; deload: boolean; minutes?: number | null; long?: boolean };

/** Escalfament general (abans) i estiraments (després): també compten en la durada de la sessió. */
export const GENERAL_WARMUP_SEC = routineSec(WARMUP_STEPS);
export const COOLDOWN_SEC = routineSec(COOLDOWN_STEPS);
const AROUND_SEC = GENERAL_WARMUP_SEC + COOLDOWN_SEC;

/** Segons de descans de més en els exercicis principals d'una sessió llarga. */
export const LONG_EXTRA_REST = 30;
export type TodayItem = {
  ex: Exercise;
  sets: number;
  warmups: { weight: number; reps: number }[];
  weight: string;
  /** No cap en el temps: es deixa saltat (amb les sèries del pla, per si es vol fer) */
  dropped?: boolean;
};

/** Pes màxim que tens en el lloc per a este exercici (manuelles o barra amb discos); null = sense límit */
export function loadCap(ex: Exercise): number | null {
  const p = getPlace();
  if (!p) return null;
  if (ex.load === 'manuelles') return p.maxDumbbell ?? null;
  if (ex.load === 'barra') return p.maxBarbell ?? null;
  return null;
}

const fmtInput = (n: number) => String(n).replace('.', ',');

export function planToday(exercises: Exercise[], opts: TodayOpts, s: AppState): TodayItem[] {
  return planTodayInfo(exercises, opts, s).items;
}

/** Igual que planToday, però amb la durada estimada i què s'ha retallat per falta de temps. */
export function planTodayInfo(
  exercises: Exercise[],
  opts: TodayOpts,
  s: AppState,
): { items: TodayItem[]; estimateSec: number; changes: string[]; fits: boolean; pace: number } {
  // El teu ritme real (últimes sessions): els minuts que tens es corregeixen amb ell
  const pace = paceFactor(s.workouts, (w) => workoutEstimateSec(w, getExercise));
  const scale = s.settings.restScale ?? 'normal';
  // Escalfament complet per al primer exercici de cada múscul; si el múscul ja ha treballat, n'hi ha prou amb 1 sèrie d'aproximació
  const warmed = new Set<string>();
  const kneeSore = lastKnee(s.workouts)?.v === 2;
  const base = exercises.map((ex) => {
    const suggestion = { ...suggestFor(ex, lastLog(s.workouts, ex.id)) };
    // A casa (o on tingues manuelles limitades) el pes proposat no passa del que tens
    const max = loadCap(ex);
    if (max != null && suggestion.weight != null && suggestion.weight > max) suggestion.weight = max;
    const ladder = capStep(ex, s.workouts, max);
    // Estancat: reinici amb un 10 % menys o una sèrie més (segons el cas)
    const stall = ladder || opts.deload ? null : stallAdvice(ex, s.workouts, { cap: max });
    if (stall?.weight != null) suggestion.weight = stall.weight;
    // Genoll delicat: si l'última vegada va molestar, un 10 % menys en els exercicis que el carreguen
    if (s.settings.kneeCare && kneeSore && suggestion.weight && loadsKnee(ex, muscleOf)) suggestion.weight = kneeEase(suggestion.weight, ex.increment);
    // Genoll delicat: el pes orientatiu de la primera vegada, un poc més baix en els exercicis que el carreguen
    else if (s.settings.kneeCare && suggestion.tone === 'first' && suggestion.weight && loadsKnee(ex, muscleOf)) suggestion.weight = kneeEase(suggestion.weight, ex.increment);
    let warmups = s.settings.warmupSets && suggestion.weight ? warmupRamp(ex, suggestion.weight, s.settings.plates) : [];
    const muscle = ex.muscle ?? muscleOf(ex.id);
    // Sense pes previ no se saben les sèries d'aproximació, però es faran: per al temps se'n compten les típiques
    const guessWarm = s.settings.warmupSets && !suggestion.weight && ex.kind === 'reps' && ex.load !== 'corporal' && !ex.accessory;
    let estWarm = guessWarm ? (muscle && warmed.has(muscle) ? 1 : 2) : 0;
    if (muscle && (warmups.length || guessWarm)) {
      if (warmed.has(muscle)) warmups = warmups.slice(-1);
      warmed.add(muscle);
    }
    estWarm = warmups.length || estWarm;
    // Amb un temps límit no es retalla per «pressa»: ho decideix el càlcul de temps
    let sets = plannedSets(ex, { quick: opts.minutes != null ? false : opts.quick, deload: opts.deload });
    // Al màxim de pes que tens, un dels passos per a seguir progressant és fer una sèrie més
    if (!opts.deload && !opts.quick && (ladder?.extraSet || stall?.extraSet)) sets += 1;
    // Sessió llarga: una sèrie més de pit (la prioritat), sense passar de 5
    if (opts.long && !opts.deload && muscle === 'Pit' && sets < 5) sets += 1;
    return { ex, sets, warmups, estWarm, weight: suggestion.weight != null ? fmtInput(suggestion.weight) : '' };
  });
  const asPlan = (list: typeof base): PlanItem[] => list.map((b) => ({ ex: b.ex, sets: b.sets, warmups: b.estWarm }));
  const strip = ({ estWarm: _e, ...b }: (typeof base)[number]): TodayItem => b;
  if (opts.minutes == null) {
    const extraRest = opts.long ? base.filter((b) => !b.ex.accessory).reduce((t, b) => t + Math.max(0, b.sets - 1) * LONG_EXTRA_REST, 0) : 0;
    return { items: base.map(strip), estimateSec: (estimateSec(asPlan(base), scale) + extraRest) * pace + AROUND_SEC, changes: [], fits: true, pace };
  }
  // L'escalfament i els estiraments també han de cabre en els minuts que tens
  const fit = fitToTime(asPlan(base), Math.max(10, opts.minutes - AROUND_SEC / 60) / pace, scale);
  const items = base.map(strip).map((b, i) =>
    fit.items[i].sets === 0 ? { ...b, warmups: [], dropped: true } : { ...b, sets: fit.items[i].sets, warmups: fit.items[i].warmups ? b.warmups : [] },
  );
  return { items, estimateSec: estimateSec(fit.items, scale) * pace + AROUND_SEC, changes: fit.changes, fits: fit.fits, pace };
}
